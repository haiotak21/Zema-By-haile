// Help & support: the user's own support tickets (conversation with the Zema team) and new requests.
// Used in Artist Studio and on the listener /support page. Staff answer from the admin panel.
import { tr } from '../utils/tr';
import React, { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { useApi } from '../views/admin/live/ui';
import { LEGAL } from '../config/legal';

interface Message {
  from: 'user' | 'staff';
  author: string;
  text: string;
  at: string;
}
interface Ticket {
  id: string;
  ticketNo: string;
  category: string;
  status: 'Assigned' | 'In Progress' | 'Resolved' | string;
  title: string;
  description: string | null;
  messages: Message[];
  createdAt: string;
  updatedAt: string;
}

const CATEGORIES: [string, string][] = [
  ['ARTIST', 'My songs, uploads or artist profile'],
  ['BILLING', 'Payments, Pro or royalties'],
  ['ACCOUNT', 'My account or sign-in'],
  ['OTHER', 'Something else'],
];
const catLabel = (c: string) => CATEGORIES.find(([k]) => k === c)?.[1] || c;
const statusLabel = (s: string) => (s === 'Resolved' ? 'Answered / closed' : s === 'In Progress' ? 'Being handled' : 'Waiting for the team');
const statusTone = (s: string) => (s === 'Resolved' ? 'text-emerald-300' : s === 'In Progress' ? 'text-[#00daf6]' : 'text-amber-300');
const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

const field = 'w-full bg-[#131315] border border-[#3b494c] rounded-lg py-2.5 px-3 text-sm text-white focus:border-[#00daf6] outline-none placeholder:text-[#bac9cd]/40';

export const SupportCenter: React.FC<{ title?: string; intro?: string; defaultCategory?: string }> = ({
  title = tr('Help & support'),
  intro = tr('Ask the Zema team anything. We usually answer within one working day, and you get a notification when we reply.'),
  defaultCategory = 'OTHER',
}) => {
  const list = useApi(() => api.get<Ticket[]>('/api/support/tickets'));
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ category: defaultCategory, title: '', description: '' });
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const tickets = list.data || [];
  const open = tickets.find((t) => t.id === openId) || null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [open?.messages.length, openId]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const t = await api.post<Ticket>('/api/support/tickets', form);
      list.setData([t, ...tickets]);
      setCreating(false);
      setForm({ category: defaultCategory, title: '', description: '' });
      setOpenId(t.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!open || !reply.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const t = await api.post<Ticket>(`/api/support/tickets/${open.id}/messages`, { text: reply.trim() });
      list.setData(tickets.map((x) => (x.id === t.id ? t : x)));
      setReply('');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight">{title}</h2>
          <p className="text-sm text-[#bac9cd] mt-1 max-w-2xl">{intro}</p>
        </div>
        {!creating && (
          <button type="button" onClick={() => (setCreating(true), setOpenId(null), setError(null))} className="px-5 py-2.5 rounded-full bg-[#00daf6] text-[#00363e] font-bold text-sm cursor-pointer">
            {tr('New request')}
          </button>
        )}
      </header>

      {list.error && <p role="alert" className="text-sm text-red-300">{list.error}</p>}

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-4">
        {/* Ticket list */}
        <section className="bg-[#1c1b1d] border border-[#3b494c]/40 rounded-2xl overflow-hidden" aria-label={tr('Your requests')}>
          {list.loading && !list.data ? (
            <p className="p-6 text-sm text-[#859397]">{tr('Loading…')}</p>
          ) : tickets.length === 0 ? (
            <p className="p-6 text-sm text-[#859397]">No requests yet. Press <strong className="text-white">{tr('New request')}</strong> to ask us something.</p>
          ) : (
            <ul className="divide-y divide-[#3b494c]/30">
              {tickets.map((t) => {
                const last = t.messages[t.messages.length - 1];
                const awaitingYou = last?.from === 'staff' && t.status !== 'Resolved';
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => (setOpenId(t.id), setCreating(false), setError(null))}
                      className={`w-full text-left px-4 py-3 hover:bg-white/5 cursor-pointer ${openId === t.id ? 'bg-[#00daf6]/5' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-white truncate">{t.title}</p>
                        <span className="font-mono text-[10px] text-[#859397]">{t.ticketNo}</span>
                      </div>
                      <p className="text-xs mt-0.5">
                        <span className={statusTone(t.status)}>{statusLabel(t.status)}</span>
                        {awaitingYou && <span className="text-[#00daf6]"> · New reply</span>}
                        <span className="text-[#859397]"> · {when(t.updatedAt)}</span>
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Detail / new request */}
        <section className="bg-[#1c1b1d] border border-[#3b494c]/40 rounded-2xl p-5 min-h-[320px]">
          {creating ? (
            <form onSubmit={create} className="space-y-3">
              <h3 className="font-bold text-white">{tr('New request')}</h3>
              <label className="block text-sm">
                <span className="text-[#bac9cd]">{tr('What is it about?')}</span>
                <select className={`${field} mt-1`} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map(([k, l]) => (
                    <option key={k} value={k}>{l}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                <span className="text-[#bac9cd]">{tr('Short summary')}</span>
                <input className={`${field} mt-1`} value={form.title} maxLength={200} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. My song was rejected but I own the rights" />
              </label>
              <label className="block text-sm">
                <span className="text-[#bac9cd]">{tr('Details')}</span>
                <textarea className={`${field} mt-1 min-h-[140px]`} value={form.description} maxLength={5000} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder={tr('Tell us what happened. Include song titles, payment references or dates if you have them.')} />
              </label>
              {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setCreating(false)} className="px-4 py-2 rounded-full text-sm font-bold bg-[#2a2a2c] cursor-pointer">{tr('Cancel')}</button>
                <button type="submit" disabled={busy || !form.title.trim()} className="px-5 py-2 rounded-full text-sm font-bold bg-[#00daf6] text-[#00363e] disabled:opacity-50 cursor-pointer">
                  {busy ? tr('Sending…') : tr('Send request')}
                </button>
              </div>
            </form>
          ) : open ? (
            <div className="flex flex-col h-full">
              <div className="border-b border-[#3b494c]/40 pb-3 mb-3">
                <p className="font-mono text-[11px] text-[#859397]">{open.ticketNo} · {catLabel(open.category)}</p>
                <h3 className="font-bold text-white text-lg">{open.title}</h3>
                <p className={`text-xs ${statusTone(open.status)}`}>{statusLabel(open.status)}</p>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto max-h-[420px] pr-1">
                {open.description && (
                  <div className="ml-auto max-w-[85%] bg-[#00daf6]/10 border border-[#00daf6]/20 rounded-2xl rounded-tr-sm px-4 py-2.5">
                    <p className="text-sm text-white whitespace-pre-wrap">{open.description}</p>
                    <p className="text-[10px] text-[#859397] mt-1">You · {when(open.createdAt)}</p>
                  </div>
                )}
                {open.messages.map((m, i) => (
                  <div
                    key={i}
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${m.from === 'user' ? 'ml-auto bg-[#00daf6]/10 border border-[#00daf6]/20 rounded-tr-sm' : 'bg-[#2a2a2c] border border-[#3b494c]/40 rounded-tl-sm'}`}
                  >
                    <p className="text-sm text-white whitespace-pre-wrap">{m.text}</p>
                    <p className="text-[10px] text-[#859397] mt-1">
                      {m.from === 'user' ? 'You' : `${m.author} · Zema team`} · {when(m.at)}
                    </p>
                  </div>
                ))}
                {open.messages.length === 0 && <p className="text-xs text-[#859397]">{tr("We'll reply here. You'll also get a notification.")}</p>}
                <div ref={endRef} />
              </div>
              <form onSubmit={send} className="mt-3 flex gap-2">
                <input className={field} value={reply} maxLength={5000} onChange={(e) => setReply(e.target.value)} placeholder={open.status === 'Resolved' ? tr('Write to reopen this request…') : tr('Write a reply…')} aria-label={tr('Reply')} />
                <button type="submit" disabled={busy || !reply.trim()} className="px-5 rounded-full text-sm font-bold bg-[#00daf6] text-[#00363e] disabled:opacity-50 cursor-pointer">
                  {tr('Send')}
                </button>
              </form>
              {error && <p role="alert" className="text-sm text-red-300 mt-2">{error}</p>}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center gap-2 py-10">
              <span className="material-symbols-outlined text-4xl text-[#859397]" aria-hidden>support_agent</span>
              <p className="text-sm text-[#bac9cd]">{tr('Choose a request to see the conversation, or start a new one.')}</p>
              <p className="text-xs text-[#859397]">
                {tr('You can also email')} <a href={`mailto:${LEGAL.supportEmail}`} className="text-[#00daf6] hover:underline">{LEGAL.supportEmail}</a>.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
