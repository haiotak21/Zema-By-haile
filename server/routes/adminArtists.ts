// Artist profiles for staff: see every profile, take away or give the verified badge, and remove
// test profiles that no person owns. Removing is superadmin-only and refused once money is involved.
import { Router } from 'express';
import { prisma } from '../db';
import { h } from '../http';
import { requireRole } from '../auth/middleware';
import { audit } from '../audit';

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
        user: { select: { email: true } },
        _count: { select: { songs: true, followers: true } },
      },
    });
    // Same name, ignoring case and spaces: shown so staff can spot copies.
    const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
    const seen = new Map<string, number>();
    for (const r of rows) seen.set(norm(r.stageName), (seen.get(norm(r.stageName)) ?? 0) + 1);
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
        duplicateName: (seen.get(norm(r.stageName)) ?? 0) > 1,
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
