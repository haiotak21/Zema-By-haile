// Artist Studio on real data: dashboard + analytics (plays, top songs, audience), from GET /api/artist/stats.
import React, { useState } from 'react';
import { api } from '../../../lib/api';
import { useApi } from '../../admin/live/ui';

export type RangeDays = 7 | 28 | 90 | 365;

export interface StudioSong {
  id: string;
  title: string;
  amharicTitle: string | null;
  coverUrl: string;
  status: 'approved' | 'pending' | 'rejected' | string;
  duration: number;
  plays: number;
  listeners: number;
  allTimePlays: number;
  likes: number;
  createdAt: string;
}

export interface StudioStats {
  artist: { id: string; stageName: string; imageUrl: string | null; verified: boolean } | null;
  rangeDays: number;
  totals?: {
    plays: number;
    playsPrev: number;
    playsChangePct: number | null;
    listeners: number;
    listenersPrev: number;
    listenersChangePct: number | null;
    allTimePlays: number;
    followers: number;
    newFollowers: number;
    likes: number;
    newLikes: number;
    songs: { live: number; pending: number; rejected: number };
  };
  series?: { day: string; plays: number; listeners: number }[];
  topSongs?: StudioSong[];
  countries?: { country: string | null; plays: number; listeners: number }[];
  hourly?: number[];
  audience?: { signedIn: number; guests: number };
}

export function useStudioStats(days: RangeDays) {
  return useApi(() => api.get<StudioStats>(`/api/artist/stats?days=${days}`), [days]);
}

// ---------------------------------------------------------------- helpers

const fmt = (v: number) => v.toLocaleString();
const compact = (v: number) => (v >= 10_000 ? new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(v) : fmt(v));
const RANGE_LABEL: Record<RangeDays, string> = { 7: '7 days', 28: '28 days', 90: '90 days', 365: '12 months' };
const shortDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const duration = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

let regionNames: Intl.DisplayNames | null = null;
try {
  regionNames = new Intl.DisplayNames(undefined, { type: 'region' });
} catch {
  regionNames = null;
}
const countryName = (code: string | null) => (code ? regionNames?.of(code) || code : 'Unknown location');

// ---------------------------------------------------------------- building blocks

