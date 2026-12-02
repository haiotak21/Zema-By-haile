// Standalone account pages reached from email links: confirm email, forgot password, reset password.
import { tr } from '../../utils/tr';
import React, { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import type { User } from '../../types';

/** Reads ?token=… once, then removes it from the address bar (so it isn't kept in history). */
function useTokenFromUrl(): string {
  const [token] = useState(() => new URLSearchParams(window.location.search).get('token') || '');
  useEffect(() => {
    if (token) window.history.replaceState(null, '', window.location.pathname);
  }, [token]);
  return token;
}

const Shell: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="min-h-screen bg-[#131315] text-[#e5e1e4] flex items-center justify-center p-4 font-sans">
    <div className="w-full max-w-md bg-[#1c1b1d] border border-white/10 rounded-3xl p-8 shadow-2xl space-y-6">
      <div className="text-center space-y-2">
        <p className="text-2xl font-extrabold text-[#00ddfa]">Zema · ዜማ</p>
        <h1 className="text-xl font-bold text-white">{title}</h1>
      </div>
      {children}
    </div>
  </div>
);

const inputCls =
  'w-full bg-[#353437] rounded-lg px-4 py-3 text-sm text-[#e5e1e4] placeholder-[#859397]/60 outline-none border-b-2 border-transparent focus:border-[#00DDFA]';
const primaryBtn =
  'w-full bg-[#00DDFA] text-[#001f25] py-3 rounded-xl font-bold hover:brightness-110 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

const Msg: React.FC<{ tone: 'error' | 'success' | 'info'; children: React.ReactNode }> = ({ tone, children }) => (
  <p
    role={tone === 'error' ? 'alert' : 'status'}
    className={`text-sm rounded-xl p-3 border ${
      tone === 'error'
        ? 'bg-red-500/10 border-red-500/30 text-red-300'
        : tone === 'success'
          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
          : 'bg-[#00ddfa]/10 border-[#00ddfa]/30 text-[#c8f6ff]'
    }`}
  >
    {children}
  </p>
);

export const VerifyEmailPage: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const token = useTokenFromUrl();
  const { user, setSessionUser } = useAuth();
  const [state, setState] = useState<'working' | 'ok' | 'error'>(token ? 'working' : 'error');
  const [error, setError] = useState(token ? '' : 'This link is missing its code. Please use the link from your email.');
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return; // run once (React strict mode mounts twice in dev)
    started.current = true;
    api
      .post<{ user: User }>('/api/auth/verify-email', { token })
      .then((r) => {
        if (user && user.id === r.user.id) setSessionUser(r.user);
        setState('ok');
      })
      .catch((e) => {
        setError(e.message);
        setState('error');
      });
  }, [token]);

  return (
    <Shell title={tr('Confirm your email')}>
      {state === 'working' && <Msg tone="info">{tr('Confirming…')}</Msg>}
      {state === 'ok' && <Msg tone="success">{tr('Your email is confirmed. Thank you!')}</Msg>}
      {state === 'error' && <Msg tone="error">{error}</Msg>}
      {state !== 'working' && (
        <button className={primaryBtn} onClick={onDone}>
          {tr('Continue to Zema')}
        </button>
      )}
    </Shell>
  );
};

export const ForgotPasswordPage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api.post<{ message: string }>('/api/auth/forgot-password', { email: email.trim() });
      setSent(r.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title={tr('Forgot your password?')}>
      {sent ? (
        <>
          <Msg tone="success">{sent} The link works for 1 hour. Check your spam folder too.</Msg>
          <button className={primaryBtn} onClick={onBack}>
            {tr('Back to sign in')}
          </button>
        </>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-[#bac9cd]">{tr("Enter the email you signed up with and we'll send you a link to choose a new password.")}</p>
          <input className={inputCls} type="email" autoComplete="email" required placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          {error && <Msg tone="error">{error}</Msg>}
          <button className={primaryBtn} type="submit" disabled={busy || !email.trim()}>
            {busy ? tr('Sending…') : tr('Send reset link')}
          </button>
          <button type="button" onClick={onBack} className="w-full text-sm text-[#00DDFA] hover:underline cursor-pointer">
            {tr('Back to sign in')}
          </button>
        </form>
      )}
    </Shell>
  );
};

export const ResetPasswordPage: React.FC<{ onDone: (user: User) => void; onForgot: () => void }> = ({ onDone, onForgot }) => {
  const token = useTokenFromUrl();
  const { setSessionUser } = useAuth();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(token ? null : 'This link is missing its code. Please use the link from your email.');
  const [expired, setExpired] = useState(!token);
  const [needsSignIn, setNeedsSignIn] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api.post<{ user?: User; signInRequired?: boolean }>('/api/auth/reset-password', { token, newPassword: pw });
      if (!r.user) return setNeedsSignIn(true); // two-step login is on for this account
      setSessionUser(r.user); // the server signed this browser in
      onDone(r.user);
    } catch (err: any) {
      setError(err?.message || String(err));
      if (err?.code === 'INVALID_TOKEN') setExpired(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title={tr('Choose a new password')}>
      {needsSignIn ? (
        <>
          <Msg tone="success">Your password was changed. Sign in with it and your 6-digit code.</Msg>
          <button className={primaryBtn} onClick={() => (window.location.href = '/')}>{tr('Sign in')}</button>
        </>
      ) : expired ? (
        <>
          {error && <Msg tone="error">{error}</Msg>}
          <button className={primaryBtn} onClick={onForgot}>
            {tr('Send me a new link')}
          </button>
        </>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <input className={inputCls} type="password" autoComplete="new-password" placeholder={tr('New password (at least 8 characters)')} value={pw} onChange={(e) => setPw(e.target.value)} />
          <input className={inputCls} type="password" autoComplete="new-password" placeholder={tr('Repeat new password')} value={pw2} onChange={(e) => setPw2(e.target.value)} />
          {pw2 && pw !== pw2 && <p className="text-xs text-red-300">{tr("The passwords don't match.")}</p>}
          {error && <Msg tone="error">{error}</Msg>}
          <p className="text-xs text-[#bac9cd]">{tr('For your security, this signs you out on all other devices.')}</p>
          <button className={primaryBtn} type="submit" disabled={busy || pw.length < 8 || pw !== pw2}>
            {busy ? 'Saving…' : tr('Save new password')}
          </button>
        </form>
      )}
    </Shell>
  );
};
