import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Song, LRCLine } from '../../types';
import { parseLRC } from '../../utils/lrcParser';
import { ArtistUploadView } from '../ArtistUploadView';

interface ArtistSettingsViewProps {
  onClose: () => void;
  user: any;
  stageName: string;
  setStageName: (name: string) => void;
  artistEmail: string;
  setArtistEmail: (email: string) => void;
  artistBio: string;
  setArtistBio: (bio: string) => void;
}

export const ArtistSettingsView: React.FC<ArtistSettingsViewProps> = ({
  onClose,
  user,
  stageName,
  setStageName,
  artistEmail,
  setArtistEmail,
  artistBio,
  setArtistBio
}) => {
  const [activeTab, setActiveTab] = React.useState<string>('profile');
  const [savedNotification, setSavedNotification] = React.useState<boolean>(false);
  const [genres, setGenres] = React.useState<string[]>(['Ethio-Jazz', 'Synth-Pop']);
  const [newGenreInput, setNewGenreInput] = React.useState<string>('');
  const [showGenreInput, setShowGenreInput] = React.useState<boolean>(false);
  const [socialInstagram, setSocialInstagram] = React.useState<string>('instagram.com/zemaflow');
  const [socialYoutube, setSocialYoutube] = React.useState<string>('');
  const [socialTiktok, setSocialTiktok] = React.useState<string>('');
  const [phoneNumber, setPhoneNumber] = React.useState<string>('+251 91 123 4567');
  const [twoFactor, setTwoFactor] = React.useState<boolean>(true);
  const [lyricsNotification, setLyricsNotification] = React.useState<boolean>(true);
  const [followersNotification, setFollowersNotification] = React.useState<boolean>(true);
  const [adminMessagesNotification, setAdminMessagesNotification] = React.useState<boolean>(true);
  const [lyricsLanguage, setLyricsLanguage] = React.useState<string>('Amharic');
  const [audioQuality, setAudioQuality] = React.useState<string>('Auto (Recommended)');
  const [uiLanguage, setUiLanguage] = React.useState<'en' | 'am'>('en');
  const [dataSaver, setDataSaver] = React.useState<boolean>(false);

  const handleSave = () => {
    setSavedNotification(true);
    setTimeout(() => setSavedNotification(false), 3000);
  };

  const handleRemoveGenre = (genreToRemove: string) => {
    setGenres(genres.filter((g) => g !== genreToRemove));
  };

  const handleAddGenre = () => {
    if (newGenreInput.trim() && !genres.includes(newGenreInput.trim())) {
      setGenres([...genres, newGenreInput.trim()]);
      setNewGenreInput('');
      setShowGenreInput(false);
    }
  };

  const scrollToSection = (id: string) => {
    setActiveTab(id);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#131315] overflow-y-auto min-h-screen animate-fadeIn font-body-md text-[#e5e1e4]">
      {/* Toast Notification */}
      {savedNotification && (
        <div className="fixed top-6 right-6 z-[120] bg-[#00ddfa] text-[#00363e] px-6 py-3 rounded-xl font-bold shadow-2xl flex items-center gap-3 animate-fadeIn">
          <span className="material-symbols-outlined text-xl">check_circle</span>
          <span>Studio settings updated successfully!</span>
        </div>
      )}

      <main className="relative z-10 max-w-7xl mx-auto px-6 py-12">
        {/* Header */}
        <header className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          <div>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-2 text-[#00daf6] font-mono text-xs uppercase tracking-widest hover:gap-3 transition-all duration-300 group mb-4 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">arrow_back</span>
              Back to Dashboard
            </button>
            <h1 className="text-4xl md:text-5xl font-bold text-[#e5e1e4]">Studio Settings</h1>
            <p className="text-[#bac9cd] font-body-md mt-2 max-w-lg">
              Manage your artistic identity, security parameters, and platform preferences for the Zema ecosystem.
            </p>
          </div>
          <div className="flex gap-4">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 border border-[#3b494c] rounded-lg text-[#e5e1e4] hover:bg-[#353437] transition-colors font-body-md cursor-pointer"
            >
              Discard Changes
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-6 py-2.5 bg-[#00ddfa] text-[#00363e] font-bold rounded-lg glow-primary hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Side Navigation (Desktop Vertical Tabs) */}
          <aside className="lg:col-span-3 space-y-2">
            <nav className="flex flex-col border-l border-[#3b494c]/30 sticky top-12 space-y-1">
              <button
                type="button"
                onClick={() => scrollToSection('profile')}
                className={`py-4 px-6 flex items-center font-semibold text-base transition-all gap-4 cursor-pointer text-left ${
                  activeTab === 'profile'
                    ? 'text-[#aef0ff] border-r-2 border-[#00ddfa] bg-gradient-to-r from-[#00ddfa]/10 to-transparent'
                    : 'text-[#bac9cd] hover:text-[#e5e1e4] border-r-2 border-transparent'
                }`}
              >
                <span className="material-symbols-outlined">person</span> Profile
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('verification')}
                className={`py-4 px-6 flex items-center font-semibold text-base transition-all gap-4 cursor-pointer text-left ${
                  activeTab === 'verification'
                    ? 'text-[#aef0ff] border-r-2 border-[#00ddfa] bg-gradient-to-r from-[#00ddfa]/10 to-transparent'
                    : 'text-[#bac9cd] hover:text-[#e5e1e4] border-r-2 border-transparent'
                }`}
              >
                <span className="material-symbols-outlined">verified_user</span> Verification
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('security')}
                className={`py-4 px-6 flex items-center font-semibold text-base transition-all gap-4 cursor-pointer text-left ${
                  activeTab === 'security'
                    ? 'text-[#aef0ff] border-r-2 border-[#00ddfa] bg-gradient-to-r from-[#00ddfa]/10 to-transparent'
                    : 'text-[#bac9cd] hover:text-[#e5e1e4] border-r-2 border-transparent'
                }`}
              >
                <span className="material-symbols-outlined">lock</span> Security
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('notifications')}
                className={`py-4 px-6 flex items-center font-semibold text-base transition-all gap-4 cursor-pointer text-left ${
                  activeTab === 'notifications'
                    ? 'text-[#aef0ff] border-r-2 border-[#00ddfa] bg-gradient-to-r from-[#00ddfa]/10 to-transparent'
                    : 'text-[#bac9cd] hover:text-[#e5e1e4] border-r-2 border-transparent'
                }`}
              >
                <span className="material-symbols-outlined">notifications</span> Notifications
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('app-preferences')}
                className={`py-4 px-6 flex items-center font-semibold text-base transition-all gap-4 cursor-pointer text-left ${
                  activeTab === 'app-preferences'
                    ? 'text-[#aef0ff] border-r-2 border-[#00ddfa] bg-gradient-to-r from-[#00ddfa]/10 to-transparent'
                    : 'text-[#bac9cd] hover:text-[#e5e1e4] border-r-2 border-transparent'
                }`}
              >
                <span className="material-symbols-outlined">settings_suggest</span> App Preferences
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('danger-zone')}
                className={`py-4 px-6 flex items-center font-semibold text-base transition-all gap-4 cursor-pointer text-left ${
                  activeTab === 'danger-zone'
                    ? 'text-[#ffb4ab] border-r-2 border-[#ffb4ab] bg-gradient-to-r from-[#ffb4ab]/10 to-transparent'
                    : 'text-[#ffb4ab]/70 hover:text-[#ffb4ab] border-r-2 border-transparent'
                }`}
              >
                <span className="material-symbols-outlined">warning</span> Danger Zone
              </button>
            </nav>
          </aside>

          {/* Content Canvas */}
          <div className="lg:col-span-9 space-y-12 pb-24">
            {/* 1. Profile Section */}
            <section className="glass-card rounded-xl p-8 space-y-8 bg-[#201f22]/60 backdrop-blur-xl border border-[#859397]/10" id="profile">
              <div className="flex items-center border-b border-[#3b494c]/20 pb-4 gap-4">
                <span className="material-symbols-outlined text-[#00daf6] text-3xl">account_circle</span>
                <h2 className="font-semibold text-2xl">Profile Identity</h2>
              </div>
              {/* Banner & Avatar */}
              <div className="relative">
                <div className="w-full h-48 rounded-xl bg-[#353437] overflow-hidden relative group">
                  <div
                    className="w-full h-full bg-cover bg-center transition-transform duration-700 group-hover:scale-105 opacity-50"
                    style={{
                      backgroundImage:
                        "url('https://lh3.googleusercontent.com/aida-public/AB6AXuDRFnteKi7BS5rVlZK6pYU0raEMUSU3BaLTot8vrtIBuZXq3Yt7AmaC5JeFE74DI740lYOru4OZKmrevOOEMJK4nvhMc2bmSkj7QXhbPNutKRnMSep60Tu9EoKf-1MqzAQ83TMh4uNVSUwtKB1onEMCvwdOPp1xGzPCjrLwIpupXVg9iD92dHByA5jmTn9v0VYkKEW5z8d7rNYdI8nYpe_a2LHuasEX8MUWaDCioTHmLvm1LL4sZ2fDJt30oQOy8phXuBEW2TEBHiY')"
                    }}
                  ></div>
                  <button
                    type="button"
                    className="absolute bottom-4 right-4 bg-[#131315]/80 backdrop-blur-md px-4 py-2 rounded-lg text-[#e5e1e4] border border-[#3b494c] hover:border-[#00daf6] transition-all flex items-center gap-2 text-xs font-mono cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">edit</span> Change Banner
                  </button>
                </div>
                <div className="absolute -bottom-10 left-8">
                  <div className="relative w-32 h-32 rounded-full border-4 border-[#131315] bg-[#201f22] overflow-hidden group">
                    <img
                      className="w-full h-full object-cover"
                      src={
                        user?.avatarUrl ||
                        'https://lh3.googleusercontent.com/aida-public/AB6AXuCMMCE_u54-WCRdNstIh7GeOkvn5-_nubvYdpo0QBE0sZcq0DLUp2LOmUCNPgbK6MuoWhprXHj08sXYc4i6NFF6NUd3tWeFHRIOY773skqQwD0EsyAHfprkbq3epVPZLqL7jbEJb3xPhyIN29BOqPje1jResbz0sW_b_kz9SwPPA709MOZL4f3535pnaoRhL76_sePxyzzVhgQu-iQ3p8Qo21iLv1kiGkcgPtL5aXAWHX3dCdiY-GYndjeNqlrYSlTKOtBU4ctv8YI'
                      }
                      alt="Artist Avatar"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer">
                      <span className="material-symbols-outlined text-[#00daf6] text-3xl">photo_camera</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <label className="block text-xs font-mono text-[#bac9cd] uppercase">Stage Name</label>
                  <input
                    className="w-full bg-[#353437]/30 border-0 border-b border-[#3b494c] px-4 py-3 text-[#e5e1e4] rounded-t-lg transition-all focus:outline-none focus:border-[#00ddfa]"
                    type="text"
                    value={stageName}
                    onChange={(e) => setStageName(e.target.value)}
                    placeholder="Enter your artist name"
                  />
                  <label className="block text-xs font-mono text-[#bac9cd] uppercase pt-4">Bio</label>
                  <textarea
                    className="w-full bg-[#353437]/30 border-0 border-b border-[#3b494c] px-4 py-3 text-[#e5e1e4] rounded-t-lg transition-all resize-none focus:outline-none focus:border-[#00ddfa]"
                    rows={4}
                    value={artistBio}
                    onChange={(e) => setArtistBio(e.target.value)}
                    placeholder="Tell the world about your music..."
                  />
                </div>

                <div className="space-y-6">
                  <div className="space-y-4">
                    <label className="block text-xs font-mono text-[#bac9cd] uppercase">Genre Tags</label>
                    <div className="flex flex-wrap gap-2 items-center">
                      {genres.map((genre) => (
                        <span
                          key={genre}
                          className="px-3 py-1 bg-[#00ddfa]/20 text-[#aef0ff] border border-[#00ddfa]/30 rounded-full text-xs font-mono flex items-center gap-1"
                        >
                          {genre}
                          <span
                            onClick={() => handleRemoveGenre(genre)}
                            className="material-symbols-outlined text-[14px] cursor-pointer hover:text-white"
                          >
                            close
                          </span>
                        </span>
                      ))}
                      {showGenreInput ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={newGenreInput}
                            onChange={(e) => setNewGenreInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddGenre()}
                            placeholder="Genre name"
                            className="px-3 py-1 bg-[#353437] text-white border border-[#00ddfa] rounded-full text-xs font-mono focus:outline-none"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={handleAddGenre}
                            className="text-xs text-[#00ddfa] font-bold cursor-pointer"
                          >
                            Add
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowGenreInput(true)}
                          className="px-3 py-1 bg-[#353437] text-[#bac9cd] rounded-full text-xs font-mono hover:text-[#00daf6] transition-colors cursor-pointer"
                        >
                          + Add Genre
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-4 pt-2">
                    <label className="block text-xs font-mono text-[#bac9cd] uppercase">Social Links</label>
                    <div className="space-y-3">
                      <div className="flex items-center gap-4">
                        <span className="material-symbols-outlined text-[#bac9cd]">photo_camera</span>
                        <input
                          className="flex-1 bg-[#353437]/30 border-0 border-b border-[#3b494c] px-4 py-2 text-[#e5e1e4] rounded-t-md text-sm focus:outline-none focus:border-[#00ddfa]"
                          type="text"
                          value={socialInstagram}
                          onChange={(e) => setSocialInstagram(e.target.value)}
                        />
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="material-symbols-outlined text-[#bac9cd]">smart_display</span>
                        <input
                          className="flex-1 bg-[#353437]/30 border-0 border-b border-[#3b494c] px-4 py-2 text-[#e5e1e4] rounded-t-md text-sm focus:outline-none focus:border-[#00ddfa]"
                          placeholder="YouTube URL"
                          type="text"
                          value={socialYoutube}
                          onChange={(e) => setSocialYoutube(e.target.value)}
                        />
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="material-symbols-outlined text-[#bac9cd]">music_note</span>
                        <input
                          className="flex-1 bg-[#353437]/30 border-0 border-b border-[#3b494c] px-4 py-2 text-[#e5e1e4] rounded-t-md text-sm focus:outline-none focus:border-[#00ddfa]"
                          placeholder="TikTok URL"
                          type="text"
                          value={socialTiktok}
                          onChange={(e) => setSocialTiktok(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. Verification Section */}
            <section className="glass-card rounded-xl p-8 bg-[#201f22]/60 backdrop-blur-xl border border-[#859397]/10" id="verification">
              <div className="flex items-center border-b border-[#3b494c]/20 pb-4 mb-8 gap-4">
                <span className="material-symbols-outlined text-[#00daf6] text-3xl">verified</span>
                <h2 className="font-semibold text-2xl">Verification Status</h2>
              </div>
              <div className="bg-[#00ddfa]/5 border border-[#00ddfa]/20 rounded-xl p-6 flex flex-col md:flex-row items-center gap-6">
                <div className="w-16 h-16 rounded-full bg-[#00ddfa] flex items-center justify-center glow-primary">
                  <span className="material-symbols-outlined text-[#00363e] text-4xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                    verified
                  </span>
                </div>
                <div className="flex-1 text-center md:text-left">
                  <h3 className="font-bold text-xl text-[#00ddfa]">Approved Artist</h3>
                  <p className="text-[#bac9cd] font-body-md mt-1">
                    Your identity has been verified. You have full access to distribution and analytics features.
                  </p>
                </div>
                <div className="flex gap-4">
                  <button type="button" onClick={() => alert('Certificate downloaded.')} className="text-[#00daf6] font-mono text-sm underline cursor-pointer">
                    View Certificate
                  </button>
                </div>
              </div>
              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4 opacity-50 grayscale pointer-events-none">
                <div className="p-4 border border-[#3b494c] rounded-lg flex items-center gap-4">
                  <span className="material-symbols-outlined text-[#ffafd3]">hourglass_empty</span>
                  <div>
                    <p className="font-mono text-sm">Pending State</p>
                    <p className="text-xs text-[#bac9cd]">Verification in review</p>
                  </div>
                </div>
                <div className="p-4 border border-[#3b494c] rounded-lg flex items-center gap-4">
                  <span className="material-symbols-outlined text-[#ffb4ab]">cancel</span>
                  <div>
                    <p className="font-mono text-sm">Rejected State</p>
                    <p className="text-xs text-[#bac9cd]">Issues with documentation</p>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. Account Security */}
            <section className="glass-card rounded-xl p-8 space-y-8 bg-[#201f22]/60 backdrop-blur-xl border border-[#859397]/10" id="security">
              <div className="flex items-center border-b border-[#3b494c]/20 pb-4 gap-4">
                <span className="material-symbols-outlined text-[#00daf6] text-3xl">security</span>
                <h2 className="font-semibold text-2xl">Account Security</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="block text-xs font-mono text-[#bac9cd] uppercase">Email Address</label>
                    <div className="flex gap-4">
                      <input
                        className="flex-1 bg-[#353437]/30 border-0 border-b border-[#3b494c] px-4 py-2 text-[#e5e1e4] rounded-t-md focus:outline-none focus:border-[#00ddfa]"
                        type="email"
                        value={artistEmail}
                        onChange={(e) => setArtistEmail(e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => alert('Verification email sent.')}
                        className="px-4 py-2 bg-[#2a2a2c] border border-[#3b494c] rounded-lg text-[#00daf6] font-mono text-xs hover:bg-[#00ddfa]/10 transition-colors cursor-pointer"
                      >
                        Verify
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-xs font-mono text-[#bac9cd] uppercase">Phone Number</label>
                    <input
                      className="w-full bg-[#353437]/30 border-0 border-b border-[#3b494c] px-4 py-2 text-[#e5e1e4] rounded-t-md focus:outline-none focus:border-[#00ddfa]"
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="flex items-center justify-between p-4 bg-[#1c1b1d] rounded-xl border border-[#3b494c]/20">
                    <div>
                      <p className="font-semibold text-base text-[#e5e1e4]">Two-Factor Authentication</p>
                      <p className="text-xs text-[#bac9cd]">Enhance account safety with 2FA codes.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTwoFactor(!twoFactor)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                        twoFactor ? 'bg-[#00ddfa]' : 'bg-[#353437]'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                          twoFactor ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => alert('Password reset modal opened.')}
                    className="w-full p-4 flex items-center justify-between bg-[#1c1b1d] rounded-xl border border-[#3b494c]/20 hover:border-[#00daf6]/50 transition-all group cursor-pointer"
                  >
                    <div className="text-left">
                      <p className="font-semibold text-base text-[#e5e1e4]">Change Password</p>
                      <p className="text-xs text-[#bac9cd]">Last changed 3 months ago</p>
                    </div>
                    <span className="material-symbols-outlined text-[#00daf6] group-hover:translate-x-1 transition-transform">
                      chevron_right
                    </span>
                  </button>
                </div>
              </div>

              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => alert('Logged out of all active sessions.')}
                  className="flex items-center gap-4 text-[#bac9cd] hover:text-[#00daf6] transition-colors font-mono text-sm cursor-pointer"
                >
                  <span className="material-symbols-outlined">devices</span>
                  Log out of all other devices
                </button>
              </div>
            </section>

            {/* 4. Notification Preferences */}
            <section className="glass-card rounded-xl p-8 bg-[#201f22]/60 backdrop-blur-xl border border-[#859397]/10" id="notifications">
              <div className="flex items-center border-b border-[#3b494c]/20 pb-4 mb-8 gap-4">
                <span className="material-symbols-outlined text-[#00daf6] text-3xl">notifications_active</span>
                <h2 className="font-semibold text-2xl">Notifications</h2>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-[#353437]/10 rounded-lg hover:bg-[#353437]/20 transition-all">
                  <div className="flex items-center gap-4">
                    <span className="material-symbols-outlined text-[#bac9cd]">lyrics</span>
                    <div>
                      <p className="font-body-md text-[#e5e1e4]">Lyrics Updates</p>
                      <p className="text-xs text-[#bac9cd]">Notify when lyrics are synced or edited by curators.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLyricsNotification(!lyricsNotification)}
                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer ${
                      lyricsNotification ? 'bg-[#00ddfa]' : 'bg-[#353437]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        lyricsNotification ? 'translate-x-5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between p-4 bg-[#353437]/10 rounded-lg hover:bg-[#353437]/20 transition-all">
                  <div className="flex items-center gap-4">
                    <span className="material-symbols-outlined text-[#bac9cd]">group_add</span>
                    <div>
                      <p className="font-body-md text-[#e5e1e4]">New Followers</p>
                      <p className="text-xs text-[#bac9cd]">Get notified when someone follows your artist profile.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFollowersNotification(!followersNotification)}
                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer ${
                      followersNotification ? 'bg-[#00ddfa]' : 'bg-[#353437]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        followersNotification ? 'translate-x-5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between p-4 bg-[#353437]/10 rounded-lg hover:bg-[#353437]/20 transition-all">
                  <div className="flex items-center gap-4">
                    <span className="material-symbols-outlined text-[#bac9cd]">admin_panel_settings</span>
                    <div>
                      <p className="font-body-md text-[#e5e1e4]">Admin Messages</p>
                      <p className="text-xs text-[#bac9cd]">Direct messages from Zema Studio staff.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAdminMessagesNotification(!adminMessagesNotification)}
                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer ${
                      adminMessagesNotification ? 'bg-[#00ddfa]' : 'bg-[#353437]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        adminMessagesNotification ? 'translate-x-5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </section>

            {/* 5. Upload & App Preferences */}
            <section className="glass-card rounded-xl p-8 space-y-8 bg-[#201f22]/60 backdrop-blur-xl border border-[#859397]/10" id="app-preferences">
              <div className="flex items-center border-b border-[#3b494c]/20 pb-4 gap-4">
                <span className="material-symbols-outlined text-[#00daf6] text-3xl">tune</span>
                <h2 className="font-semibold text-2xl">App Preferences</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="block text-xs font-mono text-[#bac9cd] uppercase">Default Lyrics Language</label>
                    <select
                      value={lyricsLanguage}
                      onChange={(e) => setLyricsLanguage(e.target.value)}
                      className="w-full bg-[#353437]/30 border-0 border-b border-[#3b494c] px-4 py-3 text-[#e5e1e4] rounded-t-lg transition-all appearance-none cursor-pointer focus:outline-none focus:border-[#00ddfa]"
                    >
                      <option className="bg-[#201f22]" value="Amharic">Amharic</option>
                      <option className="bg-[#201f22]" value="English">English</option>
                      <option className="bg-[#201f22]" value="Afaan Oromo">Afaan Oromo</option>
                      <option className="bg-[#201f22]" value="Tigrigna">Tigrigna</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-xs font-mono text-[#bac9cd] uppercase">Default Audio Quality</label>
                    <select
                      value={audioQuality}
                      onChange={(e) => setAudioQuality(e.target.value)}
                      className="w-full bg-[#353437]/30 border-0 border-b border-[#3b494c] px-4 py-3 text-[#e5e1e4] rounded-t-lg transition-all appearance-none cursor-pointer focus:outline-none focus:border-[#00ddfa]"
                    >
                      <option className="bg-[#201f22]" value="Auto (Recommended)">Auto (Recommended)</option>
                      <option className="bg-[#201f22]" value="Studio High (24-bit/48kHz)">Studio High (24-bit/48kHz)</option>
                      <option className="bg-[#201f22]" value="Standard (320kbps)">Standard (320kbps)</option>
                      <option className="bg-[#201f22]" value="Low (Data Saver)">Low (Data Saver)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="p-4 bg-[#1c1b1d] rounded-xl border border-[#3b494c]/20">
                    <div className="flex items-center justify-between mb-4">
                      <p className="font-semibold text-base text-[#e5e1e4]">UI Language</p>
                      <div className="flex bg-[#353437] rounded-lg p-1">
                        <button
                          type="button"
                          onClick={() => setUiLanguage('en')}
                          className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                            uiLanguage === 'en' ? 'bg-[#00ddfa] text-[#00363e]' : 'text-[#bac9cd] hover:text-[#e5e1e4]'
                          }`}
                        >
                          English
                        </button>
                        <button
                          type="button"
                          onClick={() => setUiLanguage('am')}
                          className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                            uiLanguage === 'am' ? 'bg-[#00ddfa] text-[#00363e]' : 'text-[#bac9cd] hover:text-[#e5e1e4]'
                          }`}
                        >
                          አማርኛ
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-base text-[#e5e1e4]">Data Saver Mode</p>
                        <p className="text-xs text-[#bac9cd]">Reduce bandwidth during metadata sync.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDataSaver(!dataSaver)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                          dataSaver ? 'bg-[#00ddfa]' : 'bg-[#353437]'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                            dataSaver ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 6. Danger Zone */}
            <section className="border border-[#ffb4ab]/30 rounded-xl p-8 bg-[#ffb4ab]/5 space-y-6" id="danger-zone">
              <div className="flex items-center border-b border-[#ffb4ab]/20 pb-4 gap-4">
                <span className="material-symbols-outlined text-[#ffb4ab] text-3xl">dangerous</span>
                <h2 className="font-semibold text-2xl text-[#ffb4ab]">Danger Zone</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div>
                  <h3 className="font-semibold text-base text-[#e5e1e4]">Deactivate Artist Account</h3>
                  <p className="text-sm text-[#bac9cd] mt-1">
                    Temporarily hide your profile and music from the public store. You can reactivate at any time.
                  </p>
                </div>
                <div className="md:text-right">
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Are you sure you want to deactivate your artist account?')) {
                        alert('Account deactivated.');
                      }
                    }}
                    className="px-6 py-2.5 border border-[#ffb4ab]/50 text-[#ffb4ab] hover:bg-[#ffb4ab]/10 transition-colors rounded-lg font-bold cursor-pointer"
                  >
                    Deactivate Account
                  </button>
                </div>
              </div>
              <div className="pt-6 border-t border-[#ffb4ab]/10 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div>
                  <h3 className="font-semibold text-base text-[#ffb4ab]">Delete Account Permanently</h3>
                  <p className="text-sm text-[#bac9cd] mt-1">
                    This action is irreversible. All your music, analytics data, and credits will be purged from our servers.
                  </p>
                </div>
                <div className="md:text-right">
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('WARNING: Are you sure you want to PERMANENTLY delete your account? This action cannot be undone.')) {
                        alert('Account deletion request initiated.');
                      }
                    }}
                    className="px-6 py-2.5 bg-[#ffb4ab] text-[#690005] hover:bg-[#ffb4ab]/90 transition-colors rounded-lg font-bold cursor-pointer"
                  >
                    Delete Account
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Floating Action Button for Save (Mobile View Only) */}
      <div className="fixed bottom-8 right-8 lg:hidden z-50">
        <button
          type="button"
          onClick={handleSave}
          className="w-16 h-16 bg-[#00ddfa] text-[#00363e] rounded-full shadow-2xl flex items-center justify-center glow-primary active:scale-90 transition-transform cursor-pointer"
        >
          <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
            save
          </span>
        </button>
      </div>
    </div>
  );
};
