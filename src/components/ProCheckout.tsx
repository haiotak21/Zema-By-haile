// Zema Pro checkout: prices come from the server; payment happens on Chapa's hosted page
// (Telebirr, CBE Birr, M-Pesa, cards). Pro is activated only after the server verifies the payment.
import { tr } from '../utils/tr';
import React, { useEffect, useState } from 'react';
import { Crown, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, ApiError } from '../lib/api';

interface Plan {
  id: 'pro_monthly' | 'pro_yearly';
  name: string;
  amount: number;
  currency: string;
  durationDays: number;
}

export const ProCheckoutModal: React.FC<{ isOpen: boolean; onClose: () => void; initialPlan?: Plan['id'] }> = ({
  isOpen,
  onClose,
  initialPlan = 'pro_monthly',
}) => {
  const { user } = useAuth();
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [configured, setConfigured] = useState(true);
  const [planId, setPlanId] = useState<Plan['id']>(initialPlan);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setPlanId(initialPlan);
    let done = false;
    // Never leave people looking at "Loading prices…": after 12 seconds, say so and offer a retry.
    const slow = setTimeout(() => !done && setError(tr('The prices are taking too long to load. Check your connection and try again.')), 12_000);
    api
      .get<{ configured: boolean; plans: Plan[] }>('/api/payments/plans')
      .then((d) => {
        done = true;
        setError(null);
        setPlans(d.plans);
        setConfigured(d.configured);
      })
      .catch((e) => ((done = true), setError(e.message)))
      .finally(() => clearTimeout(slow));
    return () => clearTimeout(slow);
  }, [isOpen, initialPlan, attempt]);
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  const signedIn = Boolean(user && user.role !== 'guest');

  const startCheckout = async () => {
    setBusy(true);
    setError(null);
    try {
      const { checkoutUrl } = await api.post<{ checkoutUrl: string }>('/api/payments/checkout', { plan: planId });
      window.location.assign(checkoutUrl); // Chapa hosted checkout; it redirects back with ?payment=<txRef>
    } catch (e) {
      setError(e instanceof ApiError && e.status === 401 ? 'Please sign in first.' : e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" role="dialog" aria-modal="true" aria-label={tr('Upgrade to Zema Pro')}>
      <div className="w-full max-w-md bg-[#1c1b1d] border border-[#00ddfa]/30 rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-[#00ddfa]" />
            <h3 className="text-base font-extrabold text-white">{tr('Upgrade to Zema Pro')}</h3>
          </div>
          <button onClick={onClose} aria-label={tr('Close')} className="text-[#bac9cd] hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {user?.isPro && (
          <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3">
            You already have Pro{(user as any).proExpiresAt ? ` until ${new Date((user as any).proExpiresAt).toLocaleDateString()}` : ''}. Paying again adds time.
          </p>
        )}

        {plans && !configured ? (
          <div className="space-y-2 text-sm text-[#bac9cd]">
            <p className="text-white font-bold">{tr('Zema Pro is coming soon')}</p>
            <p>{tr("We're getting payments ready. Everything you use today stays free: listening, downloads, playlists and likes.")}</p>
          </div>
        ) : (
        <>
        <div className="grid grid-cols-2 gap-3">
          {(plans || []).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPlanId(p.id)}
              className={`p-4 rounded-2xl border text-left cursor-pointer ${planId === p.id ? 'border-[#00ddfa] bg-[#00ddfa]/10' : 'border-white/10 bg-[#131315] hover:border-white/30'}`}
            >
              <p className="text-xs font-bold text-white">{p.id === 'pro_yearly' ? 'Yearly' : 'Monthly'}</p>
              <p className="text-lg font-extrabold text-[#00ddfa] mt-1">
                {p.amount.toLocaleString()} {p.currency}
              </p>
              <p className="text-[10px] text-[#bac9cd]">
                {p.id === 'pro_yearly' ? `≈ ${Math.round(p.amount / 12).toLocaleString()} ${p.currency} / month` : 'billed every 30 days'}
              </p>
            </button>
          ))}
          {!plans && !error && <p className="col-span-2 text-xs text-[#bac9cd]">{tr('Loading prices…')}</p>}
        </div>

        <p className="text-[11px] text-[#bac9cd]">
          {tr('Pay on Chapa with Telebirr, CBE Birr, M-Pesa or a bank card. 70% of Pro money goes to the artists you play. The AI music studio and Live Voice are coming soon for Pro members. Pro does not renew automatically.')}
        </p>
        </>
        )}

        {error && (
          <p className="text-xs text-red-300" role="alert">
            {error}{' '}
            <button type="button" onClick={() => (setPlans(null), setAttempt((a) => a + 1))} className="underline font-bold cursor-pointer">
              {tr('Try again')}
            </button>
          </p>
        )}

        {plans && !configured ? (
          <button type="button" onClick={onClose} className="w-full py-3 bg-[#2a2a2c] text-white font-bold text-xs rounded-xl cursor-pointer">
            {tr('OK')}
          </button>
        ) : signedIn ? (
          <button
            onClick={startCheckout}
            disabled={busy || !configured || !plans}
            className="w-full py-3.5 bg-[#00ddfa] text-[#001f25] font-extrabold text-xs rounded-xl shadow-xl hover:brightness-110 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {busy ? tr('Opening secure checkout…') : tr('Continue to secure payment')}
          </button>
        ) : (
          <p className="text-xs text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">Please sign in or create an account first, then upgrade.</p>
        )}
      </div>
    </div>
  );
};

/** Drop-in "Upgrade" button that opens the checkout modal. */
export const UpgradeToProButton: React.FC<{ className?: string; children?: React.ReactNode }> = ({ className, children }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {children || tr('Upgrade to Zema Pro')}
      </button>
      <ProCheckoutModal isOpen={open} onClose={() => setOpen(false)} />
    </>
  );
};
