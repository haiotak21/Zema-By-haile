// robots.txt and sitemap.xml, so search engines find the public pages (songs, artists, albums).
import { Router } from 'express';
import { prisma } from '../db';
import { h, publicBaseUrl } from '../http';

export const seoRouter = Router();

seoRouter.get('/robots.txt', (req, res) => {
  const base = publicBaseUrl(req);
  res.type('text/plain').setHeader('Cache-Control', 'public, max-age=3600');
  res.send(
    [
      'User-agent: *',
      'Allow: /',
      // Private pages and the API are not for search results.
      ...['/api/', '/admin', '/studio', '/settings', '/library', '/playlists', '/offline', '/verify-email', '/reset-password'].map((p) => `Disallow: ${p}`),
      '',
      `Sitemap: ${base}/sitemap.xml`,
      '',
    ].join('\n')
  );
});

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

seoRouter.get(
  '/sitemap.xml',
  h(async (req, res) => {
    const base = publicBaseUrl(req);
    const [songs, artists] = await Promise.all([
      prisma.song.findMany({ where: { approved: true }, select: { id: true, updatedAt: true }, orderBy: { updatedAt: 'desc' }, take: 5000 }),
      prisma.artist.findMany({ where: { removedAt: null, songs: { some: { approved: true } } }, select: { id: true, updatedAt: true }, take: 5000 }),
    ]);
    const urls: { loc: string; lastmod?: Date }[] = [
      ...['/', '/trending', '/premium', '/become-an-artist', '/support', '/terms', '/privacy', '/copyright'].map((p) => ({ loc: base + p })),
      ...artists.map((a) => ({ loc: `${base}/artist/${encodeURIComponent(a.id)}`, lastmod: a.updatedAt })),
      ...songs.map((s) => ({ loc: `${base}/song/${encodeURIComponent(s.id)}`, lastmod: s.updatedAt })),
    ];
    res.type('application/xml').setHeader('Cache-Control', 'public, max-age=3600');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        urls.map((u) => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod.toISOString().slice(0, 10)}</lastmod>` : ''}</url>`).join('\n') +
        `\n</urlset>\n`
    );
  })
);
