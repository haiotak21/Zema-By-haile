// Public, shareable pages: /song/<id>, /artist/<id>, /album/<id>, playlists and collections. They work for people who aren't signed in
// (most people opening a shared link), and the server adds link-preview tags for chat apps.
import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { routeParam, songPath, artistPath, albumPath, playlistPath, collectionPath, isAlbum } from '../lib/useUrlTab';
import { SongRows, fmtDuration } from '../components/SongRows';
import { COLLECTIONS } from '../lib/collections';
import { useLanguage } from '../context/LanguageContext';
import { tr } from '../utils/tr';
import { shareLink } from '../lib/share';
import { PlaylistDetailPage } from './PlaylistDetailPage';
import { ArtistDetailPage } from './ArtistDetailPage';
import { AlbumDetailPage } from './AlbumDetailPage';
import type { Song, Artist } from '../types';

/** `wide`: room for the big artist and album pages. */
export const Shell: React.FC<{ onNavigate: (to: string) => void; children: React.ReactNode; wide?: boolean }> = ({ onNavigate, children, wide }) => {
  const { user } = useAuth();
  const signedIn = Boolean(user && user.role !== 'guest');
  return (
    <div className="min-h-screen bg-[#131315] text-[#e5e1e4] font-sans pb-44 md:pb-28">
      <header className="border-b border-white/10">
        <div className="max-w-4xl mx-auto px-5 h-16 flex items-center justify-between">
          <button type="button" onClick={() => onNavigate(signedIn ? 'home' : 'landing')} className="text-xl font-extrabold text-[#00ddfa] cursor-pointer">
            Zema · ዜማ
          </button>
          {!signedIn && (
            <button type="button" onClick={() => onNavigate('landing')} className="px-4 py-2 rounded-full bg-[#00ddfa] text-[#001f25] text-sm font-bold cursor-pointer">
              {tr('Join Zema free')}
            </button>
          )}
        </div>
      </header>
      <main className={`${wide ? 'max-w-6xl' : 'max-w-4xl'} mx-auto px-5 py-8`}>{children}</main>
    </div>
  );
};

const ShareButton: React.FC<{ title: string; text: string; url: string }> = ({ title, text, url }) => {
  const [msg, setMsg] = useState<string | null>(null);
  const onClick = async () => {
    const r = await shareLink({ title, text, url });
    setMsg(r === 'copied' ? tr('Link copied — paste it in Telegram or WhatsApp') : r === 'failed' ? tr("Couldn't share. Copy the address from your browser.") : null);
    if (r === 'copied') setTimeout(() => setMsg(null), 3000);
  };
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" onClick={onClick} className="flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#3b494c] text-sm font-bold hover:bg-[#201f22] cursor-pointer">
        <span className="material-symbols-outlined text-[18px]" aria-hidden>share</span>
        {tr('Share')}
      </button>
      {msg && <span role="status" className="text-xs text-[#00ddfa]">{msg}</span>}
    </span>
  );
};

const NotFound: React.FC<{ what: string; onNavigate: (to: string) => void }> = ({ what, onNavigate }) => (
  <div className="text-center py-20 space-y-4">
    <p className="text-2xl font-bold text-white">This {what} isn't available</p>
    <p className="text-[#bac9cd]">{tr('It may have been removed, or the link is wrong.')}</p>
    <button type="button" onClick={() => onNavigate('home')} className="px-5 py-2.5 rounded-full bg-[#00ddfa] text-[#001f25] font-bold cursor-pointer">
      {tr('Explore Zema')}
    </button>
  </div>
);

