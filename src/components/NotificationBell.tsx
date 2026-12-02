// Bell icon with unread count and a dropdown of the user's real notifications (GET /api/notifications).
import { tr } from '../utils/tr';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

const ICONS: Record<string, string> = {
  song_approved: 'check_circle',
  song_rejected: 'cancel',
  lyrics_approved: 'lyrics',
  lyrics_rejected: 'cancel',
  application_approved: 'verified',
  application_rejected: 'cancel',
  new_follower: 'person_add',
  payout_paid: 'payments',
  pro_activated: 'workspace_premium',
  copyright_takedown: 'gavel',
  support_reply: 'support_agent',
};

function timeAgo(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`;
  return new Date(iso).toLocaleDateString();
}

/** In-app navigation without a page reload (useUrlTab listens for popstate). */
function goTo(path: string) {
  if (window.location.pathname !== path) window.history.pushState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

const POLL_MS = 60_000;

export const NotificationBell: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { user } = useAuth();
  const signedIn = Boolean(user && user.role !== 'guest');
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<Notification[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const refreshCount = useCallback(() => {
    if (!signedIn || document.hidden) return;
    api
      .get<{ unread: number }>('/api/notifications/unread-count')
      .then((r) => setUnread(r.unread))
      .catch(() => {});
  }, [signedIn]);

  useEffect(() => {
    refreshCount();
    const t = setInterval(refreshCount, POLL_MS);
    const onVisible = () => !document.hidden && refreshCount();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refreshCount, user?.id]);

  // Close when clicking outside.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (!next) return;
    setError(null);
    try {
      const r = await api.get<{ unread: number; items: Notification[] }>('/api/notifications?limit=30');
      setItems(r.items);
      setUnread(r.unread);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const markAllRead = async () => {
    await api.post('/api/notifications/read', { all: true }).catch(() => {});
    setItems((list) => list?.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })) ?? null);
    setUnread(0);
  };

  const openItem = async (n: Notification) => {
    if (!n.readAt) {
      api.post('/api/notifications/read', { ids: [n.id] }).catch(() => {});
      setItems((list) => list?.map((x) => (x.id === n.id ? { ...x, readAt: new Date().toISOString() } : x)) ?? null);
      setUnread((u) => Math.max(0, u - 1));
    }
    if (n.link) {
      setOpen(false);
      goTo(n.link);
    }
  };

  if (!signedIn) return null;

  return (
    <div ref={box} className={`relative ${className}`}>
      <button
        type="button"
        onClick={toggle}
        aria-label={unread ? `Notifications, ${unread} unread` : tr('Notifications')}
        aria-expanded={open}
        className="relative w-9 h-9 flex items-center justify-center rounded-full text-[#bac9cd] hover:text-[#00ddfa] hover:bg-white/5 transition-colors cursor-pointer"
      >
        <span className="material-symbols-outlined">notifications</span>
        {unread > 0 && (
          <span className="absolute top-0.5 right-0.5 min-w-4 h-4 px-1 bg-[#ffb4ab] text-[#690005] text-[10px] flex items-center justify-center rounded-full font-bold">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={tr('Notifications')}
          className="absolute right-0 mt-2 w-[min(22rem,calc(100vw-1.5rem))] max-h-[min(28rem,calc(100dvh-6rem))] flex flex-col bg-[#1c1b1d] border border-white/10 rounded-2xl shadow-2xl z-[130] overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
            <p className="font-bold text-sm text-white">{tr('Notifications')}</p>
            {unread > 0 && (
              <button type="button" onClick={markAllRead} className="text-xs text-[#00ddfa] hover:underline cursor-pointer">
                {tr('Mark all as read')}
              </button>
            )}
          </div>
          <div className="overflow-y-auto">
            {error && <p className="p-4 text-sm text-red-300">{error}</p>}
            {!error && items === null && <p className="p-4 text-sm text-[#859397]">{tr('Loading…')}</p>}
            {items && items.length === 0 && (
              <p className="p-6 text-sm text-[#859397] text-center">{tr("No notifications yet. We'll let you know when something happens.")}</p>
            )}
            {items?.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => openItem(n)}
                className={`w-full text-left flex gap-3 px-4 py-3 border-b border-white/5 last:border-0 hover:bg-white/5 cursor-pointer ${n.readAt ? '' : 'bg-[#00ddfa]/5'}`}
              >
                <span className={`material-symbols-outlined text-[20px] mt-0.5 ${n.readAt ? 'text-[#859397]' : 'text-[#00ddfa]'}`} aria-hidden>
                  {ICONS[n.type] || 'notifications'}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm ${n.readAt ? 'text-[#bac9cd]' : 'text-white font-semibold'}`}>{n.title}</span>
                  {n.body && <span className="block text-xs text-[#859397] mt-0.5 line-clamp-2">{n.body}</span>}
                  <span className="block text-[11px] text-[#859397] mt-1">{timeAgo(n.createdAt)}</span>
                </span>
                {!n.readAt && <span className="w-2 h-2 rounded-full bg-[#00ddfa] mt-2 flex-shrink-0" aria-label="unread" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
