// Admin → News & alerts: news posts (optionally sent as a notification to a group, now or at a set
// time) and the urgent strip shown at the top of the app.
import React, { useState } from 'react';
import { api } from '../../../lib/api';
import { Panel, Card, Badge, Button, Input, TextArea, Select, Alert, Loading, Empty, useApi, useAction, date } from './ui';
import { sendForm, toLocalInput, fromLocalInput } from './formHelpers';

interface AdminPost {
  id: string;
  title: string;
  summary: string;
  body: string;
  coverUrl: string | null;
  category: string;
  pinned: boolean;
  publishAt: string;
  authorName: string;
  notifyAudience: string | null;
  notifiedAt: string | null;
  status: 'published' | 'scheduled';
}
interface AdminAlert {
  id: string;
  message: string;
  link: string | null;
  tone: string;
  startsAt: string;
  endsAt: string | null;
  status: 'running' | 'scheduled' | 'ended';
}

const CATEGORIES: Record<string, string> = { zema: 'Zema updates', releases: 'New releases', events: 'Events', artists: 'Artists' };
const AUDIENCES: Record<string, string> = { '': "Don't send a notification", all: 'Everyone', listener: 'Listeners', artist: 'Artists', pro: 'Pro members' };

const PostForm: React.FC<{ existing?: AdminPost; onDone: () => void; onCancel?: () => void }> = ({ existing, onDone, onCancel }) => {
  const act = useAction();
  const [title, setTitle] = useState(existing?.title ?? '');
  const [summary, setSummary] = useState(existing?.summary ?? '');
  const [body, setBody] = useState(existing?.body ?? '');
  const [category, setCategory] = useState(existing?.category ?? 'zema');
  const [pinned, setPinned] = useState(existing?.pinned ?? false);
  const [publishAt, setPublishAt] = useState(toLocalInput(existing?.publishAt));
  const [audience, setAudience] = useState(existing?.notifyAudience ?? '');
  const [cover, setCover] = useState<File | null>(null);
  const [removeCover, setRemoveCover] = useState(false);
  const alreadySent = Boolean(existing?.notifiedAt);
  const later = publishAt && new Date(publishAt).getTime() > Date.now();

  const save = async () => {
    if (!existing && audience && !later && !window.confirm(`Publish now and send a notification to ${AUDIENCES[audience].toLowerCase()}? This can't be undone.`)) return;
    const form = new FormData();
    form.append('title', title);
    form.append('summary', summary);
    form.append('body', body);
    form.append('category', category);
    form.append('pinned', String(pinned));
    if (publishAt) form.append('publishAt', fromLocalInput(publishAt));
    if (!alreadySent) form.append('notifyAudience', audience);
    if (cover) form.append('cover', cover);
    else if (removeCover) form.append('removeCover', 'true');
    const ok = await act.run('save', () => (existing ? sendForm('PATCH', `/api/admin/news/${existing.id}`, form) : sendForm('POST', '/api/admin/news', form)));
    if (ok) onDone();
  };

  return (
    <Card className="space-y-3">
      <h3 className="font-bold text-[#e5e2e1]">{existing ? `Edit “${existing.title}”` : 'New post'}</h3>
      {act.error && <Alert>{act.error}</Alert>}
      <Input className="w-full" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
      <Input className="w-full" placeholder="One-line summary (shown in lists and in the notification)" value={summary} onChange={(e) => setSummary(e.target.value)} maxLength={300} />
      <TextArea className="w-full" rows={10} placeholder="Text of the post. Leave an empty line between paragraphs." value={body} onChange={(e) => setBody(e.target.value)} maxLength={20000} />
      <div className="grid md:grid-cols-2 gap-3">
        <label className="space-y-1 text-xs text-[#bac9cd]">
          Category
          <Select className="w-full" value={category} onChange={(e) => setCategory(e.target.value)}>
            {Object.entries(CATEGORIES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </label>
        <label className="space-y-1 text-xs text-[#bac9cd]">
          Publish at (empty = now)
          <Input type="datetime-local" className="w-full" value={publishAt} onChange={(e) => setPublishAt(e.target.value)} />
        </label>
        <label className="space-y-1 text-xs text-[#bac9cd]">
          Send as a notification to
          <Select className="w-full" value={audience} disabled={alreadySent} onChange={(e) => setAudience(e.target.value)}>
            {Object.entries(AUDIENCES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          {alreadySent && <span className="block text-[#859397]">Notification sent {date(existing!.notifiedAt)}.</span>}
          {!alreadySent && audience && <span className="block text-[#859397]">{later ? 'Sent when the post goes live.' : 'Sent as soon as you publish.'}</span>}
        </label>
        <label className="space-y-1 text-xs text-[#bac9cd]">
          Cover picture (optional) — best 1200×630
          <Input type="file" accept="image/jpeg,image/png,image/webp" className="w-full" onChange={(e) => setCover(e.target.files?.[0] ?? null)} />
          {existing?.coverUrl && !cover && (
            <span className="flex items-center gap-2 text-[#bac9cd]">
              <input type="checkbox" checked={removeCover} onChange={(e) => setRemoveCover(e.target.checked)} /> Remove the current picture
            </span>
          )}
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm text-[#e5e2e1] cursor-pointer">
        <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} /> Pin to the top of the news
      </label>
      <div className="flex gap-2">
        <Button variant="primary" loading={act.busy === 'save'} disabled={!title.trim() || !body.trim()} onClick={save}>
          {existing ? 'Save' : later ? 'Schedule' : 'Publish'}
        </Button>
        {onCancel && <Button onClick={onCancel}>Cancel</Button>}
      </div>
    </Card>
  );
};

const AlertsCard: React.FC = () => {
  const list = useApi(() => api.get<AdminAlert[]>('/api/admin/site-alerts'));
  const act = useAction();
  const [message, setMessage] = useState('');
  const [link, setLink] = useState('');
  const [tone, setTone] = useState('warning');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');

  const create = async () => {
    const ok = await act.run(
      'new',
      () => api.post('/api/admin/site-alerts', { message, link, tone, startsAt: fromLocalInput(startsAt), endsAt: fromLocalInput(endsAt) }),
      'The message is up.'
    );
    if (ok) {
      setMessage('');
      setLink('');
      setStartsAt('');
      setEndsAt('');
      list.reload();
    }
  };

  return (
    <Card className="space-y-3">
      <div>
        <h3 className="font-bold text-[#e5e2e1]">Urgent strip</h3>
        <p className="text-xs text-[#859397]">A short message at the top of every page, for example “Maintenance tonight 23:00–23:30”. People can close it.</p>
      </div>
      {act.error && <Alert>{act.error}</Alert>}
      {act.notice && <Alert tone="success">{act.notice}</Alert>}
      <Input className="w-full" placeholder="Message" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={300} />
      <div className="grid md:grid-cols-4 gap-3">
        <Select value={tone} onChange={(e) => setTone(e.target.value)} aria-label="Colour">
          <option value="info">Blue (information)</option>
          <option value="warning">Yellow (warning)</option>
          <option value="danger">Red (urgent)</option>
        </Select>
        <Input placeholder="Link (optional)" value={link} onChange={(e) => setLink(e.target.value)} />
        <label className="text-xs text-[#bac9cd] space-y-1">
          Starts (empty = now)
          <Input type="datetime-local" className="w-full" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        </label>
        <label className="text-xs text-[#bac9cd] space-y-1">
          Ends (empty = until you end it)
          <Input type="datetime-local" className="w-full" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
        </label>
      </div>
      <Button variant="primary" disabled={!message.trim()} loading={act.busy === 'new'} onClick={create}>
        Put it up
      </Button>
      {list.data?.length ? (
        <ul className="divide-y divide-[#2a2a2a]">
          {list.data.map((a) => (
            <li key={a.id} className="py-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Badge value={a.status} />
                  <span className="text-sm text-[#e5e2e1]">{a.message}</span>
                </div>
                <p className="text-xs text-[#859397] mt-1">
                  {date(a.startsAt)} → {a.endsAt ? date(a.endsAt) : 'until ended'}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                {a.status !== 'ended' && (
                  <Button disabled={act.busy === a.id} onClick={async () => (await act.run(a.id, () => api.post(`/api/admin/site-alerts/${a.id}/end`), 'Ended.')) && list.reload()}>
                    End now
                  </Button>
                )}
                <Button variant="danger" disabled={act.busy === a.id} onClick={async () => (await act.run(a.id, () => api.del(`/api/admin/site-alerts/${a.id}`))) && list.reload()}>
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
};

export const NewsPanel: React.FC = () => {
  const list = useApi(() => api.get<AdminPost[]>('/api/admin/news'));
  const act = useAction();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <Panel
      title="News & alerts"
      subtitle="Posts appear on the News page and Home. You can also send a post as a notification to everyone or a group, now or at a set time."
      actions={!creating && <Button variant="primary" onClick={() => setCreating(true)}>New post</Button>}
    >
      {act.error && <Alert>{act.error}</Alert>}
      {act.notice && <Alert tone="success">{act.notice}</Alert>}
      {creating && (
        <PostForm
          onCancel={() => setCreating(false)}
          onDone={() => {
            setCreating(false);
            list.reload();
          }}
        />
      )}
      <AlertsCard />
      {list.error && <Alert>{list.error}</Alert>}
      {list.loading && !list.data ? (
        <Loading />
      ) : list.data?.length ? (
        <div className="space-y-3">
          {list.data.map((p) =>
            editing === p.id ? (
              <PostForm
                key={p.id}
                existing={p}
                onCancel={() => setEditing(null)}
                onDone={() => {
                  setEditing(null);
                  list.reload();
                }}
              />
            ) : (
              <Card key={p.id}>
                <div className="flex flex-col md:flex-row gap-4">
                  {p.coverUrl && <img src={p.coverUrl} alt="" className="w-full md:w-44 aspect-[1200/630] object-cover rounded-lg" />}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-[#e5e2e1]">{p.title}</h4>
                      <Badge value={p.status} />
                      {p.pinned && <Badge value="pinned" />}
                      <Badge value={CATEGORIES[p.category] || p.category} />
                    </div>
                    <p className="text-xs text-[#859397]">
                      {p.status === 'scheduled' ? 'Goes live' : 'Published'} {date(p.publishAt)} · by {p.authorName}
                    </p>
                    <p className="text-xs text-[#bac9cd]">
                      {p.notifyAudience
                        ? p.notifiedAt
                          ? `Notification sent to ${AUDIENCES[p.notifyAudience].toLowerCase()} ${date(p.notifiedAt)}`
                          : `Notification to ${AUDIENCES[p.notifyAudience].toLowerCase()} when it goes live`
                        : 'No notification'}
                    </p>
                    <p className="text-sm text-[#bac9cd] line-clamp-2">{p.summary || p.body}</p>
                  </div>
                  <div className="flex md:flex-col gap-2 shrink-0">
                    <Button onClick={() => window.open(`/news/${p.id}`, '_blank', 'noopener')}>View</Button>
                    <Button onClick={() => setEditing(p.id)}>Edit</Button>
                    <Button
                      variant="danger"
                      disabled={act.busy === p.id}
                      onClick={async () => {
                        if (window.confirm(`Delete “${p.title}”?`) && (await act.run(p.id, () => api.del(`/api/admin/news/${p.id}`), 'Deleted.'))) list.reload();
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </Card>
            )
          )}
        </div>
      ) : (
        <Empty>No news posts yet.</Empty>
      )}
    </Panel>
  );
};
