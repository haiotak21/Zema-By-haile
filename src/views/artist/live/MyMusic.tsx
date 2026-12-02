// Artist Studio → My Music on real data: overview, songs (with moderation status and actions), albums
// (grouped from the songs), lyrics status, and working "edit details" and "lyrics" editors.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../../../lib/api';
import { useApi } from '../../admin/live/ui';
import { parseLRC } from '../../../utils/lrcParser';
import { shareLink } from '../../../lib/share';
import { songPath } from '../../../lib/useUrlTab';
import { OccasionPicker } from '../../../components/OccasionPicker';

export type MusicTab = 'main' | 'songs' | 'albums' | 'lyrics';

interface StudioSong {
  id: string;
  title: string;
  amharicTitle: string | null;
  albumTitle: string;
  genre: string;
  scaleType: string | null;
  occasions: string[];
  duration: number;
  coverUrl: string;
  plays: number;
  likes: number;
  status: 'approved' | 'pending' | 'rejected' | 'withdrawn';
  rejectionReason: string | null;
  canResubmit: boolean;
  uploadedAt: string;
  releaseDate: string;
  lyrics: { status: 'approved' | 'pending' | 'rejected'; rejectionReason: string | null; synced: boolean } | null;
}
interface Catalog {
  artist: { id: string; stageName: string } | null;
  songs: StudioSong[];
}

const fmt = (n: number) => n.toLocaleString();
const dur = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const field = 'w-full bg-[#131315] border border-[#3b494c] rounded-lg py-2.5 px-3 text-sm text-white focus:border-[#00daf6] outline-none';
const label = 'block font-mono text-[11px] text-[#bac9cd] uppercase tracking-wider mb-1';

