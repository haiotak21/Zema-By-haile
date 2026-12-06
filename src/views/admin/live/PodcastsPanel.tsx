// Admin → Podcasts: create shows, upload episodes (now or scheduled), and see plays and followers.
import React, { useState } from 'react';
import { api } from '../../../lib/api';
import { Panel, Card, Stat, Badge, Button, Input, TextArea, Alert, Loading, Empty, useApi, useAction, fmt, date } from './ui';
import { sendForm, toLocalInput, fromLocalInput } from './formHelpers';

interface AdminShow {
  id: string;
  title: string;
  host: string;
  description: string;
  category: string;
  coverUrl: string;
  episodeCount: number;
  followers: number;
  published: boolean;
  plays: number;
}
interface Episode {
  id: string;
  title: string;
  description: string;
  episodeNumber: number | null;
  duration: number;
  publishAt: string;
  plays: number;
}

const length = (sec: number) => (sec ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : '—');

const ShowForm: React.FC<{ existing?: AdminShow; onDone: () => void; onCancel?: () => void }> = ({ existing, onDone, onCancel }) => {
  const act = useAction();
  const [title, setTitle] = useState(existing?.title ?? '');
  const [host, setHost] = useState(existing?.host ?? '');
  const [category, setCategory] = useState(existing?.category ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [published, setPublished] = useState(existing?.published ?? true);
  const [cover, setCover] = useState<File | null>(null);

  const save = async () => {
    const form = new FormData();
    form.append('title', title);
    form.append('host', host);
    form.append('category', category);
    form.append('description', description);
    form.append('published', String(published));
    if (cover) form.append('cover', cover);
    const ok = await act.run('save', () => (existing ? sendForm('PATCH', `/api/admin/podcasts/${existing.id}`, form) : sendForm('POST', '/api/admin/podcasts', form)));
    if (ok) onDone();
  };

  return (
    <Card className="space-y-3">
      <h3 className="font-bold text-[#e5e2e1]">{existing ? 'Show details' : 'New show'}</h3>
      {act.error && <Alert>{act.error}</Alert>}
      <div className="grid md:grid-cols-3 gap-3">
        <Input placeholder="Show name" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} />
        <Input placeholder="Host" value={host} onChange={(e) => setHost(e.target.value)} maxLength={150} />
        <Input placeholder="Category (e.g. Talk, Culture, Comedy)" value={category} onChange={(e) => setCategory(e.target.value)} maxLength={60} />
      </div>
      <TextArea className="w-full" rows={3} placeholder="What the show is about" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={4000} />
      <label className="block space-y-1 text-xs text-[#bac9cd]">
        Cover picture (square) {existing ? '— leave empty to keep' : ''}
        <Input type="file" accept="image/jpeg,image/png,image/webp" className="w-full" onChange={(e) => setCover(e.target.files?.[0] ?? null)} />
      </label>
      <label className="flex items-center gap-2 text-sm text-[#e5e2e1] cursor-pointer">
        <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} /> Visible to listeners
      </label>
      <div className="flex gap-2">
        <Button variant="primary" loading={act.busy === 'save'} disabled={!title.trim() || !host.trim()} onClick={save}>
          {existing ? 'Save' : 'Create show'}
        </Button>
        {onCancel && <Button onClick={onCancel}>Cancel</Button>}
      </div>
    </Card>
  );
};

