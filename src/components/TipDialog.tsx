// "Send a tip": choose an amount, then pay on Chapa's page.
import React, { useState } from 'react';
import { X } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { tr } from '../utils/tr';

export interface TipInfo {
  available: boolean;
  min: number;
  max: number;
}

export const TipDialog: React.FC<{ artistId: string; artistName: string; info: TipInfo; onClose: () => void }> = ({ artistId, artistName, info, onClose }) => {
  const [amount, setAmount] = useState('50');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const n = Number(amount);
  const valid = Number.isInteger(n) && n >= info.min && n <= info.max;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api.post<{ checkoutUrl: string }>(`/api/artists/${artistId}/tip`, { amount: n, message });
      window.location.href = r.checkoutUrl;
    } catch (err) {
      setError(err instanceof ApiError && err.code === 'EMAIL_NOT_VERIFIED' ? tr('Please confirm your email address first (see Settings).') : err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form onSubmit={send} role="dialog" aria-modal="true" aria-label={tr('Send a tip')} className="w-full max-w-sm bg-[#1c1b1d] border border-white/10 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold text-white">{tr('Send a tip to {name}', { name: artistName })}</h3>
          <button type="button" onClick={onClose} aria-label={tr('Close')} className="p-1 text-[#bac9cd] cursor-pointer"><X className="w-5 h-5" /></button>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {[25, 50, 100, 500].map((a) => (
            <button key={a} type="button" onClick={() => setAmount(String(a))} className={`py-2 rounded-lg text-sm font-bold border cursor-pointer ${n === a ? 'border-[#00ddfa] text-[#00ddfa]' : 'border-[#3b494c] text-white'}`}>{a}</button>
          ))}
        </div>
        <label className="block text-sm text-[#bac9cd]">
          {tr('Amount in birr ({min} to {max})', { min: info.min, max: info.max.toLocaleString() })}
          <input type="number" inputMode="numeric" min={info.min} max={info.max} step={1} value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 w-full bg-[#131315] border border-[#3b494c] rounded-lg py-2.5 px-3 text-white outline-none focus:border-[#00ddfa]" />
        </label>
        <label className="block text-sm text-[#bac9cd]">
          {tr('Message to the artist (optional)')}
          <input value={message} maxLength={200} onChange={(e) => setMessage(e.target.value)} className="mt-1 w-full bg-[#131315] border border-[#3b494c] rounded-lg py-2.5 px-3 text-white outline-none focus:border-[#00ddfa]" />
        </label>
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        <button type="submit" disabled={!valid || busy} className="w-full py-3 rounded-xl bg-[#00ddfa] text-[#001f25] font-bold disabled:opacity-50 cursor-pointer">
          {busy ? tr('Opening Chapa…') : tr('Pay {n} ETB with Chapa', { n: valid ? n : '…' })}
        </button>
        <p className="text-xs text-[#859397]">{tr("The artist doesn't see your name. Zema collects tips and sends them to the artist.")}</p>
      </form>
    </div>
  );
};
