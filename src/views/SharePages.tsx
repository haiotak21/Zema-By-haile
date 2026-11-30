// Public, shareable pages: /song/<id> and /artist/<id>. They work for people who aren't signed in
// (most people opening a shared link), and the server adds link-preview tags for chat apps.
import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { routeParam, songPath, artistPath } from '../lib/useUrlTab';
import { shareLink } from '../lib/share';
import type { Song, Artist } from '../types';

const fmtDuration = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

const Shell: React.FC<{ onNavigate: (to: string) => void; children: React.ReactNode }> = ({ onNavigate, children }) => {
  const { user } = useAuth();
  const signedIn = Boolean(user && user.role !== 'guest');
  return (
    <div className="min-h-screen bg-[#131315] text-[#e5e1e4] font-sans pb-28">
      <header className="border-b border-white/10">
        <div className="max-w-4xl mx-auto px-5 h-16 flex items-center justify-between">
          <button type="button" onClick={() => onNavigate(signedIn ? 'home' : 'landing')} className="text-xl font-extrabold text-[#00ddfa] cursor-pointer">
            Zema · ዜማ
          </button>
          {!signedIn && (
            <button type="button" onClick={() => onNavigate('landing')} className="px-4 py-2 rounded-full bg-[#00ddfa] text-[#001f25] text-sm font-bold cursor-pointer">
              Join Zema free
            </button>
          )}
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-5 py-8">{children}</main>
    </div>
  );
};

const ShareButton: React.FC<{ title: string; text: string; url: string }> = ({ title, text, url }) => {
  const [msg, setMsg] = useState<string | null>(null);
  const onClick = async () => {
    const r = await shareLink({ title, text, url });
    setMsg(r === 'copied' ? 'Link copied — paste it in Telegram or WhatsApp' : r === 'failed' ? "Couldn't share. Copy the address from your browser." : null);
    if (r === 'copied') setTimeout(() => setMsg(null), 3000);
  };
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" onClick={onClick} className="flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#3b494c] text-sm font-bold hover:bg-[#201f22] cursor-pointer">
        <span className="material-symbols-outlined text-[18px]" aria-hidden>share</span>
        Share
      </button>
      {msg && <span role="status" className="text-xs text-[#00ddfa]">{msg}</span>}
    </span>
  );
};

