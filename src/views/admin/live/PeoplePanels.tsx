// Live admin panels: support tickets, announcements, staff (admins) and the signed-in admin's own security.
import { TwoStepCard } from './TwoStepCard';
import React, { useState } from 'react';
import { api } from '../../../lib/api';
import type { User } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import { Panel, Card, Badge, Button, Alert, Loading, Empty, Input, Select, TextArea, useApi, useAction, date } from './ui';

interface TicketMessage {
  from: string;
  author: string;
  text: string;
  at: string;
}
interface Ticket {
  id: string;
  ticketNo: string;
  user: string;
  category: string;
  priority: string;
  status: string;
  title: string;
  description: string | null;
  messages: TicketMessage[];
  internalNotes?: { author: string; text: string; at: string }[];
  opened: string;
  createdAt: string;
}

export const TicketsPanel: React.FC = () => {
  const [status, setStatus] = useState('');
  const list = useApi(() => api.get<Ticket[]>(`/api/admin/support-tickets${status ? `?status=${encodeURIComponent(status)}` : ''}`), [status]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [note, setNote] = useState('');
  const act = useAction();
  const selected = list.data?.find((t) => t.id === selectedId) || null;

  const update = async (patch: Record<string, string>, msg: string) => {
    if (!selected) return;
    const ok = await act.run('t', () => api.patch(`/api/admin/support-tickets/${selected.id}`, patch), msg);
    if (ok) {
      setReply('');
      setNote('');
      list.reload();
    }
  };

  return (
    <Panel
      title="Support Tickets"
      subtitle="Tickets opened by listeners and artists. Replies are visible to the user; internal notes are staff-only."
      actions={
        <>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status filter">
            <option value="">All statuses</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In progress</option>
            <option value="Resolved">Resolved</option>
          </Select>
          <Button onClick={list.reload}>Refresh</Button>
        </>
      }
    >
      {list.error && <Alert>{list.error}</Alert>}
      {act.error && <Alert>{act.error}</Alert>}
      {act.notice && <Alert tone="success">{act.notice}</Alert>}
      <div className="grid lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2 space-y-2">
          {list.loading && !list.data ? (
            <Loading />
          ) : list.data?.length ? (
            list.data.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`w-full text-left p-4 rounded-xl border cursor-pointer ${
                  selectedId === t.id ? 'bg-[#2a2a2a] border-[#00daf6]/60' : 'bg-[#201f1f] border-[#2a2a2a] hover:border-[#3b494c]'
                }`}
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-[11px] text-[#859397]">{t.ticketNo}</span>
                  <Badge value={t.status} />
                  {t.priority === 'Urgent' && <Badge value="Urgent" />}
                </div>
                <p className="font-bold text-[#e5e2e1] mt-1 truncate">{t.title}</p>
                <p className="text-xs text-[#bac9cd]">
                  {t.user} · {t.category} · {t.opened}
                </p>
              </button>
            ))
          ) : (
            <Empty>No tickets.</Empty>
          )}
        </div>
        <div className="lg:col-span-3">
          {selected ? (
            <Card className="space-y-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <p className="font-mono text-xs text-[#859397]">{selected.ticketNo}</p>
                  <h3 className="text-xl font-bold text-[#e5e2e1]">{selected.title}</h3>
                  <p className="text-xs text-[#bac9cd]">
                    {selected.user} · opened {date(selected.createdAt)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Select value={selected.priority} onChange={(e) => update({ priority: e.target.value }, 'Priority updated.')} aria-label="Priority">
                    <option>Urgent</option>
                    <option>Normal</option>
                    <option>Low</option>
                  </Select>
                  <Select value={selected.status} onChange={(e) => update({ status: e.target.value }, 'Status updated.')} aria-label="Status">
                    <option>Assigned</option>
                    <option>In Progress</option>
                    <option>Resolved</option>
                  </Select>
                </div>
              </div>
              {selected.description && <p className="text-sm text-[#bac9cd] whitespace-pre-wrap">{selected.description}</p>}
              <div className="space-y-2">
                {selected.messages.map((m, i) => (
                  <div key={i} className={`p-3 rounded-xl text-sm ${m.from === 'staff' ? 'bg-[#00daf6]/10 border border-[#00daf6]/20' : 'bg-[#131313]'}`}>
                    <p className="text-[11px] text-[#859397] mb-1">
                      {m.author} · {date(m.at)}
                    </p>
                    <p className="text-[#e5e2e1] whitespace-pre-wrap">{m.text}</p>
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                <TextArea className="w-full" rows={3} placeholder="Reply to the user…" value={reply} onChange={(e) => setReply(e.target.value)} />
                <div className="flex gap-2 flex-wrap">
                  <Button variant="primary" disabled={!reply.trim()} loading={act.busy === 't'} onClick={() => update({ reply }, 'Reply sent.')}>
                    Send reply
                  </Button>
                  <Button disabled={!reply.trim()} onClick={() => update({ reply, status: 'Resolved' }, 'Reply sent and ticket resolved.')}>
                    Reply &amp; resolve
                  </Button>
                </div>
              </div>
              <div className="border-t border-[#2a2a2a] pt-4 space-y-2">
                <p className="text-[11px] uppercase tracking-wider text-[#859397] font-semibold">Internal notes (staff only)</p>
                {(selected.internalNotes || []).map((n, i) => (
                  <p key={i} className="text-xs text-[#bac9cd]">
                    <span className="text-[#859397]">
                      {n.author} · {date(n.at)}:
                    </span>{' '}
                    {n.text}
                  </p>
                ))}
                <div className="flex gap-2">
                  <Input className="flex-1" placeholder="Add a note…" value={note} onChange={(e) => setNote(e.target.value)} />
                  <Button disabled={!note.trim()} onClick={() => update({ internalNote: note }, 'Note added.')}>
                    Add note
                  </Button>
                </div>
              </div>
            </Card>
          ) : (
            <Empty>Select a ticket to read and reply.</Empty>
          )}
        </div>
      </div>
    </Panel>
  );
};

interface Announcement {
  id: string;
  title: string;
  body: string;
  targetRole: string | null;
  createdAt: string;
}

export const AnnouncementsPanel: React.FC = () => {
  const list = useApi(() => api.get<Announcement[]>('/api/admin/announcements'));
  const act = useAction();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [target, setTarget] = useState('');

  const publish = async () => {
    const ok = await act.run('new', () => api.post('/api/admin/announcements', { title, body, targetRole: target || null }), 'Announcement published.');
    if (ok) {
      setTitle('');
      setBody('');
      list.reload();
    }
  };

  return (
    <Panel title="Announcements" subtitle="Shown to signed-in users in the app.">
      {act.error && <Alert>{act.error}</Alert>}
      {act.notice && <Alert tone="success">{act.notice}</Alert>}
      <Card className="space-y-3">
        <h3 className="font-bold text-[#e5e2e1]">New announcement</h3>
        <Input className="w-full" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
        <TextArea className="w-full" rows={4} placeholder="Message" value={body} onChange={(e) => setBody(e.target.value)} maxLength={5000} />
        <div className="flex gap-2 items-center flex-wrap">
          <Select value={target} onChange={(e) => setTarget(e.target.value)} aria-label="Audience">
            <option value="">Everyone</option>
            <option value="listener">Listeners only</option>
            <option value="artist">Artists only</option>
            <option value="admin">Staff only</option>
          </Select>
          <Button variant="primary" disabled={!title.trim() || !body.trim()} loading={act.busy === 'new'} onClick={publish}>
            Publish
          </Button>
        </div>
      </Card>
      {list.error && <Alert>{list.error}</Alert>}
      {list.loading && !list.data ? (
        <Loading />
      ) : list.data?.length ? (
        <div className="space-y-3">
          {list.data.map((a) => (
            <Card key={a.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-[#e5e2e1]">{a.title}</h4>
                    <Badge value={a.targetRole ? `${a.targetRole}s` : 'everyone'} />
                  </div>
                  <p className="text-xs text-[#859397]">{date(a.createdAt)}</p>
                  <p className="text-sm text-[#bac9cd] mt-2 whitespace-pre-wrap">{a.body}</p>
                </div>
                <Button
                  variant="danger"
                  disabled={act.busy === a.id}
                  onClick={async () => {
                    if (window.confirm('Delete this announcement?') && (await act.run(a.id, () => api.del(`/api/admin/announcements/${a.id}`), 'Deleted.'))) list.reload();
                  }}
                >
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Empty>No announcements yet.</Empty>
      )}
    </Panel>
  );
};

type AdminUser = User & { status: string; twoStep?: boolean };

export const StaffPanel: React.FC = () => {
  const admins = useApi(async () => {
    const [a, s] = await Promise.all([api.get<AdminUser[]>('/api/admin/users?role=admin'), api.get<AdminUser[]>('/api/admin/users?role=superadmin')]);
    return [...s, ...a];
  });
  const act = useAction();
  const [email, setEmail] = useState('');
  const { user } = useAuth();

  const setRole = async (target: { email: string }, role: string, msg: string) => {
    const ok = await act.run(target.email, () => api.patch('/api/admin/users/role', { email: target.email, role }), msg);
    if (ok) admins.reload();
  };

  return (
    <Panel title="Staff Admins" subtitle="Admins can moderate content, review artists and handle support. Only superadmins manage staff.">
      {act.error && <Alert>{act.error}</Alert>}
      {act.notice && <Alert tone="success">{act.notice}</Alert>}
      <Card className="space-y-3">
        <h3 className="font-bold text-[#e5e2e1]">Add an admin</h3>
        <p className="text-xs text-[#bac9cd]">The person must already have a Zema account. They get admin access immediately.</p>
        <div className="flex gap-2 flex-wrap">
          <Input className="flex-1 min-w-[220px]" type="email" placeholder="their-email@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button
            variant="primary"
            disabled={!email.trim()}
            loading={act.busy === email}
            onClick={async () => {
              await setRole({ email: email.trim() }, 'admin', `${email.trim()} is now an admin.`);
              setEmail('');
            }}
          >
            Make admin
          </Button>
        </div>
      </Card>
      {admins.error && <Alert>{admins.error}</Alert>}
      {admins.loading && !admins.data ? (
        <Loading />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-[#859397] border-b border-[#2a2a2a]">
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {(admins.data || []).map((a) => (
                <tr key={a.id} className="border-b border-[#2a2a2a] last:border-0">
                  <td className="py-2 pr-4 text-[#e5e2e1]">{a.name}</td>
                  <td className="py-2 pr-4 text-[#bac9cd]">{a.email}</td>
                  <td className="py-2 pr-4">
                    <Badge value={a.role} />
                  </td>
                  <td className="py-2 pr-4">
                    <Badge value={a.status} />
                  </td>
                  <td className="py-2 text-right">
                    {a.twoStep && a.id !== user?.id && (
                      <Button
                        className="mr-2"
                        loading={act.busy === `2s-${a.id}`}
                        onClick={async () => {
                          if (window.confirm(`Turn off two-step login for ${a.email}? Only do this if you are sure it is really them asking.`) && (await act.run(`2s-${a.id}`, () => api.post(`/api/admin/users/${a.id}/reset-two-step`), 'Two-step login turned off for them.'))) admins.reload();
                        }}
                      >
                        Reset two-step
                      </Button>
                    )}
                    {a.role === 'admin' && a.id !== user?.id && (
                      <Button
                        variant="danger"
                        disabled={act.busy === a.email}
                        onClick={() => window.confirm(`Remove admin access from ${a.email}?`) && setRole(a, 'listener', `${a.email} is no longer an admin.`)}
                      >
                        Remove admin
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </Panel>
  );
};

/** Change password + sign out on every device, for the signed-in staff member. */
export const AccountSecurityPanel: React.FC = () => {
  const { logout } = useAuth();
  const act = useAction();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');

  return (
    <Panel title="Account Security" subtitle="Your own sign-in settings.">
      {act.error && <Alert>{act.error}</Alert>}
      {act.notice && <Alert tone="success">{act.notice}</Alert>}
      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="space-y-3">
          <h3 className="font-bold text-[#e5e2e1]">Change password</h3>
          <Input type="password" autoComplete="current-password" className="w-full" placeholder="Current password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          <Input type="password" autoComplete="new-password" className="w-full" placeholder="New password (min 8 characters)" value={next} onChange={(e) => setNext(e.target.value)} />
          <Input type="password" autoComplete="new-password" className="w-full" placeholder="Repeat new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          {next && confirm && next !== confirm && <p className="text-xs text-red-300">The new passwords don't match.</p>}
          <Button
            variant="primary"
            disabled={next.length < 8 || next !== confirm}
            loading={act.busy === 'pw'}
            onClick={async () => {
              if (await act.run('pw', () => api.post('/api/auth/change-password', { currentPassword: current, newPassword: next }), 'Password changed. Other devices were signed out.')) {
                setCurrent('');
                setNext('');
                setConfirm('');
              }
            }}
          >
            Update password
          </Button>
        </Card>
        <Card className="space-y-3">
          <h3 className="font-bold text-[#e5e2e1]">Sign out everywhere</h3>
          <p className="text-sm text-[#bac9cd]">Ends every session on every device, including this one. Use this if you think someone else has access.</p>
          <Button
            variant="danger"
            loading={act.busy === 'all'}
            onClick={async () => {
              if (window.confirm('Sign out on all devices?') && (await act.run('all', () => api.post('/api/auth/logout-all')))) logout();
            }}
          >
            Sign out on all devices
          </Button>
        </Card>
        <TwoStepCard />
      </div>
    </Panel>
  );
};
