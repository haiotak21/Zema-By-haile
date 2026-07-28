import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

interface NormalAdminSettingsViewProps {
  onBack?: () => void;
}

export const NormalAdminSettingsView: React.FC<NormalAdminSettingsViewProps> = ({ onBack }) => {
  const { user } = useAuth();
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form State
  const [fullName, setFullName] = useState(user?.name || 'Abebe Bikila');
  const [email, setEmail] = useState(user?.email || 'admin@zema.et');
  const [bio, setBio] = useState(
    'Senior Platform Controller for Zema Music Hub. Specializing in content curation and artist relation management.'
  );

  // Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // 2FA & Notification Toggles
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [notifyArtistApps, setNotifyArtistApps] = useState(true);
  const [notifyLyricsQueue, setNotifyLyricsQueue] = useState(true);
  const [notifyFlaggedContent, setNotifyFlaggedContent] = useState(false);

  // Sessions State
  const [otherSessionRevoked, setOtherSessionRevoked] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <main className="min-h-screen text-[#e5e2e1] font-sans pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/30 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium text-[#e5e2e1]">{toastMessage}</span>
        </div>
      )}

      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Page Header */}
        <div className="mb-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 text-[#00daf6] font-mono text-xs uppercase tracking-widest mb-4 hover:-translate-x-1 transition-transform cursor-pointer group font-bold"
            >
              <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-1 transition-transform">
                arrow_back
              </span>
              <span>Back to Dashboard</span>
            </button>
          )}
          <h2 className="text-4xl md:text-5xl font-extrabold mb-2 tracking-tight text-[#e5e2e1]">
            Account Settings
          </h2>
          <p className="text-[#bac9cd] text-base">
            Manage your personal profile, security protocols, and notification logic.
          </p>
        </div>

        {/* Single Scrollable Form Container */}
        <div className="space-y-8">
          {/* Section: Profile */}
          <section className="glass-card rounded-xl p-8 space-y-6 bg-[#201f1f]/60 backdrop-blur-xl border border-[#859397]/10">
            <div className="flex items-center gap-4 mb-4 border-b border-[#3b494c] pb-4">
              <span className="material-symbols-outlined text-[#00daf6]" style={{ fontVariationSettings: "'FILL' 1" }}>
                person
              </span>
              <h3 className="text-2xl font-semibold text-[#e5e2e1]">Profile Information</h3>
            </div>
            <div className="flex flex-col md:flex-row gap-8 items-start">
              <div className="relative group shrink-0">
                <div className="w-32 h-32 rounded-2xl overflow-hidden border-2 border-[#3b494c] group-hover:border-[#00daf6] transition-colors">
                  <img
                    className="w-full h-full object-cover"
                    src={
                      user?.avatarUrl ||
                      'https://lh3.googleusercontent.com/aida-public/AB6AXuArL6RXuqoyAYlzeyMnHoK797FJa5BzdXnwkL00ZZ2dnvTmX1GIzZRMoFEacguzRrcAB3ecp3JODbSUYdfeccW4teJgMpvLxKw9FLs06KPV6ZRRyxLW14RXiUwij6V9SBeUPTfTDEJxTuPfIoyIGhdyX8mNcQacmE1LqNfZnBLdm-GuuKn4ULwgPV-uKMXIxNhBmy9buEvy5bRHrhbQoGinTmhsjA4yJOQw8ct33DBgX0JFqeyl3Isfn3l28gQ0Zelkx1fWAeogrBk'
                    }
                    alt="Profile"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => showToast('Opening photo upload modal...')}
                  className="absolute -bottom-2 -right-2 bg-[#00daf6] text-[#005b68] p-2 rounded-lg shadow-lg hover:scale-110 transition-transform cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">edit</span>
                </button>
              </div>

              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                <div className="space-y-2">
                  <label className="font-mono text-xs font-bold tracking-widest text-[#bac9cd] uppercase">
                    FULL NAME
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-[#201f1f] border border-[#3b494c] rounded-lg px-4 py-3 text-[#e5e2e1] focus:border-[#00daf6] focus:outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="font-mono text-xs font-bold tracking-widest text-[#bac9cd] uppercase">
                    EMAIL ADDRESS
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-[#201f1f] border border-[#3b494c] rounded-lg px-4 py-3 text-[#e5e2e1] focus:border-[#00daf6] focus:outline-none transition-all"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="font-mono text-xs font-bold tracking-widest text-[#bac9cd] uppercase">
                    BIO / DESIGNATION
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full bg-[#201f1f] border border-[#3b494c] rounded-lg px-4 py-3 text-[#e5e2e1] focus:border-[#00daf6] focus:outline-none transition-all resize-none"
                  ></textarea>
                </div>
              </div>
            </div>
            <div className="flex justify-end pt-4">
              <button
                type="button"
                onClick={() => showToast('Profile changes saved successfully!')}
                className="bg-[#00daf6] text-[#005b68] font-mono text-xs px-6 py-3 rounded-full hover:scale-105 active:scale-95 transition-all font-bold cursor-pointer"
              >
                SAVE PROFILE CHANGES
              </button>
            </div>
          </section>

          {/* Section: Security (Password & 2FA) */}
          <section className="glass-card rounded-xl p-8 space-y-8 bg-[#201f1f]/60 backdrop-blur-xl border border-[#859397]/10">
            <div className="flex items-center gap-4 mb-4 border-b border-[#3b494c] pb-4">
              <span className="material-symbols-outlined text-[#FFD700]" style={{ fontVariationSettings: "'FILL' 1" }}>
                security
              </span>
              <h3 className="text-2xl font-semibold text-[#e5e2e1]">Security & Access</h3>
            </div>

            {/* Password Change */}
            <div className="space-y-6">
              <h4 className="font-mono text-xs font-bold tracking-widest text-[#FFD700] uppercase">
                PASSWORD CHANGE
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input
                  type="password"
                  placeholder="Current Password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="bg-[#201f1f] border border-[#3b494c] rounded-lg px-4 py-3 text-[#e5e2e1] focus:border-[#00daf6] focus:outline-none"
                />
                <input
                  type="password"
                  placeholder="New Password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="bg-[#201f1f] border border-[#3b494c] rounded-lg px-4 py-3 text-[#e5e2e1] focus:border-[#00daf6] focus:outline-none"
                />
                <input
                  type="password"
                  placeholder="Confirm New Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="bg-[#201f1f] border border-[#3b494c] rounded-lg px-4 py-3 text-[#e5e2e1] focus:border-[#00daf6] focus:outline-none"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (!currentPassword || !newPassword) {
                      showToast('Please enter both current and new password');
                      return;
                    }
                    setCurrentPassword('');
                    setNewPassword('');
                    setConfirmPassword('');
                    showToast('Security password updated successfully!');
                  }}
                  className="border border-[#FFD700]/50 text-[#FFD700] font-mono text-xs font-bold px-6 py-2 rounded-full hover:bg-[#FFD700]/10 transition-all cursor-pointer"
                >
                  UPDATE PASSWORD
                </button>
              </div>
            </div>

            {/* 2FA Toggle */}
            <div className="flex items-center justify-between p-4 bg-[#2a2a2a] rounded-xl border border-[#3b494c]">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-[#FFD700]/10 rounded-full">
                  <span className="material-symbols-outlined text-[#FFD700]">vibration</span>
                </div>
                <div>
                  <p className="font-bold text-[#e5e2e1]">Two-Factor Authentication (2FA)</p>
                  <p className="font-mono text-xs text-[#bac9cd]">
                    Secure your account with an extra layer of protection.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTwoFactorEnabled(!twoFactorEnabled);
                  showToast(twoFactorEnabled ? '2FA disabled' : '2FA enabled & active');
                }}
                className={`w-11 h-6 rounded-full relative transition-colors cursor-pointer ${
                  twoFactorEnabled ? 'bg-[#FFD700]' : 'bg-[#3b494c]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white absolute top-0.5 transition-transform ${
                    twoFactorEnabled ? 'right-0.5' : 'left-0.5'
                  }`}
                ></div>
              </button>
            </div>
          </section>

          {/* Section: Notification Preferences */}
          <section className="glass-card rounded-xl p-8 space-y-6 bg-[#201f1f]/60 backdrop-blur-xl border border-[#859397]/10">
            <div className="flex items-center gap-4 mb-4 border-b border-[#3b494c] pb-4">
              <span className="material-symbols-outlined text-[#00daf6]" style={{ fontVariationSettings: "'FILL' 1" }}>
                notifications_active
              </span>
              <h3 className="text-2xl font-semibold text-[#e5e2e1]">Notification Preferences</h3>
            </div>
            <div className="space-y-4">
              {/* Artist Applications */}
              <div className="flex items-center justify-between py-2 border-b border-[#3b494c]/20">
                <div>
                  <p className="font-medium text-[#e5e2e1]">Artist Applications</p>
                  <p className="font-mono text-xs text-[#bac9cd]">
                    Notify when a new artist submits a platform application.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={notifyArtistApps}
                  onChange={(e) => {
                    setNotifyArtistApps(e.target.checked);
                    showToast(`Artist Application notifications ${e.target.checked ? 'enabled' : 'disabled'}`);
                  }}
                  className="w-5 h-5 rounded border-[#3b494c] text-[#00daf6] focus:ring-[#00daf6] bg-[#201f1f] cursor-pointer"
                />
              </div>

              {/* Lyrics Verification */}
              <div className="flex items-center justify-between py-2 border-b border-[#3b494c]/20">
                <div>
                  <p className="font-medium text-[#e5e2e1]">Lyrics Queue</p>
                  <p className="font-mono text-xs text-[#bac9cd]">
                    Updates regarding community-submitted lyrics and translations.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={notifyLyricsQueue}
                  onChange={(e) => {
                    setNotifyLyricsQueue(e.target.checked);
                    showToast(`Lyrics Queue notifications ${e.target.checked ? 'enabled' : 'disabled'}`);
                  }}
                  className="w-5 h-5 rounded border-[#3b494c] text-[#00daf6] focus:ring-[#00daf6] bg-[#201f1f] cursor-pointer"
                />
              </div>

              {/* Flagged Content */}
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="font-medium text-[#e5e2e1]">Flagged Content</p>
                  <p className="font-mono text-xs text-[#bac9cd]">
                    Instant alerts for content reported by users for copyright or policy violations.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={notifyFlaggedContent}
                  onChange={(e) => {
                    setNotifyFlaggedContent(e.target.checked);
                    showToast(`Flagged Content notifications ${e.target.checked ? 'enabled' : 'disabled'}`);
                  }}
                  className="w-5 h-5 rounded border-[#3b494c] text-[#00daf6] focus:ring-[#00daf6] bg-[#201f1f] cursor-pointer"
                />
              </div>
            </div>
          </section>

          {/* Section: Active Sessions */}
          <section className="glass-card rounded-xl p-8 space-y-6 bg-[#201f1f]/60 backdrop-blur-xl border border-[#859397]/10">
            <div className="flex items-center gap-4 mb-4 border-b border-[#3b494c] pb-4">
              <span className="material-symbols-outlined text-[#ffb4ab]" style={{ fontVariationSettings: "'FILL' 1" }}>
                devices
              </span>
              <h3 className="text-2xl font-semibold text-[#e5e2e1]">Active Sessions</h3>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-[#201f1f]/50 rounded-lg border border-[#3b494c]">
                <div className="flex items-center gap-4">
                  <span className="material-symbols-outlined text-[#bac9cd]">desktop_windows</span>
                  <div>
                    <p className="font-bold text-[#e5e2e1]">MacBook Pro - Chrome</p>
                    <p className="font-mono text-xs text-[#bac9cd]">
                      Addis Ababa, Ethiopia • <span className="text-[#00daf6] font-bold">Current Session</span>
                    </p>
                  </div>
                </div>
                <div className="px-3 py-1 bg-[#00daf6]/10 text-[#00daf6] rounded-full font-mono text-xs font-bold">
                  ACTIVE
                </div>
              </div>

              {!otherSessionRevoked && (
                <div className="flex items-center justify-between p-4 bg-[#201f1f]/50 rounded-lg border border-[#3b494c]">
                  <div className="flex items-center gap-4">
                    <span className="material-symbols-outlined text-[#bac9cd]">smartphone</span>
                    <div>
                      <p className="font-bold text-[#e5e2e1]">iPhone 15 Pro</p>
                      <p className="font-mono text-xs text-[#bac9cd]">Nazareth, Ethiopia • 2 hours ago</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOtherSessionRevoked(true);
                      showToast('Revoked session for iPhone 15 Pro');
                    }}
                    className="text-[#ffb4ab] font-mono text-xs hover:underline font-bold cursor-pointer"
                  >
                    REVOKE
                  </button>
                </div>
              )}
            </div>

            <div className="pt-6">
              <button
                type="button"
                onClick={() => {
                  setOtherSessionRevoked(true);
                  showToast('Successfully logged out all other active devices.');
                }}
                className="w-full py-4 border border-[#ffb4ab]/30 text-[#ffb4ab] font-mono text-xs font-bold rounded-xl hover:bg-[#ffb4ab]/10 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider"
              >
                <span className="material-symbols-outlined">logout</span>
                <span>LOGOUT ALL OTHER DEVICES</span>
              </button>
            </div>
          </section>

          {/* Footer Spacer */}
          <div className="h-20"></div>
        </div>
      </div>
    </main>
  );
};
