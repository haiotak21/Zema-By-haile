// Artist Studio → Revenue: this artist's estimated and closed royalty statements (GET /api/artist/earnings).
import React from 'react';
import { api } from '../../../lib/api';
import { useApi } from '../../admin/live/ui';
import { PayoutDetailsCard } from './PayoutDetails';

interface EarningsData {
  artist: { id: string; stageName: string } | null;
  sharePercent: number | null;
  estimates?: { period: string; plays: number; amountSantim: number | null }[];
  statements?: {
    id: string;
    period: string;
    plays: number;
    amountSantim: number;
    status: 'pending' | 'paid' | string;
    paidAt: string | null;
    paymentReference: string | null;
  }[];
  totals?: { paidSantim: number; unpaidSantim: number };
}

export const etb = (santim: number) =>
  `${(santim / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
const monthName = (period: string) =>
  new Date(`${period}-15T12:00:00Z`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

const Box: React.FC<{ title?: string; hint?: string; children: React.ReactNode; className?: string }> = ({ title, hint, children, className = '' }) => (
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

const TipsBox: React.FC = () => {
  const { data } = useApi(() =>
    api.get<{ totalEtb: number; waitingEtb: number; tips: { id: string; amount: number; message: string; verifiedAt: string; paidOutAt: string | null; payoutReference: string | null }[] }>('/api/artist/tips')
  );
  if (!data) return null;
  return (
    <Box title={`Tips · ${data.totalEtb.toLocaleString()} ETB`} hint={`${data.waitingEtb.toLocaleString()} ETB is waiting to be sent to you. Tips are separate from royalties.`}>
      {data.tips.length === 0 ? (
        <p className="text-sm text-[#859397]">No tips yet. Listeners can send one from your artist page.</p>
      ) : (
        <ul className="divide-y divide-[#3b494c]/20">
          {data.tips.map((t) => (
            <li key={t.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
              <span className="min-w-0"><strong className="text-white">{t.amount.toLocaleString()} ETB</strong> {t.message && <span className="text-[#bac9cd] break-words">“{t.message}”</span>}</span>
              <span className="text-xs text-[#859397] whitespace-nowrap">{new Date(t.verifiedAt).toLocaleDateString()} · {t.paidOutAt ? `Sent${t.payoutReference ? ` (${t.payoutReference})` : ''}` : 'Waiting'}</span>
            </li>
          ))}
        </ul>
      )}
    </Box>
  );
};

export const StudioEarnings: React.FC = () => {
  const { data, error, loading, reload } = useApi(() => api.get<EarningsData>('/api/artist/earnings'));

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fadeIn">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-[#859397] uppercase tracking-tighter mb-2">Artist Studio</p>
          <h2 className="text-4xl font-bold text-white tracking-tight">Earnings</h2>
          <p className="text-[#bac9cd] mt-1 max-w-2xl text-sm">
            {data?.sharePercent
              ? `Artists share ${data.sharePercent}% of Zema Pro revenue each month, split by how many times signed-in listeners played their songs.`
              : 'Your share of Zema Pro revenue, split by plays.'}
          </p>
        </div>
        <button
          type="button"
          onClick={reload}
          className="px-3 py-2 rounded-full text-xs font-bold bg-[#201f22] text-[#e5e1e4] border border-[#3b494c]/40 hover:border-[#00daf6] cursor-pointer self-start md:self-auto"
        >
          Refresh
        </button>
      </header>

      {error && (
        <p role="alert" className="rounded-xl px-4 py-3 text-sm border bg-red-500/10 border-red-500/30 text-red-300">
          Couldn't load your earnings: {error}
        </p>
      )}
      {loading && !data && <p className="text-sm text-[#859397] py-10 text-center">Loading…</p>}

      {data && !data.artist && (
        <p className="rounded-xl px-4 py-3 text-sm border bg-[#00daf6]/10 border-[#00daf6]/30 text-[#c8f6ff]">
          No artist profile is linked to this account.
        </p>
      )}

      {data?.artist && (
        <>
          {data.sharePercent === null && (
            <p className="rounded-xl px-4 py-3 text-sm border bg-amber-500/10 border-amber-500/30 text-amber-200">
              Earnings haven't started yet — Zema is finalising the artist revenue share. Your plays are already being counted and will
              be used once it starts.
            </p>
          )}

          <div className="grid sm:grid-cols-3 gap-4">
            {data.estimates?.map((e, i) => (
              <div key={e.period} className="bg-[#1c1b1d] border border-[#3b494c]/40 rounded-2xl p-5">
                <p className="text-[11px] uppercase tracking-wider text-[#bac9cd] font-semibold">
                  {monthName(e.period)} {i === 0 ? '· so far' : '· not closed yet'}
                </p>
                <p className="text-3xl font-bold text-white mt-2 tabular-nums">{e.amountSantim === null ? '—' : etb(e.amountSantim)}</p>
                <p className="text-xs text-[#859397] mt-1">
                  Estimate from {e.plays.toLocaleString()} counted plays. It changes until the month is closed.
                </p>
              </div>
            ))}
            <div className="bg-[#1c1b1d] border border-[#3b494c]/40 rounded-2xl p-5">
              <p className="text-[11px] uppercase tracking-wider text-[#bac9cd] font-semibold">Waiting to be paid</p>
              <p className="text-3xl font-bold text-white mt-2 tabular-nums">{etb(data.totals?.unpaidSantim ?? 0)}</p>
              <p className="text-xs text-[#859397] mt-1">{etb(data.totals?.paidSantim ?? 0)} paid to you so far</p>
            </div>
          </div>

          <PayoutDetailsCard />

          <TipsBox />

          <Box title="Monthly statements" hint="Final amounts for closed months. Payments are sent after a month is closed.">
            {data.statements?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[11px] uppercase tracking-wider text-[#859397] border-b border-[#3b494c]/40">
                      <th className="py-2 pr-3 font-semibold">Month</th>
                      <th className="py-2 pr-3 font-semibold text-right">Counted plays</th>
                      <th className="py-2 pr-3 font-semibold text-right">Amount</th>
                      <th className="py-2 pr-3 font-semibold">Status</th>
                      <th className="py-2 font-semibold">Transfer reference</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.statements.map((s) => (
                      <tr key={s.id} className="border-b border-[#3b494c]/20 last:border-0">
                        <td className="py-3 pr-3 text-white">{monthName(s.period)}</td>
                        <td className="py-3 pr-3 text-right tabular-nums text-[#bac9cd]">{s.plays.toLocaleString()}</td>
                        <td className="py-3 pr-3 text-right tabular-nums text-white font-semibold">{etb(s.amountSantim)}</td>
                        <td className="py-3 pr-3">
                          {s.status === 'paid' ? (
                            <span className="px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border-emerald-500/30">
                              Paid {s.paidAt ? new Date(s.paidAt).toLocaleDateString() : ''}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-300 border-amber-500/30">
                              To be paid
                            </span>
                          )}
                        </td>
                        <td className="py-3 font-mono text-xs text-[#859397]">{s.paymentReference || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-[#859397] py-8 text-center border border-dashed border-[#3b494c]/50 rounded-xl">
                No closed months yet. Your first statement appears after the month ends and Zema closes it.
              </p>
            )}
          </Box>

          <Box title="How earnings are calculated">
            <ul className="text-sm text-[#bac9cd] list-disc pl-5 space-y-1.5">
              <li>Each month, the artist share of Zema Pro revenue is put in a pool. Yearly plans count a twelfth in each month.</li>
              <li>The pool is divided by plays: if your songs got 2% of all counted plays, you get 2% of the pool.</li>
              <li>Only plays by signed-in listeners count. Plays of your own songs from your own account don't count.</li>
              <li>Fake plays (bots, paid streams, repeat-play tricks) are removed and can lead to suspension.</li>
              <li>Months follow Addis Ababa time. Payments go to the bank account or telebirr number in your payout details.</li>
            </ul>
          </Box>
        </>
      )}
    </div>
  );
};