const Shell: React.FC<{ eyebrow: string; title: string; subtitle?: string; actions?: React.ReactNode; children: React.ReactNode }> = ({
  eyebrow,
  title,
  subtitle,
  actions,
  children,
}) => (
  <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fadeIn">
    <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div>
        <p className="font-mono text-xs text-[#859397] uppercase tracking-tighter mb-2">{eyebrow}</p>
        <h2 className="text-4xl font-bold text-white tracking-tight">{title}</h2>
        {subtitle && <p className="text-[#bac9cd] mt-1 max-w-2xl text-sm">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </header>
    {children}
  </div>
);

const Box: React.FC<{ title?: string; hint?: string; className?: string; children: React.ReactNode }> = ({ title, hint, className = '', children }) => (
  <section className={`bg-[#1c1b1d] border border-[#3b494c]/40 rounded-2xl p-6 ${className}`}>
    {title && (
      <div className="mb-4">
        <h3 className="font-bold text-white">{title}</h3>
        {hint && <p className="text-xs text-[#859397] mt-0.5">{hint}</p>}
      </div>
    )}
    {children}
  </section>
);

export const RangePicker: React.FC<{ value: RangeDays; onChange: (d: RangeDays) => void }> = ({ value, onChange }) => (
  <div className="flex bg-[#201f22] rounded-full p-1 border border-[#3b494c]/40" role="group" aria-label="Date range">
    {([7, 28, 90, 365] as RangeDays[]).map((d) => (
      <button
        key={d}
        type="button"
        onClick={() => onChange(d)}
        aria-pressed={value === d}
        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
          value === d ? 'bg-[#00daf6] text-[#00363e]' : 'text-[#bac9cd] hover:text-white'
        }`}
      >
        {d === 365 ? '12M' : `${d}D`}
      </button>
    ))}
  </div>
);

const Change: React.FC<{ pct: number | null | undefined }> = ({ pct }) => {
  if (pct === undefined) return null;
  if (pct === null) return <span className="text-xs text-[#7ee0a1] font-semibold">new</span>;
  if (pct === 0) return <span className="text-xs text-[#859397]">no change</span>;
  const up = pct > 0;
  return (
    <span className={`text-xs font-semibold inline-flex items-center gap-0.5 ${up ? 'text-[#7ee0a1]' : 'text-[#ffb4ab]'}`}>
      <span className="material-symbols-outlined text-sm" aria-hidden>
        {up ? 'trending_up' : 'trending_down'}
      </span>
      {up ? '+' : ''}
      {pct}%
    </span>
  );
};

const Kpi: React.FC<{ label: string; value: number; pct?: number | null; hint?: string; icon: string }> = ({ label, value, pct, hint, icon }) => (
  <div className="bg-[#1c1b1d] border border-[#3b494c]/40 rounded-2xl p-5">
    <div className="flex items-center justify-between">
      <p className="text-[11px] uppercase tracking-wider text-[#bac9cd] font-semibold">{label}</p>
      <span className="material-symbols-outlined text-[#00daf6]/70 text-lg" aria-hidden>
        {icon}
      </span>
    </div>
    <p className="text-3xl font-bold text-white mt-2 tabular-nums">{compact(value)}</p>
    <div className="flex items-center gap-2 mt-1 min-h-[18px]">
      <Change pct={pct} />
      {hint && <span className="text-xs text-[#859397]">{hint}</span>}
    </div>
  </div>
);

/** Single-series bar chart: one hue, 4px rounded tops on the baseline, 2px gaps, hover tooltip. */
const Bars: React.FC<{
  data: { key: string; label: string; value: number }[];
  unit: string;
  height?: number;
  axis?: [string, string];
  ariaLabel: string;
}> = ({ data, unit, height = 180, axis, ariaLabel }) => {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const gap = data.length > 120 ? 0 : data.length > 60 ? 1 : 2;
  return (
    <div className="relative">
      <div className="absolute inset-x-0 top-0 flex justify-between text-[10px] text-[#859397] pointer-events-none">
        <span>{compact(max)}</span>
      </div>
      <div
        className="flex items-end border-b border-[#3b494c]/60 pt-4"
        style={{ height: height + 16, gap }}
        role="img"
        aria-label={ariaLabel}
        onMouseLeave={() => setHover(null)}
      >
        {data.map((d, i) => (
          <div key={d.key} className="flex-1 h-full flex items-end" onMouseEnter={() => setHover(i)}>
            <div
              className="w-full rounded-t-[4px]"
              style={{
                height: d.value ? Math.max(2, (d.value / max) * height) : 0,
                background: '#00daf6',
                opacity: hover === null || hover === i ? 1 : 0.4,
              }}
            />
          </div>
        ))}
      </div>
      {axis && (
        <div className="flex justify-between text-[10px] text-[#859397] mt-1.5">
          <span>{axis[0]}</span>
          <span>{axis[1]}</span>
        </div>
      )}
      {hover !== null && data[hover] && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 bg-[#131315] border border-[#3b494c] rounded-lg px-3 py-1.5 text-xs text-white pointer-events-none shadow-xl whitespace-nowrap">
          <span className="text-[#bac9cd]">{data[hover].label}</span> · <strong className="tabular-nums">{fmt(data[hover].value)}</strong> {unit}
        </div>
      )}
    </div>
  );
};

/** Horizontal bars with the name and value as text (never colour alone). */
const RankList: React.FC<{ rows: { key: string; label: React.ReactNode; value: number; sub?: string }[]; unit: string }> = ({ rows, unit }) => {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="flex justify-between text-sm mb-1 gap-3">
            <span className="text-[#e5e1e4] truncate">{r.label}</span>
            <span className="text-[#bac9cd] tabular-nums whitespace-nowrap">
              {fmt(r.value)} {unit}
              {r.sub && <span className="text-[#859397]"> · {r.sub}</span>}
            </span>
          </div>
          <div className="h-2 bg-[#2a2a2c] rounded-full overflow-hidden">
            <div className="h-full bg-[#00daf6] rounded-full" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
};

const StatusChip: React.FC<{ status: string }> = ({ status }) => {
  const map: Record<string, [string, string]> = {
    approved: ['Live', 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'],
    pending: ['In review', 'bg-amber-500/15 text-amber-300 border-amber-500/30'],
    rejected: ['Rejected', 'bg-red-500/15 text-red-300 border-red-500/30'],
  };
  const [label, cls] = map[status] || [status, 'bg-[#2a2a2c] text-[#bac9cd] border-[#3b494c]'];
  return <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider ${cls}`}>{label}</span>;
};

const Note: React.FC<{ tone?: 'error' | 'info'; children: React.ReactNode }> = ({ tone = 'info', children }) => (
  <div
    role={tone === 'error' ? 'alert' : 'status'}
    className={`rounded-xl px-4 py-3 text-sm border ${
      tone === 'error' ? 'bg-red-500/10 border-red-500/30 text-red-300' : 'bg-[#00daf6]/10 border-[#00daf6]/30 text-[#c8f6ff]'
    }`}
  >
    {children}
  </div>
);

const Empty: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-sm text-[#859397] py-10 text-center border border-dashed border-[#3b494c]/50 rounded-xl">{children}</p>
);

/** Loading / error / "no artist profile" states shared by every screen. */
function statsGate(stats: ReturnType<typeof useStudioStats>): React.ReactNode | null {
  if (stats.error) return <Note tone="error">Couldn't load your stats: {stats.error}</Note>;
  if (!stats.data) return <p className="text-sm text-[#859397] py-10 text-center">Loading your stats…</p>;
  if (!stats.data.artist)
    return (
      <Note>
        No artist profile is linked to this account, so there are no stats to show. Artist accounts get a profile when their
        application is approved.
      </Note>
    );
  return null;
}

const dailyBars = (series: NonNullable<StudioStats['series']>, metric: 'plays' | 'listeners', days: number) => {
  // 12 months of daily bars are too thin to read: group by week.
  if (days <= 90) return series.map((s) => ({ key: s.day, label: shortDay(s.day), value: s[metric] }));
  // Weeks end today, so the newest bar is always a full 7 days (only the oldest one can be partial).
  const weeks: { key: string; label: string; value: number }[] = [];
  for (let end = series.length; end > 0; end -= 7) {
    const chunk = series.slice(Math.max(0, end - 7), end);
    weeks.unshift({
      key: chunk[0].day,
      label: `Week of ${shortDay(chunk[0].day)}`,
      // Listeners can't be summed across days (same person counted twice); show the busiest day instead.
      value: metric === 'plays' ? chunk.reduce((a, s) => a + s.plays, 0) : Math.max(...chunk.map((s) => s.listeners)),
    });
  }
  return weeks;
};

// ---------------------------------------------------------------- screens

export const StudioDashboard: React.FC<{
  displayName?: string;
  onUpload: () => void;
  onManageMusic: () => void;
  onAnalytics: () => void;
  onEditProfile: () => void;
}> = ({ displayName, onUpload, onManageMusic, onAnalytics, onEditProfile }) => {
  const [days, setDays] = useState<RangeDays>(28);
  const stats = useStudioStats(days);
  const gate = statsGate(stats);
  const d = stats.data;
  const t = d?.totals;
  const name = d?.artist?.stageName || displayName || 'there';

  return (
    <Shell
      eyebrow="Artist Studio"
      title={`Welcome back, ${name}.`}
      subtitle={t ? `Here's how your music did in the last ${RANGE_LABEL[days]}, compared with the ${RANGE_LABEL[days]} before.` : undefined}
      actions={
        <>
          <RangePicker value={days} onChange={setDays} />
          <button
            type="button"
            onClick={onUpload}
            className="flex items-center gap-2 bg-[#00daf6] text-[#00363e] px-4 py-2 rounded-full text-sm font-bold hover:brightness-110 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden>
              add_circle
            </span>
            Upload song
          </button>
        </>
      }
    >
      {gate ||
        (t && d && (
          <>
            {t.songs.pending > 0 && (
              <Note>
                {t.songs.pending} {t.songs.pending === 1 ? 'song is' : 'songs are'} waiting for review. Songs go live after an admin
                approves them.
              </Note>
            )}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Kpi label="Plays" icon="play_circle" value={t.plays} pct={t.playsChangePct} />
              <Kpi label="Listeners" icon="headphones" value={t.listeners} pct={t.listenersChangePct} />
              <Kpi label="Followers" icon="group" value={t.followers} hint={`+${fmt(t.newFollowers)} new`} />
              <Kpi label="Song likes" icon="favorite" value={t.likes} hint={`+${fmt(t.newLikes)} new`} />
            </div>

            <div className="grid lg:grid-cols-3 gap-4">
              <Box title="Plays per day" hint={`Last ${RANGE_LABEL[days]} · Addis Ababa time`} className="lg:col-span-2">
                {t.plays === 0 ? (
                  <Empty>No plays in this period yet. Share your songs to get your first listeners.</Empty>
                ) : (
                  <Bars
                    data={dailyBars(d.series!, 'plays', days)}
                    unit="plays"
                    ariaLabel="Plays per day"
                    axis={[shortDay(d.series![0].day), shortDay(d.series![d.series!.length - 1].day)]}
                  />
                )}
                <button type="button" onClick={onAnalytics} className="mt-4 text-sm text-[#00daf6] hover:underline cursor-pointer">
                  See full analytics →
                </button>
              </Box>

              <Box title="Your catalog">
                <dl className="grid grid-cols-3 gap-2 text-center">
                  {[
                    ['Live', t.songs.live, 'text-[#7ee0a1]'],
                    ['In review', t.songs.pending, 'text-amber-300'],
                    ['Rejected', t.songs.rejected, 'text-[#ffb4ab]'],
                  ].map(([label, v, cls]) => (
                    <div key={label as string} className="bg-[#131315] rounded-xl py-3">
                      <dd className={`text-2xl font-bold ${cls}`}>{v as number}</dd>
                      <dt className="text-[11px] text-[#bac9cd] mt-0.5">{label}</dt>
                    </div>
                  ))}
                </dl>
                <p className="text-sm text-[#bac9cd] mt-4">
                  <strong className="text-white tabular-nums">{fmt(t.allTimePlays)}</strong> plays all time
                </p>
                <div className="flex flex-col gap-2 mt-4">
                  <button type="button" onClick={onManageMusic} className="text-left text-sm text-[#00daf6] hover:underline cursor-pointer">
                    Manage my music →
                  </button>
                  <button type="button" onClick={onEditProfile} className="text-left text-sm text-[#00daf6] hover:underline cursor-pointer">
                    Edit artist profile →
                  </button>
                </div>
              </Box>
            </div>

            <Box title="Top songs" hint={`By plays in the last ${RANGE_LABEL[days]}`}>
              <SongTable songs={(d.topSongs || []).slice(0, 5)} compactView />
            </Box>
          </>
        ))}
    </Shell>
  );
};

const SongTable: React.FC<{ songs: StudioSong[]; compactView?: boolean }> = ({ songs, compactView }) =>
  songs.length === 0 ? (
    <Empty>You haven't uploaded any songs yet.</Empty>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wider text-[#859397] border-b border-[#3b494c]/40">
            <th className="py-2 pr-3 font-semibold w-8">#</th>
            <th className="py-2 pr-3 font-semibold">Song</th>
            {!compactView && <th className="py-2 pr-3 font-semibold">Status</th>}
            <th className="py-2 pr-3 font-semibold text-right">Plays</th>
            <th className="py-2 pr-3 font-semibold text-right">Listeners</th>
            {!compactView && <th className="py-2 pr-3 font-semibold text-right">Likes</th>}
            <th className="py-2 font-semibold text-right">All time</th>
          </tr>
        </thead>
        <tbody>
          {songs.map((s, i) => (
            <tr key={s.id} className="border-b border-[#3b494c]/20 last:border-0">
              <td className="py-3 pr-3 text-[#859397] tabular-nums">{i + 1}</td>
              <td className="py-3 pr-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img src={s.coverUrl} alt="" className="w-10 h-10 rounded-md object-cover flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-white font-semibold truncate">{s.title}</p>
                    <p className="text-xs text-[#859397] truncate">
                      {s.amharicTitle ? `${s.amharicTitle} · ` : ''}
                      {duration(s.duration)}
                    </p>
                  </div>
                </div>
              </td>
              {!compactView && (
                <td className="py-3 pr-3">
                  <StatusChip status={s.status} />
                </td>
              )}
              <td className="py-3 pr-3 text-right text-white tabular-nums">{fmt(s.plays)}</td>
              <td className="py-3 pr-3 text-right text-[#bac9cd] tabular-nums">{fmt(s.listeners)}</td>
              {!compactView && <td className="py-3 pr-3 text-right text-[#bac9cd] tabular-nums">{fmt(s.likes)}</td>}
              <td className="py-3 text-right text-[#bac9cd] tabular-nums">{fmt(s.allTimePlays)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

export type AnalyticsTab = 'overview' | 'plays' | 'top_songs' | 'demographics';

export const StudioAnalytics: React.FC<{ tab: AnalyticsTab; onTab: (t: AnalyticsTab) => void }> = ({ tab, onTab }) => {
  const [days, setDays] = useState<RangeDays>(28);
  const [metric, setMetric] = useState<'plays' | 'listeners'>('plays');
  const stats = useStudioStats(days);
  const gate = statsGate(stats);
  const d = stats.data;
  const t = d?.totals;

  const TABS: [AnalyticsTab, string][] = [
    ['overview', 'Overview'],
    ['plays', 'Plays'],
    ['top_songs', 'Top songs'],
    ['demographics', 'Audience'],
  ];

  const peakHour = d?.hourly ? d.hourly.indexOf(Math.max(...d.hourly)) : -1;
  const known = (d?.countries || []).filter((c) => c.country);
  const unknownPlays = (d?.countries || []).filter((c) => !c.country).reduce((a, c) => a + c.plays, 0);
  const audienceTotal = (d?.audience?.signedIn || 0) + (d?.audience?.guests || 0);

  return (
    <Shell
      eyebrow="Studio Analytics"
      title="Analytics"
      subtitle={`Real numbers from your listeners. Last ${RANGE_LABEL[days]}, Addis Ababa time.`}
      actions={
        <>
          <RangePicker value={days} onChange={setDays} />
          <button
            type="button"
            onClick={() => stats.reload()}
            className="px-3 py-2 rounded-full text-xs font-bold bg-[#201f22] text-[#e5e1e4] border border-[#3b494c]/40 hover:border-[#00daf6] cursor-pointer"
          >
            Refresh
          </button>
        </>
      }
    >
      <nav className="flex gap-1 border-b border-[#3b494c]/40" aria-label="Analytics sections">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => onTab(key)}
            aria-current={tab === key ? 'page' : undefined}
            className={`px-4 py-2 text-sm font-semibold border-b-2 -mb-px transition-colors cursor-pointer ${
              tab === key ? 'border-[#00daf6] text-[#00daf6]' : 'border-transparent text-[#bac9cd] hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {gate ||
        (t && d && (
          <>
            {tab === 'overview' && (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <Kpi label="Plays" icon="play_circle" value={t.plays} pct={t.playsChangePct} hint={`vs ${fmt(t.playsPrev)} before`} />
                  <Kpi label="Listeners" icon="headphones" value={t.listeners} pct={t.listenersChangePct} hint={`vs ${fmt(t.listenersPrev)} before`} />
                  <Kpi
                    label="Plays per listener"
                    icon="repeat"
                    value={t.listeners ? Math.round((t.plays / t.listeners) * 10) / 10 : 0}
                    hint="How often people come back"
                  />
                  <Kpi label="New followers" icon="person_add" value={t.newFollowers} hint={`${fmt(t.followers)} in total`} />
                </div>
                <Box title="Plays per day" hint="Hover a bar for the exact number">
                  {t.plays === 0 ? (
                    <Empty>No plays in this period yet.</Empty>
                  ) : (
                    <Bars
                      data={dailyBars(d.series!, 'plays', days)}
                      unit="plays"
                      ariaLabel="Plays per day"
                      axis={[shortDay(d.series![0].day), shortDay(d.series![d.series!.length - 1].day)]}
                    />
                  )}
                </Box>
                <Box title="Top songs">
                  <SongTable songs={(d.topSongs || []).slice(0, 5)} compactView />
                </Box>
              </>
            )}

            {tab === 'plays' && (
              <>
                <Box>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <div>
                      <h3 className="font-bold text-white">{metric === 'plays' ? 'Plays' : 'Listeners'} over time</h3>
                      <p className="text-xs text-[#859397] mt-0.5">
                        {days > 90
                          ? metric === 'plays'
                            ? 'Weekly totals'
                            : 'Busiest day of each week (one listener is counted once per day)'
                          : 'Per day'}
                      </p>
                    </div>
                    <div className="flex bg-[#131315] rounded-full p-1 border border-[#3b494c]/40" role="group" aria-label="Metric">
                      {(['plays', 'listeners'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          aria-pressed={metric === m}
                          onClick={() => setMetric(m)}
                          className={`px-3 py-1 rounded-full text-xs font-bold capitalize cursor-pointer ${
                            metric === m ? 'bg-[#00daf6] text-[#00363e]' : 'text-[#bac9cd] hover:text-white'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                  {t.plays === 0 ? (
                    <Empty>No plays in this period yet.</Empty>
                  ) : (
                    <Bars
                      data={dailyBars(d.series!, metric, days)}
                      unit={metric}
                      height={220}
                      ariaLabel={`${metric} over time`}
                      axis={[shortDay(d.series![0].day), shortDay(d.series![d.series!.length - 1].day)]}
                    />
                  )}
                </Box>
                <Box
                  title="When people listen"
                  hint={peakHour >= 0 && t.plays > 0 ? `Busiest hour: ${String(peakHour).padStart(2, '0')}:00–${String((peakHour + 1) % 24).padStart(2, '0')}:00 Addis Ababa time` : 'Plays by hour of the day, Addis Ababa time'}
                >
                  {t.plays === 0 ? (
                    <Empty>No plays in this period yet.</Empty>
                  ) : (
                    <Bars
                      data={d.hourly!.map((v, h) => ({ key: String(h), label: `${String(h).padStart(2, '0')}:00`, value: v }))}
                      unit="plays"
                      height={140}
                      ariaLabel="Plays by hour of day"
                      axis={['00:00', '23:00']}
                    />
                  )}
                </Box>
              </>
            )}

            {tab === 'top_songs' && (
              <Box title="All your songs" hint={`Sorted by plays in the last ${RANGE_LABEL[days]}`}>
                <SongTable songs={d.topSongs || []} />
              </Box>
            )}

            {tab === 'demographics' && (
              <div className="grid lg:grid-cols-2 gap-4">
                <Box title="Where your listeners are" hint="Plays by country">
                  {t.plays === 0 ? (
                    <Empty>No plays in this period yet.</Empty>
                  ) : known.length === 0 ? (
                    <Empty>
                      Listener locations aren't available yet. They appear once the site runs behind Cloudflare (or another CDN that
                      reports the visitor's country).
                    </Empty>
                  ) : (
                    <>
                      <RankList
                        rows={known.slice(0, 10).map((c) => ({
                          key: c.country!,
                          label: countryName(c.country),
                          value: c.plays,
                          sub: `${fmt(c.listeners)} listeners`,
                        }))}
                        unit="plays"
                      />
                      {unknownPlays > 0 && <p className="text-xs text-[#859397] mt-4">{fmt(unknownPlays)} plays from an unknown location are not shown.</p>}
                    </>
                  )}
                </Box>
                <Box title="Who is listening" hint="Unique listeners in this period">
                  {audienceTotal === 0 ? (
                    <Empty>No listeners in this period yet.</Empty>
                  ) : (
                    <RankList
                      rows={[
                        {
                          key: 'signedIn',
                          label: 'Signed-in Zema members',
                          value: d.audience!.signedIn,
                          sub: `${Math.round((d.audience!.signedIn / audienceTotal) * 100)}%`,
                        },
                        {
                          key: 'guests',
                          label: 'Guests (not signed in)',
                          value: d.audience!.guests,
                          sub: `${Math.round((d.audience!.guests / audienceTotal) * 100)}%`,
                        },
                      ]}
                      unit="listeners"
                    />
                  )}
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <div className="bg-[#131315] rounded-xl p-4">
                      <p className="text-2xl font-bold text-white tabular-nums">{fmt(t.followers)}</p>
                      <p className="text-xs text-[#bac9cd] mt-0.5">Followers · +{fmt(t.newFollowers)} new</p>
                    </div>
                    <div className="bg-[#131315] rounded-xl p-4">
                      <p className="text-2xl font-bold text-white tabular-nums">{fmt(t.likes)}</p>
                      <p className="text-xs text-[#bac9cd] mt-0.5">Song likes · +{fmt(t.newLikes)} new</p>
                    </div>
                  </div>
                </Box>
              </div>
            )}
          </>
        ))}
    </Shell>
  );
};
