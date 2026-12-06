// The urgent message strip staff can put at the top of the app (maintenance, outages).
// Each message can be closed; it stays closed on this device.
import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../lib/api';
import { openLink } from '../lib/content';
import { tr } from '../utils/tr';

interface SiteAlert {
  id: string;
  message: string;
  link: string | null;
  tone: 'info' | 'warning' | 'danger';
}

const KEY = 'zema_closed_alerts';
const closedIds = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
};

const TONES: Record<string, string> = {
  info: 'bg-[#00ddfa]/15 border-[#00ddfa]/40 text-[#c8f6ff]',
  warning: 'bg-amber-500/15 border-amber-500/40 text-amber-100',
  danger: 'bg-red-600/90 border-red-400 text-white',
};

export const SiteAlertStrip: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [alerts, setAlerts] = useState<SiteAlert[]>([]);
  useEffect(() => {
    api
      .get<SiteAlert[]>('/api/site-alerts')
      .then((list) => setAlerts(list.filter((a) => !closedIds().includes(a.id))))
      .catch(() => {});
  }, []);
  if (!alerts.length) return null;
  const close = (id: string) => {
    localStorage.setItem(KEY, JSON.stringify([...closedIds(), id].slice(-50)));
    setAlerts((list) => list.filter((a) => a.id !== id));
  };
  return (
    <div className={`space-y-2 ${className}`}>
      {alerts.map((a) => (
        <div key={a.id} role="alert" className={`flex items-start gap-3 border rounded-xl px-4 py-2.5 text-sm ${TONES[a.tone] || TONES.warning}`}>
          <span className="flex-1">
            {a.message}
            {a.link && (
              <button type="button" onClick={() => openLink(a.link!)} className="ml-2 font-bold underline underline-offset-2 cursor-pointer">
                {tr('More')}
              </button>
            )}
          </span>
          <button type="button" onClick={() => close(a.id)} aria-label={tr('Dismiss')} className="opacity-70 hover:opacity-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
