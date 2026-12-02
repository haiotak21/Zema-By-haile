// Data export: download plays, songs, users or payments as CSV for a date range (opens in Excel / Google Sheets).
import React, { useState } from 'react';

const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (n: number) => new Date(Date.now() - n * 86400_000).toISOString().slice(0, 10);

const EXPORTS = [
  { kind: 'plays', title: 'Plays per day', text: 'Date, number of plays and unique listeners for each day.', superOnly: false },
  { kind: 'songs', title: 'Songs', text: 'Every song with plays in the period, all-time plays, likes and status.', superOnly: false },
  { kind: 'users', title: 'New users', text: 'Accounts created in the period: name, email, role, Pro status.', superOnly: false },
  { kind: 'payments', title: 'Payments', text: 'Every Pro payment in the period, with amount, status and Chapa reference.', superOnly: true },
  { kind: 'tips', title: 'Tips', text: 'Every tip to an artist in the period, and whether it was sent on to them.', superOnly: true },
] as const;

const field = 'bg-[#131315] border border-[#3b494c] rounded-lg py-2 px-3 text-sm text-white focus:border-[#00daf6] outline-none [color-scheme:dark]';

export const ExportPanel: React.FC<{ isSuperAdmin?: boolean }> = ({ isSuperAdmin = false }) => {
  const [from, setFrom] = useState(daysAgo(29));
  const [to, setTo] = useState(today());
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const download = async (kind: string) => {
    setBusy(kind);
    setError(null);
    try {
      const r = await fetch(`/api/admin/export/${kind}?from=${from}&to=${to}`, { credentials: 'include' });
      if (!r.ok) {
        const body = await r.json().catch(() => ({}));
        throw new Error(body.error || `Export failed (${r.status})`);
      }
      const blob = await r.blob();
      const name = /filename="([^"]+)"/.exec(r.headers.get('Content-Disposition') || '')?.[1] || `zema-${kind}.csv`;
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement('a'), { href: url, download: name });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const presets: [string, () => void][] = [
    ['Last 7 days', () => (setFrom(daysAgo(6)), setTo(today()))],
    ['Last 30 days', () => (setFrom(daysAgo(29)), setTo(today()))],
    ['This month', () => (setFrom(today().slice(0, 8) + '01'), setTo(today()))],
    ['Last 12 months', () => (setFrom(daysAgo(364)), setTo(today()))],
  ];

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-3xl font-bold text-white tracking-tight">Data export</h2>
        <p className="text-sm text-[#bac9cd] mt-1">Download Zema data as CSV files to open in Excel or Google Sheets. Every export is recorded in the audit log.</p>
      </header>

      <section className="bg-[#1c1b1d] border border-[#3b494c]/40 rounded-2xl p-5 flex flex-wrap items-end gap-4">
        <label className="text-sm">
          <span className="block text-[#bac9cd] mb-1">From</span>
          <input type="date" className={field} value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="text-sm">
          <span className="block text-[#bac9cd] mb-1">To</span>
          <input type="date" className={field} value={to} min={from} max={today()} onChange={(e) => setTo(e.target.value)} />
        </label>
        <div className="flex flex-wrap gap-2">
          {presets.map(([label, fn]) => (
            <button key={label} type="button" onClick={fn} className="px-3 py-2 rounded-full text-xs font-bold bg-[#2a2a2c] text-[#bac9cd] hover:text-white cursor-pointer">
              {label}
            </button>
          ))}
        </div>
      </section>

      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}

      <div className="grid md:grid-cols-2 gap-4">
        {EXPORTS.filter((x) => isSuperAdmin || !x.superOnly).map((x) => (
          <section key={x.kind} className="bg-[#1c1b1d] border border-[#3b494c]/40 rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div>
              <h3 className="font-bold text-white">{x.title}</h3>
              <p className="text-sm text-[#bac9cd] mt-1">{x.text}</p>
            </div>
            <button
              type="button"
              onClick={() => download(x.kind)}
              disabled={busy !== null}
              className="self-start flex items-center gap-2 px-4 py-2 rounded-full bg-[#00daf6] text-[#00363e] font-bold text-sm disabled:opacity-50 cursor-pointer"
            >
              <span className="material-symbols-outlined text-base" aria-hidden>download</span>
              {busy === x.kind ? 'Preparing…' : `Download ${x.title.toLowerCase()} CSV`}
            </button>
          </section>
        ))}
      </div>
    </div>
  );
};
