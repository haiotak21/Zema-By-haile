// /podcasts (every show) and /podcast/<id> (one show and its episodes).
import React, { useEffect, useState } from 'react';
import { Play, Pause, Bell, BellOff, Share2, Podcast } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { usePlayer, episodePosition } from '../../context/PlayerContext';
import { routeParam, podcastPath, goTo } from '../../lib/useUrlTab';
import { episodeToSong, fmtDate, fmtLength, type PodcastShow, type PodcastEpisode } from '../../lib/content';
import { shareLink } from '../../lib/share';
import { tr } from '../../utils/tr';

export const PodcastCard: React.FC<{ show: PodcastShow }> = ({ show }) => (
  <button type="button" onClick={() => goTo(podcastPath(show.id))} className="text-left group cursor-pointer">
    <img src={show.coverUrl} alt="" loading="lazy" className="w-full aspect-square rounded-xl object-cover border border-white/10 group-hover:opacity-90 transition-opacity" />
    <span className="block mt-2 text-sm font-bold text-white truncate">{show.title}</span>
    <span className="block text-xs text-[#859397] truncate">{show.host}</span>
  </button>
);

export const PodcastsPage: React.FC<{ onNavigate?: (to: string) => void }> = () => {
  const [shows, setShows] = useState<PodcastShow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api.get<PodcastShow[]>('/api/podcasts').then(setShows).catch((e) => setError(e.message));
  }, []);
  return (
    <div className="space-y-6 pb-16">
      <div className="flex items-center gap-3">
        <Podcast className="w-7 h-7 text-[#FFD700]" />
        <h1 className="text-3xl font-extrabold text-white">{tr('Podcasts')}</h1>
      </div>
      {error && <p className="text-red-300">{error}</p>}
      {shows === null && !error && <p className="text-[#859397]">{tr('Loading…')}</p>}
      {shows?.length === 0 && (
        <p className="text-center text-[#bac9cd] py-20 border border-dashed border-white/10 rounded-2xl">{tr('No podcasts yet. New shows will appear here.')}</p>
      )}
      {!!shows?.length && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {shows.map((s) => (
            <PodcastCard key={s.id} show={s} />
          ))}
        </div>
      )}
    </div>
  );
};