const UploadEpisode: React.FC<{ showId: string; onDone: () => void }> = ({ showId, onDone }) => {
  const act = useAction();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [number, setNumber] = useState('');
  const [publishAt, setPublishAt] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  const upload = async () => {
    if (!file) return;
    const form = new FormData();
    form.append('title', title);
    form.append('description', description);
    form.append('episodeNumber', number);
    if (publishAt) form.append('publishAt', fromLocalInput(publishAt));
    form.append('audioFile', file);
    setProgress(0);
    const ok = await act.run('upload', () => sendForm('POST', `/api/admin/podcasts/${showId}/episodes`, form, setProgress), 'Episode uploaded.');
    setProgress(null);
    if (ok) {
      setTitle('');
      setDescription('');
      setNumber('');
      setPublishAt('');
      setFile(null);
      onDone();
    }
  };

  return (
    <Card className="space-y-3">
      <h3 className="font-bold text-[#e5e2e1]">Upload an episode</h3>
      {act.error && <Alert>{act.error}</Alert>}
      {act.notice && <Alert tone="success">{act.notice}</Alert>}
      <div className="grid md:grid-cols-[1fr_120px] gap-3">
        <Input placeholder="Episode title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
        <Input type="number" min={0} placeholder="No." value={number} onChange={(e) => setNumber(e.target.value)} />
      </div>
      <TextArea className="w-full" rows={3} placeholder="Description / show notes (optional)" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={8000} />
      <div className="grid md:grid-cols-2 gap-3">
        <label className="space-y-1 text-xs text-[#bac9cd]">
          Audio file (MP3, M4A, WAV…, up to 200 MB)
          <Input type="file" accept="audio/*,.m4a,.mp3,.wav,.flac,.ogg,.aac" className="w-full" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        <label className="space-y-1 text-xs text-[#bac9cd]">
          Publish at (empty = now). Followers are notified when it goes live.
          <Input type="datetime-local" className="w-full" value={publishAt} onChange={(e) => setPublishAt(e.target.value)} />
        </label>
      </div>
      {progress !== null && (
        <div className="space-y-1">
          <div className="h-2 bg-[#131313] rounded-full overflow-hidden">
            <div className="h-full bg-[#00daf6] transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-xs text-[#bac9cd]">{progress < 100 ? `Uploading… ${progress}%` : 'Converting the audio… this can take a minute for long episodes.'}</p>
        </div>
      )}
      <Button variant="primary" loading={act.busy === 'upload'} disabled={!title.trim() || !file} onClick={upload}>
        Upload episode
      </Button>
    </Card>
  );
};

const EpisodeRow: React.FC<{ ep: Episode; onChange: () => void }> = ({ ep, onChange }) => {
  const act = useAction();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(ep.title);
  const [description, setDescription] = useState(ep.description);
  const [number, setNumber] = useState(ep.episodeNumber === null ? '' : String(ep.episodeNumber));
  const [publishAt, setPublishAt] = useState(toLocalInput(ep.publishAt));
  const scheduled = new Date(ep.publishAt).getTime() > Date.now();

  if (editing)
    return (
      <li className="py-3 space-y-2">
        {act.error && <Alert>{act.error}</Alert>}
        <div className="grid md:grid-cols-[1fr_100px_220px] gap-2">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
          <Input type="number" min={0} placeholder="No." value={number} onChange={(e) => setNumber(e.target.value)} />
          <Input type="datetime-local" value={publishAt} onChange={(e) => setPublishAt(e.target.value)} />
        </div>
        <TextArea className="w-full" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={8000} />
        <div className="flex gap-2">
          <Button
            variant="primary"
            loading={act.busy === 'save'}
            disabled={!title.trim()}
            onClick={async () => {
              if (await act.run('save', () => api.patch(`/api/admin/podcasts/episodes/${ep.id}`, { title, description, episodeNumber: number, publishAt: fromLocalInput(publishAt) }))) {
                setEditing(false);
                onChange();
              }
            }}
          >
            Save
          </Button>
          <Button onClick={() => setEditing(false)}>Cancel</Button>
        </div>
      </li>
    );

  return (
    <li className="py-3 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          {ep.episodeNumber !== null && <span className="text-xs text-[#859397]">#{ep.episodeNumber}</span>}
          <span className="font-semibold text-[#e5e2e1]">{ep.title}</span>
          <Badge value={scheduled ? 'scheduled' : 'published'} />
        </div>
        <p className="text-xs text-[#859397]">
          {scheduled ? 'Goes live' : 'Published'} {date(ep.publishAt)} · {length(ep.duration)} · {fmt(ep.plays)} plays
        </p>
      </div>
      <div className="flex gap-2 shrink-0">
        <Button onClick={() => setEditing(true)}>Edit</Button>
        <Button
          variant="danger"
          disabled={act.busy === 'del'}
          onClick={async () => {
            if (window.confirm(`Delete the episode “${ep.title}”? Its audio is deleted too.`) && (await act.run('del', () => api.del(`/api/admin/podcasts/episodes/${ep.id}`)))) onChange();
          }}
        >
          Delete
        </Button>
      </div>
    </li>
  );
};

const ShowManager: React.FC<{ show: AdminShow; onBack: () => void; onChanged: () => void }> = ({ show, onBack, onChanged }) => {
  const detail = useApi(() => api.get<{ episodes: Episode[] }>(`/api/podcasts/${show.id}`), [show.id]);
  const act = useAction();
  const reload = () => {
    detail.reload();
    onChanged();
  };
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <Button onClick={onBack}>← All shows</Button>
        <img src={show.coverUrl} alt="" className="w-12 h-12 rounded-lg object-cover" />
        <h3 className="text-xl font-bold text-[#e5e2e1]">{show.title}</h3>
        {!show.published && <Badge value="hidden" />}
        <Button onClick={() => window.open(`/podcast/${show.id}`, '_blank', 'noopener')}>View page</Button>
        <Button
          variant="danger"
          disabled={act.busy === 'del'}
          onClick={async () => {
            if (window.confirm(`Delete “${show.title}” and all ${show.episodeCount} episodes? This can't be undone.`) && (await act.run('del', () => api.del(`/api/admin/podcasts/${show.id}`)))) {
              onChanged();
              onBack();
            }
          }}
        >
          Delete show
        </Button>
      </div>
      {act.error && <Alert>{act.error}</Alert>}
      <ShowForm key={show.id + show.title + show.published} existing={show} onDone={onChanged} />
      <UploadEpisode showId={show.id} onDone={reload} />
      <Card>
        <h3 className="font-bold text-[#e5e2e1] mb-2">Episodes</h3>
        {detail.error && <Alert>{detail.error}</Alert>}
        {detail.loading && !detail.data ? (
          <Loading />
        ) : detail.data?.episodes.length ? (
          <ul className="divide-y divide-[#2a2a2a]">
            {detail.data.episodes.map((ep) => (
              <EpisodeRow key={ep.id} ep={ep} onChange={reload} />
            ))}
          </ul>
        ) : (
          <Empty>No episodes yet. Upload the first one above.</Empty>
        )}
      </Card>
    </div>
  );
};

