// /playlist/<id>: one playlist. Its owner can add songs, drag them into order, rename it, change its
// picture, make it public or private, and delete it. Anyone can open a public playlist.
import React, { useEffect, useRef, useState } from 'react';
import { Plus, Pencil, Share2, MoreHorizontal, Search, X, Check } from 'lucide-react';
import type { Song } from '../types';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { goTo, playlistPath, routeParam } from '../lib/useUrlTab';
import { shareLink } from '../lib/share';
import { TrackListPage, MosaicCover, totalLength } from '../components/TrackListPage';
import { emitLibraryChange, useLibraryChanges } from '../lib/libraryEvents';
import { tr } from '../utils/tr';

interface PlaylistData {
  id: string;
  title: string;
  description?: string;
  isPublic: boolean;
  coverUrl?: string;
  hasCustomCover: boolean;
  ownerName: string;
  isOwner: boolean;
  songs: Song[];
  addedAt: Record<string, string>;
}

const pill = 'flex items-center gap-2 px-4 h-10 rounded-full bg-white/10 hover:bg-white/15 text-sm font-bold text-white cursor-pointer';
const field = 'w-full bg-[#131315] border border-white/15 rounded-md py-2.5 px-3 text-sm text-white focus:border-[#00ddfa] outline-none placeholder:text-[#859397]';