const STATUS: Record<StudioSong['status'], [string, string]> = {
  approved: ['Live', 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'],
  pending: ['In review', 'bg-amber-500/15 text-amber-300 border-amber-500/30'],
  rejected: ['Rejected', 'bg-red-500/15 text-red-300 border-red-500/30'],
  withdrawn: ['Taken down', 'bg-[#2a2a2c] text-[#bac9cd] border-[#3b494c]'],
};
const LYRIC_STATUS: Record<string, [string, string]> = {
  approved: ['Live', 'text-emerald-300'],
  pending: ['In review', 'text-amber-300'],
  rejected: ['Rejected', 'text-red-300'],
};

const Chip: React.FC<{ status: StudioSong['status'] }> = ({ status }) => (
  <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${STATUS[status][1]}`}>{STATUS[status][0]}</span>
);

const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }> = ({ title, onClose, children, wide }) => {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[120] bg-black/70 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} bg-[#1c1b1d] border border-[#3b494c] rounded-2xl p-6 space-y-4 max-h-[calc(100dvh-2rem)] overflow-y-auto text-[#e5e1e4]`}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-[#bac9cd] hover:text-white cursor-pointer">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- edit details

const EditSongDialog: React.FC<{ song: StudioSong; onClose: () => void; onSaved: (s: StudioSong) => void }> = ({ song, onClose, onSaved }) => {
  const [f, setF] = useState({ title: song.title, amharicTitle: song.amharicTitle || '', albumTitle: song.albumTitle, genre: song.genre, scaleType: song.scaleType || 'modern', occasions: song.occasions || [] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cover, setCover] = useState(song.coverUrl);
  const fileRef = useRef<HTMLInputElement>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api.patch<{ song: StudioSong }>(`/api/artist/songs/${song.id}`, f);
      onSaved(r.song);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const uploadCover = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('cover', file, file.name);
      const res = await fetch(`/api/artist/songs/${song.id}/cover`, { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`);
      setCover(data.song.coverUrl);
      onSaved(data.song);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const set = (k: 'title' | 'amharicTitle' | 'albumTitle' | 'genre') => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal title="Edit song details" onClose={onClose}>
      <form onSubmit={save} className="space-y-3">
        <div className="flex items-center gap-4">
          <img src={cover} alt="" className="w-20 h-20 rounded-lg object-cover bg-[#201f22]" />
          <div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => uploadCover(e.target.files?.[0])} />
            <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className="px-4 py-1.5 rounded-full text-xs font-bold border border-[#859397] hover:bg-[#2a2a2c] cursor-pointer disabled:opacity-50">
              Change cover
            </button>
            <p className="text-[11px] text-[#859397] mt-1">Saved right away. Square images look best.</p>
          </div>
        </div>
        <div>
          <label className={label} htmlFor="es-title">Title</label>
          <input id="es-title" className={field} value={f.title} onChange={set('title')} />
        </div>
        <div>
          <label className={label} htmlFor="es-am">Amharic title (optional)</label>
          <input id="es-am" className={field} value={f.amharicTitle} onChange={set('amharicTitle')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label} htmlFor="es-album">Album</label>
            <input id="es-album" className={field} value={f.albumTitle} onChange={set('albumTitle')} placeholder="Single" />
          </div>
          <div>
            <label className={label} htmlFor="es-genre">Genre</label>
            <input id="es-genre" className={field} value={f.genre} onChange={set('genre')} />
          </div>
        </div>
        <div>
          <label className={label} htmlFor="es-scale">Scale</label>
          <select id="es-scale" className={field} value={f.scaleType} onChange={(e) => setF({ ...f, scaleType: e.target.value })}>
            <option value="modern">Modern / not sure</option>
            <option value="tizita">Tizita (ትዝታ)</option>
            <option value="bati">Bati (ባቲ)</option>
            <option value="ambassel">Ambassel (አምባሰል)</option>
            <option value="anchihoye">Anchihoye (አንቺሆዬ)</option>
          </select>
        </div>
        <div>
          <p className={label}>Good for</p>
          <OccasionPicker value={f.occasions} onChange={(occasions) => setF({ ...f, occasions })} />
        </div>
        {error && <p role="alert" className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg p-3">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-full text-sm font-bold bg-[#2a2a2c] cursor-pointer">Cancel</button>
          <button type="submit" disabled={busy} className="px-5 py-2 rounded-full text-sm font-bold bg-[#00daf6] text-[#00363e] disabled:opacity-50 cursor-pointer">
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

// ---------------------------------------------------------------- lyrics editor

const stamp = (t: number) => {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `[${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}]`;
};

const LyricsEditor: React.FC<{ song: StudioSong; onClose: () => void; onSaved: () => void }> = ({ song, onClose, onSaved }) => {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    fetch(`/api/lyrics/${song.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((l) => {
        if (!l) return;
        // Prefer the timed version when there is one.
        if (Array.isArray(l.lrcLines) && l.lrcLines.length) setText(l.lrcLines.map((x: { time: number; text: string }) => `${stamp(x.time)} ${x.text}`).join('\n'));
        else setText(l.plainText || '');
      })
      .finally(() => setLoading(false));
    fetch(`/api/songs/${song.id}/stream?quality=64k`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.streamUrl && !String(d.streamUrl).includes('/api/audio/synthesize') && setAudioUrl(d.streamUrl))
      .catch(() => {});
  }, [song.id]);

  /** Puts the song's current time at the start of the line the cursor is on, then moves to the next line. */
  const stampLine = () => {
    const area = areaRef.current;
    const t = audioRef.current?.currentTime ?? 0;
    if (!area) return;
    const pos = area.selectionStart;
    const start = text.lastIndexOf('\n', pos - 1) + 1;
    const endIdx = text.indexOf('\n', pos);
    const end = endIdx === -1 ? text.length : endIdx;
    const line = text.slice(start, end).replace(/^\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]\s*/, '');
    const next = `${text.slice(0, start)}${stamp(t)} ${line}${text.slice(end)}`;
    setText(next);
    const nextLineStart = next.indexOf('\n', start) + 1;
    requestAnimationFrame(() => {
      area.focus();
      const p = nextLineStart > 0 ? nextLineStart : next.length;
      area.setSelectionRange(p, p);
    });
  };

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const lrcLines = parseLRC(text);
      const plainText = text
        .split('\n')
        .map((l) => l.replace(/^\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]\s*/, ''))
        .join('\n')
        .trim();
      if (!plainText) throw new Error('Write the lyrics first.');
      await api.post(`/api/lyrics/${song.id}`, { plainText, lrcLines });
      setMsg({ tone: 'ok', text: lrcLines.length ? `Saved with ${lrcLines.length} timed lines. They go live after review.` : 'Saved. They go live after review.' });
      onSaved();
    } catch (err) {
      setMsg({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  };

  const timed = useMemo(() => parseLRC(text).length, [text]);

  return (
    <Modal title={`Lyrics — ${song.title}`} onClose={onClose} wide>
      {song.lyrics && (
        <p className="text-xs text-[#bac9cd]">
          Current status: <strong className={LYRIC_STATUS[song.lyrics.status]?.[1]}>{LYRIC_STATUS[song.lyrics.status]?.[0]}</strong>
          {song.lyrics.status === 'rejected' && song.lyrics.rejectionReason ? ` — ${song.lyrics.rejectionReason}` : ''}
        </p>
      )}
      {loading ? (
        <p className="text-sm text-[#859397]">Loading…</p>
      ) : (
        <>
          <p className="text-xs text-[#859397]">
            One line per lyric line, in any language. To make them scroll in time with the song, play it below and press{' '}
            <strong className="text-white">Stamp line</strong> as each line starts.
          </p>
          {audioUrl ? (
            <div className="flex items-center gap-3">
              <audio ref={audioRef} src={audioUrl} controls className="flex-1 h-10" />
              <button type="button" onClick={stampLine} className="px-4 py-2 rounded-full text-xs font-bold bg-[#00daf6] text-[#00363e] cursor-pointer whitespace-nowrap">
                Stamp line
              </button>
            </div>
          ) : (
            <p className="text-[11px] text-[#859397]">The song's audio isn't available here, so lines can't be timed now. Plain lyrics still work.</p>
          )}
          <textarea
            ref={areaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className={`${field} min-h-[280px] font-mono leading-relaxed`}
            placeholder={'[00:12.40] First line of the song\n[00:18.10] Second line\n\n…or just the words without times.'}
            aria-label="Lyrics"
          />
          <p className="text-[11px] text-[#859397]">{timed ? `${timed} timed lines — these will scroll in sync.` : 'No times yet — lyrics will show as plain text.'}</p>
        </>
      )}
      {msg && (
        <p role={msg.tone === 'error' ? 'alert' : 'status'} className={`text-sm rounded-lg p-3 border ${msg.tone === 'error' ? 'text-red-300 bg-red-500/10 border-red-500/30' : 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30'}`}>
          {msg.text}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-full text-sm font-bold bg-[#2a2a2c] cursor-pointer">Close</button>
        <button type="button" disabled={busy || loading} onClick={save} className="px-5 py-2 rounded-full text-sm font-bold bg-[#00daf6] text-[#00363e] disabled:opacity-50 cursor-pointer">
          {busy ? 'Saving…' : 'Save lyrics'}
        </button>
      </div>
    </Modal>
  );
};

// ---------------------------------------------------------------- main view

export const MyMusic: React.FC<{ tab: MusicTab; onTab: (t: MusicTab) => void; onUpload: () => void; searchQuery?: string }> = ({ tab, onTab, onUpload, searchQuery = '' }) => {
  const q = useApi(() => api.get<Catalog>('/api/artist/catalog'));
  const [editing, setEditing] = useState<StudioSong | null>(null);
  const [lyricsFor, setLyricsFor] = useState<StudioSong | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null);
  const [filter, setFilter] = useState<'all' | StudioSong['status']>('all');

  const songs = q.data?.songs || [];
  const replace = (s: StudioSong) => q.setData(q.data ? { ...q.data, songs: q.data.songs.map((x) => (x.id === s.id ? s : x)) } : q.data);

  const act = async (song: StudioSong, kind: 'withdraw' | 'resubmit') => {
    if (kind === 'withdraw' && !window.confirm(`Take "${song.title}" off Zema? Listeners won't find it anymore. You can submit it again later.`)) return;
    setBusy(song.id);
    setNotice(null);
    try {
      const r = await api.post<{ song: StudioSong }>(`/api/artist/songs/${song.id}/${kind}`);
      replace(r.song);
      setNotice({ tone: 'ok', text: kind === 'withdraw' ? `"${song.title}" was taken off Zema.` : `"${song.title}" was sent for review.` });
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(null);
    }
  };

  const share = async (song: StudioSong) => {
    const r = await shareLink({ title: song.title, text: `Listen to "${song.title}" on Zema`, url: songPath(song.id) });
    if (r === 'copied') setNotice({ tone: 'ok', text: 'Link copied — paste it in Telegram or WhatsApp.' });
  };

  const sq = searchQuery.trim().toLowerCase();
  const visible = songs.filter(
    (s) => (filter === 'all' || s.status === filter) && (!sq || `${s.title} ${s.amharicTitle || ''} ${s.albumTitle} ${s.genre}`.toLowerCase().includes(sq))
  );
  const counts = {
    all: songs.length,
    approved: songs.filter((s) => s.status === 'approved').length,
    pending: songs.filter((s) => s.status === 'pending').length,
    rejected: songs.filter((s) => s.status === 'rejected').length,
    withdrawn: songs.filter((s) => s.status === 'withdrawn').length,
  };

  const albums = useMemo(() => {
    const m = new Map<string, StudioSong[]>();
    for (const s of songs) m.set(s.albumTitle || 'Single', [...(m.get(s.albumTitle || 'Single') || []), s]);
    return [...m.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [songs]);

  const SongRow: React.FC<{ s: StudioSong }> = ({ s }) => (
    <tr className="border-b border-[#3b494c]/20 last:border-0 align-top">
      <td className="py-3 pr-3">
        <div className="flex items-center gap-3 min-w-0">
          <img src={s.coverUrl} alt="" className="w-11 h-11 rounded-md object-cover flex-shrink-0 bg-[#201f22]" />
          <div className="min-w-0">
            <p className="text-white font-semibold truncate">{s.title}</p>
            <p className="text-xs text-[#859397] truncate">
              {s.amharicTitle ? `${s.amharicTitle} · ` : ''}
              {s.albumTitle} · {dur(s.duration)}
            </p>
          </div>
        </div>
      </td>
      <td className="py-3 pr-3">
        <Chip status={s.status} />
        {(s.status === 'rejected' || s.status === 'withdrawn') && s.rejectionReason && <p className="text-[11px] text-[#bac9cd] mt-1 max-w-[220px]">{s.rejectionReason}</p>}
      </td>
      <td className="py-3 pr-3 text-right tabular-nums text-white">{fmt(s.plays)}</td>
      <td className="py-3 pr-3 text-right tabular-nums text-[#bac9cd]">{fmt(s.likes)}</td>
      <td className="py-3 pr-3 text-xs">
        {s.lyrics ? <span className={LYRIC_STATUS[s.lyrics.status]?.[1]}>{LYRIC_STATUS[s.lyrics.status]?.[0]}{s.lyrics.synced ? ' · synced' : ''}</span> : <span className="text-[#859397]">None</span>}
      </td>
      <td className="py-3 text-right">
        <div className="flex justify-end flex-wrap gap-1">
          <button type="button" onClick={() => setEditing(s)} title="Edit details" aria-label={`Edit ${s.title}`} className="p-2 rounded-lg text-[#bac9cd] hover:text-[#00daf6] hover:bg-white/5 cursor-pointer">
            <span className="material-symbols-outlined text-[20px]" aria-hidden>edit</span>
          </button>
          <button type="button" onClick={() => setLyricsFor(s)} title="Lyrics" aria-label={`Lyrics for ${s.title}`} className="p-2 rounded-lg text-[#bac9cd] hover:text-[#00daf6] hover:bg-white/5 cursor-pointer">
            <span className="material-symbols-outlined text-[20px]" aria-hidden>lyrics</span>
          </button>
          {s.status === 'approved' && (
            <button type="button" onClick={() => share(s)} title="Share" aria-label={`Share ${s.title}`} className="p-2 rounded-lg text-[#bac9cd] hover:text-[#00daf6] hover:bg-white/5 cursor-pointer">
              <span className="material-symbols-outlined text-[20px]" aria-hidden>share</span>
            </button>
          )}
          {(s.status === 'approved' || s.status === 'pending') && (
            <button type="button" disabled={busy === s.id} onClick={() => act(s, 'withdraw')} title="Take off Zema" aria-label={`Take ${s.title} off Zema`} className="p-2 rounded-lg text-[#bac9cd] hover:text-red-300 hover:bg-white/5 cursor-pointer disabled:opacity-40">
              <span className="material-symbols-outlined text-[20px]" aria-hidden>visibility_off</span>
            </button>
          )}
          {s.canResubmit && (
            <button type="button" disabled={busy === s.id} onClick={() => act(s, 'resubmit')} className="px-3 py-1.5 rounded-full text-xs font-bold bg-[#00daf6] text-[#00363e] cursor-pointer disabled:opacity-40">
              Submit again
            </button>
          )}
        </div>
      </td>
    </tr>
  );

  const SongTable: React.FC<{ rows: StudioSong[] }> = ({ rows }) =>
    rows.length === 0 ? (
      <p className="text-sm text-[#859397] py-10 text-center border border-dashed border-[#3b494c]/50 rounded-xl">
        {songs.length === 0 ? "You haven't uploaded any songs yet." : 'No songs match.'}
      </p>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wider text-[#859397] border-b border-[#3b494c]/40">
              <th className="py-2 pr-3 font-semibold">Song</th>
              <th className="py-2 pr-3 font-semibold">Status</th>
              <th className="py-2 pr-3 font-semibold text-right">Plays</th>
              <th className="py-2 pr-3 font-semibold text-right">Likes</th>
              <th className="py-2 pr-3 font-semibold">Lyrics</th>
              <th className="py-2 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <SongRow key={s.id} s={s} />
            ))}
          </tbody>
        </table>
      </div>
    );

  const TABS: [MusicTab, string][] = [
    ['main', 'Overview'],
    ['songs', 'Songs'],
    ['albums', 'Albums'],
    ['lyrics', 'Lyrics'],
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-[#859397] uppercase tracking-tighter mb-2">Artist Studio</p>
          <h2 className="text-4xl font-bold text-white tracking-tight">My Music</h2>
          <p className="text-[#bac9cd] mt-1 text-sm">Your songs, their review status, lyrics and albums.</p>
        </div>
        <button type="button" onClick={onUpload} className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#00daf6] text-[#00363e] font-bold text-sm cursor-pointer">
          <span className="material-symbols-outlined text-[18px]" aria-hidden>cloud_upload</span>
          Upload song
        </button>
      </header>

      <nav className="flex gap-1 border-b border-[#3b494c]/40" aria-label="My Music sections">
        {TABS.map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => onTab(k)}
            aria-current={tab === k ? 'page' : undefined}
            className={`px-4 py-2 text-sm font-semibold border-b-2 -mb-px cursor-pointer ${tab === k ? 'border-[#00daf6] text-[#00daf6]' : 'border-transparent text-[#bac9cd] hover:text-white'}`}
          >
            {l}
          </button>
        ))}
      </nav>

      {q.error && <p role="alert" className="text-sm text-red-300">{q.error}</p>}
      {q.loading && !q.data && <p className="text-sm text-[#859397] py-10 text-center">Loading your music…</p>}
      {notice && (
        <p role={notice.tone === 'error' ? 'alert' : 'status'} className={`text-sm rounded-xl px-4 py-3 border ${notice.tone === 'error' ? 'text-red-300 bg-red-500/10 border-red-500/30' : 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30'}`}>
          {notice.text}
        </p>
      )}

      {q.data && tab === 'main' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ['Songs', counts.all],
              ['Live', counts.approved],
              ['In review', counts.pending],
              ['Total plays', songs.reduce((a, s) => a + s.plays, 0)],
            ].map(([l, v]) => (
              <div key={l as string} className="bg-[#1c1b1d] border border-[#3b494c]/40 rounded-2xl p-5">
                <p className="text-[11px] uppercase tracking-wider text-[#bac9cd] font-semibold">{l}</p>
                <p className="text-3xl font-bold text-white mt-2 tabular-nums">{fmt(v as number)}</p>
              </div>
            ))}
          </div>
          {counts.rejected > 0 && (
            <p className="text-sm rounded-xl px-4 py-3 border bg-red-500/10 border-red-500/30 text-red-200">
              {counts.rejected} {counts.rejected === 1 ? 'song was' : 'songs were'} not approved — see the reason in the Songs tab, fix it, and submit again.
            </p>
          )}
          <section className="bg-[#1c1b1d] border border-[#3b494c]/40 rounded-2xl p-6">
            <h3 className="font-bold text-white mb-3">Latest uploads</h3>
            <SongTable rows={songs.slice(0, 5)} />
          </section>
        </>
      )}

      {q.data && tab === 'songs' && (
        <section className="bg-[#1c1b1d] border border-[#3b494c]/40 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
            {(
              [
                ['all', 'All'],
                ['approved', 'Live'],
                ['pending', 'In review'],
                ['rejected', 'Rejected'],
                ['withdrawn', 'Taken down'],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                type="button"
                aria-pressed={filter === k}
                onClick={() => setFilter(k)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${filter === k ? 'bg-[#00daf6] text-[#00363e] border-[#00daf6]' : 'bg-[#131315] border-[#3b494c] text-[#bac9cd]'}`}
              >
                {l} {counts[k]}
              </button>
            ))}
          </div>
          <SongTable rows={visible} />
        </section>
      )}

      {q.data && tab === 'albums' && (
        albums.length === 0 ? (
          <p className="text-sm text-[#859397] py-10 text-center border border-dashed border-[#3b494c]/50 rounded-xl">No songs yet.</p>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-[#859397]">Albums come from the album name on each song. To move a song to an album, edit the song's details.</p>
            {albums.map(([name, list]) => (
              <section key={name} className="bg-[#1c1b1d] border border-[#3b494c]/40 rounded-2xl p-5">
                <div className="flex items-center gap-4 mb-3">
                  <img src={list[0].coverUrl} alt="" className="w-16 h-16 rounded-lg object-cover bg-[#201f22]" />
                  <div>
                    <h3 className="font-bold text-white text-lg">{name}</h3>
                    <p className="text-xs text-[#859397]">
                      {list.length} {list.length === 1 ? 'song' : 'songs'} · {dur(list.reduce((a, s) => a + s.duration, 0))} · {fmt(list.reduce((a, s) => a + s.plays, 0))} plays
                    </p>
                  </div>
                </div>
                <SongTable rows={list} />
              </section>
            ))}
          </div>
        )
      )}

      {q.data && tab === 'lyrics' && (
        <section className="bg-[#1c1b1d] border border-[#3b494c]/40 rounded-2xl p-6">
          <p className="text-xs text-[#859397] mb-3">Lyrics go live after a quick review. Synced lyrics scroll with the song in the player.</p>
          {songs.length === 0 ? (
            <p className="text-sm text-[#859397] py-10 text-center">No songs yet.</p>
          ) : (
            <ul className="divide-y divide-[#3b494c]/20">
              {songs.map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-3">
                  <img src={s.coverUrl} alt="" className="w-10 h-10 rounded-md object-cover" />
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-semibold truncate">{s.title}</p>
                    <p className="text-xs">
                      {s.lyrics ? (
                        <span className={LYRIC_STATUS[s.lyrics.status]?.[1]}>
                          {LYRIC_STATUS[s.lyrics.status]?.[0]}
                          {s.lyrics.synced ? ' · synced' : ' · plain text'}
                          {s.lyrics.status === 'rejected' && s.lyrics.rejectionReason ? ` — ${s.lyrics.rejectionReason}` : ''}
                        </span>
                      ) : (
                        <span className="text-[#859397]">No lyrics yet</span>
                      )}
                    </p>
                  </div>
                  <button type="button" onClick={() => setLyricsFor(s)} className="px-4 py-1.5 rounded-full text-xs font-bold border border-[#00daf6]/50 text-[#00daf6] hover:bg-[#00daf6]/10 cursor-pointer">
                    {s.lyrics ? 'Edit lyrics' : 'Add lyrics'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {editing && <EditSongDialog song={editing} onClose={() => setEditing(null)} onSaved={replace} />}
      {lyricsFor && <LyricsEditor song={lyricsFor} onClose={() => setLyricsFor(null)} onSaved={() => q.reload()} />}
    </div>
  );
};
