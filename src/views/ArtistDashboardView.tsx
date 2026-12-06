import { MenuButton, useDrawer } from '../components/Drawer';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ArtistUploadView } from './ArtistUploadView';
import { SupportCenter } from '../components/SupportCenter';
import { ArtistSettingsView } from './artist/ArtistSettingsView';
import { NotificationBell } from '../components/NotificationBell';
import { StudioDashboard, StudioAnalytics } from './artist/live/StudioStats';
import { StudioEarnings } from './artist/live/Earnings';
import { MyMusic } from './artist/live/MyMusic';
import { avatarFor } from '../lib/covers';
import { usePlayer } from '../context/PlayerContext';

interface ArtistDashboardViewProps {
  onSwitchToListener?: () => void;
}

export const ArtistDashboardView: React.FC<ArtistDashboardViewProps> = ({ onSwitchToListener }) => {
  const { user, logout } = useAuth();
  // The player bar sits over the bottom of the page while a song is loaded, so leave room for it.
  const { currentSong } = usePlayer();
  const playerRoom = currentSong ? 'pb-24 md:pb-28' : '';
  // The artist photo from their profile (artists who uploaded one before it also became the account picture).
  const [artistPhoto, setArtistPhoto] = useState<string | null>(null);
  useEffect(() => {
    fetch('/api/artist/profile')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.profile?.hasCustomPhoto && setArtistPhoto(d.profile.imageUrl))
      .catch(() => {});
  }, [user?.avatarUrl]);

  // View Navigation State
  const [activeSection, setActiveSection] = useState<'dashboard' | 'music' | 'upload' | 'analytics' | 'revenue' | 'support'>('dashboard');
  const [myMusicTab, setMyMusicTab] = useState<'main' | 'songs' | 'albums' | 'lyrics'>('main');
  const [analyticsTab, setAnalyticsTab] = useState<'overview' | 'plays' | 'top_songs' | 'demographics'>('overview');

  const [isMyMusicExpanded, setIsMyMusicExpanded] = useState<boolean>(true);
  const [isAnalyticsExpanded, setIsAnalyticsExpanded] = useState<boolean>(true);
  const [showSettingsOverlay, setShowSettingsOverlay] = useState<boolean>(false);
  const [showUploadModal, setShowUploadModal] = useState<boolean>(false);
  const [showVerificationModal, setShowVerificationModal] = useState<boolean>(false);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const drawer = useDrawer(`${activeSection}/${analyticsTab}`);


  return (
    <div className="bg-[#131315] text-[#e5e1e4] font-sans antialiased min-h-screen selection:bg-[#00daf6] selection:text-black">
      {/* =========================================================================
          HEADER (Top Bar) - REMAINS CONSTANT AND UNTOUCHED
         ========================================================================= */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-[#131315]/90 backdrop-blur-xl border-b border-[#3b494c] z-[60] flex items-center justify-between px-4 md:px-6">
        <div className="flex items-center gap-2 md:gap-4">
          <MenuButton onClick={drawer.open} />
          <img
            alt="Zema"
            className="h-5 w-auto"
            src="/brand/zema-logo.png"
          />
          <div className="h-6 w-px bg-[#3b494c] mx-2" />
          <span className="hidden sm:inline text-sm font-bold uppercase tracking-widest text-[#00daf6]">Artist Studio</span>
        </div>

        {/* Top Search Bar */}
        <div className="hidden md:flex flex-1 max-w-xl mx-8">
          <div className="relative w-full group">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#bac9cd] group-focus-within:text-[#00daf6] transition-colors">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search your catalog, lyrics, or albums..."
              className="w-full bg-[#201f22] border-none rounded-full pl-10 pr-4 py-2 text-sm text-[#e5e1e4] focus:ring-1 focus:ring-[#00daf6] outline-none transition-all placeholder:text-[#bac9cd]/50"
            />
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              setActiveSection('upload');
              setShowUploadModal(true);
            }}
            className="hidden sm:flex items-center gap-2 bg-[#00daf6] text-[#00363e] px-4 py-2 rounded-full text-sm font-bold hover:brightness-110 transition-all shadow-[0_0_15px_rgba(0,221,250,0.15)] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">add_circle</span>
            Upload Song
          </button>

          <NotificationBell />

          {/* Profile Dropdown */}
          <div className="relative group cursor-pointer">
            <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-[#00daf6]/20 hover:border-[#00daf6] transition-colors">
              <img
                alt="Profile Avatar"
                className="w-full h-full object-cover"
                src={avatarFor(user?.avatarUrl || artistPhoto, user?.name || '')}
              />
            </div>
            {/* Profile Dropdown Menu */}
            <div className="absolute right-0 top-full pt-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all w-56">
              <div className="bg-[#2a2a2c] rounded-xl border border-[#3b494c] shadow-2xl overflow-hidden py-2 text-[#e5e1e4]">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('music');
                    setMyMusicTab('main');
                  }}
                  className="w-full flex items-center px-4 py-2.5 text-sm hover:bg-[#353437] transition-colors gap-3 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">visibility</span> View Catalog
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchToListener && onSwitchToListener()}
                  className="w-full flex items-center px-4 py-2.5 text-sm hover:bg-[#353437] transition-colors gap-3 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">headphones</span> Switch to Listener
                </button>
                <button
                  type="button"
                  onClick={() => setShowSettingsOverlay(true)}
                  className="w-full flex items-center px-4 py-2.5 text-sm hover:bg-[#353437] transition-colors gap-3 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">settings</span> Account Settings
                </button>
                <div className="h-px bg-[#3b494c] my-1 mx-2" />
                <button
                  type="button"
                  onClick={logout}
                  className="w-full flex items-center px-4 py-2.5 text-sm text-[#ffb4ab] hover:bg-[#ffb4ab]/10 transition-colors gap-3 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">logout</span> Log out
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* =========================================================================
          SIDEBAR (15 Items Nav) - REMAINS CONSTANT AND ACCESSIBLE
         ========================================================================= */}
      {drawer.backdrop}
      <aside className={`fixed left-0 top-16 bottom-0 w-64 bg-[#0e0e10] border-r border-[#3b494c] z-50 flex flex-col pt-6 overflow-y-auto ${currentSong ? 'pb-24 md:pb-28' : 'pb-6'} ${drawer.cls}`}>
        <nav className="flex-1 space-y-1 px-4">
          {/* 1. Dashboard */}
          <button
            type="button"
            onClick={() => setActiveSection('dashboard')}
            className={`w-full flex items-center px-4 py-3 rounded-xl font-bold gap-3 transition-all cursor-pointer ${activeSection === 'dashboard'
              ? 'bg-[#00daf6]/10 text-[#00daf6]'
              : 'text-[#bac9cd] hover:text-[#e5e1e4] hover:bg-[#201f22]'
              }`}
          >
            <span className="material-symbols-outlined fill-[1]">dashboard</span>
            <span>Dashboard</span>
          </button>

          {/* 2. My Music */}
          <div className="space-y-1">
            <div
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${activeSection === 'music'
                ? 'bg-[#00daf6]/10 text-[#00daf6] font-bold'
                : 'text-[#bac9cd] hover:text-[#e5e1e4] hover:bg-[#201f22]'
                }`}
            >
              <button
                type="button"
                onClick={() => {
                  setActiveSection('music');
                  setMyMusicTab('main');
                }}
                className="flex items-center gap-3 flex-1 text-left cursor-pointer"
              >
                <span className="material-symbols-outlined">library_music</span>
                <span>My Music</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMyMusicExpanded(!isMyMusicExpanded);
                }}
                className="p-1 hover:text-[#00daf6] cursor-pointer"
                title="Toggle Submenu"
              >
                <span className="material-symbols-outlined text-sm">
                  {isMyMusicExpanded ? 'expand_less' : 'expand_more'}
                </span>
              </button>
            </div>
            {isMyMusicExpanded && (
              <div className="pl-12 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('music');
                    setMyMusicTab('songs');
                  }}
                  className={`block w-full text-left py-1 text-sm transition-colors cursor-pointer ${activeSection === 'music' && myMusicTab === 'songs'
                    ? 'text-[#00daf6] font-bold'
                    : 'text-[#bac9cd] hover:text-[#00daf6]'
                    }`}
                >
                  Songs
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('music');
                    setMyMusicTab('albums');
                  }}
                  className={`block w-full text-left py-1 text-sm transition-colors cursor-pointer ${activeSection === 'music' && myMusicTab === 'albums'
                    ? 'text-[#00daf6] font-bold'
                    : 'text-[#bac9cd] hover:text-[#00daf6]'
                    }`}
                >
                  Albums
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('music');
                    setMyMusicTab('lyrics');
                  }}
                  className={`block w-full text-left py-1 text-sm transition-colors cursor-pointer ${activeSection === 'music' && myMusicTab === 'lyrics'
                    ? 'text-[#00daf6] font-bold'
                    : 'text-[#bac9cd] hover:text-[#00daf6]'
                    }`}
                >
                  Lyrics
                </button>
              </div>
            )}
          </div>

          {/* 6. Upload */}
          <button
            type="button"
            onClick={() => {
              setActiveSection('upload');
              setShowUploadModal(true);
            }}
            className={`w-full flex items-center px-4 py-3 rounded-xl gap-3 transition-all cursor-pointer ${activeSection === 'upload' || showUploadModal
              ? 'bg-[#00daf6]/10 text-[#00daf6] font-bold'
              : 'text-[#bac9cd] hover:text-[#e5e1e4] hover:bg-[#201f22]'
              }`}
          >
            <span className="material-symbols-outlined">cloud_upload</span>
            <span>Upload</span>
          </button>

          {/* 7. Analytics */}
          <div className="space-y-1">
            <div
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${activeSection === 'analytics'
                ? 'bg-[#00daf6]/10 text-[#00daf6] font-bold'
                : 'text-[#bac9cd] hover:text-[#e5e1e4] hover:bg-[#201f22]'
                }`}
            >
              <button
                type="button"
                onClick={() => {
                  setActiveSection('analytics');
                  setAnalyticsTab('overview');
                }}
                className="flex items-center gap-3 flex-1 text-left cursor-pointer"
              >
                <span className="material-symbols-outlined">analytics</span>
                <span>Analytics</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsAnalyticsExpanded(!isAnalyticsExpanded);
                }}
                className="p-1 hover:text-[#00daf6] cursor-pointer"
                title="Toggle Submenu"
              >
                <span className="material-symbols-outlined text-sm">
                  {isAnalyticsExpanded ? 'expand_less' : 'expand_more'}
                </span>
              </button>
            </div>
            {isAnalyticsExpanded && (
              <div className="pl-12 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('analytics');
                    setAnalyticsTab('plays');
                  }}
                  className={`block w-full text-left py-1 text-sm transition-colors cursor-pointer ${activeSection === 'analytics' && analyticsTab === 'plays'
                    ? 'text-[#00daf6] font-bold'
                    : 'text-[#bac9cd] hover:text-[#00daf6]'
                    }`}
                >
                  Plays
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('analytics');
                    setAnalyticsTab('top_songs');
                  }}
                  className={`block w-full text-left py-1 text-sm transition-colors cursor-pointer ${activeSection === 'analytics' && analyticsTab === 'top_songs'
                    ? 'text-[#00daf6] font-bold'
                    : 'text-[#bac9cd] hover:text-[#00daf6]'
                    }`}
                >
                  Top Songs
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('analytics');
                    setAnalyticsTab('demographics');
                  }}
                  className={`block w-full text-left py-1 text-sm transition-colors cursor-pointer ${activeSection === 'analytics' && analyticsTab === 'demographics'
                    ? 'text-[#00daf6] font-bold'
                    : 'text-[#bac9cd] hover:text-[#00daf6]'
                    }`}
                >
                  Audience
                </button>
              </div>
            )}
          </div>

          {/* 11. Revenue (Active Action Enabled!) */}
          <button
            type="button"
            onClick={() => setActiveSection('revenue')}
            className={`w-full flex items-center px-4 py-3 rounded-xl gap-3 transition-all cursor-pointer ${activeSection === 'revenue'
              ? 'bg-[#00daf6]/10 text-[#00daf6] font-bold'
              : 'text-[#bac9cd] hover:text-[#e5e1e4] hover:bg-[#201f22]'
              }`}
          >
            <span className="material-symbols-outlined">payments</span>
            <span className="flex-1 text-left">Revenue</span>
          </button>

        </nav>

        {/* Bottom Nav Items: 14. Settings & 15. Help & Support */}
        <div className="px-4 mt-auto space-y-1 pt-6 border-t border-[#3b494c]/30">
          <button
            type="button"
            onClick={() => setShowSettingsOverlay(true)}
            className="w-full flex items-center px-4 py-3 text-[#bac9cd] hover:text-[#e5e1e4] hover:bg-[#201f22] transition-all rounded-xl gap-3 cursor-pointer"
          >
            <span className="material-symbols-outlined">settings</span>
            <span>Settings</span>
          </button>
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setActiveSection('support');
            }}
            className={`flex items-center px-4 py-3 transition-all rounded-xl gap-3 cursor-pointer ${
              activeSection === 'support'
                ? 'bg-[#00daf6]/10 text-[#00daf6] font-bold'
                : 'text-[#bac9cd] hover:text-[#e5e1e4] hover:bg-[#201f22]'
            }`}
          >
            <span className="material-symbols-outlined">help</span>
            <span>Help &amp; Support</span>
          </a>
        </div>
      </aside>

      {/* =========================================================================
          MAIN CONTENT AREA (Renders Pages inside the Shell)
         ========================================================================= */}
      <main className={`md:ml-64 pt-16 min-h-screen ${playerRoom}`}>
        {/* ==================== UPLOAD TRACK WIZARD VIEW ==================== */}
        {(activeSection === 'upload' || showUploadModal) && (
          <ArtistUploadView
            onCancel={() => {
              setShowUploadModal(false);
              setActiveSection('dashboard');
            }}
            onSuccess={() => {
              // My Music reloads the catalog, so the new song shows up there as "In review".
              setShowUploadModal(false);
              setActiveSection('music');
              setMyMusicTab('songs');
            }}
          />
        )}

        {/* ==================== DASHBOARD OVERVIEW VIEW ==================== */}
        {activeSection === 'dashboard' && !showUploadModal && (
          <StudioDashboard
            displayName={user?.name}
            onUpload={() => {
              setActiveSection('upload');
              setShowUploadModal(true);
            }}
            onManageMusic={() => setActiveSection('music')}
            onAnalytics={() => setActiveSection('analytics')}
            onEditProfile={() => setShowSettingsOverlay(true)}
          />
        )}

        {activeSection === 'support' && !showUploadModal && (
          <div className="p-8 max-w-7xl mx-auto animate-fadeIn">
            <SupportCenter
              title="Help & Support"
              intro="Questions about uploads, reviews, lyrics, earnings or your profile? Ask the Zema team here. You'll get a notification when we reply."
              defaultCategory="ARTIST"
            />
          </div>
        )}

        {/* =========================================================================
            MY MUSIC SECTION
           ========================================================================= */}
        {activeSection === 'music' && !showUploadModal && (
          <MyMusic
            tab={myMusicTab}
            onTab={setMyMusicTab}
            searchQuery={searchQuery}
            onUpload={() => {
              setActiveSection('upload');
              setShowUploadModal(true);
            }}
          />
        )}

        {/* =========================================================================
            STUDIO ANALYTICS SECTION
           ========================================================================= */}
        {activeSection === 'analytics' && !showUploadModal && (
          <StudioAnalytics tab={analyticsTab} onTab={setAnalyticsTab} />
        )}

        {/* =========================================================================
            NEW PAGE UI 1: REVENUE & PAYOUTS VIEW
           ========================================================================= */}
        {activeSection === 'revenue' && !showUploadModal && <StudioEarnings />}


      </main>

      {/* =========================================================================
          SETTINGS VIEW OVERLAY
         ========================================================================= */}
      {showSettingsOverlay && (
        <ArtistSettingsView onClose={() => setShowSettingsOverlay(false)} />
      )}

      {/* =========================================================================
          VERIFICATION MODAL
         ========================================================================= */}
      {showVerificationModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-lg bg-[#1c1b1d] border border-[#3b494c] rounded-2xl p-5 sm:p-6 shadow-2xl text-[#e5e1e4] max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#3b494c]">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-[#00daf6]">verified</span>
                Artist Account Verification
              </h3>
              <button
                type="button"
                onClick={() => setShowVerificationModal(false)}
                className="text-[#bac9cd] hover:text-white cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-xs text-[#bac9cd]">
                Upload official artist documentation or ID card to receive the verified artist badge and enable streaming revenue payouts.
              </p>
              <div className="border-2 border-dashed border-[#3b494c] p-8 rounded-xl text-center cursor-pointer hover:border-[#00daf6] transition-colors">
                <span className="material-symbols-outlined text-4xl text-[#00daf6]">upload_file</span>
                <p className="text-sm font-bold text-white mt-2">Upload ID Document / Passport</p>
                <p className="text-[10px] text-[#bac9cd]">PDF, PNG, or JPG up to 10MB</p>
              </div>
              <button
                type="button"
                onClick={() => setShowVerificationModal(false)}
                className="w-full py-3 bg-[#00daf6] text-[#00363e] rounded-full font-bold text-sm hover:brightness-110 transition-all cursor-pointer"
              >
                Submit Verification Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