/** Find songs and add them (search, or suggestions when the box is empty). */
const AddSongs: React.FC<{ playlistId: string; inList: Set<string>; onAdded: () => void; onClose: () => void }> = ({ playlistId, inList, onAdded, onClose }) => {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Song[]>([]);
  const [suggested, setSuggested] = useState<Song[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());
  useEffect(() => {
    // Picks for this person; new accounts (no picks yet) get the most played songs.
    const popular = () => api.get<Song[]>('/api/songs').then((all) => setSuggested([...all].sort((a, b) => (b.playCount || 0) - (a.playCount || 0)))).catch(() => {});
    api
      .get<{ songs: Song[] }>('/api/user/for-you')
      .then((r) => (r.songs.length ? setSuggested(r.songs) : popular()))
      .catch(popular);
  }, []);
  useEffect(() => {
    if (!q.trim()) return setResults([]);
    const t = setTimeout(() => {
      api
        .get<{ songs: Song[] }>(`/api/search?q=${encodeURIComponent(q.trim())}`)
        .then((r) => setResults(r.songs))
        .catch(() => setResults([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);
  const list = (q.trim() ? results : suggested.filter((s) => !inList.has(s.id))).slice(0, 12);
  const add = async (s: Song) => {
    setBusy(s.id);
    try {
      await api.post(`/api/playlists/${playlistId}/songs`, { songId: s.id });
      setAdded((a) => new Set(a).add(s.id));
      onAdded();
    } finally {
      setBusy(null);
    }
  };
  return (
    <section className="w-full bg-white/[0.04] border border-white/10 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-white">{tr("Let's find something for your playlist")}</h2>
        <button type="button" onClick={onClose} aria-label={tr('Close')} className="text-[#859397] hover:text-white cursor-pointer">
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="flex items-center gap-2 bg-white/10 rounded-md px-3 max-w-md">
        <Search className="w-4 h-4 text-[#bac9cd]" />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Search for songs')} aria-label={tr('Search for songs')} className="bg-transparent outline-none h-10 text-sm text-white flex-1 placeholder:text-[#859397]" />
      </div>
      {!q.trim() && list.length > 0 && <p className="text-xs font-bold uppercase tracking-wider text-[#859397]">{tr('Recommended')}</p>}
      <ul>
        {list.map((s) => {
          const has = inList.has(s.id) || added.has(s.id);
          return (
            <li key={s.id} className="flex items-center gap-3 py-2 px-2 rounded-md hover:bg-white/5">
              <img src={s.coverUrl} alt="" className="w-10 h-10 rounded object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block text-white truncate">{s.title}</span>
                <span className="block text-sm text-[#859397] truncate">{s.artistName}</span>
              </span>
              <button
                type="button"
                disabled={has || busy === s.id}
                onClick={() => add(s)}
                className={`px-4 h-8 rounded-full text-sm font-bold border cursor-pointer disabled:cursor-default ${has ? 'border-transparent text-[#00ddfa]' : 'border-white/40 text-white hover:border-white hover:scale-105'}`}
              >
                {has ? <Check className="w-4 h-4" /> : tr('Add')}
              </button>
            </li>
          );
        })}
        {q.trim() && list.length === 0 && <li className="text-sm text-[#859397] py-3">{tr('No songs found.')}</li>}
      </ul>
    </section>
  );
};

/** Name, description, picture and who can see it. */
const DetailsDialog: React.FC<{ playlist: PlaylistData; onClose: () => void; onSaved: () => void }> = ({ playlist, onClose, onSaved }) => {
  const [title, setTitle] = useState(playlist.title);
  const [description, setDescription] = useState(playlist.description || '');
  const [isPublic, setIsPublic] = useState(playlist.isPublic);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removePicture, setRemovePicture] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);
  const covers = playlist.songs.map((s) => s.coverUrl).filter((c, i, a) => a.indexOf(c) === i);
  const shownCustom = preview || (!removePicture && playlist.hasCustomCover ? playlist.coverUrl : null);

  const save = async () => {
    if (!title.trim()) return setError(tr('The playlist needs a name.'));
    setSaving(true);
    setError(null);
    try {
      await api.patch(`/api/playlists/${playlist.id}`, { title: title.trim(), description: description.trim(), isPublic });
      if (file) {
        const form = new FormData();
        form.append('cover', file);
        const r = await fetch(`/api/playlists/${playlist.id}/cover`, { method: 'POST', body: form });
        if (!r.ok) throw new Error((await r.json().catch(() => ({})))?.error || tr("Couldn't save the picture."));
      } else if (removePicture && playlist.hasCustomCover) {
        await api.del(`/api/playlists/${playlist.id}/cover`);
      }
      emitLibraryChange({ kind: 'playlist', playlistId: playlist.id });
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      <div role="dialog" aria-label={tr('Edit details')} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-[#282828] rounded-xl p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">{tr('Edit details')}</h2>
          <button type="button" onClick={onClose} aria-label={tr('Close')} className="text-[#bac9cd] hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="shrink-0 mx-auto sm:mx-0 space-y-2">
            <button type="button" onClick={() => input.current?.click()} className="relative w-44 h-44 rounded-md overflow-hidden group cursor-pointer block shadow-xl" aria-label={tr('Choose photo')}>
              <MosaicCover covers={covers} custom={shownCustom} className="w-full h-full" />
              <span className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex flex-col items-center justify-center text-white text-sm font-bold gap-1">
                <Pencil className="w-8 h-8" />
                {tr('Choose photo')}
              </span>
            </button>
            {shownCustom && (
              <button
                type="button"
                onClick={() => (setFile(null), setPreview(null), setRemovePicture(true))}
                className="text-xs text-[#bac9cd] hover:text-white underline cursor-pointer block mx-auto"
              >
                {tr('Remove photo')}
              </button>
            )}
            <input
              ref={input}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setFile(f);
                setPreview(URL.createObjectURL(f));
                setRemovePicture(false);
              }}
            />
          </div>
          <div className="flex-1 space-y-3">
            <input className={field} value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder={tr('Name')} aria-label={tr('Name')} />
            <textarea className={`${field} h-[6.5rem] resize-none`} value={description} maxLength={500} onChange={(e) => setDescription(e.target.value)} placeholder={tr('Add an optional description')} aria-label={tr('Description')} />
          </div>
        </div>
        <label className="flex items-center justify-between gap-3 text-sm text-white cursor-pointer">
          <span>
            <span className="block font-semibold">{tr('Public playlist')}</span>
            <span className="block text-xs text-[#bac9cd]">{tr('Anyone with the link can open and play it.')}</span>
          </span>
          <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="w-5 h-5 accent-[#00ddfa]" />
        </label>
        <div className="flex justify-end">
          <button type="button" onClick={save} disabled={saving} className="px-8 h-12 rounded-full bg-white text-black font-bold hover:scale-105 transition cursor-pointer disabled:opacity-60">
            {saving ? tr('Saving…') : tr('Save')}
          </button>
        </div>
      </div>
    </div>
  );
};

export const PlaylistDetailPage: React.FC<{ bleed?: boolean }> = ({ bleed = true }) => {
  const id = routeParam();
  const { user } = useAuth();
  const [data, setData] = useState<PlaylistData | null>(null);
  const [missing, setMissing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [menu, setMenu] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const menuBox = useRef<HTMLDivElement>(null);
  useLibraryChanges((c) => c.kind === 'playlist' && (!c.playlistId || c.playlistId === id) && setRefresh((n) => n + 1));

  useEffect(() => {
    if (!id) return setMissing(true);
    api
      .get<PlaylistData>(`/api/playlists/${encodeURIComponent(id)}`)
      .then((d) => {
        setData(d);
        setMissing(false);
        document.title = `${d.title} · Zema`;
      })
      .catch(() => setMissing(true));
  }, [id, user?.id, refresh]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => !(e.target instanceof Node && menuBox.current?.contains(e.target)) && setMenu(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [menu]);

  if (missing)
    return (
      <div className="text-center py-20 space-y-4">
        <p className="text-2xl font-bold text-white">{tr("This playlist isn't available")}</p>
        <p className="text-[#bac9cd]">{tr('It may be private, or it was deleted.')}</p>
        <button type="button" onClick={() => goTo(user ? '/playlists' : '/')} className="px-5 py-2.5 rounded-full bg-[#00ddfa] text-[#001f25] font-bold cursor-pointer">
          {tr('Explore Zema')}
        </button>
      </div>
    );
  if (!data) return <p className="text-[#859397] py-10">{tr('Loading…')}</p>;

  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(null), 3000);
  };
  const changed = () => {
    setRefresh((n) => n + 1);
    emitLibraryChange({ kind: 'playlist', playlistId: data.id });
  };
  const saveOrder = async (ids: string[]) => {
    const byId = new Map(data.songs.map((s) => [s.id, s]));
    setData({ ...data, songs: ids.map((x) => byId.get(x)!) }); // moves at once
    await api.patch(`/api/playlists/${data.id}`, { songIds: ids }).catch(() => flash(tr("Couldn't save the new order.")));
    emitLibraryChange({ kind: 'playlist', playlistId: data.id });
  };
  const removeSong = async (s: Song) => {
    setData({ ...data, songs: data.songs.filter((x) => x.id !== s.id) });
    await api.del(`/api/playlists/${data.id}/songs/${s.id}`).catch(() => {});
    changed();
  };
  const share = async () => {
    try {
      if (!data.isPublic) {
        if (!data.isOwner || !window.confirm(tr('Anyone with the link will be able to open this playlist. Share it?'))) return;
        await api.patch(`/api/playlists/${data.id}`, { isPublic: true });
        setData({ ...data, isPublic: true });
      }
      const r = await shareLink({ title: data.title, text: `Listen to the playlist "${data.title}" on Zema`, url: playlistPath(data.id) });
      if (r === 'copied') flash(tr('Link copied'));
      if (r === 'failed') flash(tr("Couldn't copy the link"));
    } catch (e) {
      flash(e instanceof Error ? e.message : String(e));
    }
  };
  const setPublic = async (on: boolean) => {
    await api.patch(`/api/playlists/${data.id}`, { isPublic: on });
    setData({ ...data, isPublic: on });
    flash(tr(on ? 'Anyone with the link can now open it' : 'Only you can see it now'));
  };
  const remove = async () => {
    if (!window.confirm(tr('Delete “{t}”? The songs stay on Zema.', { t: data.title }))) return;
    await api.del(`/api/playlists/${data.id}`);
    emitLibraryChange({ kind: 'playlist' });
    goTo('/playlists');
  };

  const covers = data.songs.map((s) => s.coverUrl).filter((c, i, a) => a.indexOf(c) === i);
  const iconBtn = 'text-[#bac9cd] hover:text-white hover:scale-105 transition cursor-pointer';
  const menuItems: [string, () => void][] = data.isOwner
    ? [
        [tr('Edit details'), () => setEditing(true)],
        [tr(data.isPublic ? 'Make private' : 'Make public'), () => void setPublic(!data.isPublic)],
        [tr('Copy link'), () => void share()],
        [tr('Delete'), () => void remove()],
      ]
    : [[tr('Copy link'), () => void share()]];

  return (
    <>
      <TrackListPage
        bleed={bleed}
        kind={tr(data.isPublic ? 'Public playlist' : 'Private playlist')}
        title={data.title}
        description={data.description}
        cover={
          data.isOwner ? (
            <button type="button" onClick={() => setEditing(true)} className="relative w-full h-full group cursor-pointer block" aria-label={tr('Edit details')}>
              <MosaicCover covers={covers} custom={data.hasCustomCover ? data.coverUrl : null} className="w-full h-full" />
              <span className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition flex flex-col items-center justify-center gap-1 text-white font-bold text-sm">
                <Pencil className="w-9 h-9" />
                {tr('Choose photo')}
              </span>
            </button>
          ) : (
            <MosaicCover covers={covers} custom={data.hasCustomCover ? data.coverUrl : null} className="w-full h-full" />
          )
        }
        gradient="from-[#6e5512] via-[#2f2611]"
        meta={
          <>
            <span className="font-bold text-white">{data.ownerName}</span> • {tr(data.songs.length === 1 ? '1 song' : '{n} songs', { n: data.songs.length })}
            {data.songs.length > 0 && `, ${totalLength(data.songs)}`}
          </>
        }
        songs={data.songs}
        addedAt={data.addedAt}
        sortKey={`playlist_${data.id}`}
        sortOptions={['custom', 'recent', 'title', 'artist', 'album', 'duration']}
        onReorder={data.isOwner ? saveOrder : undefined}
        rowMenu={
          data.isOwner
            ? (s, i) => [
                ...(i > 0 ? [[tr('Move up'), () => void saveOrder(moved(data.songs, i, i - 1))] as [string, () => void]] : []),
                ...(i < data.songs.length - 1 ? [[tr('Move down'), () => void saveOrder(moved(data.songs, i, i + 1))] as [string, () => void]] : []),
                [tr('Remove from this playlist'), () => void removeSong(s)],
              ]
            : undefined
        }
        actions={
          <>
            {(data.isPublic || data.isOwner) && (
              <button type="button" onClick={share} title={tr('Share')} aria-label={tr('Share playlist')} className={iconBtn}>
                <Share2 className="w-6 h-6" />
              </button>
            )}
            <div ref={menuBox} className="relative">
              <button type="button" onClick={() => setMenu((v) => !v)} aria-expanded={menu} aria-label={tr('More options')} className={iconBtn}>
                <MoreHorizontal className="w-7 h-7" />
              </button>
              {menu && (
                <div role="menu" className="absolute left-0 top-full mt-2 z-30 w-52 bg-[#2a2a2c] border border-white/10 rounded-lg shadow-2xl py-1">
                  {menuItems.map(([label, fn]) => (
                    <button key={label} type="button" role="menuitem" onClick={() => (setMenu(false), fn())} className={`w-full text-left px-4 h-10 text-sm hover:bg-white/5 cursor-pointer ${label === tr('Delete') ? 'text-red-300' : 'text-[#e5e1e4]'}`}>
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {msg && <span role="status" className="text-sm text-[#00ddfa]">{msg}</span>}
          </>
        }
        below={
          data.isOwner && (
            <>
              {adding ? (
                <AddSongs playlistId={data.id} inList={new Set(data.songs.map((s) => s.id))} onAdded={changed} onClose={() => setAdding(false)} />
              ) : (
                <>
                  <button type="button" onClick={() => setAdding(true)} className={pill}>
                    <Plus className="w-5 h-5" /> {tr('Add')}
                  </button>
                  <button type="button" onClick={() => setEditing(true)} className={pill}>
                    <Pencil className="w-4 h-4" /> {tr('Name & details')}
                  </button>
                </>
              )}
            </>
          )
        }
        empty={
          <div className="text-center py-6 space-y-2">
            <p className="text-white font-semibold">{tr('This playlist is empty')}</p>
            <p className="text-sm text-[#bac9cd]">{data.isOwner ? tr('Tap “Add” to find songs, or use the add button in the player.') : tr('No songs yet.')}</p>
          </div>
        }
      />
      {editing && <DetailsDialog playlist={data} onClose={() => setEditing(false)} onSaved={() => (setEditing(false), setRefresh((n) => n + 1))} />}
    </>
  );
};

function moved(songs: Song[], from: number, to: number): string[] {
  const ids = songs.map((s) => s.id);
  const [x] = ids.splice(from, 1);
  ids.splice(to, 0, x);
  return ids;
}
