// Artist Studio → Earnings → "Payout details": where royalties are sent (bank account or telebirr).
import React, { useState } from 'react';
import { api } from '../../../lib/api';
import { useApi } from '../../admin/live/ui';

interface PayoutMethod {
  method: 'bank' | 'telebirr';
  accountHolderName: string;
  bankName: string | null;
  accountNumber: string | null;
  phone: string | null;
  updatedAt: string;
}
interface PayoutResponse {
  payoutMethod: PayoutMethod | null;
  banks: string[];
  needsPassword: boolean;
}

const field =
  'w-full bg-[#131315] border border-[#3b494c] rounded-lg py-2.5 px-3 text-sm text-white focus:border-[#00daf6] outline-none placeholder:text-[#bac9cd]/40';
const label = 'block font-mono text-[11px] text-[#bac9cd] uppercase tracking-wider mb-1';

export const PayoutDetailsCard: React.FC = () => {
  const q = useApi(() => api.get<PayoutResponse>('/api/artist/payout-method'));
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ method: 'bank' as 'bank' | 'telebirr', accountHolderName: '', bankName: '', accountNumber: '', phone: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const current = q.data?.payoutMethod;

  const startEdit = () => {
    setForm({
      method: current?.method || 'bank',
      accountHolderName: current?.accountHolderName || '',
      bankName: current?.bankName || '',
      accountNumber: current?.accountNumber || '',
      phone: current?.phone || '',
      password: '',
    });
    setError(null);
    setSaved(false);
    setEditing(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api.put<{ payoutMethod: PayoutMethod }>('/api/artist/payout-method', form);
      q.setData(q.data ? { ...q.data, payoutMethod: r.payoutMethod } : q.data);
      setEditing(false);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <section className="bg-[#1c1b1d] border border-[#3b494c]/40 rounded-2xl p-6">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="font-bold text-white">Payout details</h3>
          <p className="text-xs text-[#859397] mt-0.5">Where we send your royalties. Changing them needs your password, and we email you every time.</p>
        </div>
        {!editing && q.data && (
          <button
            type="button"
            onClick={startEdit}
            className="px-4 py-2 rounded-full text-xs font-bold bg-[#00daf6] text-[#00363e] hover:brightness-110 cursor-pointer whitespace-nowrap"
          >
            {current ? 'Change' : 'Add payout details'}
          </button>
        )}
      </div>

      {q.error && <p role="alert" className="text-sm text-red-300">{q.error}</p>}
      {q.loading && !q.data && <p className="text-sm text-[#859397]">Loading…</p>}
      {saved && !editing && (
        <p role="status" className="text-sm text-emerald-300 mb-3">
          Saved. We sent a confirmation email to your address.
        </p>
      )}

      {!editing && q.data && (
        current ? (
          <dl className="grid sm:grid-cols-3 gap-3 text-sm">
            <div className="bg-[#131315] rounded-xl p-3">
              <dt className="text-[11px] text-[#859397] uppercase tracking-wider">Method</dt>
              <dd className="text-white mt-1">{current.method === 'bank' ? current.bankName : 'telebirr'}</dd>
            </div>
            <div className="bg-[#131315] rounded-xl p-3">
              <dt className="text-[11px] text-[#859397] uppercase tracking-wider">{current.method === 'bank' ? 'Account number' : 'Phone'}</dt>
              <dd className="text-white mt-1 font-mono">{current.method === 'bank' ? current.accountNumber : current.phone}</dd>
            </div>
            <div className="bg-[#131315] rounded-xl p-3">
              <dt className="text-[11px] text-[#859397] uppercase tracking-wider">Account holder</dt>
              <dd className="text-white mt-1">{current.accountHolderName}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3">
            Add your payout details so we can pay your royalties.
          </p>
        )
      )}

      {editing && q.data && (
        <form onSubmit={save} className="space-y-3">
          <div className="flex gap-2" role="radiogroup" aria-label="Payout method">
            {(['bank', 'telebirr'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={form.method === m}
                onClick={() => setForm({ ...form, method: m })}
                className={`px-4 py-2 rounded-full text-xs font-bold border cursor-pointer ${
                  form.method === m ? 'bg-[#00daf6] text-[#00363e] border-[#00daf6]' : 'bg-[#131315] text-[#e5e1e4] border-[#3b494c]'
                }`}
              >
                {m === 'bank' ? 'Bank account' : 'telebirr'}
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className={label} htmlFor="po-name">Full name on the account</label>
              <input id="po-name" className={field} value={form.accountHolderName} onChange={set('accountHolderName')} placeholder="Exactly as your bank or telebirr shows it" autoComplete="name" />
            </div>
            {form.method === 'bank' ? (
              <>
                <div>
                  <label className={label} htmlFor="po-bank">Bank</label>
                  <select id="po-bank" className={field} value={form.bankName} onChange={set('bankName')}>
                    <option value="">Choose your bank</option>
                    {q.data.banks.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={label} htmlFor="po-acct">Account number</label>
                  <input id="po-acct" className={`${field} font-mono`} inputMode="numeric" value={form.accountNumber} onChange={set('accountNumber')} placeholder="1000123456789" />
                </div>
              </>
            ) : (
              <div className="sm:col-span-2">
                <label className={label} htmlFor="po-phone">telebirr phone number</label>
                <input id="po-phone" className={`${field} font-mono`} type="tel" inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="0911 234 567" autoComplete="tel" />
              </div>
            )}
            {q.data.needsPassword && (
              <div className="sm:col-span-2">
                <label className={label} htmlFor="po-pass">Your Zema password (to confirm it's you)</label>
                <input id="po-pass" className={field} type="password" autoComplete="current-password" value={form.password} onChange={set('password')} />
              </div>
            )}
          </div>

          {error && <p role="alert" className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg p-3">{error}</p>}
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => setEditing(false)} className="px-4 py-2 rounded-full text-xs font-bold bg-[#2a2a2c] text-[#e5e1e4] cursor-pointer">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="px-5 py-2 rounded-full text-xs font-bold bg-[#00daf6] text-[#00363e] hover:brightness-110 disabled:opacity-50 cursor-pointer">
              {busy ? 'Saving…' : 'Save payout details'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
};