export const SongPage: React.FC<{ onNavigate: (to: string) => void }> = ({ onNavigate }) => {
  const id = routeParam();
  const { playSong, currentSong, isPlaying, togglePlay } = usePlayer();
  const [song, setSong] = useState<Song | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'missing'>('loading');

  useEffect(() => {
    if (!id) return setState('missing');
    setState('loading');
    api
      .get<Song>(`/api/songs/${encodeURIComponent(id)}`)
      .then((s) => {
        setSong(s);
        setState('ok');
        document.title = `${s.title} — ${s.artistName} · Zema`;
      })
      .catch(() => setState('missing'));
  }, [id]);

  const thisPlaying = song && currentSong?.id === song.id;

  return (
    <Shell onNavigate={onNavigate}>
      {state === 'loading' && <p className="text-[#859397] py-20 text-center">{tr('Loading…')}</p>}
      {state === 'missing' && <NotFound what="song" onNavigate={onNavigate} />}
      {state === 'ok' && song && (
        <div className="flex flex-col md:flex-row gap-8 items-center md:items-end">
          <img src={song.coverUrl} alt="" className="w-64 h-64 md:w-72 md:h-72 rounded-2xl object-cover shadow-2xl bg-[#201f22]" />
          <div className="flex-1 text-center md:text-left space-y-3">
            <p className="font-mono text-xs uppercase tracking-widest text-[#00ddfa]">{tr('Song')}</p>
            <h1 className="text-3xl md:text-5xl font-extrabold text-white leading-tight">{song.title}</h1>
            {song.amharicTitle && !song.title.includes(song.amharicTitle) && <p className="text-xl text-[#bac9cd]">{song.amharicTitle}</p>}
            <p className="text-[#bac9cd]">
              <button type="button" onClick={() => onNavigate(artistPath(song.artistId))} className="font-bold text-white hover:underline cursor-pointer">
                {song.artistName}
              </button>
              {' · '}
              {isAlbum(song.albumTitle) && (
                <>
                  <button type="button" onClick={() => onNavigate(albumPath(song.id))} className="hover:underline cursor-pointer">{song.albumTitle}</button>
                  {' · '}
                </>
              )}
              {song.genre} · {fmtDuration(song.duration)}
            </p>
            <div className="flex flex-wrap gap-3 justify-center md:justify-start pt-2">
              <button
                type="button"
                onClick={() => (thisPlaying ? togglePlay() : playSong(song, [song]))}
                className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#00ddfa] text-[#001f25] font-bold cursor-pointer"
              >
                <span className="material-symbols-outlined" aria-hidden>{thisPlaying && isPlaying ? 'pause' : 'play_arrow'}</span>
                {thisPlaying && isPlaying ? tr('Pause') : tr('Play')}
              </button>
              <ShareButton title={`${song.title} — ${song.artistName}`} text={`Listen to "${song.title}" by ${song.artistName} on Zema`} url={songPath(song.id)} />
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
};

export const ArtistPage: React.FC<{ onNavigate: (to: string) => void }> = ({ onNavigate }) => (
  <Shell onNavigate={onNavigate} wide>
    <ArtistDetailPage onNavigate={onNavigate} bleed={false} />
  </Shell>
);

/** The shared layout of an album, a public playlist and a collection: cover, title, play, share, songs. */
const ListPage: React.FC<{
  onNavigate: (to: string) => void;
  what: string;
  load: (id: string) => Promise<{ title: string; kind: string; coverUrl?: string; about?: React.ReactNode; shareText: string; url: string; songs: Song[]; canShare?: boolean }>;
}> = ({ onNavigate, what, load }) => {
  const id = routeParam();
  const { language } = useLanguage();
  const { playSong } = usePlayer();
  const [data, setData] = useState<Awaited<ReturnType<typeof load>> | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setMissing(false);
    if (!id) return setMissing(true);
    load(id)
      .then((d) => {
        if (cancelled) return;
        setData(d);
        document.title = `${d.title} · Zema`;
      })
      .catch(() => !cancelled && setMissing(true));
    return () => {
      cancelled = true;
    };
  }, [id, language]);

  const total = data?.songs.reduce((a, s) => a + s.duration, 0) ?? 0;
  return (
    <Shell onNavigate={onNavigate}>
      {missing && <NotFound what={what} onNavigate={onNavigate} />}
      {!missing && !data && <p className="text-[#859397] py-20 text-center">{tr('Loading…')}</p>}
      {data && (
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row gap-6 items-center md:items-end">
            {(data.coverUrl || data.songs[0]) && <img src={data.coverUrl || data.songs[0].coverUrl} alt="" className="w-52 h-52 rounded-2xl object-cover shadow-2xl bg-[#201f22]" />}
            <div className="flex-1 text-center md:text-left space-y-2 min-w-0">
              <p className="text-sm text-[#00ddfa]">{data.kind}</p>
              <h1 className="text-3xl md:text-5xl font-extrabold text-white break-words">{data.title}</h1>
              {data.about && <div className="text-[#bac9cd]">{data.about}</div>}
              <p className="text-sm text-[#859397]">
                {tr(data.songs.length === 1 ? '1 song' : '{n} songs', { n: data.songs.length })} · {tr('{n} min', { n: Math.round(total / 60) })}
              </p>
              <div className="flex flex-wrap gap-3 justify-center md:justify-start pt-2">
                {data.songs.length > 0 && (
                  <button type="button" onClick={() => playSong(data.songs[0], data.songs)} className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#00ddfa] text-[#001f25] font-bold cursor-pointer">
                    <span className="material-symbols-outlined" aria-hidden>play_arrow</span>
                    {tr('Play')}
                  </button>
                )}
                {data.canShare !== false && <ShareButton title={data.title} text={data.shareText} url={data.url} />}
              </div>
            </div>
          </div>
          {data.songs.length === 0 ? <p className="text-sm text-[#859397]">{tr('No songs yet.')}</p> : <SongRows songs={data.songs} numbered />}
        </div>
      )}
    </Shell>
  );
};

export const AlbumPage: React.FC<{ onNavigate: (to: string) => void }> = ({ onNavigate }) => (
  <Shell onNavigate={onNavigate} wide>
    <AlbumDetailPage onNavigate={onNavigate} bleed={false} />
  </Shell>
);

export const PlaylistPage: React.FC<{ onNavigate: (to: string) => void }> = ({ onNavigate }) => (
  <Shell onNavigate={onNavigate}>
    <PlaylistDetailPage bleed={false} />
  </Shell>
);

export const CollectionPage: React.FC<{ onNavigate: (to: string) => void }> = ({ onNavigate }) => {
  const { language } = useLanguage();
  return (
    <ListPage
      what="collection"
      onNavigate={onNavigate}
      load={async (slug) => {
        const r = await api.get<{ songs: Song[] }>(`/api/collections/${encodeURIComponent(slug)}`);
        const c = COLLECTIONS.find((x) => x.slug === slug)!;
        return {
          title: language === 'am' ? c.amharic : c.name,
          kind: language === 'am' ? c.name : c.amharic,
          songs: r.songs,
          shareText: `${c.name} (${c.amharic}) songs on Zema`,
          url: collectionPath(slug),
        };
      }}
    />
  );
};
