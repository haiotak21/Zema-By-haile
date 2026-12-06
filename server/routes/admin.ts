import { Router } from 'express';
import type { Prisma } from '@prisma/client';
import { prisma } from '../db';
import { h, str, createRateLimiter } from '../http';
import { authenticateJWT, requireRole } from '../auth/middleware';
import { toSongDTO, toLyricsDTO, timeAgo } from '../dto';
import { toPublicUser, revokeAllSessions } from '../users';
import { audit } from '../audit';
import { notify, notifyArtist, announceRelease } from '../notifications';
import { invalidateSearchIndex } from '../search';
import { isR2Configured } from '../r2';
import { isChapaConfigured } from '../payments/chapa';

export const adminRouter = Router();

const staff = requireRole('admin', 'superadmin');

// ---------------------------------------------------------------------------
// Overview & metrics (computed from real data)
// ---------------------------------------------------------------------------
async function computeMetrics() {
  const dayAgo = new Date(Date.now() - 86400_000);
  const weekAgo = new Date(Date.now() - 7 * 86400_000);
  const [
    totalUsers,
    newUsers7d,
    activeArtists,
    totalSongs,
    pendingSongs,
    pendingLyrics,
    pendingApplications,
    openTickets,
    openReports,
    streams,
    plays24h,
    plays7d,
    proUsers,
    revenue,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.artist.count({ where: { songs: { some: { approved: true } } } }),
    prisma.song.count({ where: { approved: true } }),
    prisma.song.count({ where: { moderationStatus: 'pending' } }),
    prisma.lyric.count({ where: { status: 'pending' } }),
    prisma.artistApplication.count({ where: { status: 'pending' } }),
    prisma.supportTicket.count({ where: { status: { not: 'Resolved' } } }),
    prisma.moderationItem.count({ where: { status: { in: ['pending', 'escalated'] } } }),
    prisma.song.aggregate({ _sum: { playCount: true } }),
    prisma.playEvent.count({ where: { createdAt: { gte: dayAgo } } }),
    prisma.playEvent.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.user.count({ where: { proExpiresAt: { gt: new Date() } } }),
    prisma.payment.aggregate({ _sum: { amount: true }, where: { status: 'success' } }),
  ]);
  return {
    totalUsers,
    newUsers7d,
    activeArtists,
    totalSongs,
    totalStreams: streams._sum.playCount ?? 0,
    plays24h,
    plays7d,
    proUsers,
    revenueEtb: revenue._sum.amount ?? 0,
    pending: { songs: pendingSongs, lyrics: pendingLyrics, applications: pendingApplications, tickets: openTickets, reports: openReports },
  };
}

adminRouter.get('/api/admin/metrics', staff, h(async (_req, res) => res.json(await computeMetrics())));

// Plays per day for the last N days (default 14), for charts.
adminRouter.get(
  '/api/admin/analytics/plays',
  staff,
  h(async (req, res) => {
    const days = Math.min(Math.max(Number(req.query.days) || 14, 1), 90);
    const since = new Date(Date.now() - days * 86400_000);
    const rows = await prisma.$queryRaw<{ day: Date; plays: bigint }[]>`
      SELECT date_trunc('day', "createdAt") AS day, COUNT(*) AS plays
      FROM "PlayEvent" WHERE "createdAt" >= ${since}
      GROUP BY 1 ORDER BY 1`;
    const byDay = new Map(rows.map((r) => [r.day.toISOString().slice(0, 10), Number(r.plays)]));
    const series = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
      series.push({ day: d, plays: byDay.get(d) ?? 0 });
    }
    const topSongs = await prisma.song.findMany({
      where: { approved: true },
      orderBy: { playCount: 'desc' },
      take: 10,
      select: { id: true, title: true, artistName: true, playCount: true },
    });
    res.json({ series, topSongs });
  })
);

