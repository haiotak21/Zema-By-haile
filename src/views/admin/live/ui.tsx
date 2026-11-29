// Shared building blocks for the live (real-data) admin panels. Matches the admin theme colours.
import React, { useCallback, useEffect, useState } from 'react';

export function useApi<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await load());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, error, loading, reload, setData };
}

/** Runs an action, shows its error, and reports busy state (one action at a time per panel). */
export function useAction() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const run = async (key: string, fn: () => Promise<unknown>, success?: string) => {
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      await fn();
      if (success) setNotice(success);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return false;
    } finally {
      setBusy(null);
    }
  };
  return { busy, error, notice, run, clear: () => (setError(null), setNotice(null)) };
}

export const Panel: React.FC<{ title: string; subtitle?: string; actions?: React.ReactNode; children: React.ReactNode }> = ({
  title,
  subtitle,
  actions,
  children,
}) => (
  <div className="space-y-6 animate-fadeIn">
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div>
        <h2 className="text-3xl font-bold text-[#e5e2e1] tracking-tight">{title}</h2>
        {subtitle && <p className="text-[#bac9cd] mt-2 text-sm max-w-2xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
    {children}
  </div>
);

export const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`bg-[#201f1f] border border-[#2a2a2a] rounded-2xl p-5 ${className}`}>{children}</div>
);

export const Stat: React.FC<{ label: string; value: React.ReactNode; hint?: string; tone?: 'default' | 'warn' | 'good' }> = ({
  label,
  value,
  hint,
  tone = 'default',
}) => (
  <Card>
    <p className="text-[11px] uppercase tracking-wider text-[#bac9cd] font-semibold">{label}</p>
    <p className={`text-3xl font-bold mt-2 ${tone === 'warn' ? 'text-[#ffb4ab]' : tone === 'good' ? 'text-[#7ee0a1]' : 'text-[#e5e2e1]'}`}>{value}</p>
    {hint && <p className="text-xs text-[#859397] mt-1">{hint}</p>}
  </Card>
);

const BADGE: Record<string, string> = {
  pending: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  escalated: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  approved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  active: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  success: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  resolved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  rejected: 'bg-red-500/15 text-red-300 border-red-500/30',
  suspended: 'bg-red-500/15 text-red-300 border-red-500/30',
  failed: 'bg-red-500/15 text-red-300 border-red-500/30',
  high_risk: 'bg-red-500/15 text-red-300 border-red-500/30',
  urgent: 'bg-red-500/15 text-red-300 border-red-500/30',
  medium_risk: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  low_risk: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
};

export const Badge: React.FC<{ value: string }> = ({ value }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${
      BADGE[value.toLowerCase().replace(/\s+/g, '_')] || 'bg-[#2a2a2a] text-[#bac9cd] border-[#3b494c]/40'
    }`}
  >
    {value.replace(/_/g, ' ')}
  </span>
);

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'danger' | 'ghost'; loading?: boolean }
> = ({ variant = 'ghost', loading, children, className = '', disabled, ...rest }) => {
  const styles =
    variant === 'primary'
      ? 'bg-[#00daf6] text-[#131313] hover:brightness-110'
      : variant === 'danger'
        ? 'bg-red-500/15 text-red-300 border border-red-500/30 hover:bg-red-500/25'
        : 'bg-[#2a2a2a] text-[#e5e2e1] border border-[#3b494c]/40 hover:bg-[#353437]';
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      className={`px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${styles} ${className}`}
    >
      {loading ? 'Working…' : children}
    </button>
  );
};

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({ className = '', ...rest }) => (
  <input
    {...rest}
    className={`bg-[#131313] border border-[#3b494c]/50 rounded-lg px-3 py-2 text-sm text-[#e5e2e1] placeholder-[#859397] outline-none focus:border-[#00daf6] ${className}`}
  />
);

export const TextArea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({ className = '', ...rest }) => (
  <textarea
    {...rest}
    className={`bg-[#131313] border border-[#3b494c]/50 rounded-lg px-3 py-2 text-sm text-[#e5e2e1] placeholder-[#859397] outline-none focus:border-[#00daf6] ${className}`}
  />
);

export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({ className = '', children, ...rest }) => (
  <select
    {...rest}
    className={`bg-[#131313] border border-[#3b494c]/50 rounded-lg px-3 py-2 text-sm text-[#e5e2e1] outline-none focus:border-[#00daf6] cursor-pointer ${className}`}
  >
    {children}
  </select>
);

export const Alert: React.FC<{ tone?: 'error' | 'info' | 'success'; children: React.ReactNode }> = ({ tone = 'error', children }) => (
  <div
    role={tone === 'error' ? 'alert' : 'status'}
    className={`rounded-xl px-4 py-3 text-sm border ${
      tone === 'error'
        ? 'bg-red-500/10 border-red-500/30 text-red-300'
        : tone === 'success'
          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
          : 'bg-[#00daf6]/10 border-[#00daf6]/30 text-[#c8f6ff]'
    }`}
  >
    {children}
  </div>
);

export const Loading: React.FC = () => <p className="text-sm text-[#859397] py-8 text-center">Loading…</p>;

export const Empty: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-sm text-[#859397] py-10 text-center border border-dashed border-[#3b494c]/40 rounded-xl">{children}</p>
);

/** Shown above admin screens that are designs only and not connected to real data yet. */
export const PreviewBanner: React.FC<{ feature: string }> = ({ feature }) => (
  <div className="mb-6 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200 flex items-start gap-3">
    <span className="material-symbols-outlined text-amber-300 text-lg">construction</span>
    <span>
      <strong>Preview — sample data.</strong> {feature} is not connected to real data yet. Numbers and actions on this screen
      are for design only and change nothing.
    </span>
  </div>
);

export const fmt = (n: number | null | undefined) => (n ?? 0).toLocaleString();
export const date = (d: string | Date | null | undefined) => (d ? new Date(d).toLocaleString() : '—');