const NotFound: React.FC<{ what: string; onNavigate: (to: string) => void }> = ({ what, onNavigate }) => (
  <div className="text-center py-20 space-y-4">
    <p className="text-2xl font-bold text-white">This {what} isn't available</p>
    <p className="text-[#bac9cd]">It may have been removed, or the link is wrong.</p>
    <button type="button" onClick={() => onNavigate('home')} className="px-5 py-2.5 rounded-full bg-[#00ddfa] text-[#001f25] font-bold cursor-pointer">
      Explore Zema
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
      {state === 'loading' && <p className="text-[#859397] py-20 text-center">Loading…</p>}
      {state === 'missing' && <NotFound what="song" onNavigate={onNavigate} />}
      {state === 'ok' && song && (
        <div className="flex flex-col md:flex-row gap-8 items-center md:items-end">
          <img src={song.coverUrl} alt="" className="w-64 h-64 md:w-72 md:h-72 rounded-2xl object-cover shadow-2xl bg-[#201f22]" />
          <div className="flex-1 text-center md:text-left space-y-3">
            <p className="font-mono text-xs uppercase tracking-widest text-[#00ddfa]">Song</p>
            <h1 className="text-3xl md:text-5xl font-extrabold text-white leading-tight">{song.title}</h1>
            {song.amharicTitle && !song.title.includes(song.amharicTitle) && <p className="text-xl text-[#bac9cd]">{song.amharicTitle}</p>}
            <p className="text-[#bac9cd]">
              <button type="button" onClick={() => onNavigate(artistPath(song.artistId))} className="font-bold text-white hover:underline cursor-pointer">
                {song.artistName}
              </button>
              {' · '}
              {song.albumTitle} · {song.genre} · {fmtDuration(song.duration)}
            </p>
            <div className="flex flex-wrap gap-3 justify-center md:justify-start pt-2">
              <button
                type="button"
                onClick={() => (thisPlaying ? togglePlay() : playSong(song, [song]))}
                className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#00ddfa] text-[#001f25] font-bold cursor-pointer"
              >
                <span className="material-symbols-outlined" aria-hidden>{thisPlaying && isPlaying ? 'pause' : 'play_arrow'}</span>
                {thisPlaying && isPlaying ? 'Pause' : 'Play'}
              </button>
              <ShareButton title={`${song.title} — ${song.artistName}`} text={`Listen to "${song.title}" by ${song.artistName} on Zema`} url={songPath(song.id)} />
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
};

export const ArtistPage: React.FC<{ onNavigate: (to: string) => void }> = ({ onNavigate }) => {
  const id = routeParam();
  const { user } = useAuth();
  const signedIn = Boolean(user && user.role !== 'guest');
  const { playSong } = usePlayer();
  const [artist, setArtist] = useState<Artist | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [state, setState] = useState<'loading' | 'ok' | 'missing'>('loading');
  const [following, setFollowing] = useState<boolean | null>(null);
  const [followBusy, setFollowBusy] = useState(false);

  useEffect(() => {
    if (!id) return setState('missing');
    setState('loading');
    Promise.all([api.get<Artist>(`/api/artists/${encodeURIComponent(id)}`), api.get<Song[]>(`/api/songs?artistId=${encodeURIComponent(id)}`)])
      .then(([a, s]) => {
        setArtist(a);
        setSongs(Array.isArray(s) ? s : []);
        setState('ok');
        document.title = `${a.stageName} · Zema`;
      })
      .catch(() => setState('missing'));
  }, [id]);

  useEffect(() => {
    if (!signedIn || !id) return setFollowing(null);
    api
      .get<string[]>('/api/user/follows')
      .then((ids) => setFollowing(ids.includes(id)))
      .catch(() => setFollowing(null));
  }, [signedIn, id]);

  const toggleFollow = async () => {
    if (!artist) return;
    if (!signedIn) return onNavigate('landing');
    setFollowBusy(true);
    try {
      const r = await api.post<{ following: boolean }>(`/api/artists/${artist.id}/follow`);
      setFollowing(r.following);
      setArtist({ ...artist, followers: artist.followers + (r.following ? 1 : -1) });
    } finally {
      setFollowBusy(false);
    }
  };

  const links = artist?.socialLinks ? (Object.entries(artist.socialLinks).filter(([, v]) => v) as [string, string][]) : [];
  const href = (k: string, v: string) =>
    /^https?:\/\//i.test(v)
      ? v
      : k === 'instagram'
        ? `https://instagram.com/${v.replace(/^@/, '')}`
        : k === 'tiktok'
          ? `https://tiktok.com/@${v.replace(/^@/, '')}`
          : k === 'youtube'
            ? `https://youtube.com/${v.startsWith('@') ? v : `@${v}`}`
            : `https://facebook.com/${v}`;

  return (
    <Shell onNavigate={onNavigate}>
      {state === 'loading' && <p className="text-[#859397] py-20 text-center">Loading…</p>}
      {state === 'missing' && <NotFound what="artist" onNavigate={onNavigate} />}
      {state === 'ok' && artist && (
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row gap-6 items-center md:items-end">
            <img src={artist.imageUrl} alt="" className="w-44 h-44 rounded-full object-cover shadow-2xl bg-[#201f22]" />
            <div className="flex-1 text-center md:text-left space-y-2">
              <p className="font-mono text-xs uppercase tracking-widest text-[#00ddfa] flex items-center gap-1 justify-center md:justify-start">
                {artist.verified && <span className="material-symbols-outlined text-[16px]" aria-hidden>verified</span>}
                {artist.verified ? 'Verified artist' : 'Artist'}
              </p>
              <h1 className="text-3xl md:text-5xl font-extrabold text-white">{artist.stageName}</h1>
              <p className="text-sm text-[#bac9cd]">
                {artist.followers.toLocaleString()} followers · {artist.genre}
              </p>
              <div className="flex flex-wrap gap-3 justify-center md:justify-start pt-2">
                {songs.length > 0 && (
                  <button type="button" onClick={() => playSong(songs[0], songs)} className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#00ddfa] text-[#001f25] font-bold cursor-pointer">
                    <span className="material-symbols-outlined" aria-hidden>play_arrow</span>
                    Play
                  </button>
                )}
                <button
                  type="button"
                  onClick={toggleFollow}
                  disabled={followBusy}
                  className={`px-5 py-2.5 rounded-full text-sm font-bold border cursor-pointer disabled:opacity-50 ${following ? 'border-[#00ddfa] text-[#00ddfa]' : 'border-[#3b494c] text-white hover:bg-[#201f22]'}`}
                >
                  {following ? 'Following' : 'Follow'}
                </button>
                <ShareButton title={`${artist.stageName} on Zema`} text={`Listen to ${artist.stageName} on Zema`} url={artistPath(artist.id)} />
              </div>
            </div>
          </div>

          {artist.bio && <p className="text-[#d4d0d3] whitespace-pre-wrap max-w-2xl">{artist.bio}</p>}
          {links.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {links.map(([k, v]) => (
                <a key={k} href={href(k, v)} target="_blank" rel="noopener noreferrer nofollow" className="px-3 py-1.5 rounded-full bg-[#201f22] text-xs text-[#bac9cd] hover:text-white capitalize">
                  {k}
                </a>
              ))}
            </div>
          )}

          <section>
            <h2 className="text-lg font-bold text-white mb-3">Songs</h2>
            {songs.length === 0 ? (
              <p className="text-sm text-[#859397]">No songs yet.</p>
            ) : (
              <ul className="divide-y divide-white/5">
                {songs.map((s, i) => (
                  <li key={s.id} className="flex items-center gap-3 py-2.5">
                    <span className="w-6 text-right text-sm text-[#859397] tabular-nums">{i + 1}</span>
                    <img src={s.coverUrl} alt="" className="w-11 h-11 rounded-md object-cover" />
                    <button type="button" onClick={() => onNavigate(songPath(s.id))} className="flex-1 min-w-0 text-left cursor-pointer">
                      <p className="text-white font-semibold truncate hover:underline">{s.title}</p>
                      <p className="text-xs text-[#859397] truncate">{s.amharicTitle || s.albumTitle}</p>
                    </button>
                    <span className="text-xs text-[#859397] tabular-nums">{fmtDuration(s.duration)}</span>
                    <button type="button" onClick={() => playSong(s, songs)} aria-label={`Play ${s.title}`} className="w-9 h-9 rounded-full bg-[#201f22] hover:bg-[#00ddfa] hover:text-[#001f25] flex items-center justify-center cursor-pointer">
                      <span className="material-symbols-outlined text-[20px]" aria-hidden>play_arrow</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </Shell>
  );
};
