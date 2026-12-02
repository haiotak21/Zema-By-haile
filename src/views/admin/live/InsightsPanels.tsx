// Live admin panels: overview/metrics, plays chart, system health, revenue, audit log.
import { TipsCard } from './TipsCard';
import React, { useState } from 'react';
import { api } from '../../../lib/api';
import { Panel, Card, Stat, Badge, Button, Alert, Loading, Empty, Select, useApi, fmt, date } from './ui';

interface Metrics {
  totalUsers: number;
  newUsers7d: number;
  activeArtists: number;
  totalSongs: number;
  totalStreams: number;
  plays24h: number;
  plays7d: number;
  proUsers: number;
  revenueEtb: number;
  pending: { songs: number; lyrics: number; applications: number; tickets: number; reports: number };
}
interface PlaysData {
  series: { day: string; plays: number }[];
  topSongs: { id: string; title: string; artistName: string; playCount: number }[];
}

/** Single-series daily bar chart: one hue, 4px rounded data-ends on the baseline, 2px gaps, hover tooltip. */
const PlaysChart: React.FC<{ series: PlaysData['series'] }> = ({ series }) => {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...series.map((s) => s.plays));
  const H = 160;
  return (
    <div className="relative">
      <div className="flex items-end gap-[2px] h-[160px] border-b border-[#3b494c]/60" role="img" aria-label="Plays per day">
        {series.map((s, i) => (
          <div
            key={s.day}
            className="flex-1 h-full flex items-end cursor-default"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            aria-label={`${s.day}: ${s.plays} plays`}
          >
            <div
              className="w-full rounded-t-[4px] transition-opacity"
              style={{
                height: s.plays ? Math.max(2, (s.plays / max) * H) : 0,
                background: '#00daf6',
                opacity: hover === null || hover === i ? 1 : 0.45,
              }}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-[#859397] mt-1">
        <span>{series[0]?.day}</span>
        <span>{series[series.length - 1]?.day}</span>
      </div>
      {hover !== null && (
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-[#131313] border border-[#3b494c] rounded-lg px-3 py-1.5 text-xs text-[#e5e2e1] pointer-events-none shadow-xl">
          <span className="text-[#bac9cd]">{series[hover].day}</span> · <strong>{fmt(series[hover].plays)}</strong> plays
        </div>
      )}
    </div>
  );
};

export const OverviewPanel: React.FC<{ onNavigate?: (tab: string) => void; showRevenue?: boolean }> = ({ onNavigate, showRevenue }) => {
  const metrics = useApi(() => api.get<Metrics>('/api/admin/metrics'));
  const [days, setDays] = useState(14);
  const plays = useApi(() => api.get<PlaysData>(`/api/admin/analytics/plays?days=${days}`), [days]);
  const m = metrics.data;

  const queue = m
    ? [
        { label: 'Songs awaiting review', n: m.pending.songs, tab: 'content' },
        { label: 'Lyrics awaiting review', n: m.pending.lyrics, tab: 'content' },
        { label: 'Artist applications', n: m.pending.applications, tab: 'artists' },
        { label: 'Open reports', n: m.pending.reports, tab: 'content' },
        { label: 'Open support tickets', n: m.pending.tickets, tab: 'support' },
      ]
    : [];

  return (
    <Panel
      title="Platform Overview"
      subtitle="Live numbers from the database."
      actions={<Button onClick={() => (metrics.reload(), plays.reload())}>Refresh</Button>}
    >
      {metrics.error && <Alert>{metrics.error}</Alert>}
      {metrics.loading && !m ? (
        <Loading />
      ) : m ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat label="Users" value={fmt(m.totalUsers)} hint={`+${fmt(m.newUsers7d)} in the last 7 days`} />
            <Stat label="Active artists" value={fmt(m.activeArtists)} hint={`${fmt(m.totalSongs)} approved songs`} />
            <Stat label="Plays (24h)" value={fmt(m.plays24h)} hint={`${fmt(m.plays7d)} in 7 days · ${fmt(m.totalStreams)} all time`} />
            {showRevenue ? (
              <Stat label="Revenue" value={`${fmt(m.revenueEtb)} ETB`} hint={`${fmt(m.proUsers)} active Pro subscribers`} />
            ) : (
              <Stat label="Pro subscribers" value={fmt(m.proUsers)} />
            )}
          </div>

          <Card>
            <h3 className="font-bold text-[#e5e2e1] mb-3">Needs attention</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {queue.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => onNavigate?.(q.tab)}
                  className="text-left p-3 rounded-xl bg-[#131313] border border-[#3b494c]/40 hover:border-[#00daf6]/60 cursor-pointer"
                >
                  <p className={`text-2xl font-bold ${q.n > 0 ? 'text-amber-300' : 'text-[#e5e2e1]'}`}>{fmt(q.n)}</p>
                  <p className="text-xs text-[#bac9cd] mt-1">{q.label}</p>
                </button>
              ))}
            </div>
          </Card>
        </>
      ) : null}

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-[#e5e2e1]">Plays per day</h3>
            <Select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Time range">
              <option value={7}>Last 7 days</option>
              <option value={14}>Last 14 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </Select>
          </div>
          {plays.error && <Alert>{plays.error}</Alert>}
          {plays.data ? <PlaysChart series={plays.data.series} /> : <Loading />}
        </Card>
        <Card>
          <h3 className="font-bold text-[#e5e2e1] mb-3">Top songs (all time)</h3>
          {plays.data?.topSongs.length ? (
            <table className="w-full text-sm">
              <tbody>
                {plays.data.topSongs.map((s, i) => (
                  <tr key={s.id} className="border-b border-[#2a2a2a] last:border-0">
                    <td className="py-2 pr-2 text-[#859397] w-6">{i + 1}</td>
                    <td className="py-2">
                      <p className="text-[#e5e2e1] truncate max-w-[180px]">{s.title}</p>
                      <p className="text-[11px] text-[#859397]">{s.artistName}</p>
                    </td>
                    <td className="py-2 text-right text-[#bac9cd] tabular-nums">{fmt(s.playCount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty>No plays yet.</Empty>
          )}
        </Card>
      </div>
    </Panel>
  );
};

interface Health {
  status: string;
  checkedAt: string;
  uptimeSeconds: number;
  database: { ok: boolean; latencyMs: number };
  memoryMb: { rss: number; heapUsed: number };
  integrations: Record<string, boolean>;
  node: string;
}

const INTEGRATION_LABELS: Record<string, string> = {
  mediaStorageR2: 'Cloudflare R2 media storage',
  geminiAI: 'Gemini AI',
  chapaPayments: 'Chapa payments',
};

export const HealthPanel: React.FC = () => {
  const { data, error, loading, reload } = useApi(() => api.get<Health>('/api/admin/system-health'));
  const uptime = (s: number) => `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
  return (
    <Panel title="System Status" subtitle="Live checks of this server and its integrations." actions={<Button onClick={reload}>Re-check</Button>}>
      {error && <Alert>{error}</Alert>}
      {loading && !data ? (
        <Loading />
      ) : data ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat label="Overall" value={<Badge value={data.status} />} hint={`Checked ${date(data.checkedAt)}`} />
            <Stat label="Database latency" value={`${data.database.latencyMs} ms`} tone={data.database.ok ? 'good' : 'warn'} hint={data.database.ok ? 'Connected' : 'Unreachable'} />
            <Stat label="Uptime" value={uptime(data.uptimeSeconds)} hint={`Node ${data.node}`} />
            <Stat label="Memory" value={`${data.memoryMb.rss} MB`} hint={`Heap ${data.memoryMb.heapUsed} MB`} />
          </div>
          <Card>
            <h3 className="font-bold text-[#e5e2e1] mb-3">Integrations</h3>
            <ul className="divide-y divide-[#2a2a2a]">
              {Object.entries(data.integrations).map(([k, ok]) => (
                <li key={k} className="flex items-center justify-between py-2 text-sm">
                  <span className="text-[#e5e2e1]">{INTEGRATION_LABELS[k] || k}</span>
                  <span className={`flex items-center gap-1.5 text-xs font-bold ${ok ? 'text-emerald-300' : 'text-amber-300'}`}>
                    <span className="material-symbols-outlined text-base">{ok ? 'check_circle' : 'error'}</span>
                    {ok ? 'Configured' : 'Not configured'}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </>
      ) : null}
    </Panel>
  );
};

interface Revenue {
  totalPlatformRevenueEtb: number;
  successfulPayments: number;
  revenueLast30DaysEtb: number;
  pendingArtistPayoutsEtb: number;
  paymentsConfigured: boolean;
  recentPayments: { id: string; txRef: string; plan: string; amount: number; currency: string; user: string; verifiedAt: string }[];
}

export const RevenuePanel: React.FC = () => {
  const { data, error, loading, reload } = useApi(() => api.get<Revenue>('/api/admin/revenue-payouts'));
  return (
    <Panel title="Revenue" subtitle="Verified Zema Pro payments (Chapa)." actions={<Button onClick={reload}>Refresh</Button>}>
      {error && <Alert>{error}</Alert>}
      {data && !data.paymentsConfigured && (
        <Alert tone="info">Payments are not configured yet. Set CHAPA_SECRET_KEY on the server to start accepting Pro subscriptions.</Alert>
      )}
      {loading && !data ? (
        <Loading />
      ) : data ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat label="Total revenue" value={`${fmt(data.totalPlatformRevenueEtb)} ETB`} />
            <Stat label="Last 30 days" value={`${fmt(data.revenueLast30DaysEtb)} ETB`} />
            <Stat label="Successful payments" value={fmt(data.successfulPayments)} />
            <Stat label="Unpaid artist royalties" value={`${fmt(data.pendingArtistPayoutsEtb)} ETB`} hint="From closed months" />
          </div>
          <RoyaltiesCard onChange={reload} />
          <TipsCard />
          <Card>
            <h3 className="font-bold text-[#e5e2e1] mb-3">Recent payments</h3>
            {data.recentPayments.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[11px] uppercase tracking-wider text-[#859397] border-b border-[#2a2a2a]">
                      <th className="py-2 pr-4">When</th>
                      <th className="py-2 pr-4">User</th>
                      <th className="py-2 pr-4">Plan</th>
                      <th className="py-2 pr-4 text-right">Amount</th>
                      <th className="py-2">Reference</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentPayments.map((p) => (
                      <tr key={p.id} className="border-b border-[#2a2a2a] last:border-0">
                        <td className="py-2 pr-4 text-[#bac9cd] whitespace-nowrap">{date(p.verifiedAt)}</td>
                        <td className="py-2 pr-4 text-[#e5e2e1]">{p.user}</td>
                        <td className="py-2 pr-4 text-[#bac9cd]">{p.plan}</td>
                        <td className="py-2 pr-4 text-right tabular-nums text-[#e5e2e1]">
                          {fmt(p.amount)} {p.currency}
                        </td>
                        <td className="py-2 font-mono text-[11px] text-[#859397]">{p.txRef}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>No payments yet.</Empty>
            )}
          </Card>
        </>
      ) : null}
    </Panel>
  );
};

interface AuditEntry {
  id: string;
  action: string;
  performer: string;
  targetId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export const AuditPanel: React.FC = () => {
  const { data, error, loading, reload } = useApi(() => api.get<AuditEntry[]>('/api/admin/audit-logs?limit=300'));
  const [filter, setFilter] = useState('');
  const rows = (data || []).filter((l) => !filter || l.action === filter);
  const actions = Array.from(new Set((data || []).map((l) => l.action))).sort();
  return (
    <Panel
      title="Audit Log"
      subtitle="Every staff and security action, newest first."
      actions={
        <>
          <Select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by action">
            <option value="">All actions</option>
            {actions.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </Select>
          <Button onClick={reload}>Refresh</Button>
        </>
      }
    >
      {error && <Alert>{error}</Alert>}
      {loading && !data ? (
        <Loading />
      ) : rows.length ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-[#859397] border-b border-[#2a2a2a]">
                <th className="py-2 pr-4">When</th>
                <th className="py-2 pr-4">Action</th>
                <th className="py-2 pr-4">By</th>
                <th className="py-2 pr-4">Target</th>
                <th className="py-2">Details</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((l) => (
                <tr key={l.id} className="border-b border-[#2a2a2a] last:border-0 align-top">
                  <td className="py-2 pr-4 text-[#bac9cd] whitespace-nowrap">{date(l.createdAt)}</td>
                  <td className="py-2 pr-4 font-mono text-[11px] text-[#00daf6]">{l.action}</td>
                  <td className="py-2 pr-4 text-[#e5e2e1]">{l.performer}</td>
                  <td className="py-2 pr-4 font-mono text-[11px] text-[#859397]">{l.targetId || '—'}</td>
                  <td className="py-2 font-mono text-[11px] text-[#859397] break-all">{l.metadata ? JSON.stringify(l.metadata) : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <Empty>No audit entries yet.</Empty>
      )}
    </Panel>
  );
};

// ---------------------------------------------------------------- Royalties (superadmin)

interface RoyaltyStatement {
  period: string;
  closed: boolean;
  closedAt?: string;
  sharePercent: number | null;
  revenueSantim: number;
  poolSantim: number;
  totalPlays: number;
  artists: {
    artistId: string;
    stageName: string;
    plays: number;
    amountSantim: number;
    payoutId?: string;
    status?: string;
    paidAt?: string | null;
    paymentReference?: string | null;
    payoutMethod?: {
      method: 'bank' | 'telebirr';
      accountHolderName: string;
      bankName: string | null;
      accountNumber: string | null;
      phone: string | null;
      updatedAt: string;
      changedRecently: boolean;
    } | null;
  }[];
}
interface RoyaltiesData {
  sharePercent: number | null;
  currentPeriod: string;
  statement: RoyaltyStatement;
  closedPeriods: { period: string; poolSantim: number; payouts: number; unpaidSantim: number; closedAt: string }[];
}

const etb = (santim: number) => `${(santim / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
const monthLabel = (p: string) => new Date(`${p}-15T12:00:00Z`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

const RoyaltiesCard: React.FC<{ onChange?: () => void }> = ({ onChange }) => {
  const [period, setPeriod] = useState<string>('');
  const q = useApi(() => api.get<RoyaltiesData>(`/api/admin/royalties${period ? `?period=${period}` : ''}`), [period]);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const [refs, setRefs] = useState<Record<string, string>>({});
  const d = q.data;
  const st = d?.statement;
  const monthOver = st ? new Date(`${st.period}-01T00:00:00+03:00`) < new Date(`${d!.currentPeriod}-01T00:00:00+03:00`) : false;

  const run = async (key: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(key);
    setMsg(null);
    try {
      await fn();
      setMsg({ tone: 'success', text: ok });
      q.reload();
      onChange?.(); // refresh the totals above (unpaid royalties)
    } catch (e) {
      setMsg({ tone: 'error', text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(null);
    }
  };

  const close = () => {
    if (!st) return;
    if (!window.confirm(`Close ${monthLabel(st.period)}? The amounts below are frozen and become payouts. This can't be undone.`)) return;
    run('close', () => api.post(`/api/admin/royalties/${st.period}/close`), `${monthLabel(st.period)} closed.`);
  };

  return (
    <Card>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-bold text-[#e5e2e1]">Artist royalties</h3>
          <p className="text-xs text-[#859397] mt-0.5">
            {d?.sharePercent
              ? `Artists get ${d.sharePercent}% of Pro revenue, split by plays from signed-in listeners.`
              : 'Pro revenue shared with artists by plays.'}
          </p>
        </div>
        <input
          type="month"
          aria-label="Month"
          value={period || st?.period || ''}
          max={d?.currentPeriod}
          onChange={(e) => setPeriod(e.target.value)}
          className="bg-[#131313] border border-[#3b494c]/50 rounded-lg px-3 py-2 text-sm text-[#e5e2e1] outline-none focus:border-[#00daf6]"
        />
      </div>

      {d && d.sharePercent === null && (
        <Alert tone="info">
          The artist revenue share isn't set yet. Decide the percentage, then set <code>ARTIST_REVENUE_SHARE_PERCENT</code> (for example{' '}
          <code>60</code>) in the server's environment and restart. Until then pools are 0 and months can't be closed.
        </Alert>
      )}
      {q.error && <Alert>{q.error}</Alert>}
      {msg && <Alert tone={msg.tone === 'error' ? 'error' : 'success'}>{msg.text}</Alert>}
      {q.loading && !d ? (
        <Loading />
      ) : st ? (
        <div className="space-y-4 mt-3">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Stat label={`${monthLabel(st.period)} revenue`} value={etb(st.revenueSantim)} hint="Spread over the days each payment covers" />
            <Stat label="Artist pool" value={etb(st.poolSantim)} hint={st.sharePercent ? `${st.sharePercent}% share` : 'Share not set'} />
            <Stat label="Counted plays" value={fmt(st.totalPlays)} />
            <Stat label="Status" value={st.closed ? 'Closed' : monthOver ? 'Ready to close' : 'In progress'} tone={st.closed ? 'good' : 'default'} />
          </div>

          {st.artists.length === 0 ? (
            <Empty>No counted plays in {monthLabel(st.period)}.</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wider text-[#859397] border-b border-[#2a2a2a]">
                    <th className="py-2 pr-4">Artist</th>
                    <th className="py-2 pr-4 text-right">Plays</th>
                    <th className="py-2 pr-4 text-right">Amount</th>
                    <th className="py-2 pr-4">Pay to</th>
                    {st.closed && <th className="py-2">Payout</th>}
                  </tr>
                </thead>
                <tbody>
                  {st.artists.map((a) => (
                    <tr key={a.artistId} className="border-b border-[#2a2a2a] last:border-0">
                      <td className="py-2 pr-4 text-[#e5e2e1]">{a.stageName}</td>
                      <td className="py-2 pr-4 text-right tabular-nums text-[#bac9cd]">{fmt(a.plays)}</td>
                      <td className="py-2 pr-4 text-right tabular-nums text-[#e5e2e1]">{etb(a.amountSantim)}</td>
                      <td className="py-2 pr-4 text-xs">
                        {a.payoutMethod ? (
                          <div className="space-y-0.5">
                            <p className="text-[#e5e2e1]">
                              {a.payoutMethod.method === 'bank' ? a.payoutMethod.bankName : 'telebirr'} ·{' '}
                              <span className="font-mono select-all">{a.payoutMethod.method === 'bank' ? a.payoutMethod.accountNumber : a.payoutMethod.phone}</span>
                            </p>
                            <p className="text-[#859397]">{a.payoutMethod.accountHolderName}</p>
                            {a.payoutMethod.changedRecently && (
                              <p className="text-amber-300" title="A hijacked account's first move is often to redirect payouts">
                                ⚠ Changed {new Date(a.payoutMethod.updatedAt).toLocaleDateString()} — confirm with the artist before paying
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#ffb4ab]">No payout details yet</span>
                        )}
                      </td>
                      {st.closed && (
                        <td className="py-2">
                          {a.status === 'paid' ? (
                            <span className="text-xs text-[#7ee0a1]">
                              Paid {a.paidAt ? new Date(a.paidAt).toLocaleDateString() : ''} · <span className="font-mono">{a.paymentReference}</span>
                            </span>
                          ) : a.payoutId ? (
                            <div className="flex gap-2 items-center">
                              <input
                                placeholder="Transfer reference"
                                value={refs[a.payoutId] || ''}
                                onChange={(e) => setRefs({ ...refs, [a.payoutId!]: e.target.value })}
                                className="bg-[#131313] border border-[#3b494c]/50 rounded-lg px-2 py-1 text-xs text-[#e5e2e1] outline-none focus:border-[#00daf6] w-40"
                              />
                              <Button
                                loading={busy === a.payoutId}
                                disabled={!refs[a.payoutId]?.trim()}
                                onClick={() =>
                                  run(a.payoutId!, () => api.post(`/api/admin/payouts/${a.payoutId}/paid`, { reference: refs[a.payoutId!] }), `Payout to ${a.stageName} recorded.`)
                                }
                              >
                                Mark paid
                              </Button>
                            </div>
                          ) : null}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!st.closed && (
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <p className="text-xs text-[#859397]">
                {monthOver
                  ? 'Closing freezes these numbers and creates a payout for each artist.'
                  : 'This month is still running — numbers will change. It can be closed after it ends (Addis Ababa time).'}
              </p>
              <Button variant="primary" loading={busy === 'close'} disabled={!monthOver || d?.sharePercent === null} onClick={close}>
                Close {monthLabel(st.period)}
              </Button>
            </div>
          )}

          {d!.closedPeriods.length > 0 && (
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#859397] font-semibold mb-2">Closed months</p>
              <div className="flex flex-wrap gap-2">
                {d!.closedPeriods.map((p) => (
                  <button
                    key={p.period}
                    type="button"
                    onClick={() => setPeriod(p.period)}
                    className={`text-xs px-3 py-1.5 rounded-lg border cursor-pointer ${
                      p.period === st.period ? 'border-[#00daf6] text-[#00daf6]' : 'border-[#3b494c]/50 text-[#bac9cd] hover:text-white'
                    }`}
                  >
                    {monthLabel(p.period)} · {p.unpaidSantim > 0 ? `${etb(p.unpaidSantim)} unpaid` : 'all paid'}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </Card>
  );
};
