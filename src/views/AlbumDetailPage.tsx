// An album: a full-width photo of the artist behind the album's name (big-header layout), the cover
// beside the play button, the songs with their plays, then the release date and more by the artist.
// Used inside the app for signed-in listeners and on the public /album/<id> page for everyone else.
import React, { useEffect, useMemo, useState } from 'react';
import { Share2 } from 'lucide-react';
import type { Artist, Song } from '../types';
import { api } from '../lib/api';
import { usePlayer } from '../context/PlayerContext';
import { useLanguage } from '../context/LanguageContext';
import { albumPath, artistPath, isAlbum, routeParam } from '../lib/useUrlTab';
import { shareLink } from '../lib/share';
import { TrackListPage, totalLength } from '../components/TrackListPage';
import { Shelf, MediaCard } from '../components/home/Shelf';
import { tr } from '../utils/tr';

interface Album {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  coverUrl: string;
  releaseDate: string;
  songs: Song[];
}

export const AlbumDetailPage: React.FC<{ onNavigate: (to: string) => void; bleed?: boolean }> = ({ onNavigate, bleed = true }) => {
  const id = routeParam();
  const { language } = useLanguage();
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayer();
  const [album, setAlbum] = useState<Album | null>(null);
  const [artist, setArtist] = useState<Artist | null>(null);
  const [byArtist, setByArtist] = useState<Song[]>([]);
  const [missing, setMissing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setAlbum(null);
    setArtist(null);
    setByArtist([]);
    setMissing(false);
    if (!id) return setMissing(true);
    api
      .get<Album>(`/api/albums/${encodeURIComponent(id)}`)
      .then((a) => {
        if (cancelled) return;
        setAlbum(a);
        document.title = `${a.title} · ${a.artistName} · Zema`;
        api.get<Artist>(`/api/artists/${encodeURIComponent(a.artistId)}`).then((x) => !cancelled && setArtist(x)).catch(() => {});
        api.get<Song[]>(`/api/songs?artistId=${encodeURIComponent(a.artistId)}`).then((x) => !cancelled && setByArtist(Array.isArray(x) ? x : [])).catch(() => {});
      })
      .catch(() => !cancelled && setMissing(true));
    return () => {
      cancelled = true;
    };
  }, [id, language]);

  // More by the artist: their other albums (one card each) and singles, newest first.
  const more = useMemo(() => {
    if (!album) return [] as Song[][];
    const groups = new Map<string, Song[]>();
    for (const s of byArtist) {
      if (album.songs.some((x) => x.id === s.id)) continue;
      const key = isAlbum(s.albumTitle) ? `a:${s.albumTitle!.toLowerCase()}` : `s:${s.id}`;
      groups.set(key, [...(groups.get(key) || []), s]);
    }
    return [...groups.values()].sort((a, b) => (b[0].releaseDate || '').localeCompare(a[0].releaseDate || '')).slice(0, 12);
  }, [album, byArtist]);

  if (missing)
    return (
      <div className="text-center py-20 space-y-4">
        <p className="text-2xl font-bold text-white">{tr("This album isn't available")}</p>
        <p className="text-[#bac9cd]">{tr('It may have been removed, or the link is wrong.')}</p>
        <button type="button" onClick={() => onNavigate('home')} className="px-5 py-2.5 rounded-full bg-[#00ddfa] text-[#001f25] font-bold cursor-pointer">
          {tr('Explore Zema')}
        </button>
      </div>
    );
  if (!album) return <p className="text-[#859397] py-20 text-center">{tr('Loading…')}</p>;

  const year = album.releaseDate?.slice(0, 4);
  const share = async () => {
    const r = await shareLink({ title: `${album.title} — ${album.artistName}`, url: albumPath(album.id) });
    setNotice(r === 'copied' ? tr('Link copied') : r === 'failed' ? tr("Couldn't copy the link") : null);
    if (r === 'copied') setTimeout(() => setNotice(null), 2500);
  };
  const released = album.releaseDate ? new Date(album.releaseDate) : null;
  // Rights shown for the album come from its songs (first song that has each detail).
  const rights = {
    copyrightOwner: album.songs.find((s) => s.copyrightOwner)?.copyrightOwner,
    copyrightYear: album.songs.find((s) => s.copyrightYear)?.copyrightYear,
    recordLabel: album.songs.find((s) => s.recordLabel)?.recordLabel,
  };
  // Everyone credited on any song, one entry per person with all their roles.
  const creditMap = new Map<string, { name: string; roles: string[] }>();
  for (const s of album.songs)
    for (const c of s.credits || []) {
      const k = c.name.toLowerCase();
      const e = creditMap.get(k) || { name: c.name, roles: [] };
      if (!e.roles.includes(c.role)) e.roles.push(c.role);
      creditMap.set(k, e);
    }
  const credits = [...creditMap.values()];
  const playGroup = (list: Song[]) => (currentSong && list.some((s) => s.id === currentSong.id) ? togglePlay() : playSong(list[0], list));

  return (
    <TrackListPage
      bleed={bleed}
      kind={tr('Album')}
      title={album.title}
      heroImage={artist?.imageUrl || album.coverUrl}
      cover={<img src={album.coverUrl} alt="" className="w-full h-full object-cover" />}
      gradient="from-[#0c3b43]"
      meta={
        <span className="flex items-center gap-x-2 gap-y-1 flex-wrap">
          {artist?.imageUrl && <img src={artist.imageUrl} alt="" className="w-6 h-6 rounded-full object-cover ring-1 ring-white/30" />}
          <button type="button" onClick={() => onNavigate(artistPath(album.artistId))} className="font-bold text-white hover:underline cursor-pointer">
            {album.artistName}
          </button>
          {year && <span>• {year}</span>}
          <span>
            • {tr(album.songs.length === 1 ? '1 song' : '{n} songs', { n: album.songs.length })}, <span className="text-white/70">{totalLength(album.songs)}</span>
          </span>
        </span>
      }
      songs={album.songs}
      columns="album"
      sortOptions={['custom', 'title', 'duration']}
      sortKey="album"
      actions={
        <>
          <button type="button" onClick={share} title={tr('Share')} aria-label={tr('Share album')} className="text-[#bac9cd] hover:text-white hover:scale-105 transition cursor-pointer">
            <Share2 className="w-6 h-6" />
          </button>
          {notice && (
            <span role="status" className="text-xs text-[#00ddfa]">
              {notice}
            </span>
          )}
        </>
      }
      empty={<p className="text-sm text-[#859397]">{tr('No songs yet.')}</p>}
      footer={
        <div className="px-4 md:px-8 pt-6 space-y-10">
          {released && !isNaN(released.getTime()) && (
            <div className="text-sm text-[#859397]">
              <p>{released.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</p>
              {/* © and ℗ lines from what the artist entered; without details, the artist and release year. */}
              <p className="text-xs mt-1">
                © {rights.copyrightYear || year} {rights.copyrightOwner || album.artistName}
              </p>
              {rights.recordLabel && (
                <p className="text-xs">
                  ℗ {year} {rights.recordLabel}
                </p>
              )}
            </div>
          )}
          {credits.length > 0 && (
            <section aria-label={tr('Credits')}>
              <h2 className="text-xl font-bold text-white mb-3">{tr('Credits')}</h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-3">
                {credits.map((c) => (
                  <li key={c.name} className="min-w-0">
                    <p className="text-white font-medium truncate">{c.name}</p>
                    <p className="text-sm text-[#859397] truncate">{c.roles.map((r) => tr(r)).join(', ')}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {more.length > 0 && (
            <Shelf title={tr('More by {name}', { name: album.artistName })} onShowAll={() => onNavigate(artistPath(album.artistId))}>
              {more.map((list) => {
                const first = list[0];
                const isAlb = isAlbum(first.albumTitle);
                return (
                  <MediaCard
                    key={first.id}
                    image={<img src={first.coverUrl} alt="" loading="lazy" className="w-full h-full object-cover" />}
                    title={isAlb ? first.albumTitle! : first.title}
                    subtitle={`${first.releaseDate?.slice(0, 4) || ''}${first.releaseDate ? ' · ' : ''}${isAlb ? tr('Album') : tr('Single')}`}
                    onOpen={() => (isAlb ? onNavigate(albumPath(first.id)) : playGroup(list))}
                    onPlay={() => playGroup(list)}
                    playing={Boolean(isPlaying && currentSong && list.some((s) => s.id === currentSong.id))}
                  />
                );
              })}
            </Shelf>
          )}
        </div>
      }
    />
  );
};