export const PodcastsPanel: React.FC = () => {
  const list = useApi(() => api.get<AdminShow[]>('/api/admin/podcasts'));
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = list.data?.find((s) => s.id === openId);
  const shows = list.data || [];

  return (
    <Panel
      title="Podcasts"
      subtitle="Shows and episodes listeners find under Podcasts. Episodes can go live now or at a set time; followers get a notification."
      actions={!creating && !open && <Button variant="primary" onClick={() => setCreating(true)}>New show</Button>}
    >
      {list.error && <Alert>{list.error}</Alert>}
      {open ? (
        <ShowManager show={open} onBack={() => setOpenId(null)} onChanged={list.reload} />
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Stat label="Shows" value={fmt(shows.length)} />
            <Stat label="Episodes" value={fmt(shows.reduce((n, s) => n + s.episodeCount, 0))} />
            <Stat label="Plays" value={fmt(shows.reduce((n, s) => n + s.plays, 0))} />
            <Stat label="Followers" value={fmt(shows.reduce((n, s) => n + s.followers, 0))} />
          </div>
          {creating && (
            <ShowForm
              onCancel={() => setCreating(false)}
              onDone={() => {
                setCreating(false);
                list.reload();
              }}
            />
          )}
          {list.loading && !list.data ? (
            <Loading />
          ) : shows.length ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {shows.map((s) => (
                <button key={s.id} type="button" onClick={() => setOpenId(s.id)} className="text-left cursor-pointer">
                  <Card className="flex gap-4 items-center hover:border-[#00daf6]/50 transition-colors">
                    <img src={s.coverUrl} alt="" className="w-16 h-16 rounded-lg object-cover shrink-0" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#e5e2e1] truncate">{s.title}</span>
                        {!s.published && <Badge value="hidden" />}
                      </div>
                      <p className="text-xs text-[#bac9cd] truncate">{s.host}</p>
                      <p className="text-xs text-[#859397]">
                        {fmt(s.episodeCount)} {s.episodeCount === 1 ? 'episode' : 'episodes'} · {fmt(s.plays)} {s.plays === 1 ? 'play' : 'plays'} · {fmt(s.followers)} {s.followers === 1 ? 'follower' : 'followers'}
                      </p>
                    </div>
                  </Card>
                </button>
              ))}
            </div>
          ) : (
            <Empty>No shows yet. Create one, then upload episodes to it.</Empty>
          )}
        </>
      )}
    </Panel>
  );
};