// Real health checks instead of hard-coded numbers.
adminRouter.get(
  '/api/admin/system-health',
  staff,
  h(async (_req, res) => {
    const t0 = Date.now();
    let dbOk = true;
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      dbOk = false;
    }
    const mem = process.memoryUsage();
    res.json({
      status: dbOk ? 'healthy' : 'degraded',
      checkedAt: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      database: { ok: dbOk, latencyMs: Date.now() - t0 },
      memoryMb: { rss: Math.round(mem.rss / 1048576), heapUsed: Math.round(mem.heapUsed / 1048576) },
      integrations: {
        mediaStorageR2: isR2Configured,
        geminiAI: Boolean(process.env.GEMINI_API_KEY),
        chapaPayments: isChapaConfigured(),
      },
      node: process.version,
    });
  })
);

// ---------------------------------------------------------------------------
// Artist applications
// ---------------------------------------------------------------------------
adminRouter.get(
  '/api/admin/artist-applications',
  staff,
  h(async (req, res) => {
    const status = ['pending', 'approved', 'rejected'].includes(String(req.query.status)) ? String(req.query.status) : undefined;
    const rows = await prisma.artistApplication.findMany({
      where: status ? { status } : {},
      include: {
        user: { select: { name: true, email: true, avatarUrl: true, emailVerified: true } },
        idDocument: { select: { fileName: true, mimeType: true, size: true, createdAt: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    res.json(
      rows.map(({ user, idDocument, ...a }) => ({
        ...a,
        idDocument, // metadata only; the file itself is served by the route below

        userName: user.name,
        userEmail: user.email,
        userEmailVerified: user.emailVerified || user.email.endsWith('@phone.zema.et'),
        userAvatarUrl: user.avatarUrl,
        submitted: timeAgo(a.createdAt),
      }))
    );
  })
);

// The applicant's ID document. Staff only, never cached, sandboxed, and every view is audited.
adminRouter.get(
  '/api/admin/artist-applications/:id/id-document',
  staff,
  h(async (req, res) => {
    const doc = await prisma.artistIdDocument.findUnique({ where: { applicationId: req.params.id } });
    if (!doc) return res.status(404).json({ error: 'No ID document for this application (it may have been deleted after review).' });
    await audit(req.user!.id, 'VIEW_ID_DOCUMENT', req.params.id);
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Length', String(doc.size));
    // Images open in the browser; PDFs download (browsers' PDF viewers don't run under a locked-down CSP).
    const disposition = doc.mimeType === 'application/pdf' ? 'attachment' : 'inline';
    res.setHeader('Content-Disposition', `${disposition}; filename="${doc.fileName.replace(/"/g, '')}"`);
    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'");
    res.end(Buffer.from(doc.data));
  })
);

adminRouter.patch(
  '/api/admin/artist-applications/:id',
  staff,
  h(async (req, res) => {
    const status = req.body?.status;
    if (status !== 'approved' && status !== 'rejected') {
      return res.status(400).json({ error: "status must be 'approved' or 'rejected'" });
    }
    const app = await prisma.artistApplication.findUnique({
      where: { id: req.params.id },
      include: { user: true, idDocument: { select: { id: true } } },
    });
    if (!app) return res.status(404).json({ error: 'Artist application not found' });
    if (app.status !== 'pending') return res.status(409).json({ error: `Application was already ${app.status}` });

    // Once decided, the ID copy is deleted (we keep only the fact that it was checked).
    const reviewed = {
      status,
      reviewedBy: req.user!.id,
      reviewedAt: new Date(),
      reviewNotes: str(req.body?.notes, 1000) || null,
      ...(app.idDocument ? { idDocument: { delete: true }, idDocumentDeletedAt: new Date() } : {}),
    };

    if (status === 'rejected') {
      const application = await prisma.artistApplication.update({ where: { id: app.id }, data: reviewed });
      await audit(req.user!.id, 'REJECT_ARTIST_APPLICATION', app.id, { userId: app.userId });
      await notify(app.userId, {
        type: 'application_rejected',
        title: 'Your artist application was not approved',
        body: reviewed.reviewNotes ? `Note from the Zema team: ${reviewed.reviewNotes}` : 'You can apply again with more information.',
        link: '/become-an-artist',
      });
      return res.json({ success: true, application });
    }

    // Only someone who proved they own the email may become a public artist.
    if (!app.user.emailVerified && !app.user.email.endsWith('@phone.zema.et')) {
      return res.status(409).json({ error: "The applicant hasn't confirmed their email address yet.", code: 'EMAIL_NOT_VERIFIED' });
    }

    if (!app.idDocument) {
      return res.status(409).json({ error: 'The applicant has not uploaded proof of identity yet.', code: 'ID_DOCUMENT_MISSING' });
    }

    // No two artists may share a stage name (stops copies and impersonation of well-known artists).
    const nameTaken = await prisma.artist.findFirst({ where: { removedAt: null, stageName: { equals: app.stageName, mode: 'insensitive' }, userId: { not: app.userId } }, select: { id: true } });
    if (nameTaken) return res.status(409).json({ error: 'Another artist already uses that name. If it is you, contact support.', code: 'STAGE_NAME_TAKEN' });

    // Approve: one transaction so we never end up with a role change but no profile (or vice versa).
    const [application, newArtist] = await prisma.$transaction(async (tx) => {
      const application = await tx.artistApplication.update({ where: { id: app.id }, data: reviewed });
      if (app.user.role === 'listener') await tx.user.update({ where: { id: app.userId }, data: { role: 'artist' } });
      const profile = {
        name: app.stageName, // public profile shows the stage name, not the applicant's legal name
        stageName: app.stageName,
        bio: app.bio || '',
        genre: app.genres[0] || 'Ethio-Pop',
        socialLinks: (app.socialLinks ?? undefined) as Prisma.InputJsonValue | undefined,
        imageUrl: app.user.avatarUrl || null,
        verified: true,
      };
      const newArtist = await tx.artist.upsert({
        where: { userId: app.userId },
        create: { userId: app.userId, ...profile },
        update: profile,
      });
      return [application, newArtist];
    });
    invalidateSearchIndex();
    await audit(req.user!.id, 'APPROVE_ARTIST_APPLICATION', app.id, { userId: app.userId, artistId: newArtist.id });
    await notify(app.userId, {
      type: 'application_approved',
      title: `Welcome to Zema, ${app.stageName}!`,
      body: 'Your artist application was approved. Open Artist Studio to upload your first song.',
      link: '/studio',
    });
    res.json({ success: true, application, newArtist });
  })
);

// ---------------------------------------------------------------------------
// Song & lyrics moderation
// ---------------------------------------------------------------------------
async function moderateSong(songId: string, approve: boolean, actorId: string, reason?: string) {
  const exists = await prisma.song.findUnique({ where: { id: songId }, select: { id: true } });
  if (!exists) return null;
  const song = await prisma.song.update({
    where: { id: songId },
    data: approve
      ? { approved: true, moderationStatus: 'approved', rejectionReason: null }
      : { approved: false, moderationStatus: 'rejected', rejectionReason: reason || null },
    include: { lyric: { select: { id: true } } },
  });
  invalidateSearchIndex();
  await audit(actorId, approve ? 'APPROVE_SONG' : 'REJECT_SONG', songId, reason ? { reason } : undefined);
  if (approve) await announceRelease(song);
  await notifyArtist(song.artistId, approve
    ? { type: 'song_approved', title: `"${song.title}" is live`, body: 'Your song passed review and listeners can now find it on Zema.', link: '/studio' }
    : { type: 'song_rejected', title: `"${song.title}" was not approved`, body: reason ? `Reason: ${reason}` : 'Open Artist Studio for details.', link: '/studio' });
  return song;
}

adminRouter.get(
  '/api/admin/pending-approvals',
  staff,
  h(async (_req, res) => {
    const [songs, lyrics] = await Promise.all([
      prisma.song.findMany({
        where: { moderationStatus: 'pending' },
        include: { lyric: { select: { id: true } } },
        orderBy: { createdAt: 'asc' },
        take: 200,
      }),
      prisma.lyric.findMany({
        where: { status: 'pending' },
        include: { song: { select: { title: true, artistName: true } } },
        orderBy: { updatedAt: 'asc' },
        take: 200,
      }),
    ]);
    res.json({
      pendingSongs: songs.map(toSongDTO),
      pendingLyrics: lyrics.map((l) => ({ ...toLyricsDTO(l), songTitle: l.song.title, artistName: l.song.artistName })),
    });
  })
);

adminRouter.patch(
  '/api/admin/songs/:id/approve',
  staff,
  h(async (req, res) => {
    const song = await moderateSong(req.params.id, true, req.user!.id);
    if (!song) return res.status(404).json({ error: 'Song not found' });
    res.json({ success: true, song: toSongDTO(song) });
  })
);

adminRouter.post(
  '/api/admin/moderate-song',
  staff,
  h(async (req, res) => {
    const song = await moderateSong(String(req.body?.songId || ''), req.body?.approve === true, req.user!.id, str(req.body?.reason, 500));
    if (!song) return res.status(404).json({ error: 'Song not found' });
    res.json({ success: true, song: toSongDTO(song) });
  })
);

// Feature / trend flags shown on the home page.
adminRouter.patch(
  '/api/admin/songs/:id/flags',
  staff,
  h(async (req, res) => {
    const data: Prisma.SongUpdateInput = {};
    if (typeof req.body?.isFeatured === 'boolean') data.isFeatured = req.body.isFeatured;
    if (typeof req.body?.isTrending === 'boolean') data.isTrending = req.body.isTrending;
    const exists = await prisma.song.findUnique({ where: { id: req.params.id }, select: { id: true } });
    if (!exists) return res.status(404).json({ error: 'Song not found' });
    const song = await prisma.song.update({ where: { id: req.params.id }, data, include: { lyric: { select: { id: true } } } });
    await audit(req.user!.id, 'UPDATE_SONG_FLAGS', song.id, data as Record<string, unknown>);
    res.json({ success: true, song: toSongDTO(song) });
  })
);

adminRouter.post(
  '/api/admin/moderate-lyrics',
  staff,
  h(async (req, res) => {
    const approve = req.body?.approve === true;
    const id = String(req.body?.lyricsId || '');
    const exists = await prisma.lyric.findUnique({ where: { id }, select: { id: true } });
    if (!exists) return res.status(404).json({ error: 'Lyrics not found' });
    const lyric = await prisma.lyric.update({
      where: { id },
      data: approve
        ? { status: 'approved', rejectionReason: null }
        : { status: 'rejected', rejectionReason: str(req.body?.rejectionReason, 500) || null },
    });
    await audit(req.user!.id, approve ? 'APPROVE_LYRICS' : 'REJECT_LYRICS', id);
    const lyricSong = await prisma.song.findUnique({ where: { id: lyric.songId }, select: { title: true, artistId: true } });
    if (lyricSong) {
      await notifyArtist(lyricSong.artistId, approve
        ? { type: 'lyrics_approved', title: `Lyrics for "${lyricSong.title}" are live`, link: '/studio' }
        : { type: 'lyrics_rejected', title: `Lyrics for "${lyricSong.title}" were not approved`, body: lyric.rejectionReason ? `Reason: ${lyric.rejectionReason}` : '', link: '/studio' });
    }
    res.json({ success: true, lyrics: toLyricsDTO(lyric) });
  })
);

// ---------------------------------------------------------------------------
// Content reports -> moderation queue
// ---------------------------------------------------------------------------
const REPORT_TYPES = ['song', 'lyrics', 'profile'];

// Any signed-in user can report content; reports land in the moderation queue.
adminRouter.post(
  '/api/reports',
  authenticateJWT,
  h(async (req, res) => {
    const type = String(req.body?.type || '');
    const targetId = str(req.body?.targetId, 100);
    const reason = str(req.body?.reason, 500);
    if (!REPORT_TYPES.includes(type) || !targetId || !reason) {
      return res.status(400).json({ error: 'type (song|lyrics|profile), targetId and reason are required' });
    }
    let title: string | undefined;
    if (type === 'profile') {
      title = (await prisma.artist.findUnique({ where: { id: targetId }, select: { stageName: true } }))?.stageName;
    } else if (type === 'song') {
      title = (await prisma.song.findUnique({ where: { id: targetId }, select: { title: true } }))?.title;
    } else {
      const lyric = await prisma.lyric.findUnique({ where: { id: targetId }, include: { song: { select: { title: true } } } });
      title = lyric ? `Lyrics: ${lyric.song.title}` : undefined;
    }
    if (!title) return res.status(404).json({ error: 'Reported content not found' });

    const item = await prisma.moderationItem.create({
      data: { type, targetId, title, reason, flags: ['USER_REPORT'], riskLevel: 'MEDIUM_RISK', riskScore: 50, aiConfidence: 0, adminNotes: `Reported by ${req.user!.id}` },
    });
    res.status(201).json({ success: true, id: item.id });
  })
);

adminRouter.get(
  '/api/admin/moderation-queue',
  staff,
  h(async (req, res) => {
    const status = String(req.query.status || 'open');
    const where = status === 'open' ? { status: { in: ['pending', 'escalated'] } } : status === 'all' ? {} : { status };
    const items = await prisma.moderationItem.findMany({ where, orderBy: { createdAt: 'desc' }, take: 200 });
    res.json(
      items.map((i) => ({
        ...i,
        sub: i.reason ? `Flagged: ${i.reason}` : `Flagged: ${i.flags.join(', ')}`,
        risk: i.riskLevel,
        time: timeAgo(i.createdAt),
      }))
    );
  })
);

adminRouter.post(
  '/api/admin/moderation-queue/:id/action',
  staff,
  h(async (req, res) => {
    const action = String(req.body?.action || '');
    if (!['approve', 'reject', 'escalate'].includes(action)) {
      return res.status(400).json({ error: "action must be 'approve', 'reject' or 'escalate'" });
    }
    const item = await prisma.moderationItem.findUnique({ where: { id: req.params.id } });
    if (!item) return res.status(404).json({ error: 'Moderation item not found' });
    // "approve" = the reported content is fine; "reject" = the report is upheld and the content is taken down.
    if (action === 'reject') {
      if (item.type === 'song') await moderateSong(item.targetId, false, req.user!.id, item.reason || 'Report upheld');
      if (item.type === 'lyrics') {
        await prisma.lyric.updateMany({ where: { id: item.targetId }, data: { status: 'rejected', rejectionReason: item.reason } });
      }
    }
    const updated = await prisma.moderationItem.update({
      where: { id: item.id },
      data: {
        status: action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'escalated',
        adminNotes: [item.adminNotes, str(req.body?.notes, 1000)].filter(Boolean).join('\n') || null,
      },
    });
    await audit(req.user!.id, `MODERATION_${action.toUpperCase()}`, item.id, { type: item.type, targetId: item.targetId });
    res.json({ success: true, item: updated, action });
  })
);

// AI pre-screening result can be saved onto a queue item.
adminRouter.patch(
  '/api/admin/moderation-queue/:id/score',
  staff,
  h(async (req, res) => {
    const b = req.body || {};
    const clamp = (n: unknown) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
    const exists = await prisma.moderationItem.findUnique({ where: { id: req.params.id }, select: { id: true } });
    if (!exists) return res.status(404).json({ error: 'Moderation item not found' });
    const item = await prisma.moderationItem.update({
      where: { id: req.params.id },
      data: {
        riskLevel: ['HIGH_RISK', 'MEDIUM_RISK', 'LOW_RISK'].includes(b.riskLevel) ? b.riskLevel : undefined,
        riskScore: b.riskScore !== undefined ? clamp(b.riskScore) : undefined,
        aiConfidence: b.aiConfidence !== undefined ? clamp(b.aiConfidence) : undefined,
        flags: Array.isArray(b.flags) ? b.flags.filter((f: unknown) => typeof f === 'string').slice(0, 20) : undefined,
      },
    });
    res.json({ success: true, item });
  })
);

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------
adminRouter.get(
  '/api/admin/users',
  staff,
  h(async (req, res) => {
    const q = str(req.query.q, 100);
    const role = ['listener', 'artist', 'admin', 'superadmin'].includes(String(req.query.role)) ? (String(req.query.role) as any) : undefined;
    const users = await prisma.user.findMany({
      where: {
        ...(role ? { role } : {}),
        ...(q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }] } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: Math.min(Number(req.query.limit) || 100, 500),
    });
    res.json(users.map((u) => ({ ...toPublicUser(u), status: u.status, twoStep: Boolean(u.totpEnabledAt) })));
  })
);

// Suspend / reactivate. Admins can manage listeners & artists; only a superadmin can manage admins.
// Staff can vouch for an email address by hand (e.g. after checking the applicant's ID document, or when
// the person can't receive our email). Audited.
adminRouter.post(
  '/api/admin/users/:id/confirm-email',
  staff,
  h(async (req, res) => {
    const target = await prisma.user.findUnique({ where: { id: req.params.id }, select: { id: true, email: true, emailVerified: true } });
    if (!target) return res.status(404).json({ error: 'User not found' });
    if (target.emailVerified) return res.json({ success: true, alreadyConfirmed: true });
    await prisma.user.update({ where: { id: target.id }, data: { emailVerified: true, emailVerifiedAt: new Date() } });
    await audit(req.user!.id, 'MANUAL_EMAIL_CONFIRM', target.id, { email: target.email });
    res.json({ success: true });
  })
);

adminRouter.patch(
  '/api/admin/users/:id/status',
  staff,
  h(async (req, res) => {
    const status = req.body?.status;
    if (status !== 'active' && status !== 'suspended') return res.status(400).json({ error: "status must be 'active' or 'suspended'" });
    const target = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!target) return res.status(404).json({ error: 'User not found' });
    if (target.id === req.user!.id) return res.status(400).json({ error: 'You cannot change your own status' });
    if (target.role === 'superadmin' || (target.role === 'admin' && req.user!.role !== 'superadmin')) {
      return res.status(403).json({ error: 'You cannot change the status of this account' });
    }
    await prisma.user.update({ where: { id: target.id }, data: { status } });
    if (status === 'suspended') await revokeAllSessions(target.id); // kick them out everywhere now
    await audit(req.user!.id, status === 'suspended' ? 'SUSPEND_USER' : 'REACTIVATE_USER', target.id, { reason: str(req.body?.reason, 500) });
    res.json({ success: true, userId: target.id, status });
  })
);

// ---------------------------------------------------------------------------
// Support tickets
// ---------------------------------------------------------------------------
const TICKET_CATEGORIES = ['CDN', 'ARTIST', 'BILLING', 'SYSTEM', 'ACCOUNT', 'OTHER'];
const TICKET_PRIORITIES = ['Urgent', 'Normal', 'Low'];
const TICKET_STATUSES = ['Assigned', 'In Progress', 'Resolved'];

const toTicketDTO = (t: any, includeInternal: boolean) => ({
  id: t.id,
  ticketNo: t.ticketNo,
  user: t.userName,
  userId: t.userId,
  category: t.category,
  priority: t.priority,
  status: t.status,
  title: t.title,
  description: t.description,
  messages: t.messages,
  ...(includeInternal ? { internalNotes: t.internalNotes } : {}),
  opened: timeAgo(t.createdAt),
  createdAt: t.createdAt,
  updatedAt: t.updatedAt,
});

async function nextTicketNo() {
  for (let i = 0; i < 5; i++) {
    const no = `TK-${Math.floor(10000 + Math.random() * 90000)}`;
    if (!(await prisma.supportTicket.findUnique({ where: { ticketNo: no }, select: { id: true } }))) return no;
  }
  return `TK-${Date.now()}`;
}

// Any signed-in user can open a ticket and see their own.
adminRouter.post(
  '/api/support/tickets',
  authenticateJWT,
  h(async (req, res) => {
    const title = str(req.body?.title, 200);
    if (!title) return res.status(400).json({ error: 'Please describe the problem in the title' });
    const ticket = await prisma.supportTicket.create({
      data: {
        ticketNo: await nextTicketNo(),
        userId: req.user!.id,
        userName: req.user!.name || req.user!.email,
        category: TICKET_CATEGORIES.includes(req.body?.category) ? req.body.category : 'OTHER',
        priority: 'Normal',
        status: 'Assigned',
        title,
        description: str(req.body?.description, 5000) || null,
      },
    });
    res.status(201).json(toTicketDTO(ticket, false));
  })
);

adminRouter.get(
  '/api/support/tickets',
  authenticateJWT,
  h(async (req, res) => {
    const rows = await prisma.supportTicket.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' } });
    res.json(rows.map((t) => toTicketDTO(t, false)));
  })
);

// The ticket owner adds a message (e.g. answers staff). Reopens a resolved ticket.
const ticketReplyLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 30,
  key: (req) => `ticket|${req.user?.id || req.ip}`,
  message: 'Too many messages. Please wait a little and try again.',
});
adminRouter.post(
  '/api/support/tickets/:id/messages',
  authenticateJWT,
  ticketReplyLimiter,
  h(async (req, res) => {
    const text = str(req.body?.text, 5000);
    if (!text) return res.status(400).json({ error: 'Write a message first.' });
    const t = await prisma.supportTicket.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!t) return res.status(404).json({ error: 'Ticket not found' });
    const updated = await prisma.supportTicket.update({
      where: { id: t.id },
      data: {
        messages: [...((t.messages as any[]) || []), { from: 'user', author: req.user!.name || 'You', text, at: new Date().toISOString() }],
        ...(t.status === 'Resolved' ? { status: 'Assigned' } : {}),
      },
    });
    res.json(toTicketDTO(updated, false));
  })
);

