// Public, shareable pages: /song/<id> and /artist/<id>. They work for people who aren't signed in
// (most people opening a shared link), and the server adds link-preview tags for chat apps.
import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { routeParam, songPath, artistPath, albumPath, playlistPath, collectionPath, isAlbum } from '../lib/useUrlTab';
import { SongRows, fmtDuration } from '../components/SongRows';
import { TipDialog, type TipInfo } from '../components/TipDialog';
import { COLLECTIONS } from '../lib/collections';
import { useLanguage } from '../context/LanguageContext';
import { tr } from '../utils/tr';
import { shareLink } from '../lib/share';
import type { Song, Artist } from '../types';

export const Shell: React.FC<{ onNavigate: (to: string) => void; children: React.ReactNode }> = ({ onNavigate, children }) => {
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
      <main className="max-w-4xl mx-auto px-5 py-8">{children}</main>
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
  const [tipInfo, setTipInfo] = useState<TipInfo | null>(null);
  const [tipOpen, setTipOpen] = useState(false);
  const [tipNotice, setTipNotice] = useState<string | null>(null);

  useEffect(() => {
    setTipInfo(null);
    if (id) api.get<TipInfo>(`/api/artists/${encodeURIComponent(id)}/tip-info`).then(setTipInfo).catch(() => {});
  }, [id]);

  // Back from Chapa (?tip=<txRef>): the server checks with Chapa whether it was really paid.
  useEffect(() => {
    const txRef = new URLSearchParams(window.location.search).get('tip');
    if (!txRef) return;
    window.history.replaceState(null, '', window.location.pathname);
    api
      .post<{ status: string; amount: number; artistName: string }>(`/api/tips/verify/${encodeURIComponent(txRef)}`)
      .then((r) =>
        setTipNotice(
          r.status === 'success'
            ? tr('Thank you! Your {n} ETB tip for {name} was confirmed.', { n: r.amount, name: r.artistName })
            : r.status === 'failed'
              ? tr('Your tip could not be confirmed. If money left your account, please contact support.')
              : tr("Chapa hasn't confirmed your tip yet. If you paid, it will be counted within a few minutes.")
        )
      )
      .catch((e) => setTipNotice(e instanceof Error ? e.message : String(e)));
  }, []);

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

  // Albums, newest first (a song of the album identifies it).
  const albums = [...songs.reduce((m, s) => (isAlbum(s.albumTitle) ? m.set(s.albumTitle!.toLowerCase(), [...(m.get(s.albumTitle!.toLowerCase()) || []), s]) : m), new Map<string, Song[]>()).values()].sort(
    (a, b) => (b[0].releaseDate || '').localeCompare(a[0].releaseDate || '')
  );
  const isMe = Boolean(signedIn && artist?.userId && artist.userId === user?.id);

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
      {state === 'loading' && <p className="text-[#859397] py-20 text-center">{tr('Loading…')}</p>}
      {state === 'missing' && <NotFound what="artist" onNavigate={onNavigate} />}
      {state === 'ok' && artist && (
        <div className="space-y-8">
          {tipNotice && <p role="status" className="rounded-xl px-4 py-3 text-sm border bg-[#00ddfa]/10 border-[#00ddfa]/40 text-[#c8f6ff]">{tipNotice}</p>}
          {tipOpen && tipInfo && <TipDialog artistId={artist.id} artistName={artist.stageName} info={tipInfo} onClose={() => setTipOpen(false)} />}
          <div className="flex flex-col md:flex-row gap-6 items-center md:items-end">
            <img src={artist.imageUrl} alt="" className="w-44 h-44 rounded-full object-cover shadow-2xl bg-[#201f22]" />
            <div className="flex-1 text-center md:text-left space-y-2">
              <p className="font-mono text-xs uppercase tracking-widest text-[#00ddfa] flex items-center gap-1 justify-center md:justify-start">
                {artist.verified && <span className="material-symbols-outlined text-[16px]" aria-hidden>verified</span>}
                {artist.verified ? tr('Verified artist') : tr('Artist')}
              </p>
              <h1 className="text-3xl md:text-5xl font-extrabold text-white">{artist.stageName}</h1>
              <p className="text-sm text-[#bac9cd]">
                {artist.followers.toLocaleString()} {artist.followers === 1 ? tr('follower') : tr('followers')} · {artist.genre}
              </p>
              <div className="flex flex-wrap gap-3 justify-center md:justify-start pt-2">
                {songs.length > 0 && (
                  <button type="button" onClick={() => playSong(songs[0], songs)} className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#00ddfa] text-[#001f25] font-bold cursor-pointer">
                    <span className="material-symbols-outlined" aria-hidden>play_arrow</span>
                    {tr('Play')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={toggleFollow}
                  disabled={followBusy}
                  className={`px-5 py-2.5 rounded-full text-sm font-bold border cursor-pointer disabled:opacity-50 ${following ? 'border-[#00ddfa] text-[#00ddfa]' : 'border-[#3b494c] text-white hover:bg-[#201f22]'}`}
                >
                  {following ? tr('Following') : tr('Follow')}
                </button>
                {tipInfo?.available && !isMe && (
                  <button type="button" onClick={() => (signedIn ? setTipOpen(true) : onNavigate('landing'))} className="px-5 py-2.5 rounded-full text-sm font-bold border border-amber-400/60 text-amber-300 hover:bg-amber-400/10 cursor-pointer">
                    {tr('Send a tip')}
                  </button>
                )}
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

          {albums.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-white mb-3">{tr('Albums')}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {albums.map((list) => (
                  <button key={list[0].id} type="button" onClick={() => onNavigate(albumPath(list[0].id))} className="text-left cursor-pointer group">
                    <img src={list[0].coverUrl} alt="" className="w-full aspect-square rounded-xl object-cover" />
                    <p className="mt-2 text-sm font-semibold text-white truncate group-hover:underline">{list[0].albumTitle}</p>
                    <p className="text-xs text-[#859397]">{tr(list.length === 1 ? '1 song' : '{n} songs', { n: list.length })}</p>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="text-lg font-bold text-white mb-3">{tr('Songs')}</h2>
            {songs.length === 0 ? <p className="text-sm text-[#859397]">{tr('No songs yet.')}</p> : <SongRows songs={songs} numbered />}
          </section>
        </div>
      )}
    </Shell>
  );
};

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
  <ListPage
    what="album"
    onNavigate={onNavigate}
    load={async (id) => {
      const a = await api.get<{ id: string; title: string; artistId: string; artistName: string; coverUrl: string; releaseDate: string; songs: Song[] }>(`/api/albums/${encodeURIComponent(id)}`);
      return {
        ...a,
        kind: tr('Album'),
        about: (
          <>
            <button type="button" onClick={() => onNavigate(artistPath(a.artistId))} className="font-bold text-white hover:underline cursor-pointer">{a.artistName}</button> · {a.releaseDate.slice(0, 4)}
          </>
        ),
        shareText: `Listen to the album "${a.title}" by ${a.artistName} on Zema`,
        url: albumPath(a.id),
      };
    }}
  />
);

export const PlaylistPage: React.FC<{ onNavigate: (to: string) => void }> = ({ onNavigate }) => (
  <ListPage
    what="playlist"
    onNavigate={onNavigate}
    load={async (id) => {
      const p = await api.get<{ id: string; title: string; description?: string; isPublic: boolean; songs: Song[] }>(`/api/playlists/${encodeURIComponent(id)}`);
      return { title: p.title, songs: p.songs, kind: tr(p.isPublic ? 'Playlist' : 'Private playlist'), about: p.description, shareText: `Listen to the playlist "${p.title}" on Zema`, url: playlistPath(p.id), canShare: p.isPublic };
    }}
  />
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
