// Copyright takedown requests: public form → staff review → song removed (or claim rejected), with emails.
import { Router } from 'express';
import { prisma } from '../db';
import { h, str, createRateLimiter, publicBaseUrl } from '../http';
import { optionalAuth, requireRole } from '../auth/middleware';
import { audit } from '../audit';
import { notify } from '../notifications';
import { invalidateSearchIndex } from '../search';
import { sendEmail, copyrightReceivedEmail, copyrightDecisionEmail, songTakenDownEmail } from '../email';

export const legalRouter = Router();
const staff = requireRole('admin', 'superadmin');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** Short, readable reference shown to the claimant (first 8 characters of the id). */
export const claimRef = (id: string) => `CR-${id.slice(0, 8).toUpperCase()}`;

const claimLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 5,
  key: (req) => req.ip || 'unknown',
  message: 'Too many claims from this network. Please wait an hour, or email us directly.',
});

/** Finds a Zema song id in a pasted link or text (…/song/<id>, ?song=<id>, or the bare id). */
async function resolveSongId(songId: unknown, contentUrl: string): Promise<string | null> {
  const candidates = new Set<string>();
  if (typeof songId === 'string' && songId.trim()) candidates.add(songId.trim());
  for (const m of contentUrl.matchAll(/(?:song[s]?[/=])([A-Za-z0-9-]{3,64})/g)) candidates.add(m[1]);
  if (/^[A-Za-z0-9-]{3,64}$/.test(contentUrl.trim())) candidates.add(contentUrl.trim());
  for (const id of candidates) {
    const song = await prisma.song.findUnique({ where: { id }, select: { id: true } });
    if (song) return song.id;
  }
  return null;
}

legalRouter.post(
  '/api/copyright-claims',
  claimLimiter,
  optionalAuth,
  h(async (req, res) => {
    const b = req.body || {};
    const claimantName = str(b.claimantName, 120);
    const claimantEmail = str(b.claimantEmail, 200).toLowerCase();
    const contentUrl = str(b.contentUrl, 500);
    const originalWork = str(b.originalWork, 2000);
    const details = str(b.details, 5000);
    const signature = str(b.signature, 120);
    const relationship = b.relationship === 'agent' ? 'agent' : b.relationship === 'owner' ? 'owner' : '';

    const missing = [
      !claimantName && 'your full name',
      !EMAIL_RE.test(claimantEmail) && 'a valid email address',
      !relationship && 'whether you are the owner or an authorised agent',
      !contentUrl && 'the song or link on Zema',
      !originalWork && 'the original work you own',
      !signature && 'your signature (type your full name)',
    ].filter(Boolean);
    if (missing.length) return res.status(400).json({ error: `Please provide ${missing.join(', ')}.` });
    if (b.goodFaith !== true || b.accurate !== true) {
      return res.status(400).json({ error: 'Please confirm both statements at the end of the form.' });
    }
    if (signature.toLowerCase().replace(/\s+/g, ' ') !== claimantName.toLowerCase().replace(/\s+/g, ' ')) {
      return res.status(400).json({ error: 'Your signature must match the full name you entered.' });
    }

    const claim = await prisma.copyrightClaim.create({
      data: {
        claimantName,
        claimantEmail,
        claimantPhone: str(b.claimantPhone, 40) || null,
        organization: str(b.organization, 200) || null,
        relationship,
        songId: await resolveSongId(b.songId, contentUrl),
        contentUrl,
        originalWork,
        details,
        signature,
        userId: req.user?.id ?? null,
      },
    });
    const ref = claimRef(claim.id);
    await sendEmail(copyrightReceivedEmail(claimantEmail, claimantName, ref, `${publicBaseUrl(req)}/copyright`));
    res.status(201).json({ success: true, reference: ref });
  })
);

// ---- Staff review ----

legalRouter.get(
  '/api/admin/copyright-claims',
  staff,
  h(async (req, res) => {
    const status = String(req.query.status || 'pending');
    const where = status === 'all' ? {} : { status };
    const claims = await prisma.copyrightClaim.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { song: { select: { id: true, title: true, artistName: true, moderationStatus: true } } },
    });
    res.json(claims.map((c) => ({ ...c, reference: claimRef(c.id) })));
  })
);

legalRouter.post(
  '/api/admin/copyright-claims/:id/decision',
  staff,
  h(async (req, res) => {
    const decision = req.body?.decision;
    if (decision !== 'upheld' && decision !== 'rejected') {
      return res.status(400).json({ error: 'decision must be "upheld" or "rejected"' });
    }
    const note = str(req.body?.note, 1000);
    if (decision === 'rejected' && !note) return res.status(400).json({ error: 'Please give the claimant a reason.' });

    const claim = await prisma.copyrightClaim.findUnique({ where: { id: req.params.id } });
    if (!claim) return res.status(404).json({ error: 'Claim not found' });
    if (claim.status !== 'pending') return res.status(409).json({ error: `This claim was already ${claim.status}.` });

    // Staff may link the song while reviewing (the claimant may only have pasted a description).
    let songId = claim.songId;
    if (typeof req.body?.songId === 'string' && req.body.songId.trim()) {
      const linked = await prisma.song.findUnique({ where: { id: req.body.songId.trim() }, select: { id: true } });
      if (!linked) return res.status(404).json({ error: 'That song id does not exist' });
      songId = linked.id;
    }
    if (decision === 'upheld' && !songId) {
      return res.status(400).json({ error: 'Link the song this claim is about before upholding it.' });
    }

    // Only one reviewer can decide (conditional update), and the takedown happens in the same transaction.
    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.copyrightClaim.updateMany({
        where: { id: claim.id, status: 'pending' },
        data: { status: decision, songId, resolution: note || null, resolvedBy: req.user!.id, resolvedAt: new Date() },
      });
      if (updated.count === 0) return null;
      if (decision === 'upheld') {
        return tx.song.update({
          where: { id: songId! },
          data: { approved: false, moderationStatus: 'rejected', rejectionReason: `Removed after copyright claim ${claimRef(claim.id)}` },
          include: { artist: { include: { user: { select: { email: true, name: true } } } } },
        });
      }
      return 'ok' as const;
    });
    if (result === null) return res.status(409).json({ error: 'Another reviewer decided this claim first.' });

    if (decision === 'upheld') invalidateSearchIndex();
    const ref = claimRef(claim.id);
    const base = publicBaseUrl(req);
    await audit(req.user!.id, decision === 'upheld' ? 'COPYRIGHT_TAKEDOWN' : 'COPYRIGHT_CLAIM_REJECTED', songId ?? claim.id, { claimId: claim.id, ref, note });
    await sendEmail(copyrightDecisionEmail(claim.claimantEmail, claim.claimantName, ref, decision === 'upheld', note, `${base}/copyright`));
    if (result !== 'ok') {
      await notify(result.artist.userId, {
        type: 'copyright_takedown',
        title: `"${result.title}" was removed after a copyright claim`,
        body: `Claim ${ref}${note ? `: ${note}` : ''}. Contact support if you own the rights.`,
        link: '/studio',
        refId: result.id,
      });
    }
    if (result !== 'ok' && result.artist.user?.email) {
      await sendEmail(songTakenDownEmail(result.artist.user.email, result.artist.user.name, result.title, ref, note, `${base}/studio`));
    }
    res.json({ success: true, status: decision });
  })
);