adminRouter.get(
  '/api/admin/support-tickets',
  staff,
  h(async (req, res) => {
    const status = TICKET_STATUSES.includes(String(req.query.status)) ? String(req.query.status) : undefined;
    const rows = await prisma.supportTicket.findMany({ where: status ? { status } : {}, orderBy: { createdAt: 'desc' }, take: 300 });
    res.json(rows.map((t) => toTicketDTO(t, true)));
  })
);

// Staff can also open tickets (e.g. on behalf of a user / internal incidents).
adminRouter.post(
  '/api/admin/support-tickets',
  staff,
  h(async (req, res) => {
    const ticket = await prisma.supportTicket.create({
      data: {
        ticketNo: await nextTicketNo(),
        userId: req.user!.id,
        userName: req.user!.name || 'Zema Staff',
        category: TICKET_CATEGORIES.includes(req.body?.category) ? req.body.category : 'SYSTEM',
        priority: TICKET_PRIORITIES.includes(req.body?.priority) ? req.body.priority : 'Normal',
        status: 'Assigned',
        title: str(req.body?.title, 200) || 'New Support Ticket',
        description: str(req.body?.description, 5000) || null,
      },
    });
    res.status(201).json(toTicketDTO(ticket, true));
  })
);

adminRouter.patch(
  '/api/admin/support-tickets/:id',
  staff,
  h(async (req, res) => {
    const t = await prisma.supportTicket.findUnique({ where: { id: req.params.id } });
    if (!t) return res.status(404).json({ error: 'Ticket not found' });
    const b = req.body || {};
    const now = new Date().toISOString();
    const reply = str(b.reply, 5000);
    const note = str(b.internalNote, 5000);
    const updated = await prisma.supportTicket.update({
      where: { id: t.id },
      data: {
        ...(TICKET_STATUSES.includes(b.status) ? { status: b.status } : {}),
        ...(TICKET_PRIORITIES.includes(b.priority) ? { priority: b.priority } : {}),
        ...(reply ? { messages: [...((t.messages as any[]) || []), { from: 'staff', author: req.user!.name, text: reply, at: now }] } : {}),
        ...(note ? { internalNotes: [...((t.internalNotes as any[]) || []), { author: req.user!.name, text: note, at: now }] } : {}),
      },
    });
    if (reply && t.userId !== req.user!.id) {
      await notify(t.userId, { type: 'support_reply', title: `Reply to your support ticket ${t.ticketNo}`, body: reply.slice(0, 300) });
    }
    res.json(toTicketDTO(updated, true));
  })
);

