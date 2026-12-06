// Listener settings — only settings that really do something.
import { tr } from '../utils/tr';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../lib/api';
import { DeleteAccountDialog } from '../components/DeleteAccountDialog';
import { InstallAppButton } from '../components/InstallAppButton';
import { UpgradeToProButton } from '../components/ProCheckout';
import type { Bitrate, Language, User } from '../types';

const card = 'bg-[#1c1b1d] border border-white/10 rounded-2xl p-6 space-y-4';
const field = 'w-full bg-[#131315] border border-[#3b494c] rounded-lg py-2.5 px-3 text-sm text-white focus:border-[#00ddfa] outline-none placeholder:text-[#bac9cd]/40';
const btn = 'px-4 py-2 rounded-full text-sm font-bold cursor-pointer disabled:opacity-50';

const Msg: React.FC<{ m: { tone: 'error' | 'ok'; text: string } | null }> = ({ m }) =>
  m ? (
    <p role={m.tone === 'error' ? 'alert' : 'status'} className={`text-sm rounded-lg px-3 py-2 border ${m.tone === 'error' ? 'text-red-300 bg-red-500/10 border-red-500/30' : 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30'}`}>
      {m.text}
    </p>
  ) : null;

const Toggle: React.FC<{ on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }> = ({ on, onChange, label, hint }) => (
  <div className="flex items-center justify-between gap-4">
    <div>
      <p className="text-sm font-semibold text-white">{label}</p>
      {hint && <p className="text-xs text-[#bac9cd] mt-0.5">{hint}</p>}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`w-11 h-6 rounded-full relative transition-colors cursor-pointer flex-shrink-0 ${on ? 'bg-[#00ddfa]' : 'bg-[#353437]'}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  </div>
);

const goTo = (path: string) => {
  window.history.pushState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
};

export const SettingsView: React.FC = () => {
  const { user, role, setRole, canPreviewRole, updateSettings, logout, setSessionUser } = useAuth();
  const { bitrate, setBitrate, dataSaver, setDataSaver, autoPlayNext, setAutoPlayNext, downloadQuality, setDownloadQuality, offlineTracks, removeDownload, effectiveQuality } = usePlayer();
  const { language, setLanguage } = useLanguage();

  const signedIn = Boolean(user && user.role !== 'guest');
  const [name, setName] = useState(user?.name || '');
  const [nameMsg, setNameMsg] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null);
  const [pw, setPw] = useState({ current: '', next: '', repeat: '' });
  const [pwMsg, setPwMsg] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [showDelete, setShowDelete] = useState(false);

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('name');
    setNameMsg(null);
    try {
      const r = await api.patch<{ user: User }>('/api/user/profile', { name });
      setSessionUser(r.user);
      setNameMsg({ tone: 'ok', text: 'Saved.' });
    } catch (err) {
      setNameMsg({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(null);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.next !== pw.repeat) return setPwMsg({ tone: 'error', text: tr("The new passwords don't match.") });
    setBusy('pw');
    setPwMsg(null);
    try {
      await api.post('/api/auth/change-password', { currentPassword: pw.current, newPassword: pw.next });
      setPw({ current: '', next: '', repeat: '' });
      setPwMsg({ tone: 'ok', text: tr('Password changed. Your other devices were signed out.') });
    } catch (err) {
      setPwMsg({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(null);
    }
  };

  const resendVerification = async () => {
    try {
      await api.post('/api/auth/resend-verification');
      setVerifyMsg(`We sent a new confirmation link to ${user?.email}.`);
    } catch (err) {
      setVerifyMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const signOutEverywhere = async () => {
    if (!window.confirm(tr('Sign out on every device, including this one?'))) return;
    await api.post('/api/auth/logout-all').catch(() => {});
    await logout();
    window.location.assign('/');
  };

  // The player saves these to the account itself.
  const setQuality = setBitrate;
  const setSaver = setDataSaver;
  const setAutoplay = setAutoPlayNext;
  const setLang = (l: Language) => {
    setLanguage(l);
    if (signedIn) updateSettings({ language: l });
  };

  const downloadsMb = offlineTracks.reduce((a, t) => a + t.sizeBytes, 0) / (1024 * 1024);
  const proUntil = user?.proExpiresAt ? new Date(user.proExpiresAt) : null;
  const isPro = Boolean(user?.isPro);
  const phoneAccount = Boolean(user?.email?.endsWith('@phone.zema.et'));
  const emailConfirmed = user?.emailVerified !== false || phoneAccount;
  const isStaff = user?.role === 'admin' || user?.role === 'superadmin';

  return (
    <div className="max-w-3xl space-y-6 pb-28 text-[#e5e1e4]">
      <h1 className="text-4xl font-extrabold text-white tracking-tight">{tr('Settings')}</h1>

      {signedIn ? (
        <section className={card} aria-labelledby="st-account">
          <h2 id="st-account" className="font-bold text-white text-lg">{tr('Account')}</h2>
          <form onSubmit={saveName} className="flex flex-col sm:flex-row gap-2 sm:items-end">
            <label className="flex-1 text-sm">
              <span className="text-[#bac9cd]">{tr('Your name')}</span>
              <input className={`${field} mt-1`} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </label>
            <button type="submit" disabled={busy === 'name' || name.trim() === user?.name} className={`${btn} bg-[#00ddfa] text-[#001f25]`}>
              {tr('Save')}
            </button>
          </form>
          <Msg m={nameMsg} />

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm pt-2 border-t border-white/5">
            <span>
              <span className="text-[#859397]">{phoneAccount ? tr('Phone: ') : tr('Email: ')}</span>
              <span className="text-white">{phoneAccount ? user?.phone || 'phone account' : user?.email}</span>
            </span>
            {emailConfirmed ? (
              <span className="text-xs font-bold text-emerald-300">{tr('Confirmed')}</span>
            ) : (
              <span className="flex items-center gap-2 text-xs">
                <span className="font-bold text-amber-300">{tr('Not confirmed')}</span>
                <button type="button" onClick={resendVerification} className="text-[#00ddfa] hover:underline cursor-pointer">{tr('Send link again')}</button>
              </span>
            )}
          </div>
          {verifyMsg && <p role="status" className="text-xs text-[#bac9cd]">{verifyMsg}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/5">
            <div>
              <p className="text-sm font-semibold text-white">{tr('Zema Pro')}</p>
              <p className="text-xs text-[#bac9cd]">
                {isPro
                  ? isStaff
                    ? tr('Included with your staff account.')
                    : proUntil
                      ? `Active until ${proUntil.toLocaleDateString()}. It doesn't renew automatically — buy again any time to extend.`
                      : 'Active.'
                  : tr('Supports the artists you play. AI music tools and the live voice assistant are coming soon. Paid in birr with Chapa.')}
              </p>
            </div>
            {!isStaff && <UpgradeToProButton className={`${btn} bg-[#FFD700] text-black`}>{isPro ? tr('Extend Pro') : tr('Get Pro')}</UpgradeToProButton>}
          </div>

          <form onSubmit={changePassword} className="space-y-3 pt-2 border-t border-white/5">
            <p className="text-sm font-semibold text-white pt-2">{tr('Change password')}</p>
            <div className="grid sm:grid-cols-3 gap-2">
              <input className={field} type="password" autoComplete="current-password" placeholder={tr('Current password')} aria-label={tr('Current password')} value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
              <input className={field} type="password" autoComplete="new-password" placeholder={tr('New (8+ characters)')} aria-label={tr('New password')} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
              <input className={field} type="password" autoComplete="new-password" placeholder={tr('Repeat new password')} aria-label={tr('Repeat new password')} value={pw.repeat} onChange={(e) => setPw({ ...pw, repeat: e.target.value })} />
            </div>
            <p className="text-[11px] text-[#859397]">{tr('Signed up with Google? Leave "Current password" empty to set a password.')}</p>
            <Msg m={pwMsg} />
            <div className="flex justify-end">
              <button type="submit" disabled={busy === 'pw' || pw.next.length < 8} className={`${btn} bg-[#00ddfa] text-[#001f25]`}>
                {tr('Change password')}
              </button>
            </div>
          </form>

          <div className="flex flex-wrap gap-2 justify-end pt-2 border-t border-white/5">
            <button type="button" onClick={signOutEverywhere} className={`${btn} bg-[#2a2a2c] text-white`}>{tr('Sign out on all devices')}</button>
            <button type="button" onClick={() => logout()} className={`${btn} bg-[#2a2a2c] text-white`}>{tr('Sign out')}</button>
          </div>
        </section>
      ) : (
        <section className={card}>
          <p className="text-sm text-[#bac9cd]">{tr("You're browsing as a guest. Create a free account to save playlists, like songs and download music.")}</p>
          <button type="button" onClick={() => goTo('/signup')} className={`${btn} bg-[#00ddfa] text-[#001f25] w-fit`}>{tr('Sign up or sign in')}</button>
        </section>
      )}

      <section className={card} aria-labelledby="st-play">
        <h2 id="st-play" className="font-bold text-white text-lg">{tr('Playback')}</h2>
        <label className="block text-sm">
          <span className="text-white font-semibold">{tr('Streaming quality')}</span>
          <span className="block text-xs text-[#bac9cd] mb-1">{tr('Now streaming at')} {effectiveQuality.replace('k', ' kbps')}.</span>
          <select className={field} value={bitrate === '96k' ? '64k' : bitrate} onChange={(e) => setQuality(e.target.value as Bitrate)} disabled={dataSaver}>
            <option value="auto">{tr('Auto — matches your connection (recommended)')}</option>
            <option value="32k">{tr('32 kbps · about 14 MB per hour')}</option>
            <option value="64k">{tr('64 kbps · about 28 MB per hour')}</option>
            <option value="128k">{tr('128 kbps · about 56 MB per hour')}</option>
            <option value="192k">{tr('192 kbps · about 84 MB per hour')}</option>
            <option value="320k">{tr('320 kbps · very high · about 140 MB per hour')}</option>
          </select>
        </label>
        <Toggle on={dataSaver} onChange={setSaver} label={tr('Data Saver')} hint={tr('Always stream and download at 32 kbps (about 14 MB per hour).')} />
        <Toggle on={autoPlayNext} onChange={setAutoplay} label={tr('Play the next song automatically')} hint={tr('When a song ends, continue with the next one in the list.')} />
      </section>

      <section className={card} aria-labelledby="st-dl">
        <h2 id="st-dl" className="font-bold text-white text-lg">{tr('Downloads')}</h2>
        <label className="block text-sm">
          <span className="text-white font-semibold">{tr('Download quality')}</span>
          <select className={`${field} mt-1`} value={dataSaver ? '32k' : downloadQuality} disabled={dataSaver} onChange={(e) => setDownloadQuality(e.target.value as '32k' | '64k' | '128k' | '192k' | '320k')}>
            <option value="32k">{tr('Data saver · 32 kbps (about 1 MB per 4-minute song)')}</option>
            <option value="64k">{tr('Standard · 64 kbps (about 2 MB per song)')}</option>
            <option value="128k">{tr('Good · 128 kbps (about 4 MB per song)')}</option>
            <option value="192k">{tr('High · 192 kbps (about 6 MB per song)')}</option>
            <option value="320k">{tr('Very high · 320 kbps (about 9 MB per song)')}</option>
          </select>
        </label>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-[#bac9cd]">
            {offlineTracks.length} {offlineTracks.length === 1 ? tr('song') : tr('songs')} {tr('downloaded')} · {downloadsMb.toFixed(1)} MB
          </span>
          <span className="flex gap-2">
            <button type="button" onClick={() => goTo('/offline')} className={`${btn} bg-[#2a2a2c] text-white`}>{tr('Manage downloads')}</button>
            {offlineTracks.length > 0 && (
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm(`Delete all ${offlineTracks.length} downloaded songs from this device?`)) return;
                  for (const t of offlineTracks) await removeDownload(t.song.id);
                }}
                className={`${btn} bg-red-500/15 text-red-300 border border-red-500/30`}
              >
                {tr('Delete all')}
              </button>
            )}
          </span>
        </div>
      </section>

      <section className={card} aria-labelledby="st-lang">
        <h2 id="st-lang" className="font-bold text-white text-lg">{tr('Language')}</h2>
        <select className={field} value={language} onChange={(e) => setLang(e.target.value as Language)} aria-label={tr('App language')}>
          <option value="en">English</option>
          <option value="am">አማርኛ (Amharic)</option>
          <option value="om">Afaan Oromoo</option>
          <option value="ti">ትግርኛ (Tigrinya)</option>
        </select>
      </section>

      {(canPreviewRole('artist') || canPreviewRole('admin')) && (
        <section className={card} aria-labelledby="st-role">
          <h2 id="st-role" className="font-bold text-white text-lg">View the app as</h2>
          <p className="text-xs text-[#bac9cd]">See what listeners, artists or admins see. This only changes the screens shown to you.</p>
          <div className="grid sm:grid-cols-3 gap-2">
            {(
              [
                ['listener', 'Listener'],
                ['artist', tr('Artist Studio')],
                ['admin', 'Admin panel'],
              ] as const
            )
              .filter(([r]) => canPreviewRole(r))
              .map(([r, l]) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  aria-pressed={role === r}
                  className={`px-4 py-3 rounded-xl border text-sm font-bold text-left cursor-pointer ${role === r ? 'border-[#00ddfa] bg-[#00ddfa]/10 text-[#00ddfa]' : 'border-white/10 text-[#bac9cd] hover:text-white'}`}
                >
                  {l}
                </button>
              ))}
          </div>
        </section>
      )}

      <section className={`${card} sm:flex sm:items-center sm:justify-between sm:space-y-0 gap-4`}>
        <div>
          <p className="font-bold text-white text-sm">{tr('Help & support')}</p>
          <p className="text-xs text-[#bac9cd] mt-0.5">{tr('Questions about your account, Pro or downloads? Ask the Zema team.')}</p>
        </div>
        <button type="button" onClick={() => goTo('/support')} className={`${btn} border border-[#00ddfa]/50 text-[#00ddfa] whitespace-nowrap`}>
          {tr('Contact support')}
        </button>
      </section>

      <section className={`${card} sm:flex sm:items-center sm:justify-between sm:space-y-0 gap-4`}>
        <div>
          <p className="font-bold text-white text-sm">{tr('Zema app')}</p>
          <p className="text-xs text-[#bac9cd] mt-0.5">{tr('Install Zema on your phone or computer: it opens like an app and works offline with your downloads.')}</p>
        </div>
        <InstallAppButton />
      </section>

      {signedIn && (
        <section className="border border-red-500/30 bg-red-500/5 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-bold text-red-300">{tr('Delete account')}</p>
            <p className="text-xs text-red-200/70 mt-1">{tr('Permanently delete your account, playlists, likes and follows.')}</p>
          </div>
          <button type="button" onClick={() => setShowDelete(true)} className={`${btn} border border-red-400 text-red-300 hover:bg-red-500 hover:text-white whitespace-nowrap`}>
            {tr('Delete account')}
          </button>
        </section>
      )}

      <p className="text-xs text-[#859397] flex gap-4">
        <a href="/terms" className="hover:text-[#00ddfa]">{tr('Terms of Service')}</a>
        <a href="/privacy" className="hover:text-[#00ddfa]">{tr('Privacy Policy')}</a>
        <a href="/copyright" className="hover:text-[#00ddfa]">{tr('Copyright')}</a>
      </p>
      <DeleteAccountDialog open={showDelete} onClose={() => setShowDelete(false)} />
    </div>
  );
};