export const PodcastShowPage: React.FC<{ onNavigate: (to: string) => void }> = ({ onNavigate }) => {
  const id = routeParam();
  const { user } = useAuth();
  const signedIn = Boolean(user && user.role !== 'guest');
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayer();
  const [data, setData] = useState<{ show: PodcastShow; episodes: PodcastEpisode[]; following: boolean } | null>(null);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    setData(null);
    setMissing(false);
    if (!id) return setMissing(true);
    api.get<typeof data>(`/api/podcasts/${encodeURIComponent(id)}`).then(setData).catch(() => setMissing(true));
  }, [id, user?.id]);

  if (missing)
    return (
      <div className="text-center py-20 space-y-4">
        <p className="text-2xl font-bold text-white">{tr("This podcast isn't available")}</p>
        <button type="button" onClick={() => onNavigate('podcasts')} className="px-5 py-2.5 rounded-full bg-[#00ddfa] text-[#001f25] font-bold cursor-pointer">
          {tr('All podcasts')}
        </button>
      </div>
    );
  if (!data) return <p className="text-[#859397] py-10">{tr('Loading…')}</p>;

  const { show, episodes } = data;
  const now = Date.now();
  // Oldest first in the queue, so "next" goes on to the following episode.
  const live = episodes.filter((e) => new Date(e.publishAt).getTime() <= now);
  const queue = [...live].reverse().map((e) => episodeToSong(e, show));
  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(null), 3000);
  };

  const toggleFollow = async () => {
    if (!signedIn) return flash(tr('Sign in to follow podcasts'));
    setBusy(true);
    try {
      const r = data.following
        ? await api.del<{ following: boolean; followers: number }>(`/api/podcasts/${show.id}/follow`)
        : await api.post<{ following: boolean; followers: number }>(`/api/podcasts/${show.id}/follow`);
      setData({ ...data, following: r.following, show: { ...show, followers: r.followers } });
      if (r.following) flash(tr("You'll be notified about new episodes"));
    } catch (e) {
      flash(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const playEpisode = (ep: PodcastEpisode) => {
    const song = episodeToSong(ep, show);
    if (currentSong?.id === song.id) return togglePlay();
    playSong(song, queue);
  };

  const share = async () => {
    const r = await shareLink({ title: show.title, text: `Listen to ${show.title} on Zema`, url: podcastPath(show.id) });
    if (r === 'copied') flash(tr('Link copied'));
  };

  return (
    <div className="space-y-8 pb-16">
      <header className="flex flex-col sm:flex-row gap-6 sm:items-end">
        <img src={show.coverUrl} alt="" className="w-44 h-44 sm:w-52 sm:h-52 rounded-2xl object-cover shadow-2xl border border-white/10 shrink-0" />
        <div className="min-w-0 space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-[#FFD700]">{tr('Podcast')}{show.category ? ` · ${show.category}` : ''}</p>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white">{show.title}</h1>
          <p className="text-[#bac9cd]">{show.host}</p>
          <p className="text-xs text-[#859397]">
            {tr(live.length === 1 ? '1 episode' : '{n} episodes', { n: live.length })} · {tr(show.followers === 1 ? '1 follower' : '{n} followers', { n: show.followers })}
          </p>
          <div className="flex items-center gap-3 pt-2 flex-wrap">
            {live[0] && (
              <button type="button" onClick={() => playEpisode(live[0])} className="px-6 py-2.5 rounded-full bg-[#FFD700] text-black font-bold flex items-center gap-2 cursor-pointer hover:brightness-105">
                <Play className="w-4 h-4 fill-black" /> {tr('Play latest')}
              </button>
            )}
            <button
              type="button"
              onClick={toggleFollow}
              disabled={busy}
              aria-pressed={data.following}
              className="px-5 py-2.5 rounded-full border border-white/20 text-white font-bold flex items-center gap-2 cursor-pointer hover:bg-white/10 disabled:opacity-60"
            >
              {data.following ? <BellOff className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
              {tr(data.following ? 'Following' : 'Follow')}
            </button>
            <button type="button" onClick={share} aria-label={tr('Share')} className="p-2.5 rounded-full border border-white/20 text-white cursor-pointer hover:bg-white/10">
              <Share2 className="w-4 h-4" />
            </button>
          </div>
          {msg && <p role="status" className="text-sm text-[#00ddfa]">{msg}</p>}
        </div>
      </header>

      {show.description && <p className="text-[#bac9cd] whitespace-pre-wrap max-w-3xl leading-relaxed">{show.description}</p>}

      <section className="space-y-2">
        <h2 className="text-xl font-bold text-white">{tr('Episodes')}</h2>
        {episodes.length === 0 && <p className="text-[#859397]">{tr('No episodes yet.')}</p>}
        <ul className="divide-y divide-white/5">
          {episodes.map((ep) => {
            const scheduled = new Date(ep.publishAt).getTime() > now; // only staff see these
            const playingThis = currentSong?.id === `ep-${ep.id}`;
            const pos = episodePosition(ep.id);
            const left = ep.duration && pos ? Math.max(0, ep.duration - pos) : 0;
            return (
              <li key={ep.id} className="py-4 flex gap-4 items-start">
                <button
                  type="button"
                  disabled={scheduled}
                  onClick={() => playEpisode(ep)}
                  aria-label={tr(playingThis && isPlaying ? 'Pause' : 'Play')}
                  className="w-11 h-11 rounded-full bg-[#00ddfa] text-black flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {playingThis && isPlaying ? <Pause className="w-5 h-5 fill-black" /> : <Play className="w-5 h-5 fill-black ml-0.5" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-[#859397]">
                    {fmtDate(ep.publishAt)}
                    {ep.episodeNumber !== null && ` · ${tr('Episode')} ${ep.episodeNumber}`}
                    {ep.duration > 0 && ` · ${fmtLength(ep.duration)}`}
                    {scheduled && <span className="ml-2 text-amber-300 font-bold">{tr('Scheduled')}</span>}
                  </p>
                  <h3 className={`font-bold ${playingThis ? 'text-[#00ddfa]' : 'text-white'}`}>{ep.title}</h3>
                  {left > 0 && <p className="text-xs text-[#FFD700]">{tr('{t} left', { t: fmtLength(left) })}</p>}
                  {ep.description && (
                    <p className={`text-sm text-[#bac9cd] mt-1 whitespace-pre-wrap ${expanded === ep.id ? '' : 'line-clamp-2'}`}>
                      {ep.description}
                    </p>
                  )}
                  {ep.description.length > 140 && (
                    <button type="button" onClick={() => setExpanded(expanded === ep.id ? null : ep.id)} className="text-xs text-[#00daf6] font-bold mt-1 cursor-pointer">
                      {tr(expanded === ep.id ? 'Show less' : 'Show more')}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
};