// ---------------------------------------------------------------------------
// Announcements
// ---------------------------------------------------------------------------
adminRouter.get(
  '/api/announcements',
  authenticateJWT,
  h(async (req, res) => {
    const rows = await prisma.announcement.findMany({
      where: { OR: [{ targetRole: null }, { targetRole: req.user!.role }] },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    res.json(rows);
  })
);

adminRouter.get(
  '/api/admin/announcements',
  staff,
  h(async (_req, res) => res.json(await prisma.announcement.findMany({ orderBy: { createdAt: 'desc' }, take: 200 })))
);

adminRouter.post(
  '/api/admin/announcements',
  staff,
  h(async (req, res) => {
    const title = str(req.body?.title, 200);
    const body = str(req.body?.body, 5000);
    if (!title || !body) return res.status(400).json({ error: 'title and body are required' });
    const targetRole = ['listener', 'artist', 'admin'].includes(req.body?.targetRole) ? req.body.targetRole : null;
    const a = await prisma.announcement.create({ data: { title, body, targetRole } });
    await audit(req.user!.id, 'CREATE_ANNOUNCEMENT', a.id);
    res.status(201).json(a);
  })
);

adminRouter.delete(
  '/api/admin/announcements/:id',
  staff,
  h(async (req, res) => {
    const r = await prisma.announcement.deleteMany({ where: { id: req.params.id } });
    if (!r.count) return res.status(404).json({ error: 'Announcement not found' });
    await audit(req.user!.id, 'DELETE_ANNOUNCEMENT', req.params.id);
    res.json({ success: true });
  })
);

// ---------------------------------------------------------------------------
// Superadmin: audit log & revenue
// ---------------------------------------------------------------------------
adminRouter.get(
  '/api/admin/audit-logs',
  requireRole('superadmin'),
  h(async (req, res) => {
    const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: Math.min(Number(req.query.limit) || 200, 1000) });
    const actorIds = Array.from(new Set(logs.map((l) => l.actorId)));
    const actors = await prisma.user.findMany({ where: { id: { in: actorIds } }, select: { id: true, email: true, name: true } });
    const byId = new Map(actors.map((a) => [a.id, a]));
    res.json(logs.map((l) => ({ ...l, performer: byId.get(l.actorId)?.email ?? l.actorId, timestamp: l.createdAt })));
  })
);

