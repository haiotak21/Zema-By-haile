// Artist profiles for staff: see every profile, take away or give the verified badge, and remove
// test profiles that no person owns. Removing is superadmin-only and refused once money is involved.
import { Router } from 'express';
import { prisma } from '../db';
import { h } from '../http';
import { requireRole } from '../auth/middleware';
import { audit } from '../audit';
import { notify } from '../notifications';
import { invalidateSearchIndex } from '../search';

export const adminArtistsRouter = Router();
const staff = requireRole('admin', 'superadmin');

adminArtistsRouter.get(
  '/api/admin/artist-profiles',
  staff,
  h(async (_req, res) => {
    const rows = await prisma.artist.findMany({
      orderBy: { stageName: 'asc' },
      take: 1000,
      select: {
        id: true,
        stageName: true,
        verified: true,
        userId: true,
        createdAt: true,
        removedAt: true,
        user: { select: { email: true } },
        _count: { select: { songs: true, followers: true } },
      },
    });
    // Same name, ignoring case and spaces: shown so staff can spot copies.
    const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
    const seen = new Map<string, number>();
    for (const r of rows) if (!r.removedAt) seen.set(norm(r.stageName), (seen.get(norm(r.stageName)) ?? 0) + 1);
    res.json(
      rows.map((r) => ({
        id: r.id,
        stageName: r.stageName,
        verified: r.verified,
        hasAccount: Boolean(r.userId),
        email: r.user?.email ?? null,
        songs: r._count.songs,
        followers: r._count.followers,
        createdAt: r.createdAt,
        duplicateName: !r.removedAt && (seen.get(norm(r.stageName)) ?? 0) > 1,
        removed: Boolean(r.removedAt),
      }))
    );
  })
);

adminArtistsRouter.patch(
  '/api/admin/artist-profiles/:id',
  staff,
  h(async (req, res) => {
    if (typeof req.body?.verified !== 'boolean') return res.status(400).json({ error: 'Say whether the artist is verified.' });
    const a = await prisma.artist.findUnique({ where: { id: req.params.id } });
    if (!a) return res.status(404).json({ error: 'Artist not found' });
    await prisma.artist.update({ where: { id: a.id }, data: { verified: req.body.verified } });
    await audit(req.user!.id, req.body.verified ? 'VERIFY_ARTIST' : 'UNVERIFY_ARTIST', a.id, { stageName: a.stageName });
    res.json({ success: true });
  })
);

adminArtistsRouter.delete(
  '/api/admin/artist-profiles/:id',
  requireRole('superadmin'),
  h(async (req, res) => {
    const a = await prisma.artist.findUnique({ where: { id: req.params.id } });
    if (!a) return res.status(404).json({ error: 'Artist not found' });
    if (a.userId) {
      return res.status(409).json({ error: 'This profile belongs to a person’s account. Suspend the account instead, or remove the verified badge.' });
    }
    const [tips, lines] = await Promise.all([prisma.tip.count({ where: { artistId: a.id } }), prisma.revenuePayout.count({ where: { artistId: a.id } })]);
    if (tips || lines) return res.status(409).json({ error: 'This artist has tips or royalty records, so it is kept for the accounts.' });
    const songs = await prisma.$transaction(async (tx) => {
      const removed = await tx.song.deleteMany({ where: { artistId: a.id } });
      await tx.artist.delete({ where: { id: a.id } });
      return removed.count;
    });
    await audit(req.user!.id, 'DELETE_ARTIST_PROFILE', a.id, { stageName: a.stageName, songs });
    res.json({ success: true, songsRemoved: songs });
  })
);

// Remove an artist from Zema, account or not (both admin types). The person keeps their account as a
// listener and can apply again later. Their songs come off the site. With no tips or royalty records the
// profile and songs are deleted; otherwise the profile is kept hidden (removedAt) so the money records stay whole.
adminArtistsRouter.post(
  '/api/admin/artist-profiles/:id/remove',
  staff,
  h(async (req, res) => {
    const a = await prisma.artist.findUnique({ where: { id: req.params.id }, include: { user: { select: { id: true, role: true } } } });
    if (!a || a.removedAt) return res.status(404).json({ error: 'Artist not found' });
    if (a.user && a.user.role !== 'artist') {
      return res.status(409).json({ error: 'This profile belongs to a staff account. Change that account’s role first.' });
    }
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 500) : '';
    const [tips, lines] = await Promise.all([prisma.tip.count({ where: { artistId: a.id } }), prisma.revenuePayout.count({ where: { artistId: a.id } })]);
    const keep = tips + lines > 0;
    const songs = await prisma.$transaction(async (tx) => {
      if (a.user) await tx.user.update({ where: { id: a.user.id }, data: { role: 'listener', tokenVersion: { increment: 1 } } });
      if (keep) {
        const hidden = await tx.song.updateMany({
          where: { artistId: a.id },
          data: { approved: false, moderationStatus: 'rejected', isFeatured: false, isTrending: false, rejectionReason: 'The artist was removed from Zema.' },
        });
        await tx.follow.deleteMany({ where: { artistId: a.id } });
        await tx.artist.update({ where: { id: a.id }, data: { removedAt: new Date(), userId: null, verified: false } });
        return hidden.count;
      }
      const removed = await tx.song.deleteMany({ where: { artistId: a.id } });
      await tx.artist.delete({ where: { id: a.id } });
      return removed.count;
    });
    invalidateSearchIndex();
    await audit(req.user!.id, 'REMOVE_ARTIST', a.id, { stageName: a.stageName, userId: a.userId, songs, keptForRecords: keep, ...(reason ? { reason } : {}) });
    if (a.user) {
      await notify(a.user.id, {
        type: 'artist_removed',
        title: 'Your artist profile was removed',
        body: `Zema staff removed ${a.stageName} from the site${reason ? `: ${reason}` : '.'} Your account is now a listener account. Contact support if you think this is a mistake.`,
        link: null,
      });
    }
    res.json({ success: true, songs, keptForRecords: keep });
  })
);
