// Artist Studio → Settings: the artist's real public profile, social links, account security and deletion.
import React, { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { DeleteAccountDialog } from '../../components/DeleteAccountDialog';

interface Profile {
  stageName: string;
  bio: string;
  genre: string;
  imageUrl: string;
  hasCustomPhoto: boolean;
  socialLinks: { instagram: string; tiktok: string; facebook: string; youtube: string };
  verified: boolean;
  stageNameChangeAvailableAt: string | null;
}

const GENRES = ['Ethio-Pop', 'Ethio-Jazz', 'Tizita', 'Amharic Pop', 'Ethio-Electronic', 'Gonder Music', 'Traditional', 'Hip-Hop', 'Reggae', 'Gospel', 'Afrobeats', 'R&B'];

const field =
  'w-full bg-[#131315] border border-[#3b494c] rounded-lg py-2.5 px-3 text-sm text-white focus:border-[#00ddfa] outline-none placeholder:text-[#bac9cd]/40';
const label = 'block font-mono text-[11px] text-[#bac9cd] uppercase tracking-wider mb-1';
const card = 'bg-[#1c1b1d] border border-[#3b494c]/40 rounded-2xl p-6 space-y-4';
const primary = 'px-5 py-2 rounded-full text-sm font-bold bg-[#00ddfa] text-[#001f25] hover:brightness-110 disabled:opacity-50 cursor-pointer';

const Msg: React.FC<{ tone: 'error' | 'ok'; children: React.ReactNode }> = ({ tone, children }) => (
  <p role={tone === 'error' ? 'alert' : 'status'} className={`text-sm rounded-lg px-3 py-2 border ${tone === 'error' ? 'text-red-300 bg-red-500/10 border-red-500/30' : 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30'}`}>
    {children}
  </p>
);

export const ArtistSettingsView: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { user, setSessionUser } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState({ stageName: '', bio: '', genre: '', instagram: '', tiktok: '', facebook: '', youtube: '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMsg, setPhotoMsg] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);

  const [pw, setPw] = useState({ current: '', next: '', repeat: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null);
  const [signOutMsg, setSignOutMsg] = useState<string | null>(null);
  const [showDelete, setShowDelete] = useState(false);

  const fill = (p: Profile) => {
    setProfile(p);
    setForm({ stageName: p.stageName, bio: p.bio, genre: p.genre, ...p.socialLinks });
  };

  useEffect(() => {
    api
      .get<{ profile: Profile }>('/api/artist/profile')
      .then((r) => fill(r.profile))
      .catch((e) => setLoadError(e instanceof Error ? e.message : String(e)));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !showDelete && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, showDelete]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });
  const dirty =
    profile &&
    (form.stageName !== profile.stageName ||
      form.bio !== profile.bio ||
      form.genre !== profile.genre ||
      (['instagram', 'tiktok', 'facebook', 'youtube'] as const).some((k) => form[k] !== profile.socialLinks[k]));

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setMsg(null);
    try {
      const body: Record<string, unknown> = {
        bio: form.bio,
        genre: form.genre,
        socialLinks: { instagram: form.instagram, tiktok: form.tiktok, facebook: form.facebook, youtube: form.youtube },
      };
      if (form.stageName.trim() !== profile.stageName) body.stageName = form.stageName;
      const r = await api.patch<{ profile: Profile }>('/api/artist/profile', body);
      fill(r.profile);
      setMsg({ tone: 'ok', text: 'Your profile was saved.' });
    } catch (err) {
      setMsg({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setSaving(false);
    }
  };

  const uploadPhoto = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) return setPhotoMsg({ tone: 'error', text: 'The photo is too large (max 6 MB).' });
    setPhotoBusy(true);
    setPhotoMsg(null);
    try {
      const fd = new FormData();
      fd.append('photo', file, file.name);
      const res = await fetch('/api/artist/profile/photo', { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`);
      fill(data.profile);
      if (data.user) setSessionUser(data.user); // the top bar shows the new photo straight away
      setPhotoMsg({ tone: 'ok', text: 'Photo updated.' });
    } catch (err) {
      setPhotoMsg({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setPhotoBusy(false);
      if (photoInput.current) photoInput.current.value = '';
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.next !== pw.repeat) return setPwMsg({ tone: 'error', text: "The new passwords don't match." });
    setPwBusy(true);
    setPwMsg(null);
    try {
      await api.post('/api/auth/change-password', { currentPassword: pw.current, newPassword: pw.next });
      setPw({ current: '', next: '', repeat: '' });
      setPwMsg({ tone: 'ok', text: 'Password changed. Other devices were signed out.' });
    } catch (err) {
      setPwMsg({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setPwBusy(false);
    }
  };

  const signOutEverywhere = async () => {
    if (!window.confirm('Sign out on every device, including this one?')) return;
    try {
      await api.post('/api/auth/logout-all');
      window.location.assign('/');
    } catch (err) {
      setSignOutMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const emailConfirmed = user?.emailVerified !== false;

  return (
    <div className="fixed inset-0 z-[100] bg-[#131315] overflow-y-auto text-[#e5e1e4]" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <header className="sticky top-0 z-10 bg-[#131315]/95 backdrop-blur border-b border-[#3b494c]/40">
        <div className="max-w-3xl mx-auto px-6 h-16 flex items-center justify-between">
          <h1 id="settings-title" className="text-xl font-bold text-white">Artist settings</h1>
          <button type="button" onClick={onClose} className="flex items-center gap-1 text-sm text-[#bac9cd] hover:text-white cursor-pointer">
            <span className="material-symbols-outlined text-[20px]" aria-hidden>close</span>
            Close
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8 space-y-6">
        {loadError && <Msg tone="error">Couldn't load your profile: {loadError}</Msg>}
        {!profile && !loadError && <p className="text-sm text-[#859397]">Loading…</p>}

        {profile && (
          <form onSubmit={saveProfile} className="space-y-6">
            <section className={card} aria-labelledby="s-profile">
              <div className="flex items-center justify-between">
                <h2 id="s-profile" className="font-bold text-white">Public profile</h2>
                {profile.verified && (
                  <span className="text-xs font-bold text-[#00ddfa] flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]" aria-hidden>verified</span>
                    Verified artist
                  </span>
                )}
              </div>

              <div className="flex items-center gap-4">
                <img src={profile.imageUrl} alt="Your artist photo" className="w-20 h-20 rounded-full object-cover bg-[#201f22] border border-[#3b494c]" />
                <div className="space-y-1">
                  <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => uploadPhoto(e.target.files?.[0])} />
                  <button type="button" disabled={photoBusy} onClick={() => photoInput.current?.click()} className="px-4 py-1.5 rounded-full text-xs font-bold border border-[#859397] text-white hover:bg-[#2a2a2c] disabled:opacity-50 cursor-pointer">
                    {photoBusy ? 'Uploading…' : profile.hasCustomPhoto ? 'Change photo' : 'Upload photo'}
                  </button>
                  <p className="text-[11px] text-[#859397]">JPG, PNG or WebP, up to 6 MB. Shown as a 512×512 square; location data is removed.</p>
                </div>
              </div>
              {photoMsg && <Msg tone={photoMsg.tone}>{photoMsg.text}</Msg>}

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className={label} htmlFor="st-name">Stage name</label>
                  <input id="st-name" className={field} value={form.stageName} onChange={set('stageName')} disabled={Boolean(profile.stageNameChangeAvailableAt)} />
                  <p className="text-[11px] text-[#859397] mt-1">
                    {profile.stageNameChangeAvailableAt
                      ? `You can change it again on ${new Date(profile.stageNameChangeAvailableAt).toLocaleDateString()}.`
                      : 'Can be changed once every 30 days. Your songs update too.'}
                  </p>
                </div>
                <div>
                  <label className={label} htmlFor="st-genre">Main genre</label>
                  <input id="st-genre" className={field} list="st-genres" value={form.genre} onChange={set('genre')} />
                  <datalist id="st-genres">
                    {GENRES.map((g) => (
                      <option key={g} value={g} />
                    ))}
                  </datalist>
                </div>
              </div>
              <div>
                <div className="flex justify-between">
                  <label className={label} htmlFor="st-bio">Bio</label>
                  <span className="font-mono text-[11px] text-[#859397]">{form.bio.length} / 2000</span>
                </div>
                <textarea id="st-bio" className={`${field} min-h-[110px] resize-y`} maxLength={2000} value={form.bio} onChange={set('bio')} placeholder="Tell listeners your story — in any language." />
              </div>
            </section>

            <section className={card} aria-labelledby="s-social">
              <h2 id="s-social" className="font-bold text-white">Social links</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {(
                  [
                    ['instagram', 'Instagram', '@yourname'],
                    ['tiktok', 'TikTok', '@yourname'],
                    ['facebook', 'Facebook page', 'https://facebook.com/yourpage'],
                    ['youtube', 'YouTube channel', 'https://youtube.com/@yourchannel'],
                  ] as const
                ).map(([k, l, ph]) => (
                  <div key={k}>
                    <label className={label} htmlFor={`st-${k}`}>{l}</label>
                    <input id={`st-${k}`} className={field} value={form[k]} onChange={set(k)} placeholder={ph} />
                  </div>
                ))}
              </div>
            </section>

            {msg && <Msg tone={msg.tone}>{msg.text}</Msg>}
            <div className="flex justify-end gap-2">
              <button type="button" disabled={!dirty || saving} onClick={() => fill(profile)} className="px-5 py-2 rounded-full text-sm font-bold bg-[#2a2a2c] text-[#e5e1e4] disabled:opacity-40 cursor-pointer">
                Undo changes
              </button>
              <button type="submit" disabled={!dirty || saving} className={primary}>
                {saving ? 'Saving…' : 'Save profile'}
              </button>
            </div>
          </form>
        )}

        <section className={card} aria-labelledby="s-account">
          <h2 id="s-account" className="font-bold text-white">Account</h2>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span>
              <span className="text-[#859397]">Email:</span> <span className="text-white">{user?.email}</span>
            </span>
            <span className={`text-xs font-bold ${emailConfirmed ? 'text-emerald-300' : 'text-amber-300'}`}>{emailConfirmed ? 'Confirmed' : 'Not confirmed'}</span>
          </div>

          <form onSubmit={changePassword} className="space-y-3 pt-2 border-t border-[#3b494c]/40">
            <p className="text-sm font-semibold text-white pt-2">Change password</p>
            <div className="grid sm:grid-cols-3 gap-3">
              <input className={field} type="password" autoComplete="current-password" placeholder="Current password" aria-label="Current password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
              <input className={field} type="password" autoComplete="new-password" placeholder="New password (8+ characters)" aria-label="New password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
              <input className={field} type="password" autoComplete="new-password" placeholder="Repeat new password" aria-label="Repeat new password" value={pw.repeat} onChange={(e) => setPw({ ...pw, repeat: e.target.value })} />
            </div>
            {pwMsg && <Msg tone={pwMsg.tone}>{pwMsg.text}</Msg>}
            <div className="flex justify-end">
              <button type="submit" disabled={pwBusy || pw.next.length < 8} className={primary}>
                {pwBusy ? 'Saving…' : 'Change password'}
              </button>
            </div>
          </form>

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#3b494c]/40">
            <p className="text-sm text-[#bac9cd]">Lost a phone or used a shared computer? Sign out everywhere.</p>
            <button type="button" onClick={signOutEverywhere} className="px-4 py-2 rounded-full text-xs font-bold bg-[#2a2a2c] text-white hover:bg-[#353437] cursor-pointer whitespace-nowrap">
              Sign out on all devices
            </button>
          </div>
          {signOutMsg && <Msg tone="error">{signOutMsg}</Msg>}
        </section>

        <section className="border border-[#ffb4ab]/30 rounded-2xl p-6 bg-[#ffb4ab]/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4" aria-labelledby="s-danger">
          <div>
            <h2 id="s-danger" className="font-bold text-[#ffb4ab]">Delete account</h2>
            <p className="text-sm text-[#bac9cd] mt-1">This can't be undone. Your songs are taken off Zema and your personal data is deleted.</p>
          </div>
          <button type="button" onClick={() => setShowDelete(true)} className="px-5 py-2 rounded-full text-sm font-bold bg-[#ffb4ab] text-[#690005] hover:brightness-105 cursor-pointer whitespace-nowrap">
            Delete account
          </button>
        </section>
      </main>
      <DeleteAccountDialog open={showDelete} onClose={() => setShowDelete(false)} />
    </div>
  );
};