// Kept for older clients: same data as /api/admin/audit-logs.
adminRouter.get(
  '/api/admin/security-logs',
  requireRole('superadmin'),
  h(async (_req, res) => {
    const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
    res.json({ auditLogs: logs.map((l) => ({ id: l.id, action: l.action, performer: l.actorId, timestamp: l.createdAt })) });
  })
);

adminRouter.get(
  '/api/admin/revenue-payouts',
  requireRole('superadmin'),
  h(async (_req, res) => {
    const [revenue, payments30d, pendingPayouts, recent] = await Promise.all([
      prisma.payment.aggregate({ _sum: { amount: true }, _count: true, where: { status: 'success' } }),
      prisma.payment.aggregate({
        _sum: { amount: true },
        where: { status: 'success', verifiedAt: { gte: new Date(Date.now() - 30 * 86400_000) } },
      }),
      prisma.revenuePayout.aggregate({ _sum: { amountSantim: true }, where: { status: { not: 'paid' } } }),
      prisma.payment.findMany({
        where: { status: 'success' },
        orderBy: { verifiedAt: 'desc' },
        take: 20,
        include: { user: { select: { name: true, email: true } } },
      }),
    ]);
    res.json({
      totalPlatformRevenueEtb: revenue._sum.amount ?? 0,
      successfulPayments: revenue._count,
      revenueLast30DaysEtb: payments30d._sum.amount ?? 0,
      pendingArtistPayoutsEtb: Math.round((pendingPayouts._sum.amountSantim ?? 0) / 100),
      paymentsConfigured: isChapaConfigured(),
      recentPayments: recent.map((p) => ({
        id: p.id,
        txRef: p.txRef,
        plan: p.plan,
        amount: p.amount,
        currency: p.currency,
        user: p.user?.email ?? 'Deleted account',
        verifiedAt: p.verifiedAt,
      })),
    });
  })
);
