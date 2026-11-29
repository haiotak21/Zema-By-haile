import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Song, LRCLine } from '../types';
import { parseLRC } from '../utils/lrcParser';
import { ArtistUploadView } from './ArtistUploadView';

interface ArtistDashboardViewProps {
  onSwitchToListener?: () => void;
}

export const ArtistDashboardView: React.FC<ArtistDashboardViewProps> = ({ onSwitchToListener }) => {
  const { user, logout } = useAuth();

  // View Navigation State
  const [activeSection, setActiveSection] = useState<'dashboard' | 'music' | 'upload' | 'analytics' | 'revenue' | 'promotion' | 'messages' | 'support'>('dashboard');
  const [myMusicTab, setMyMusicTab] = useState<'main' | 'songs' | 'albums' | 'lyrics'>('main');
  const [analyticsTab, setAnalyticsTab] = useState<'overview' | 'plays' | 'top_songs' | 'demographics'>('overview');

  const [isMyMusicExpanded, setIsMyMusicExpanded] = useState<boolean>(true);
  const [isAnalyticsExpanded, setIsAnalyticsExpanded] = useState<boolean>(true);
  const [showSettingsOverlay, setShowSettingsOverlay] = useState<boolean>(false);
  const [showUploadModal, setShowUploadModal] = useState<boolean>(false);
  const [showVerificationModal, setShowVerificationModal] = useState<boolean>(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState<boolean>(false);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState<number>(3);
  const [selectedNotificationDetail, setSelectedNotificationDetail] = useState<any>(null);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [musicFilter, setMusicFilter] = useState<'all' | 'live' | 'pending' | 'rejected'>('all');
  const [genreFilter, setGenreFilter] = useState<string>('all');
  const [analyticsRange, setAnalyticsRange] = useState<'7D' | '30D' | '90D'>('30D');
  const [playsCycle, setPlaysCycle] = useState<'Daily' | 'Weekly' | 'Monthly'>('Daily');
  const [topSongsFilter, setTopSongsFilter] = useState<'7 DAYS' | '28 DAYS' | 'ALL TIME'>('28 DAYS');
  const [demoViewType, setDemoViewType] = useState<'COUNTRIES' | 'CITIES'>('CITIES');

  // Messages State
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'editorial' | 'payouts' | 'sync'>('all');
  const [activeThreadId, setActiveThreadId] = useState<string>('t1');
  const [messageInput, setMessageInput] = useState<string>('');

  // Real Data State
  const [artistSongs, setArtistSongs] = useState<Song[]>([]);
  const [selectedSongForLyrics, setSelectedSongForLyrics] = useState<Song | null>(null);
  const [showLyricsModal, setShowLyricsModal] = useState<boolean>(false);

  // Lyrics Editor State
  const [lrcLines, setLrcLines] = useState<LRCLine[]>([]);
  const [lyricsSaved, setLyricsSaved] = useState<boolean>(false);
  const [lyricsRawText, setLyricsRawText] = useState<string>(
    `[00:12.40] በእርጋታ የወረደው የዜማ ማዕበል\n[00:18.10] የእናት አገር ትዝታ በልብ ይንሸራሸራል\n[00:24.50] የኪራሩ ድምፅ የነፍስ ጸሎት ይሆናል\n[00:30.20] በአዲስ አበባ ምሽት ብርሃን ያበራል`
  );

  // Profile Settings State
  const [stageName, setStageName] = useState<string>(user?.name || 'Zephyr');
  const [artistEmail, setArtistEmail] = useState<string>(user?.email || 'zephyr.artist@zema.com');
  const [artistBio, setArtistBio] = useState<string>(
    'Electronic music producer based in Addis Ababa, pushing the boundaries of technical production and atmospheric soundscapes.'
  );
  const [settingsSaved, setSettingsSaved] = useState<boolean>(false);

  useEffect(() => {
    fetchArtistSongs();
  }, []);

  const fetchArtistSongs = async () => {
    try {
      // Only this artist's own songs (all moderation states).
      const res = await fetch('/api/artist/songs');
      const json = await res.json();
      const data: Song[] = Array.isArray(json) ? json : [];
      setArtistSongs(data);
      if (data.length > 0 && !selectedSongForLyrics) {
        setSelectedSongForLyrics(data[0]);
      }
    } catch {
      // fallback
    }
  };

  const handleOpenLyricsEditor = (song: Song) => {
    setSelectedSongForLyrics(song);
    setShowLyricsModal(true);
    fetchLyricsForSong(song.id);
  };

  const fetchLyricsForSong = async (songId: string) => {
    try {
      const res = await fetch(`/api/lyrics/${songId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.lrcLines && data.lrcLines.length > 0) {
          setLrcLines(data.lrcLines);
          setLyricsRawText(data.plainText || '');
        } else {
          setLrcLines(parseLRC(data.plainText || ''));
          setLyricsRawText(data.plainText || '');
        }
      }
    } catch {
      setLrcLines([]);
    }
  };

  return (
    <div className="bg-[#131315] text-[#e5e1e4] font-sans antialiased min-h-screen selection:bg-[#00daf6] selection:text-black">
      {/* =========================================================================
          HEADER (Top Bar) - REMAINS CONSTANT AND UNTOUCHED
         ========================================================================= */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-[#131315]/90 backdrop-blur-xl border-b border-[#3b494c] z-[60] flex items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <img
            alt="Zema Logo"
            className="h-8"
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuAIHWgacm546VT5xAVd1MGgBh6TSv7TF9ygWV4nOE-gAXBwM6FRA4QQU-WDqPeS0g-piFU4KGs2PeYZ840JnMFax5loh8CzpQJys0mAUUAzoO_mz3PJ9keFf7QxdTFDMpc4Byc4drY9EOIdgc6ooc1feRH4lhb7qCZaaSQFMdqEg5FYLChpYOhhmWzzgMnzeJTBMKwcBUm3P_sBFhR-cqC6fTSF-9_G2UMBWz0ngwNJ8lqk4vk65uLLc6DXjZOjX2IrV68mdW-n2HY"
          />
          <div className="h-6 w-px bg-[#3b494c] mx-2" />
          <span className="text-sm font-bold uppercase tracking-widest text-[#00daf6]">Artist Studio</span>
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

          <div
            onClick={() => setShowNotificationsModal(true)}
            className="relative cursor-pointer group"
          >
            <span className="material-symbols-outlined text-[#bac9cd] group-hover:text-[#00daf6] transition-colors">
              notifications
            </span>
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#ffb4ab] text-[#690005] text-[10px] flex items-center justify-center rounded-full font-bold">
                {unreadNotificationsCount}
              </span>
            )}
          </div>

          <button
            type="button"
            className="flex items-center gap-1 text-xs font-bold text-[#bac9cd] hover:text-[#e5e1e4] border border-[#3b494c] px-2 py-1 rounded cursor-pointer"
          >
            EN <span className="material-symbols-outlined text-xs">translate</span>
          </button>

          {/* Profile Dropdown */}
          <div className="relative group cursor-pointer">
            <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-[#00daf6]/20 hover:border-[#00daf6] transition-colors">
              <img
                alt="Profile Avatar"
                className="w-full h-full object-cover"
                src={
                  user?.avatarUrl ||
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
                }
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
      <aside className="fixed left-0 top-16 bottom-0 w-64 bg-[#0e0e10] border-r border-[#3b494c] z-50 flex flex-col py-6 overflow-y-auto">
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
                  Demographics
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

          {/* 12. Promotion (Active Action Enabled!) */}
          <button
            type="button"
            onClick={() => setActiveSection('promotion')}
            className={`w-full flex items-center px-4 py-3 rounded-xl gap-3 transition-all cursor-pointer ${activeSection === 'promotion'
              ? 'bg-[#00daf6]/10 text-[#00daf6] font-bold'
              : 'text-[#bac9cd] hover:text-[#e5e1e4] hover:bg-[#201f22]'
              }`}
          >
            <span className="material-symbols-outlined">campaign</span>
            <span className="flex-1 text-left">Promotion</span>
          </button>

          {/* 13. Messages */}
          <button
            type="button"
            onClick={() => setActiveSection('messages')}
            className={`w-full flex items-center px-4 py-3 rounded-xl gap-3 transition-all cursor-pointer ${activeSection === 'messages'
              ? 'bg-[#00daf6]/10 text-[#00daf6] font-bold'
              : 'text-[#bac9cd] hover:text-[#e5e1e4] hover:bg-[#201f22]'
              }`}
          >
            <span className="material-symbols-outlined">mail</span>
            <span>Messages</span>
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
      <main className="ml-64 pt-16 min-h-screen">
        {/* ==================== UPLOAD TRACK WIZARD VIEW ==================== */}
        {(activeSection === 'upload' || showUploadModal) && (
          <ArtistUploadView
            onCancel={() => {
              setShowUploadModal(false);
              setActiveSection('dashboard');
            }}
            onSuccess={(newTrack) => {
              setArtistSongs([newTrack, ...artistSongs]);
              setShowUploadModal(false);
              setActiveSection('music');
              setMyMusicTab('songs');
            }}
          />
        )}

        {/* ==================== DASHBOARD OVERVIEW VIEW ==================== */}
        {activeSection === 'dashboard' && !showUploadModal && (
          <DashboardOverviewView
            onUploadTrack={() => {
              setActiveSection('upload');
              setShowUploadModal(true);
            }}
            onManageAllMusic={() => setActiveSection('music')}
            onPromoteRelease={() => setActiveSection('promotion')}
            onEditProfile={() => setShowSettingsOverlay(true)}
            onDeepStats={() => setActiveSection('analytics')}
            onCampaigns={() => setActiveSection('promotion')}
            onStartVerification={() => setShowVerificationModal(true)}
          />
        )}

        {activeSection === 'support' && !showUploadModal && (
          <ArtistSupportView onBackToDashboard={() => setActiveSection('dashboard')} />
        )}

        {/* =========================================================================
            MY MUSIC SECTION
           ========================================================================= */}
        {activeSection === 'music' && !showUploadModal && (
          <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fadeIn">
            {myMusicTab === 'main' && (
              <div className="space-y-8">
                <div className="flex justify-between items-end mb-8">
                  <div>
                    <nav className="flex items-center gap-2 font-mono text-xs text-[#859397] mb-2 uppercase tracking-tighter">
                      <span>Library</span>
                      <span className="material-symbols-outlined text-xs">chevron_right</span>
                      <span className="text-[#00daf6] font-bold">My Music</span>
                    </nav>
                    <h2 className="text-4xl font-bold text-white tracking-tight">My Music</h2>
                    <p className="text-[#bac9cd] mt-1 max-w-xl text-sm">
                      Manage your artist discography, monitor performance across platforms, and update release metadata.
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSection('upload');
                        setShowUploadModal(true);
                      }}
                      className="px-6 py-2.5 border border-[#00daf6] text-[#00daf6] hover:bg-[#00daf6]/10 transition-all font-bold flex items-center gap-2 rounded-xl cursor-pointer"
                    >
                      <span className="material-symbols-outlined">cloud_upload</span>
                      Upload Track
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                  <div className="bg-[#201f22]/70 backdrop-blur-xl p-6 rounded-xl border border-[#3b494c]/40 relative overflow-hidden group">
                    <p className="text-xs text-[#bac9cd] uppercase tracking-widest mb-1">Total Tracks</p>
                    <p className="text-3xl font-bold text-[#00daf6]">124</p>
                  </div>
                  <div className="bg-[#201f22]/70 backdrop-blur-xl p-6 rounded-xl border border-[#3b494c]/40 relative overflow-hidden group">
                    <p className="text-xs text-[#bac9cd] uppercase tracking-widest mb-1">Total Plays</p>
                    <p className="text-3xl font-bold text-[#e5e1e4]">2.4M</p>
                  </div>
                  <div className="bg-[#201f22]/70 backdrop-blur-xl p-6 rounded-xl border border-[#3b494c]/40 relative overflow-hidden group">
                    <p className="text-xs text-[#bac9cd] uppercase tracking-widest mb-1">Live Status</p>
                    <p className="text-3xl font-bold text-[#e5e1e4]">98</p>
                  </div>
                  <div className="bg-[#201f22]/70 backdrop-blur-xl p-6 rounded-xl border border-[#3b494c]/40 relative overflow-hidden group">
                    <p className="text-xs text-[#bac9cd] uppercase tracking-widest mb-1">Revenue Forecast</p>
                    <p className="text-3xl font-bold text-[#ffafd3]">$14,204</p>
                  </div>
                </div>

                <div className="bg-[#201f22]/70 backdrop-blur-xl border border-[#3b494c]/40 overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-[#1c1b1d] text-[#859397] text-xs font-mono uppercase tracking-widest border-b border-[#3b494c]">
                      <tr>
                        <th className="px-6 py-4 font-semibold">Title &amp; Artist</th>
                        <th className="px-6 py-4 font-semibold">Album</th>
                        <th className="px-6 py-4 font-semibold">Status</th>
                        <th className="px-6 py-4 font-semibold">Plays</th>
                        <th className="px-6 py-4 font-semibold">Upload Date</th>
                        <th className="px-6 py-4 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#3b494c]/30">
                      {[
                        { title: 'Neon Horizon', artist: 'Viper 77', album: 'Cybernetic Dreams', status: 'Live', plays: '1,240,512', date: 'May 12, 2024', cover: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&auto=format&fit=crop&q=80' },
                        { title: 'Static Motion', artist: 'Viper 77', album: 'Singles 2024', status: 'Pending', plays: '--', date: 'Jun 02, 2024', cover: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80' },
                        { title: 'System Overload', artist: 'Viper 77', album: 'The Glitch EP', status: 'Rejected', plays: '12,400', date: 'Apr 28, 2024', cover: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=300&auto=format&fit=crop&q=80' },
                        { title: 'Quiet Echoes', artist: 'Viper 77', album: 'Ambient Sessions', status: 'Live', plays: '842,900', date: 'Mar 15, 2024', cover: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&auto=format&fit=crop&q=80' },
                      ].map((t, i) => (
                        <tr key={i} className="group hover:bg-[#00daf6]/5 transition-colors cursor-pointer">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-4">
                              <img className="w-12 h-12 rounded overflow-hidden bg-[#353437] object-cover border border-[#3b494c]" src={t.cover} alt={t.title} />
                              <div>
                                <p className="font-bold text-[#e5e1e4] text-sm">{t.title}</p>
                                <p className="text-xs text-[#bac9cd]">{t.artist}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-[#bac9cd]">{t.album}</td>
                          <td className="px-6 py-4">
                            <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-[#00daf6]/20 text-[#00daf6] border border-[#00daf6]/30">{t.status}</span>
                          </td>
                          <td className="px-6 py-4 text-sm font-mono text-[#e5e1e4]">{t.plays}</td>
                          <td className="px-6 py-4 text-sm text-[#bac9cd]">{t.date}</td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex justify-end gap-2 text-[#bac9cd]">
                              <button className="p-2 hover:text-[#00daf6] cursor-pointer"><span className="material-symbols-outlined text-xl">edit_note</span></button>
                              <button className="p-2 hover:text-[#00daf6] cursor-pointer"><span className="material-symbols-outlined text-xl">lyrics</span></button>
                              <button className="p-2 hover:text-[#00daf6] cursor-pointer"><span className="material-symbols-outlined text-xl">bar_chart</span></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {myMusicTab === 'songs' && (
              <SongsRepositoryView
                onUploadClick={() => {
                  setActiveSection('upload');
                  setShowUploadModal(true);
                }}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
              />
            )}

            {myMusicTab === 'albums' && (
              <AlbumsDiscographyView
                onCreateAlbumClick={() => {
                  setActiveSection('upload');
                  setShowUploadModal(true);
                }}
              />
            )}

            {myMusicTab === 'lyrics' && (
              <LyricsManagementView
                onSyncNewLyricsClick={() => setShowLyricsModal(true)}
                lyricsRawText={lyricsRawText}
                setLyricsRawText={setLyricsRawText}
              />
            )}
          </div>
        )}

        {/* =========================================================================
            STUDIO ANALYTICS SECTION
           ========================================================================= */}
        {activeSection === 'analytics' && !showUploadModal && (
          <div className="p-8 max-w-7xl mx-auto space-y-12 animate-fadeIn">
            {analyticsTab === 'overview' && (
              <AnalyticsOverviewView
                analyticsRange={analyticsRange}
                setAnalyticsRange={setAnalyticsRange}
              />
            )}

            {analyticsTab === 'plays' && (
              <PlaysAnalyticsView playsCycle={playsCycle} setPlaysCycle={setPlaysCycle} />
            )}

            {analyticsTab === 'top_songs' && (
              <TopSongsAnalyticsView topSongsFilter={topSongsFilter} setTopSongsFilter={setTopSongsFilter} />
            )}

            {analyticsTab === 'demographics' && (
              <DemographicsAnalyticsView
                demoViewType={demoViewType}
                setDemoViewType={setDemoViewType}
                onReturnToDashboard={() => setActiveSection('dashboard')}
              />
            )}
          </div>
        )}

        {/* =========================================================================
            NEW PAGE UI 1: REVENUE & PAYOUTS VIEW
           ========================================================================= */}
        {activeSection === 'revenue' && !showUploadModal && (
          <div className="p-8 max-w-7xl mx-auto space-y-12 animate-fadeIn pb-24">
            {/* Header Section */}
            <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#3b494c]/30 pb-8">
              <div>
                <p className="font-mono text-xs text-[#00daf6] uppercase tracking-widest mb-2 font-bold">Financial Overview</p>
                <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight">Revenue &amp; Payouts</h1>
              </div>
              <div className="flex items-center gap-4">
                <button type="button" className="bg-[#2a2a2c] hover:bg-[#353437] text-white px-6 py-3 rounded-xl transition-all border border-[#3b494c] flex items-center gap-2 font-mono text-xs font-bold cursor-pointer">
                  <span className="material-symbols-outlined text-[18px]">download</span>
                  EXPORT CSV
                </button>
                <button type="button" className="bg-[#00daf6] text-[#00363e] hover:scale-[1.02] active:scale-95 px-6 py-3 rounded-xl font-bold transition-all shadow-[0_0_15px_rgba(0,221,250,0.2)] flex items-center gap-2 cursor-pointer">
                  <span className="material-symbols-outlined text-[20px]">payments</span>
                  <span className="font-mono text-xs uppercase tracking-wider">Request Payout</span>
                </button>
              </div>
            </header>

            {/* KPI Bento Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Total Balance */}
              <div className="bg-[#1c1b1d] border border-[#3b494c] hover:border-[#00daf6] transition-all p-8 rounded-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <span className="material-symbols-outlined text-[80px] text-[#00daf6]">account_balance_wallet</span>
                </div>
                <p className="font-mono text-xs text-[#bac9cd] mb-4 uppercase tracking-wider">Total Balance</p>
                <h2 className="text-4xl font-bold text-[#00daf6] mb-2">$42,910.50</h2>
                <div className="flex items-center gap-2 text-[#00daf6] text-xs font-mono">
                  <span className="material-symbols-outlined text-sm">trending_up</span>
                  <span>+12.5% from last month</span>
                </div>
              </div>

              {/* Next Payout */}
              <div className="bg-[#1c1b1d] border border-[#3b494c] hover:border-[#00daf6] transition-all p-8 rounded-xl border-l-4 border-l-[#00daf6]">
                <p className="font-mono text-xs text-[#bac9cd] mb-4 uppercase tracking-wider">Next Payout Date</p>
                <h2 className="text-3xl font-bold text-white mb-2">Oct 24, 2024</h2>
                <div className="flex items-center gap-2 text-[#bac9cd] text-xs font-mono">
                  <span className="material-symbols-outlined text-sm">schedule</span>
                  <span>Est. Processing: 48 Hours</span>
                </div>
              </div>

              {/* Lifetime Earnings */}
              <div className="bg-[#1c1b1d] border border-[#3b494c] hover:border-[#00daf6] transition-all p-8 rounded-xl">
                <p className="font-mono text-xs text-[#bac9cd] mb-4 uppercase tracking-wider">Lifetime Earnings</p>
                <h2 className="text-3xl font-bold text-white mb-2">$1.2M</h2>
                <div className="flex items-center gap-2 text-[#bac9cd] text-xs font-mono">
                  <span className="material-symbols-outlined text-sm">verified_user</span>
                  <span>Since Jan 2021</span>
                </div>
              </div>
            </div>

            {/* Main Content Area: Chart & Sidebar */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Earnings Chart (8 cols) */}
              <div className="lg:col-span-8 bg-[#1c1b1d] border border-[#3b494c] rounded-xl p-8">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-xl font-bold text-white">Earnings by Stream</h3>
                  <select className="bg-[#2a2a2c] border border-[#3b494c] text-white font-mono text-xs rounded-lg px-4 py-2 outline-none">
                    <option>Last 6 Months</option>
                    <option>Last Year</option>
                    <option>All Time</option>
                  </select>
                </div>
                <div className="h-80 w-full relative flex items-end justify-between px-2 gap-4">
                  {[
                    { month: 'MAY', val: '$5.2K', pct: 55 },
                    { month: 'JUN', val: '$6.8K', pct: 72 },
                    { month: 'JUL', val: '$7.5K', pct: 80 },
                    { month: 'AUG', val: '$6.2K', pct: 66 },
                    { month: 'SEP', val: '$8.9K', pct: 94 },
                    { month: 'OCT', val: '$9.4K', pct: 100, active: true },
                  ].map((bar, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center group h-full justify-end">
                      <div
                        className={`w-full rounded-t-xl relative transition-all duration-300 ${bar.active ? 'bg-[#00daf6] shadow-[0_0_15px_rgba(0,221,250,0.3)]' : 'bg-[#2a2a2c] group-hover:bg-[#00daf6]/30'
                          }`}
                        style={{ height: `${bar.pct}%` }}
                      >
                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity font-mono text-xs text-[#00daf6] font-bold">
                          {bar.val}
                        </div>
                      </div>
                      <span className={`font-mono text-xs mt-4 ${bar.active ? 'text-[#00daf6] font-bold' : 'text-[#bac9cd]'}`}>{bar.month}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Management Sidebar (4 cols) */}
              <div className="lg:col-span-4 flex flex-col gap-6">
                {/* Payment Method */}
                <div className="bg-[#1c1b1d] border border-[#3b494c] rounded-xl p-6 border-l-4 border-l-[#00daf6]">
                  <div className="flex items-center justify-between mb-6">
                    <h4 className="font-bold text-white">Payment Method</h4>
                    <span className="material-symbols-outlined text-[#00daf6] cursor-pointer hover:rotate-12 transition-transform">edit</span>
                  </div>
                  <div className="flex items-center gap-4 bg-[#201f22] rounded-lg p-4 mb-4 border border-[#3b494c]/40">
                    <div className="w-12 h-8 bg-[#353437] rounded flex items-center justify-center text-[#00daf6]">
                      <span className="material-symbols-outlined">credit_card</span>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">Chase •••• 9921</p>
                      <p className="text-xs text-[#bac9cd]">Default Checking Account</p>
                    </div>
                  </div>
                  <p className="text-xs text-[#bac9cd]">Next automatic payout: Oct 24, 2024</p>
                </div>

                {/* Tax Information */}
                <div className="bg-[#1c1b1d] border border-[#3b494c] rounded-xl p-6 border-l-4 border-l-[#ffafd3]">
                  <div className="flex items-center justify-between mb-6">
                    <h4 className="font-bold text-white">Tax Information</h4>
                    <span className="material-symbols-outlined text-[#ffafd3]">verified</span>
                  </div>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-[#bac9cd]">Form W-9</span>
                      <span className="text-[#00daf6] font-bold">Verified</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-[#bac9cd]">Tax Year</span>
                      <span className="text-white">2023 Available</span>
                    </div>
                    <button type="button" className="w-full py-2.5 border border-[#3b494c] hover:border-[#00daf6] text-[#e5e1e4] rounded-lg font-mono text-xs transition-colors cursor-pointer">
                      DOWNLOAD 2023 TAX FORM
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Payout History Table */}
            <div className="bg-[#1c1b1d] border border-[#3b494c] rounded-xl overflow-hidden shadow-xl">
              <div className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#3b494c]">
                <h3 className="text-xl font-bold text-white">Payout History</h3>
                <div className="relative w-full sm:w-64">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#bac9cd] text-lg">search</span>
                  <input className="bg-[#201f22] border border-[#3b494c] rounded-full pl-10 pr-4 py-2 text-xs text-white w-full outline-none focus:border-[#00daf6]" placeholder="Search payouts..." type="text" />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="font-mono text-xs text-[#bac9cd] border-b border-[#3b494c] bg-[#131315]">
                      <th className="px-8 py-4">TRANSACTION ID</th>
                      <th className="px-8 py-4">DATE</th>
                      <th className="px-8 py-4">METHOD</th>
                      <th className="px-8 py-4">AMOUNT</th>
                      <th className="px-8 py-4">STATUS</th>
                      <th className="px-8 py-4 text-right">RECEIPT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3b494c]/20 text-sm">
                    {[
                      { id: '#ZM-98210-A', date: 'Oct 10, 2024', method: 'Chase Checking', amount: '$12,450.00', status: 'Paid' },
                      { id: '#ZM-98114-B', date: 'Oct 02, 2024', method: 'Chase Checking', amount: '$8,120.40', status: 'Paid' },
                      { id: '#ZM-98001-C', date: 'Sep 28, 2024', method: 'Chase Checking', amount: '$15,300.00', status: 'Processing' },
                      { id: '#ZM-97982-X', date: 'Sep 15, 2024', method: 'Chase Checking', amount: '$7,040.10', status: 'Pending' },
                    ].map((tx, i) => (
                      <tr key={i} className="hover:bg-[#353437]/20 transition-colors">
                        <td className="px-8 py-5 font-mono text-[#00daf6]">{tx.id}</td>
                        <td className="px-8 py-5 text-[#bac9cd]">{tx.date}</td>
                        <td className="px-8 py-5 text-white flex items-center gap-2">
                          <span className="material-symbols-outlined text-[18px]">account_balance</span>
                          <span>{tx.method}</span>
                        </td>
                        <td className="px-8 py-5 font-bold text-white">{tx.amount}</td>
                        <td className="px-8 py-5">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold font-mono border ${tx.status === 'Paid'
                            ? 'bg-[#00daf6]/10 text-[#00daf6] border-[#00daf6]/30 shadow-[0_0_10px_rgba(0,221,250,0.2)]'
                            : tx.status === 'Processing'
                              ? 'bg-[#353437] text-white border-[#3b494c]'
                              : 'bg-[#ffafd3]/10 text-[#ffafd3] border-[#ffafd3]/30'
                            }`}>
                            {tx.status}
                          </span>
                        </td>
                        <td className="px-8 py-5 text-right">
                          <button type="button" className="text-[#bac9cd] hover:text-[#00daf6] cursor-pointer">
                            <span className="material-symbols-outlined">receipt_long</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="p-4 bg-[#131315] flex items-center justify-center border-t border-[#3b494c]">
                <button type="button" className="font-mono text-xs text-[#00daf6] font-bold hover:underline cursor-pointer">
                  VIEW ALL TRANSACTIONS
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            NEW PAGE UI 2: PROMOTION VIEW
           ========================================================================= */}
        {activeSection === 'promotion' && !showUploadModal && (
          <div className="p-8 max-w-7xl mx-auto space-y-12 animate-fadeIn pb-24">
            {/* Header Section */}
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-[#3b494c]/30 pb-8">
              <div className="space-y-2">
                <p className="font-mono text-xs text-[#00daf6] tracking-widest uppercase font-bold">GROWTH ENGINE</p>
                <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight">Artist Promotion</h1>
              </div>
              <button type="button" className="flex items-center gap-3 bg-[#00daf6] text-[#00363e] px-8 py-4 rounded-xl font-bold transition-all hover:scale-[1.02] active:scale-95 shadow-[0_0_15px_rgba(0,221,250,0.2)] cursor-pointer">
                <span className="text-lg">Promote a Release</span>
                <span className="material-symbols-outlined">rocket_launch</span>
              </button>
            </header>

            {/* Main Bento Grid */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Optimization Score (4 cols) */}
              <div className="md:col-span-4 bg-[#1c1b1d] border border-[#3b494c] hover:border-[#00daf6] transition-all rounded-xl p-6 flex flex-col justify-between group">
                <div className="flex justify-between items-start">
                  <div className="w-12 h-12 rounded-lg bg-[#2a2a2c] flex items-center justify-center text-[#00daf6]">
                    <span className="material-symbols-outlined text-2xl">verified</span>
                  </div>
                  <span className="font-mono text-xs text-[#bac9cd]">OPTIMIZATION</span>
                </div>
                <div className="mt-8">
                  <div className="flex items-end gap-2">
                    <span className="text-5xl font-bold text-[#00daf6]">88</span>
                    <span className="text-xl font-bold text-[#bac9cd] mb-1">/100</span>
                  </div>
                  <p className="text-sm text-[#bac9cd] mt-2">Profile Health: <span className="text-white font-bold">Strong</span></p>
                </div>
                <div className="mt-6 w-full bg-[#353437] h-1.5 rounded-full overflow-hidden">
                  <div className="h-full bg-[#00daf6]" style={{ width: '88%' }} />
                </div>
                <button type="button" className="mt-6 text-[#00daf6] font-mono text-xs font-bold flex items-center gap-1 hover:gap-2 transition-all cursor-pointer">
                  COMPLETE PROFILE <span className="material-symbols-outlined text-base">chevron_right</span>
                </button>
              </div>

              {/* Active Campaigns (8 cols) */}
              <div className="md:col-span-8 bg-[#1c1b1d] border border-[#3b494c] rounded-xl p-6 flex flex-col gap-6">
                <div className="flex justify-between items-center">
                  <h2 className="font-bold text-xl text-white flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#00daf6]">dynamic_feed</span>
                    Active Campaigns
                  </h2>
                  <span className="bg-[#2a2a2c] px-3 py-1 rounded-full font-mono text-xs text-[#00daf6] border border-[#00daf6]/30 font-bold">3 RUNNING</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#3b494c]/30 pt-6">
                  <div className="flex flex-col">
                    <span className="font-mono text-xs text-[#bac9cd] mb-1">TOTAL REACH</span>
                    <span className="font-bold text-2xl text-white">1.2M</span>
                    <span className="text-[#00daf6] font-mono text-xs mt-1">↑ 12% vs last week</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-mono text-xs text-[#bac9cd] mb-1">AVG. CTR</span>
                    <span className="font-bold text-2xl text-white">4.82%</span>
                    <span className="text-[#00daf6] font-mono text-xs mt-1">↑ 0.5% vs average</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-mono text-xs text-[#bac9cd] mb-1">CONVERSIONS</span>
                    <span className="font-bold text-2xl text-white">24.1K</span>
                    <span className="text-[#00daf6] font-mono text-xs mt-1">↑ 8% this period</span>
                  </div>
                </div>
                <div className="space-y-3 mt-2">
                  <div className="flex items-center gap-4 p-3 bg-[#201f22] rounded-lg border border-[#3b494c]/30">
                    <img className="w-12 h-12 bg-[#353437] rounded-lg object-cover" src="https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=150&auto=format&fit=crop&q=80" alt="Neon Horizon" />
                    <div className="flex-grow">
                      <p className="font-bold text-white text-sm">Neon Horizon (Radio Edit)</p>
                      <p className="font-mono text-xs text-[#bac9cd] uppercase">Global Push</p>
                    </div>
                    <span className="text-[#00daf6] material-symbols-outlined">query_stats</span>
                  </div>
                  <div className="flex items-center gap-4 p-3 bg-[#201f22] rounded-lg border border-[#3b494c]/30">
                    <img className="w-12 h-12 bg-[#353437] rounded-lg object-cover" src="https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150&auto=format&fit=crop&q=80" alt="Midnight Protocol" />
                    <div className="flex-grow">
                      <p className="font-bold text-white text-sm">Midnight Protocol</p>
                      <p className="font-mono text-xs text-[#bac9cd] uppercase">TikTok Viral Ad</p>
                    </div>
                    <span className="text-[#00daf6] material-symbols-outlined">query_stats</span>
                  </div>
                </div>
              </div>

              {/* Audience Growth Tools (7 cols) */}
              <div className="md:col-span-7 bg-[#1c1b1d] border border-[#3b494c] rounded-xl p-6 flex flex-col gap-6">
                <h2 className="font-bold text-xl text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#00daf6]">group_add</span>
                  Growth Tools
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-5 bg-[#201f22] rounded-xl border border-[#3b494c]/30 hover:border-[#00daf6] transition-all cursor-pointer group">
                    <div className="flex justify-between items-start mb-4">
                      <span className="material-symbols-outlined text-[#bac9cd] group-hover:text-[#00daf6] transition-colors">link</span>
                      <span className="bg-[#00daf6]/10 text-[#00daf6] px-2 py-0.5 rounded text-[10px] font-mono font-bold">PRO</span>
                    </div>
                    <h3 className="font-bold text-base text-white">Smart Links</h3>
                    <p className="font-mono text-xs text-[#bac9cd] mt-1">Multi-platform routing with pixel tracking.</p>
                  </div>
                  <div className="p-5 bg-[#201f22] rounded-xl border border-[#3b494c]/30 hover:border-[#00daf6] transition-all cursor-pointer group">
                    <div className="flex justify-between items-start mb-4">
                      <span className="material-symbols-outlined text-[#bac9cd] group-hover:text-[#00daf6] transition-colors">calendar_today</span>
                    </div>
                    <h3 className="font-bold text-base text-white">Pre-save Manager</h3>
                    <p className="font-mono text-xs text-[#bac9cd] mt-1">Automate Spotify &amp; Apple Music pre-saves.</p>
                  </div>
                  <div className="p-5 bg-[#201f22] rounded-xl border border-[#3b494c]/30 hover:border-[#00daf6] transition-all cursor-pointer group">
                    <div className="flex justify-between items-start mb-4">
                      <span className="material-symbols-outlined text-[#bac9cd] group-hover:text-[#00daf6] transition-colors">mail</span>
                    </div>
                    <h3 className="font-bold text-base text-white">Fan Collector</h3>
                    <p className="font-mono text-xs text-[#bac9cd] mt-1">Email capture gated content links.</p>
                  </div>
                  <div className="p-5 bg-[#201f22] rounded-xl border border-[#3b494c]/30 hover:border-[#00daf6] transition-all cursor-pointer group">
                    <div className="flex justify-between items-start mb-4">
                      <span className="material-symbols-outlined text-[#bac9cd] group-hover:text-[#00daf6] transition-colors">ads_click</span>
                    </div>
                    <h3 className="font-bold text-base text-white">Ad Automator</h3>
                    <p className="font-mono text-xs text-[#bac9cd] mt-1">AI-driven Meta &amp; YouTube ad placements.</p>
                  </div>
                </div>
              </div>

              {/* Discovery Insights (5 cols) */}
              <div className="md:col-span-5 bg-[#1c1b1d] border border-[#3b494c] rounded-xl p-6 flex flex-col gap-6">
                <h2 className="font-bold text-xl text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#00daf6]">insights</span>
                  Discovery Insights
                </h2>
                <div className="space-y-6">
                  <div>
                    <p className="font-mono text-xs text-[#bac9cd] mb-3 uppercase tracking-wider">Top Playlists</p>
                    <div className="space-y-3 font-mono text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-white">Techno Bunker</span>
                        <span className="text-[#00daf6] font-bold">+12k streams</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-white">Mint Japan</span>
                        <span className="text-[#00daf6] font-bold">+8.4k streams</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-white">Fresh Electronic</span>
                        <span className="text-[#00daf6] font-bold">+5.1k streams</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-[#3b494c]/30">
                    <p className="font-mono text-xs text-[#bac9cd] mb-3 uppercase tracking-wider">Trending Regions</p>
                    <div className="flex justify-between mt-2 font-mono text-xs">
                      <div className="text-center bg-[#201f22] p-3 rounded-lg flex-1 mr-2 border border-[#3b494c]/40">
                        <p className="font-bold text-white">Berlin</p>
                        <p className="text-[#00daf6] font-bold">#1</p>
                      </div>
                      <div className="text-center bg-[#201f22] p-3 rounded-lg flex-1 mr-2 border border-[#3b494c]/40">
                        <p className="font-bold text-white">Tokyo</p>
                        <p className="text-[#00daf6] font-bold">#2</p>
                      </div>
                      <div className="text-center bg-[#201f22] p-3 rounded-lg flex-1 border border-[#3b494c]/40">
                        <p className="font-bold text-white">London</p>
                        <p className="text-[#00daf6] font-bold">#3</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            NEW PAGE UI 3: COMMUNICATION CENTER / MESSAGES VIEW
           ========================================================================= */}
        {activeSection === 'messages' && !showUploadModal && (
          <div className="h-[calc(100vh-64px)] flex overflow-hidden animate-fadeIn">
            {/* Messages Sidebar (Category & List) */}
            <aside className="w-80 md:w-96 bg-[#1c1b1d] border-r border-[#3b494c] flex flex-col z-20">
              <div className="p-6 border-b border-[#3b494c]">
                <div className="flex items-center justify-between mb-4">
                  <h1 className="font-bold text-xl text-[#00daf6] tracking-tight">COMM. CENTER</h1>
                  <button type="button" className="w-9 h-9 flex items-center justify-center rounded-full bg-[#201f22] hover:bg-[#353437] text-white cursor-pointer border border-[#3b494c]">
                    <span className="material-symbols-outlined text-[18px]">edit_square</span>
                  </button>
                </div>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#bac9cd] text-sm">search</span>
                  <input
                    type="text"
                    placeholder="Search conversations..."
                    className="w-full bg-[#201f22] border border-[#3b494c] rounded-full pl-9 pr-4 py-2 text-xs text-white outline-none focus:border-[#00daf6]"
                  />
                </div>
              </div>

              {/* Filter Pills */}
              <div className="flex gap-2 px-6 py-3 border-b border-[#3b494c]/30 overflow-x-auto font-mono text-[10px]">
                {[
                  { id: 'all', label: 'All (12)' },
                  { id: 'editorial', label: 'Editorial (4)' },
                  { id: 'payouts', label: 'Payouts (2)' },
                  { id: 'sync', label: 'Sync (6)' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id as any)}
                    className={`px-3 py-1 rounded-full whitespace-nowrap cursor-pointer transition-colors ${selectedCategory === cat.id ? 'bg-[#00daf6]/20 text-[#00daf6] font-bold border border-[#00daf6]/30' : 'bg-[#201f22] text-[#bac9cd] hover:text-white'
                      }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Conversation Threads */}
              <div className="flex-1 overflow-y-auto divide-y divide-[#3b494c]/20">
                {[
                  { id: 't1', name: 'Zema Editorial Team', badge: 'Verified Curator', msg: "Your track 'Neon Horizon' has been added to Ethio-Jazz & Future Beats...", time: '10:42 AM', unread: 2 },
                  { id: 't2', name: 'A&R Licensing Dept.', badge: 'Sync Dept', msg: "Sync Opportunity: Global Commercial License request for 'Quiet Echoes'...", time: 'Yesterday', unread: 0 },
                  { id: 't3', name: 'Finance & Payouts', badge: 'Official', msg: "Your payout request #ZM-98210-A ($12,450.00) has been processed...", time: 'Oct 10', unread: 0 },
                  { id: 't4', name: 'Community & Fan Direct', badge: 'Listeners', msg: 'Fan message from Addis Ababa listener group regarding upcoming tour...', time: 'Oct 08', unread: 0 },
                ].map((th) => (
                  <div
                    key={th.id}
                    onClick={() => setActiveThreadId(th.id)}
                    className={`p-4 cursor-pointer transition-all flex gap-3 ${activeThreadId === th.id ? 'bg-[#00daf6]/10 border-l-4 border-l-[#00daf6]' : 'hover:bg-[#201f22]'
                      }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-[#353437] flex items-center justify-center text-[#00daf6] font-bold flex-shrink-0 border border-[#3b494c]">
                      {th.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-white text-sm truncate">{th.name}</span>
                        <span className="font-mono text-[10px] text-[#bac9cd]">{th.time}</span>
                      </div>
                      <p className="text-xs text-[#bac9cd] truncate">{th.msg}</p>
                    </div>
                  </div>
                ))}
              </div>
            </aside>

            {/* Active Thread Workspace */}
            <section className="flex-1 flex flex-col bg-[#131315]">
              {/* Thread Header */}
              <div className="p-4 border-b border-[#3b494c] flex items-center justify-between bg-[#1c1b1d]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#00daf6]/20 flex items-center justify-center text-[#00daf6] font-bold">
                    Z
                  </div>
                  <div>
                    <h2 className="font-bold text-white text-sm flex items-center gap-2">
                      Zema Editorial Team
                      <span className="material-symbols-outlined text-[#00daf6] text-base">verified</span>
                    </h2>
                    <p className="font-mono text-[10px] text-[#00daf6]">Active Official Curator • Responds in ~15m</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-[#bac9cd]">
                  <button type="button" className="p-2 hover:text-[#00daf6] cursor-pointer"><span className="material-symbols-outlined">call</span></button>
                  <button type="button" className="p-2 hover:text-[#00daf6] cursor-pointer"><span className="material-symbols-outlined">star</span></button>
                  <button type="button" className="p-2 hover:text-[#00daf6] cursor-pointer"><span className="material-symbols-outlined">more_vert</span></button>
                </div>
              </div>

              {/* Chat Message History */}
              <div className="flex-1 p-6 overflow-y-auto space-y-6">
                <div className="flex justify-center">
                  <span className="font-mono text-[10px] bg-[#201f22] text-[#bac9cd] px-3 py-1 rounded-full border border-[#3b494c]">
                    OCTOBER 24, 2024
                  </span>
                </div>

                {/* Receiver Message */}
                <div className="flex gap-3 max-w-xl">
                  <div className="w-8 h-8 rounded-full bg-[#353437] flex items-center justify-center text-[#00daf6] text-xs font-bold flex-shrink-0">
                    Z
                  </div>
                  <div className="bg-[#1c1b1d] border border-[#3b494c] rounded-2xl p-4 text-xs text-[#e5e1e4] space-y-2">
                    <p className="font-bold text-[#00daf6]">Zema Editorial Team</p>
                    <p>
                      Greetings Zephyr! We loved your latest release <strong>"Neon Horizon"</strong>. Our curation team has placed it on the top slot of <em>Ethio-Jazz &amp; Future Beats</em>.
                    </p>
                    <span className="block font-mono text-[9px] text-[#bac9cd] text-right">10:42 AM</span>
                  </div>
                </div>

                {/* Sender Message (Artist) */}
                <div className="flex gap-3 max-w-xl ml-auto justify-end">
                  <div className="bg-[#00daf6]/10 border border-[#00daf6]/30 rounded-2xl p-4 text-xs text-white space-y-2">
                    <p className="font-bold text-[#00daf6]">You (Zephyr)</p>
                    <p>
                      Thank you so much! We put a lot of effort into blending the traditional Kirar melodies with ambient electronic synths.
                    </p>
                    <span className="block font-mono text-[9px] text-[#00daf6] text-right">10:45 AM</span>
                  </div>
                </div>
              </div>

              {/* Message Input Box */}
              <div className="p-4 border-t border-[#3b494c] bg-[#1c1b1d]">
                <div className="flex items-center gap-3 bg-[#201f22] border border-[#3b494c] rounded-2xl p-3">
                  <button type="button" className="text-[#bac9cd] hover:text-[#00daf6] cursor-pointer"><span className="material-symbols-outlined">attach_file</span></button>
                  <input
                    type="text"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    placeholder="Type your message to Zema Editorial..."
                    className="flex-1 bg-transparent text-xs text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setMessageInput('')}
                    className="bg-[#00daf6] text-[#00363e] p-2 rounded-xl font-bold hover:brightness-110 cursor-pointer flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-[18px]">send</span>
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* =========================================================================
          NOTIFICATIONS MODAL OVERLAY
         ========================================================================= */}
      {showNotificationsModal && (
        <NotificationsModalOverlay
          onClose={() => setShowNotificationsModal(false)}
          onMarkAllRead={() => setUnreadNotificationsCount(0)}
          onSelectNotification={(item) => {
            setShowNotificationsModal(false);
            setSelectedNotificationDetail(item);
          }}
          onViewAllNotifications={() => {
            setShowNotificationsModal(false);
            setSelectedNotificationDetail({
              title: "'100K Total Streams' achieved",
              description: 'Congratulations! Your discography has surpassed the 100,000 streams mark globally.'
            });
          }}
        />
      )}

      {selectedNotificationDetail && (
        <NotificationDetailView
          notification={selectedNotificationDetail}
          onBackToDashboard={() => setSelectedNotificationDetail(null)}
        />
      )}

      {/* =========================================================================
          SETTINGS VIEW OVERLAY
         ========================================================================= */}
      {showSettingsOverlay && (
        <ArtistSettingsView
          onClose={() => setShowSettingsOverlay(false)}
          user={user}
          stageName={stageName}
          setStageName={setStageName}
          artistEmail={artistEmail}
          setArtistEmail={setArtistEmail}
          artistBio={artistBio}
          setArtistBio={setArtistBio}
        />
      )}

      {/* =========================================================================
          VERIFICATION MODAL
         ========================================================================= */}
      {showVerificationModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-lg bg-[#1c1b1d] border border-[#3b494c] rounded-2xl p-6 shadow-2xl text-[#e5e1e4]">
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

/* =========================================================================
    PLAYS ANALYTICS VIEW (Streaming Pulse)
   ========================================================================= */
interface PlaysAnalyticsViewProps {
  playsCycle: 'Daily' | 'Weekly' | 'Monthly';
  setPlaysCycle: (cycle: 'Daily' | 'Weekly' | 'Monthly') => void;
}

export const PlaysAnalyticsView: React.FC<PlaysAnalyticsViewProps> = ({ playsCycle, setPlaysCycle }) => {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let chartInstance: any = null;

    const renderChart = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if ((window as any).Chart) {
        const existingChart = (window as any).Chart.getChart(canvas);
        if (existingChart) existingChart.destroy();

        const gradient = ctx.createLinearGradient(0, 0, 0, 450);
        gradient.addColorStop(0, 'rgba(0, 221, 250, 0.15)');
        gradient.addColorStop(1, 'rgba(0, 221, 250, 0)');

        chartInstance = new (window as any).Chart(ctx, {
          type: 'line',
          data: {
            labels: ['Jun 01', 'Jun 05', 'Jun 10', 'Jun 15', 'Jun 20', 'Jun 25', 'Jun 30'],
            datasets: [
              {
                label: 'Current Period',
                data: [12000, 19000, 15000, 28000, 22000, 34000, 42000],
                borderColor: '#00ddfa',
                borderWidth: 3,
                fill: true,
                backgroundColor: gradient,
                tension: 0.45,
                pointRadius: 6,
                pointBackgroundColor: '#00ddfa',
                pointBorderColor: '#131315',
                pointBorderWidth: 2,
                pointHoverRadius: 8,
                pointHoverBackgroundColor: '#aef0ff',
                pointHoverBorderWidth: 3
              },
              {
                label: 'Previous Period',
                data: [10000, 15000, 12000, 21000, 18000, 25000, 31000],
                borderColor: '#3b494c',
                borderWidth: 2,
                borderDash: [8, 8],
                fill: false,
                tension: 0.45,
                pointRadius: 0
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                backgroundColor: '#201f22',
                titleFont: { family: 'Geist, sans-serif', size: 14, weight: '600' },
                bodyFont: { family: 'JetBrains Mono, monospace', size: 12 },
                padding: 12,
                borderColor: '#3b494c',
                borderWidth: 1,
                displayColors: false
              }
            },
            scales: {
              y: {
                grid: {
                  color: 'rgba(59, 73, 76, 0.3)',
                  drawBorder: false
                },
                ticks: {
                  color: '#859397',
                  font: { family: 'JetBrains Mono, monospace', size: 11 },
                  padding: 15,
                  callback: function (value: any) {
                    return value.toLocaleString();
                  }
                }
              },
              x: {
                grid: { display: false },
                ticks: {
                  color: '#859397',
                  font: { family: 'JetBrains Mono, monospace', size: 11 },
                  padding: 15
                }
              }
            }
          }
        });
      }
    };

    if ((window as any).Chart) {
      renderChart();
    } else {
      const scriptId = 'chartjs-script';
      let script = document.getElementById(scriptId) as HTMLScriptElement;
      if (!script) {
        script = document.createElement('script');
        script.id = scriptId;
        script.src = 'https://cdn.jsdelivr.net/npm/chart.js';
        script.onload = () => renderChart();
        document.head.appendChild(script);
      } else {
        script.addEventListener('load', renderChart);
      }
    }

    return () => {
      if (chartInstance) chartInstance.destroy();
    };
  }, [playsCycle]);

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const hours = Array.from({ length: 24 }, (_, i) => i);

  const getHeatmapColor = (dayIdx: number, hour: number) => {
    const pseudoRandom = ((dayIdx * 24 + hour * 13) % 100) / 100;
    let intensity = pseudoRandom * 0.5;
    if (hour >= 18 && hour <= 22) intensity += 0.4;
    if (dayIdx >= 5) intensity += 0.2;

    if (intensity > 0.8) {
      return 'bg-primary-container shadow-[0_0_8px_rgba(0,221,250,0.4)]';
    } else if (intensity > 0.5) {
      return 'bg-primary-container/60';
    } else if (intensity > 0.2) {
      return 'bg-primary-container/20';
    } else {
      return 'bg-surface-container-high';
    }
  };

  return (
    <div className="space-y-12 animate-fadeIn font-body-md">
      {/* Header Section */}
      <header className="mb-16 flex flex-col md:flex-row md:items-end justify-between gap-8 border-b border-outline-variant/30 pb-12">
        <div className="space-y-4">
          <nav className="flex items-center gap-3">
            <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-[0.2em]">Studio Analytics</span>
            <span className="material-symbols-outlined text-on-surface-variant text-[14px]">chevron_right</span>
            <span className="font-label-sm text-label-sm text-primary-container uppercase tracking-[0.2em]">Streaming Pulse</span>
          </nav>
          <div>
            <h1 className="font-display-lg text-display-lg text-on-surface mb-3">Streaming Pulse</h1>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl leading-relaxed">
              Visualizing global velocity and real-time audience engagement. Track peak performance hours and optimize your release cycles.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex bg-surface-container-low rounded-xl p-1 border border-outline-variant">
            {(['Daily', 'Weekly', 'Monthly'] as const).map((cycle) => (
              <button
                key={cycle}
                type="button"
                onClick={() => setPlaysCycle(cycle)}
                className={`px-6 py-2 font-label-sm text-label-sm rounded-lg transition-all cursor-pointer ${
                  playsCycle === cycle
                    ? 'bg-primary-container text-[#001f25] font-semibold shadow-lg shadow-primary-container/20'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {cycle}
              </button>
            ))}
          </div>
          <button type="button" className="flex items-center gap-3 bg-surface-container-high border border-outline-variant px-6 py-3 rounded-xl font-label-sm text-label-sm hover:bg-surface-variant transition-all cursor-pointer">
            <span className="material-symbols-outlined text-[20px]">calendar_today</span>
            Last 30 Days
          </button>
        </div>
      </header>

      {/* Top Grid: Comparison & KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
        {/* Main Comparison Chart */}
        <section className="lg:col-span-9 glass-card rounded-2xl p-8 flex flex-col min-h-[500px]">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-10">
            <div>
              <h2 className="font-headline-md text-headline-md mb-2">Performance Overview</h2>
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary-container"></span>
                  <span className="font-label-sm text-label-sm text-on-surface-variant">Current Cycle</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-outline-variant"></span>
                  <span className="font-label-sm text-label-sm text-on-surface-variant">Benchmark Period</span>
                </div>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <div className="flex items-center sm:justify-end gap-2 text-primary-container">
                <span className="material-symbols-outlined">trending_up</span>
                <span className="font-display-lg text-[32px] font-bold">+12.4%</span>
              </div>
              <div className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Net Growth vs. Previous</div>
            </div>
          </div>
          <div className="flex-grow relative min-h-[364px]">
            <canvas ref={canvasRef} id="performanceChart" className="w-full h-full block" />
          </div>
        </section>

        {/* KPI Vertical Column */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          <div className="glass-card rounded-2xl p-8 border-l-4 border-l-primary-container group">
            <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-widest mb-4">Total Streams</p>
            <h3 className="font-display-lg text-[36px] leading-none mb-3">1,248,302</h3>
            <div className="flex items-center gap-2 text-primary-container/80">
              <span className="font-label-sm text-label-sm">↑ 42.1k active today</span>
            </div>
          </div>
          <div className="glass-card rounded-2xl p-8 border-l-4 border-l-outline-variant group">
            <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-widest mb-4">Unique Listeners</p>
            <h3 className="font-display-lg text-[36px] leading-none mb-3">482,091</h3>
            <div className="flex items-center gap-2 text-primary-container/80">
              <span className="font-label-sm text-label-sm">↑ 8.4% from peak</span>
            </div>
          </div>
          <div className="glass-card rounded-2xl p-8 border-l-4 border-l-outline-variant group">
            <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-widest mb-4">Save Rate</p>
            <h3 className="font-display-lg text-[36px] leading-none mb-3">24.8%</h3>
            <div className="flex items-center gap-2 text-on-surface-variant">
              <span className="font-label-sm text-label-sm">Stable conversion</span>
            </div>
          </div>
        </div>
      </div>

      {/* Heatmap Section */}
      <section className="glass-card rounded-2xl p-8 mb-12 relative overflow-hidden group/heatmap">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary-container/5 rounded-full blur-[100px] -mr-32 -mt-32"></div>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-3 mb-1">
              <h2 className="font-headline-md text-headline-md tracking-tight">Peak Listening Times</h2>
              <span className="px-2 py-0.5 rounded-full bg-primary-container/10 border border-primary-container/20 text-primary-container font-label-sm text-[10px] uppercase tracking-widest animate-pulse">Peak Hour: 21:00 UTC</span>
            </div>
            <p className="font-body-md text-on-surface-variant/80 text-[14px]">Global engagement density mapped across a 168-hour weekly cycle.</p>
          </div>

          <div className="flex items-center gap-6 bg-surface-container-low/50 backdrop-blur-md px-5 py-3 rounded-xl border border-outline-variant/50">
            <div className="flex flex-col">
              <span className="font-label-sm text-[10px] text-on-surface-variant/50 uppercase tracking-widest mb-1">Density Scale</span>
              <div className="flex gap-1">
                <div className="w-8 h-2 bg-surface-container-highest rounded-full"></div>
                <div className="w-8 h-2 bg-primary-container/30 rounded-full"></div>
                <div className="w-8 h-2 bg-primary-container/60 rounded-full"></div>
                <div className="w-8 h-2 bg-primary-container rounded-full shadow-[0_0_10px_rgba(0,221,250,0.4)]"></div>
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto no-scrollbar">
          <div className="min-w-[1000px] p-1">
            <div className="grid grid-cols-[80px_1fr] gap-6">
              <div className="grid grid-rows-7 gap-2 font-label-sm text-on-surface-variant/60 pt-1">
                {days.map((day, idx) => (
                  <div
                    key={day}
                    className={`h-6 flex items-center justify-end pr-4 border-r border-outline-variant/20 ${
                      idx >= 5 ? 'font-semibold text-primary-container/70' : ''
                    }`}
                  >
                    {day}
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-24 gap-2" id="heatmapGrid">
                  {days.map((_, dayIdx) =>
                    hours.map((hour) => (
                      <div
                        key={`${dayIdx}-${hour}`}
                        className={`h-6 rounded-[2px] transition-all cursor-pointer hover:ring-2 hover:ring-primary-container hover:z-10 ${getHeatmapColor(
                          dayIdx,
                          hour
                        )}`}
                        title={`${days[dayIdx]} ${String(hour).padStart(2, '0')}:00 UTC`}
                      />
                    ))
                  )}
                </div>

                <div className="grid grid-cols-24 gap-2 mt-8">
                  <div className="col-span-24 h-px bg-gradient-to-r from-transparent via-outline-variant/30 to-transparent mb-4"></div>
                  <div className="contents font-label-sm text-[11px] text-on-surface-variant/40 text-center">
                    {['00', '02', '04', '06', '08', '10', '12', '14', '16', '18', '20', '22'].map((time) => (
                      <div key={time} className="col-span-2">{time}</div>
                    ))}
                    <div className="col-start-1 col-span-24 flex justify-between px-2 mt-2 text-[10px] uppercase tracking-[0.2em] text-on-surface-variant/30">
                      <span>Midnight</span>
                      <span>Noon</span>
                      <span>Night</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Discovery Sources */}
        <section className="lg:col-span-5 glass-card rounded-2xl p-8">
          <h2 className="font-headline-md text-headline-md mb-8">Discovery Source</h2>
          <div className="space-y-8">
            <div className="group">
              <div className="flex justify-between items-center mb-3">
                <span className="font-body-md text-on-surface group-hover:text-primary-container transition-colors">Algorithmic Playlists</span>
                <span className="font-label-sm text-primary-container font-semibold">42%</span>
              </div>
              <div className="h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                <div className="h-full bg-primary-container w-[42%] rounded-full shadow-[0_0_8px_rgba(0,221,250,0.3)] transition-all duration-1000"></div>
              </div>
            </div>
            <div className="group">
              <div className="flex justify-between items-center mb-3">
                <span className="font-body-md text-on-surface group-hover:text-primary-container transition-colors">User Libraries &amp; Search</span>
                <span className="font-label-sm text-primary-container font-semibold">28%</span>
              </div>
              <div className="h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                <div className="h-full bg-primary-container w-[28%] rounded-full opacity-80 transition-all duration-1000"></div>
              </div>
            </div>
            <div className="group">
              <div className="flex justify-between items-center mb-3">
                <span className="font-body-md text-on-surface group-hover:text-primary-container transition-colors">Artist Profile</span>
                <span className="font-label-sm text-primary-container font-semibold">15%</span>
              </div>
              <div className="h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                <div className="h-full bg-primary-container w-[15%] rounded-full opacity-60 transition-all duration-1000"></div>
              </div>
            </div>
            <div className="group">
              <div className="flex justify-between items-center mb-3">
                <span className="font-body-md text-on-surface group-hover:text-primary-container transition-colors">Editorial Placement</span>
                <span className="font-label-sm text-primary-container font-semibold">10%</span>
              </div>
              <div className="h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                <div className="h-full bg-primary-container w-[10%] rounded-full opacity-40 transition-all duration-1000"></div>
              </div>
            </div>
          </div>
        </section>

        {/* Top Tracks */}
        <section className="lg:col-span-7 glass-card rounded-2xl p-8">
          <div className="flex justify-between items-center mb-8">
            <h2 className="font-headline-md text-headline-md">Top Performing Tracks</h2>
            <a className="font-label-sm text-label-sm text-primary-container hover:text-primary-container/80 transition-colors uppercase tracking-widest border-b border-primary-container/30 pb-0.5" href="#">View All</a>
          </div>
          <div className="space-y-2">
            {/* Track 1 */}
            <div className="flex items-center gap-6 p-4 rounded-xl hover:bg-surface-container-high/50 transition-all group border border-transparent hover:border-outline-variant/30">
              <div className="w-14 h-14 bg-surface-container-highest rounded-lg overflow-hidden flex-shrink-0 shadow-xl">
                <img className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDitJqO7QMOGzXd_LcmYJJC72gDqGvLZT4V3vHwH_kvcnXi1d4ip36EMLh3w7Gw2jLeEmQsBSZtcTopdbHJ0aE8BKvDKDENqW8Ajs7Qu_mi8S0TSG8o_q2iAu-6DElBOPs88gHoESTCexOX9Q_Cnb-nU1Q_VvUvhNXXG2qFk4GValeTd6ojnWM_hnGdb4_c0gtlF8EbZFAOuoxSmmeiy_rYMEPuJRpDJoI4Ww3MuQuCUmIDvJrCcHYG_9jhd9LfjG9fbmOLH5rUL08" alt="Nebula Drift" />
              </div>
              <div className="flex-grow">
                <p className="font-headline-md text-body-md font-semibold text-on-surface mb-1">Nebula Drift</p>
                <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-tight">342,000 Total Streams</p>
              </div>
              <div className="text-right">
                <div className="flex items-center justify-end gap-1 text-primary-container font-semibold font-label-sm">
                  <span className="material-symbols-outlined text-[16px]">arrow_upward</span>
                  8.2%
                </div>
                <div className="text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="material-symbols-outlined text-[18px]">equalizer</span>
                </div>
              </div>
            </div>
            {/* Track 2 */}
            <div className="flex items-center gap-6 p-4 rounded-xl hover:bg-surface-container-high/50 transition-all group border border-transparent hover:border-outline-variant/30">
              <div className="w-14 h-14 bg-surface-container-highest rounded-lg overflow-hidden flex-shrink-0 shadow-xl">
                <img className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCXE7umXsR7PmUSvXN0CDQvuCUxVBBRHcs7Ev44Orx28sfcpSbMbuV092u9XZYL37j1ahvaeUlQ_n-6FEGkNaQZf-v-4x-uI9VcdNuqXPlPYyerlQPmHychb2-3_p8Xva3OuN5mId4B5bBbt60pAjYYtHy8yMkXOXwO3Wezn-P_C-zVtViCdUm02rKLkcqFJ_8aKEmNjnAPimwvqYc50b51g-gYfbkgJhVPiaGF29fk4RhoMMwAWDV46BfWtXEh6-wGk-h7qCmpn58" alt="Signal Fragment" />
              </div>
              <div className="flex-grow">
                <p className="font-headline-md text-body-md font-semibold text-on-surface mb-1">Signal Fragment</p>
                <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-tight">218,500 Total Streams</p>
              </div>
              <div className="text-right">
                <div className="flex items-center justify-end gap-1 text-error font-semibold font-label-sm">
                  <span className="material-symbols-outlined text-[16px]">arrow_downward</span>
                  2.1%
                </div>
                <div className="text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="material-symbols-outlined text-[18px]">equalizer</span>
                </div>
              </div>
            </div>
            {/* Track 3 */}
            <div className="flex items-center gap-6 p-4 rounded-xl hover:bg-surface-container-high/50 transition-all group border border-transparent hover:border-outline-variant/30">
              <div className="w-14 h-14 bg-surface-container-highest rounded-lg overflow-hidden flex-shrink-0 shadow-xl">
                <img className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBsmBI6qGeR3IlWk84FGZMI3XCIh8_mSysu-Au2L-BnwU5wWrIs2tPVMKrmV-wpo6VLWxp1inl2GmbUnjeeOtZVAaJ9U7oPuYrNTJ0OszV7vs88a0FEWzQSMUpMtaImKKxGDxtNGVtAuARnb8lyIS5kfqUwYnK3fbh6qGWEW8Zq9jD37z1xYc-XVeIdE5or4l2glp9dH8AC-A_VE88kANcccVZNwihwpxzFxPiImPMQTwHmi2HNKCS0XDMETh57bIMBED6tY1XLC6w" alt="Void Echo" />
              </div>
              <div className="flex-grow">
                <p className="font-headline-md text-body-md font-semibold text-on-surface mb-1">Void Echo</p>
                <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-tight">194,200 Total Streams</p>
              </div>
              <div className="text-right">
                <div className="flex items-center justify-end gap-1 text-primary-container font-semibold font-label-sm">
                  <span className="material-symbols-outlined text-[16px]">arrow_upward</span>
                  15.4%
                </div>
                <div className="text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="material-symbols-outlined text-[18px]">equalizer</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

/* =========================================================================
    TOP SONGS ANALYTICS VIEW
   ========================================================================= */
interface TopSongsAnalyticsViewProps {
  topSongsFilter: '7 DAYS' | '28 DAYS' | 'ALL TIME';
  setTopSongsFilter: (filter: '7 DAYS' | '28 DAYS' | 'ALL TIME') => void;
}

export const TopSongsAnalyticsView: React.FC<TopSongsAnalyticsViewProps> = ({
  topSongsFilter,
  setTopSongsFilter
}) => {
  const [animated, setAnimated] = React.useState(false);

  React.useEffect(() => {
    setAnimated(false);
    const timer = setTimeout(() => setAnimated(true), 150);
    return () => clearTimeout(timer);
  }, [topSongsFilter]);

  const tracks = [
    {
      rank: '01',
      name: 'Neon Horizon',
      artist: 'Astra Project • 3:42',
      streams: '1,248,392',
      saves: '45,102',
      shares: '12,840',
      bars: ['40%', '60%', '55%', '80%', '95%', '70%', '100%'],
      barColor: 'bg-primary',
      statusIcon: 'trending_up',
      statusClass: 'text-primary',
      isPrimaryRank: true,
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuC0xT7HdWFTnDQrLafL7b7B7Fzrrp5igOErIW38NLOdzqAHXiF6otEfB6YvkgCMIX0Kg_mHpYpNefx8ucMbgFrr_Bi0tZQDVkoKLbwBUwcVQXX57Ec9UomIuNjPaonK0t-duiMcpXZBrc-RBF6xd9wByWotC0SAxb6nGYes_-ScFGALeX4qfNWjxkTiRsAtz_yN1oiGremOJ6PNFlz6TDcmkRHFPGLx1jDAmRH8v8gLubU7kmZQa3SG7TjpFS5rd1TZTe0Z09R33HA'
    },
    {
      rank: '02',
      name: 'Data Stream',
      artist: 'Astra Project • 2:58',
      streams: '942,005',
      saves: '38,291',
      shares: '8,422',
      bars: ['90%', '85%', '75%', '60%', '50%', '45%', '40%'],
      barColor: 'bg-primary/40',
      statusIcon: 'trending_down',
      statusClass: 'text-on-surface-variant/50',
      isPrimaryRank: false,
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuAnXjgUGx2sPLKftPB4iGGM7QNtoDulDZmvbd2NTJYtOUbItXgSRMkqzCDfZpyPGUqQf50k7XIfgYkgP3s4wqQz8HPO1GPGBU3Je454J7iBKQ2WsiYGLufoG2S7UjNE6LhZTdP7qXcKjxXBjvRyf4EPAaZ_Wo5ZxeKCvsHrXW0aoXyQ0abQztW65knG-rZsQJ_WgF0FpxUGv5jBbx3QfrVNlIV51HWPblHKFGMc-r7Frjs9QqISelZ6JH5984eZiHhSKjqYcqlhBVI'
    },
    {
      rank: '03',
      name: 'Vector Void',
      artist: 'Astra Project • 4:15',
      streams: '811,234',
      saves: '29,180',
      shares: '7,552',
      bars: ['30%', '45%', '40%', '60%', '75%', '85%', '90%'],
      barColor: 'bg-primary',
      statusIcon: 'trending_up',
      statusClass: 'text-primary',
      isPrimaryRank: false,
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDKd1V4Ds-fYZnIn6xjD6N351g2NKXrWDSBo6ifRHhyLVpUE7bpKqp2iwVZ7RhCAH7JnCZPXSkFWq4vfMqiXHkIODjS2gfKaQnkKz8cZJi6pLFglHkzHw7RtYIuLv35nbj-7vwtIBK3PX1AZMgcd8ldyAzqHAiH9KgfgAOXRvPY7V3yJ84xM__6DqoJC4nfSyNBaPxOEZNAWhrzbr28oDqcDyYNbyUh7yT5JUdP6OvpAorDvyWX62QD8csV6E8TNiyxvAGkSBssUX8'
    },
    {
      rank: '04',
      name: 'Cyber Echo',
      artist: 'Astra Project • 3:10',
      streams: '654,120',
      saves: '18,502',
      shares: '4,210',
      bars: ['60%', '65%', '70%', '68%', '72%', '70%', '71%'],
      barColor: 'bg-primary/40',
      statusIcon: 'trending_flat',
      statusClass: 'text-on-surface-variant/40',
      isPrimaryRank: false,
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBt3QyvBdwA0wgmDBcy0-Nh78-puamokTGVxAPPek70lAYVtv2Ij7B1E4ciMNPd-8lFXk5CvMI8JykRjLOsUw9kJz4QeaukYAZF97PhSB0HXDD5Ekt782za_44uwUiCf6km8xf1c5-rW2IUanR1TAhg--NqoFpETtc44qwA-u1qctRNSk0o3GetsPZuwTNvUDD2AaEngoeL-1t0SbdxDFt5TK9B4OocPfZI9zB0sniWX592jiVQptiQ-gTymkVKvi7s9RrwuFdqmOg'
    }
  ];

  return (
    <div className="space-y-12 animate-fadeIn font-body-md">
      {/* Header Section */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-md mb-12">
        <div>
          <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg text-primary tracking-tighter mb-2">
            Top Songs Analytics
          </h1>
          <p className="font-body-md text-on-surface-variant max-w-xl">
            Performance breakdown of your most impactful releases. Real-time engagement signals across the Zema ecosystem.
          </p>
        </div>
        {/* Time Filter */}
        <div className="flex items-center p-1 bg-surface-container rounded-lg border border-outline-variant w-fit h-fit">
          {(['7 DAYS', '28 DAYS', 'ALL TIME'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setTopSongsFilter(filter)}
              className={`px-4 py-2 font-label-sm text-label-sm rounded transition-all duration-200 cursor-pointer ${
                topSongsFilter === filter
                  ? 'bg-primary-container/10 text-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </header>

      {/* Stats Overview Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gap-md mb-8">
        <div className="glass-card p-6 rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <span className="text-on-surface-variant font-label-sm uppercase tracking-widest">Total Streams</span>
            <span className="material-symbols-outlined text-primary">equalizer</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">4.2M</span>
            <span className="text-primary text-xs font-medium">+12.4%</span>
          </div>
        </div>
        <div className="glass-card p-6 rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <span className="text-on-surface-variant font-label-sm uppercase tracking-widest">Global Reach</span>
            <span className="material-symbols-outlined text-primary">public</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">184k</span>
            <span className="text-primary text-xs font-medium">+5.2%</span>
          </div>
        </div>
        <div className="glass-card p-6 rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <span className="text-on-surface-variant font-label-sm uppercase tracking-widest">Engagement Rate</span>
            <span className="material-symbols-outlined text-primary">ads_click</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">8.9%</span>
            <span className="text-error text-xs font-medium">-1.1%</span>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="glass-card rounded-xl overflow-hidden border border-outline-variant/30 glow-cyan">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-high/50 border-b border-outline-variant">
                <th className="py-5 px-6 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Rank</th>
                <th className="py-5 px-6 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Track Name</th>
                <th className="py-5 px-6 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider text-right">Streams</th>
                <th className="py-5 px-6 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider text-right">Saves</th>
                <th className="py-5 px-6 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider text-right">Shares</th>
                <th className="py-5 px-6 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">7D Trend</th>
                <th className="py-5 px-6 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {tracks.map((track) => (
                <tr key={track.rank} className="hover:bg-surface-variant/20 transition-colors group">
                  <td className="py-6 px-6">
                    <span className={`font-label-sm font-bold text-lg ${track.isPrimaryRank ? 'text-primary' : 'text-on-surface-variant'}`}>
                      {track.rank}
                    </span>
                  </td>
                  <td className="py-6 px-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded bg-surface-container flex-shrink-0 overflow-hidden border border-outline-variant/40">
                        <img className="w-full h-full object-cover" src={track.cover} alt={track.name} />
                      </div>
                      <div>
                        <div className="font-headline-md text-body-md font-semibold text-on-surface">{track.name}</div>
                        <div className="text-xs text-on-surface-variant">{track.artist}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-6 px-6 text-right font-label-sm">{track.streams}</td>
                  <td className="py-6 px-6 text-right font-label-sm">{track.saves}</td>
                  <td className="py-6 px-6 text-right font-label-sm">{track.shares}</td>
                  <td className="py-6 px-6">
                    <div className="flex items-end gap-1 h-8 w-24">
                      {track.bars.map((height, i) => (
                        <div
                          key={i}
                          className={`mini-chart-bar w-2 rounded-t-sm ${track.barColor}`}
                          style={{ height: animated ? height : '0%' }}
                        />
                      ))}
                    </div>
                  </td>
                  <td className="py-6 px-6 text-center">
                    <span className={`material-symbols-outlined scale-125 ${track.statusClass}`} style={{ fontVariationSettings: "'FILL' 1" }}>
                      {track.statusIcon}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Table Footer/Actions */}
        <div className="p-6 bg-surface-container-low/30 border-t border-outline-variant flex items-center justify-between">
          <button className="font-label-sm text-on-surface-variant hover:text-primary transition-colors flex items-center gap-2 cursor-pointer">
            <span className="material-symbols-outlined text-[18px]">download</span>
            EXPORT TABLE
          </button>
          <div className="flex items-center gap-4">
            <span className="text-xs text-on-surface-variant">Showing 4 of 24 tracks</span>
            <div className="flex gap-1">
              <button className="w-8 h-8 flex items-center justify-center border border-outline-variant rounded hover:bg-surface-variant transition-colors cursor-pointer">
                <span className="material-symbols-outlined text-[18px]">chevron_left</span>
              </button>
              <button className="w-8 h-8 flex items-center justify-center border border-outline-variant rounded hover:bg-surface-variant transition-colors cursor-pointer">
                <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Secondary Insights (Asymmetric Bento) */}
      <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-gap-md">
        {/* Playlists Card */}
        <div className="lg:col-span-8 glass-card rounded-xl p-8 overflow-hidden relative group">
          <div className="flex flex-col h-full relative z-10">
            <h3 className="font-headline-md text-primary mb-2">Playlist Inclusions</h3>
            <p className="text-on-surface-variant text-body-md mb-8 max-w-md">Your tracks were added to 1,420 editorial and listener-curated playlists this week.</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-lg bg-surface-container-high/40 border border-outline-variant/20 hover:border-primary/50 transition-all cursor-default">
                <div className="text-xs font-label-sm text-on-surface-variant uppercase mb-1">Electronic Mix</div>
                <div className="text-xl font-bold">12k Reach</div>
              </div>
              <div className="p-4 rounded-lg bg-surface-container-high/40 border border-outline-variant/20 hover:border-primary/50 transition-all cursor-default">
                <div className="text-xs font-label-sm text-on-surface-variant uppercase mb-1">Future Beats</div>
                <div className="text-xl font-bold">4.2k Reach</div>
              </div>
              <div className="p-4 rounded-lg bg-surface-container-high/40 border border-outline-variant/20 hover:border-primary/50 transition-all cursor-default">
                <div className="text-xs font-label-sm text-on-surface-variant uppercase mb-1">Cyber Vibes</div>
                <div className="text-xl font-bold">8.1k Reach</div>
              </div>
              <div className="p-4 rounded-lg bg-surface-container-high/40 border border-outline-variant/20 hover:border-primary/50 transition-all cursor-default">
                <div className="text-xs font-label-sm text-on-surface-variant uppercase mb-1">Deep Coding</div>
                <div className="text-xl font-bold">2.5k Reach</div>
              </div>
            </div>
          </div>
          {/* Subtle Background Graphic */}
          <div className="absolute -right-16 -bottom-16 opacity-10 group-hover:opacity-20 transition-opacity duration-1000">
            <span className="material-symbols-outlined text-[300px] text-primary rotate-12">playlist_add_check</span>
          </div>
        </div>

        {/* Global Listener Distribution */}
        <div className="lg:col-span-4 glass-card rounded-xl p-8 flex flex-col justify-between">
          <div>
            <h3 className="font-headline-md text-primary mb-6">Top Territories</h3>
            <ul className="space-y-4">
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-on-surface-variant">01</span>
                  <span className="text-body-md font-medium">United States</span>
                </div>
                <span className="font-label-sm text-primary">32%</span>
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-on-surface-variant">02</span>
                  <span className="text-body-md font-medium">Germany</span>
                </div>
                <span className="font-label-sm text-primary">18%</span>
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-on-surface-variant">03</span>
                  <span className="text-body-md font-medium">Japan</span>
                </div>
                <span className="font-label-sm text-primary">14%</span>
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-on-surface-variant">04</span>
                  <span className="text-body-md font-medium">United Kingdom</span>
                </div>
                <span className="font-label-sm text-primary">11%</span>
              </li>
            </ul>
          </div>
          <button type="button" className="mt-8 w-full py-3 border border-primary text-primary font-label-sm uppercase hover:bg-primary hover:text-on-primary transition-all rounded cursor-pointer">
            View Global Map
          </button>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-20 pt-8 border-t border-outline-variant/30 flex flex-col md:flex-row items-center justify-between gap-md text-on-surface-variant">
        <div className="flex items-center gap-2">
          <span className="font-bold text-primary tracking-tighter">ASTRA</span>
          <span className="font-label-sm">ANALYTICS v2.4.0</span>
        </div>
        <div className="flex items-center gap-8 text-xs font-label-sm">
          <a className="hover:text-primary transition-colors" href="#">PRIVACY</a>
          <a className="hover:text-primary transition-colors" href="#">LEGAL</a>
          <a className="hover:text-primary transition-colors" href="#">SUPPORT</a>
          <span className="opacity-50">© 2024 ZEMA ARTIST STUDIO</span>
        </div>
      </footer>
    </div>
  );
};

/* =========================================================================
    DEMOGRAPHICS ANALYTICS VIEW
   ========================================================================= */
interface DemographicsAnalyticsViewProps {
  demoViewType: 'COUNTRIES' | 'CITIES';
  setDemoViewType: (view: 'COUNTRIES' | 'CITIES') => void;
  onReturnToDashboard?: () => void;
}

export const DemographicsAnalyticsView: React.FC<DemographicsAnalyticsViewProps> = ({
  demoViewType,
  setDemoViewType,
  onReturnToDashboard
}) => {
  const [activePin, setActivePin] = React.useState<string | null>(null);

  const cityHubs = [
    {
      rank: '01',
      city: 'Addis Ababa, ET',
      listeners: '289,102',
      trend: '24%',
      trendIcon: 'trending_up',
      trendClass: 'text-primary',
      avgAge: '21.4',
      deviceIcon: 'smartphone',
      device: 'Mobile (92%)',
      isTopRank: true
    },
    {
      rank: '02',
      city: 'London, UK',
      listeners: '124,540',
      trend: '8%',
      trendIcon: 'trending_up',
      trendClass: 'text-primary',
      avgAge: '28.9',
      deviceIcon: 'computer',
      device: 'Desktop (45%)',
      isTopRank: false
    },
    {
      rank: '03',
      city: 'New York, US',
      listeners: '98,211',
      trend: '0%',
      trendIcon: 'trending_flat',
      trendClass: 'text-on-surface-variant',
      avgAge: '26.1',
      deviceIcon: 'smartphone',
      device: 'Mobile (81%)',
      isTopRank: false
    }
  ];

  return (
    <div className="space-y-12 animate-fadeIn font-body-md relative">
      {/* Back Navigation Bar */}
      <nav className="flex justify-between items-center mb-8">
        <button
          type="button"
          onClick={onReturnToDashboard}
          className="flex items-center gap-2 text-on-surface-variant hover:text-primary transition-colors group cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px] transition-transform group-hover:-translate-x-1">arrow_back</span>
          <span className="font-label-sm text-label-sm">RETURN TO DASHBOARD</span>
        </button>
        <div className="bg-surface-container-high/50 backdrop-blur-md px-4 py-2 rounded-full border border-outline-variant/30 flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-primary-container animate-pulse"></div>
            <span className="font-label-sm text-label-sm text-primary uppercase tracking-widest">Live Audience</span>
          </div>
          <div className="h-4 w-px bg-outline-variant/50"></div>
          <span className="font-label-sm text-label-sm text-on-surface">Updated 2m ago</span>
        </div>
      </nav>

      {/* Header Section */}
      <header className="flex flex-col gap-2">
        <h1 className="font-display-lg text-display-lg text-primary tracking-tighter">Global Demographics</h1>
        <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
          A granular breakdown of your listeners worldwide. Understand who connects with your sound and where the next wave is building.
        </p>
      </header>

      {/* Bento Grid Layout */}
      <section className="grid grid-cols-12 gap-gap-md lg:grid-rows-6 lg:h-[900px]">
        {/* World Map Visualization (Dominant Component) */}
        <div className="col-span-12 lg:col-span-8 lg:row-span-4 glass-panel rounded-xl overflow-hidden relative flex flex-col">
          <div className="p-6 border-b border-outline-variant/20 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">public</span>
              <h2 className="font-headline-md text-headline-md">Geographic Density</h2>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDemoViewType('COUNTRIES')}
                className={`px-3 py-1 rounded font-label-sm text-label-sm border transition-colors cursor-pointer ${
                  demoViewType === 'COUNTRIES'
                    ? 'bg-primary/10 text-primary border-primary/30'
                    : 'bg-surface-variant text-on-surface-variant border-outline-variant/30 hover:border-primary/50'
                }`}
              >
                COUNTRIES
              </button>
              <button
                type="button"
                onClick={() => setDemoViewType('CITIES')}
                className={`px-3 py-1 rounded font-label-sm text-label-sm border transition-colors cursor-pointer ${
                  demoViewType === 'CITIES'
                    ? 'bg-primary/10 text-primary border-primary/30'
                    : 'bg-surface-variant text-on-surface-variant border-outline-variant/30 hover:border-primary/50'
                }`}
              >
                CITIES
              </button>
            </div>
          </div>

          <div className="flex-grow relative bg-surface-container-lowest/30 p-8 flex items-center justify-center min-h-[350px]">
            <img
              className="w-full h-full object-contain opacity-60 grayscale brightness-125 pointer-events-none select-none"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuA5HA2NyuZiVR_ip98KmahHaRY9VrDya4lybVUUcp81cYUCJD8Xt5RxniZ6omytCXbeCTjl5-ueRuT5vbIe-MJVdLCrw2e6YCIbtaFcJZsh4DT6sNZth0V7FLW2Ymdq_HjiwF4V4fGSz5rUEDNOiu3KahaoTKS0s084ZNi171JFOfU_hSKHu3l3PMgD6ohpSZ7uMBgxaGuzu9tHXo8zTXcJmylqZx8iVoHZmA8GCGDWKJf5LEJq3iP_ELDVKs8j4MtIY5ao-uhqzi0"
              alt="World Map"
            />

            {/* Data Points Over Map */}
            {/* London Pin */}
            <div
              className="absolute top-1/4 left-1/3 group cursor-pointer"
              onClick={() => setActivePin(activePin === 'london' ? null : 'london')}
            >
              <div className="w-3 h-3 bg-primary rounded-full animate-ping absolute inset-0"></div>
              <div className="w-3 h-3 bg-primary rounded-full relative cyan-glow hover:scale-125 transition-transform"></div>
              <div className="absolute left-full ml-2 top-0 bg-surface-container-high border border-outline-variant px-3 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                <p className="font-label-sm text-label-sm text-on-surface-variant">London, UK</p>
                <p className="font-headline-md text-[18px] text-primary">124.5k Streams</p>
              </div>
            </div>

            {/* Addis Ababa Pin */}
            <div
              className="absolute top-1/2 left-[55%] group cursor-pointer"
              onClick={() => setActivePin(activePin === 'addis' ? null : 'addis')}
            >
              <div className="w-4 h-4 bg-primary rounded-full animate-ping absolute inset-0"></div>
              <div className="w-4 h-4 bg-primary rounded-full relative cyan-glow hover:scale-125 transition-transform"></div>
              <div className="absolute left-full ml-2 top-0 bg-surface-container-high border border-outline-variant px-3 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                <p className="font-label-sm text-label-sm text-on-surface-variant">Addis Ababa, ET</p>
                <p className="font-headline-md text-[18px] text-primary">289.1k Streams</p>
              </div>
            </div>

            {/* Secondary Pin */}
            <div className="absolute bottom-1/3 left-1/4 group cursor-pointer">
              <div className="w-2 h-2 bg-primary rounded-full animate-pulse-slow absolute inset-0"></div>
              <div className="w-2 h-2 bg-primary rounded-full relative cyan-glow"></div>
            </div>
          </div>

          {/* Map Legend/Stats Row */}
          <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-outline-variant/20 bg-surface-container-low/50">
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant uppercase">Top Country</p>
              <p className="font-headline-md text-[20px] text-on-surface">
                Ethiopia <span className="text-primary text-sm font-normal">+12%</span>
              </p>
            </div>
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant uppercase">Total Regions</p>
              <p className="font-headline-md text-[20px] text-on-surface">142</p>
            </div>
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant uppercase">Growth Node</p>
              <p className="font-headline-md text-[20px] text-tertiary">Southeast Asia</p>
            </div>
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant uppercase">Active Markets</p>
              <p className="font-headline-md text-[20px] text-on-surface">68</p>
            </div>
          </div>
        </div>

        {/* Age Distribution */}
        <div className="col-span-12 lg:col-span-4 lg:row-span-3 glass-panel rounded-xl p-6 flex flex-col gap-6">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">analytics</span>
            <h2 className="font-headline-md text-headline-md">Age Range</h2>
          </div>
          <div className="flex-grow flex items-end gap-3 px-2 min-h-[180px]">
            <div className="flex-1 flex flex-col items-center gap-2 group">
              <div className="w-full bg-surface-variant/50 rounded-t-lg relative overflow-hidden h-[15%] group-hover:bg-primary/20 transition-all">
                <div className="absolute bottom-0 left-0 w-full bg-outline-variant group-hover:bg-primary h-full opacity-30"></div>
              </div>
              <span className="font-label-sm text-[10px] text-on-surface-variant">13-17</span>
            </div>
            <div className="flex-1 flex flex-col items-center gap-2 group">
              <div className="w-full bg-primary-container/20 rounded-t-lg relative overflow-hidden h-[85%] group-hover:h-[88%] transition-all">
                <div className="absolute bottom-0 left-0 w-full bg-primary h-full cyan-glow"></div>
              </div>
              <span className="font-label-sm text-[10px] text-primary font-bold">18-24</span>
            </div>
            <div className="flex-1 flex flex-col items-center gap-2 group">
              <div className="w-full bg-primary-container/20 rounded-t-lg relative overflow-hidden h-[60%] group-hover:h-[63%] transition-all">
                <div className="absolute bottom-0 left-0 w-full bg-primary h-full opacity-70"></div>
              </div>
              <span className="font-label-sm text-[10px] text-on-surface-variant">25-34</span>
            </div>
            <div className="flex-1 flex flex-col items-center gap-2 group">
              <div className="w-full bg-surface-variant/50 rounded-t-lg relative overflow-hidden h-[30%] group-hover:h-[33%] transition-all">
                <div className="absolute bottom-0 left-0 w-full bg-outline-variant h-full opacity-30"></div>
              </div>
              <span className="font-label-sm text-[10px] text-on-surface-variant">35-44</span>
            </div>
            <div className="flex-1 flex flex-col items-center gap-2 group">
              <div className="w-full bg-surface-variant/50 rounded-t-lg relative overflow-hidden h-[10%] group-hover:h-[13%] transition-all">
                <div className="absolute bottom-0 left-0 w-full bg-outline-variant h-full opacity-30"></div>
              </div>
              <span className="font-label-sm text-[10px] text-on-surface-variant">45+</span>
            </div>
          </div>
          <div className="p-4 bg-surface-container-high rounded-lg border border-outline-variant/30">
            <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
              Highest engagement observed in the <span className="text-primary font-bold">18-24 segment</span>, comprising 42% of total playback duration.
            </p>
          </div>
        </div>

        {/* Gender Breakdown (Donut Chart) */}
        <div className="col-span-12 lg:col-span-4 lg:row-span-3 glass-panel rounded-xl p-6 flex flex-col">
          <div className="flex items-center gap-2 mb-6">
            <span className="material-symbols-outlined text-primary">group</span>
            <h2 className="font-headline-md text-headline-md">Gender Equity</h2>
          </div>
          <div className="flex-grow flex items-center justify-around">
            <div className="relative w-40 h-40">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" fill="none" r="15.915" stroke="#353437" strokeWidth="3"></circle>
                <circle className="cyan-glow" cx="18" cy="18" fill="none" r="15.915" stroke="#00DAF6" strokeDasharray="55, 100" strokeLinecap="round" strokeWidth="3"></circle>
                <circle cx="18" cy="18" fill="none" r="15.915" stroke="#FFAFD3" strokeDasharray="35, 100" strokeDashoffset="-55" strokeLinecap="round" strokeWidth="3"></circle>
                <circle cx="18" cy="18" fill="none" r="15.915" stroke="#859397" strokeDasharray="10, 100" strokeDashoffset="-90" strokeLinecap="round" strokeWidth="3"></circle>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display-lg text-[24px] text-on-surface">55%</span>
                <span className="font-label-sm text-[10px] text-on-surface-variant uppercase">Male</span>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-primary"></div>
                <span className="font-label-sm text-label-sm text-on-surface">55% Male</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-tertiary-fixed-dim"></div>
                <span className="font-label-sm text-label-sm text-on-surface">35% Female</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-outline"></div>
                <span className="font-label-sm text-label-sm text-on-surface">10% Non-binary</span>
              </div>
            </div>
          </div>
        </div>

        {/* Listener Profile Insights */}
        <div className="col-span-12 lg:col-span-8 lg:row-span-2 glass-panel rounded-xl overflow-hidden relative group">
          <div className="relative z-10 p-8 h-full flex flex-col justify-between">
            <div>
              <div className="inline-block px-3 py-1 bg-primary/10 border border-primary/20 rounded-full mb-4">
                <span className="font-label-sm text-[10px] text-primary tracking-[0.2em] uppercase">Core Insight</span>
              </div>
              <h3 className="font-display-lg text-display-lg max-w-2xl leading-tight">
                Your music is most popular with <span className="text-primary italic">Gen Z listeners</span> in <span className="text-primary underline decoration-primary/30 underline-offset-8">Addis Ababa</span>.
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-8 mt-6">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface-variant">Avg. Session Time</span>
                <span className="font-headline-md text-headline-md text-on-surface">12m 42s</span>
              </div>
              <div className="w-px h-10 bg-outline-variant/30 hidden sm:block"></div>
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface-variant">Retention Rate</span>
                <span className="font-headline-md text-headline-md text-on-surface">78%</span>
              </div>
              <div className="w-px h-10 bg-outline-variant/30 hidden sm:block"></div>
              <button
                type="button"
                className="ml-auto flex items-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-xl font-headline-md text-[16px] hover:scale-105 transition-transform active:scale-95 shadow-lg shadow-primary/20 cursor-pointer"
              >
                Download Strategy Report
                <span className="material-symbols-outlined">download</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Cities Breakdown List */}
      <section className="glass-panel rounded-xl overflow-hidden mb-12">
        <div className="p-6 border-b border-outline-variant/20 flex justify-between items-center">
          <h2 className="font-headline-md text-headline-md">Top Listener Hubs</h2>
          <div className="flex items-center gap-4 text-on-surface-variant">
            <span className="font-label-sm text-label-sm">VIEW ALL 240 CITIES</span>
            <span className="material-symbols-outlined cursor-pointer hover:text-primary">open_in_full</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-high/50 border-b border-outline-variant/20">
                <th className="px-8 py-4 font-label-sm text-label-sm text-on-surface-variant uppercase">City</th>
                <th className="px-8 py-4 font-label-sm text-label-sm text-on-surface-variant uppercase">Listeners</th>
                <th className="px-8 py-4 font-label-sm text-label-sm text-on-surface-variant uppercase">Trend</th>
                <th className="px-8 py-4 font-label-sm text-label-sm text-on-surface-variant uppercase">Avg. Age</th>
                <th className="px-8 py-4 font-label-sm text-label-sm text-on-surface-variant uppercase">Primary Device</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {cityHubs.map((hub) => (
                <tr
                  key={hub.rank}
                  className="hover:bg-surface-variant/20 transition-all hover:translate-x-1 duration-200 group"
                >
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded bg-surface-container-highest flex items-center justify-center font-label-sm ${hub.isTopRank ? 'text-primary' : 'text-on-surface-variant'}`}>
                        {hub.rank}
                      </div>
                      <span className="font-body-md text-on-surface font-semibold">{hub.city}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5 font-body-md text-on-surface">{hub.listeners}</td>
                  <td className="px-8 py-5">
                    <div className={`flex items-center gap-1 ${hub.trendClass}`}>
                      <span className="material-symbols-outlined text-[18px]">{hub.trendIcon}</span>
                      <span className="font-label-sm">{hub.trend}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5 font-label-sm text-on-surface-variant">{hub.avgAge}</td>
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-on-surface-variant text-[18px]">{hub.deviceIcon}</span>
                      <span className="font-label-sm">{hub.device}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

/* =========================================================================
    ANALYTICS OVERVIEW VIEW
   ========================================================================= */
interface AnalyticsOverviewViewProps {
  analyticsRange: '7D' | '30D' | '90D';
  setAnalyticsRange: (range: '7D' | '30D' | '90D') => void;
}

export const AnalyticsOverviewView: React.FC<AnalyticsOverviewViewProps> = ({
  analyticsRange,
  setAnalyticsRange
}) => {
  const topTracks = [
    {
      title: 'Neon Horizons',
      streams: '1,204,912',
      engagement: '4.2%',
      engagementClass: 'text-primary-container',
      trendIcon: 'trending_up',
      trendClass: 'text-primary-container',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBL4COEuRLuefaR55IFsRfPTuW4WAeHF4PqdF0xbP4dZF1FfMl5TJr7oSU0Om2Ov-pSPpP2zFXItmQtZImKf7wJiSwceMJObwhGfTGFl_bfINaNejjpVdwxTuABuXdAntLEm038SwnilhI-FwbpU75o_7G0_EaIeIJG6NyScFUrNK8y9g45xuan2LdGzPXU9bbDJP7Etgy3U0eUzgtLOt33Z0hjBPioSRChDd7YwoQPl_gInEg9c810naC2QjE9EAx7y4EJoDSlgDw'
    },
    {
      title: 'Midnight Pulse',
      streams: '892,104',
      engagement: '3.8%',
      engagementClass: 'text-on-surface-variant',
      trendIcon: 'trending_up',
      trendClass: 'text-primary-container',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDR0-ww8U02v_21Oh5xC6nfwD5OfjT7tiamFPtm7xTvAf3vZXGdshcNQgsiYsY3IVs_d3rkBnmDlUHZlEaEG21N2DNyTlAIuhVpnTqH-DGApLjfoPeVfw8jKFPfHxNz7K9CxbApHqxJ3bJaQNUOC3IqiJlYybalkHF3yhMIp74rkf1IAygrLOx6d0_qjVxWRPh1-HrnQNdGo6Wi_v7PFYyUio4DAEjJISW0mT1of5fbzoLVvx1GkRR_QfuNe9B6tN10eFM9sasRe_s'
    },
    {
      title: 'Silent Void',
      streams: '421,002',
      engagement: '2.1%',
      engagementClass: 'text-error',
      trendIcon: 'trending_flat',
      trendClass: 'text-on-surface-variant',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCy5XKoYUD1B1f4RSW0gNWA0z042PJYQHWSEuJLUnS5Epeq1qtaw-4YZlVMTcqMwLoL86OWZDb8ZvPzSNtL3X23yiEx7xDWeodo702UW2cFBxED1h1wo03XqrRP03vqAAmK1RlwX9McDWFnLVT0OOD27tIzYlPjcHcNx2AFLcixLg90TSWnFtoJizBYaf2mGnH3RN8KICbINky0fCULVLcDj0vmR_2WZB9lFNwi3w6RrIGSGeiHrUdWFhzwFeZVKMbFChVzEZFk8CY'
    }
  ];

  return (
    <div className="space-y-12 animate-fadeIn font-body-md">
      {/* Header Section */}
      <header className="mb-16 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="font-display-lg text-display-lg text-on-surface tracking-tighter mb-2">
            Studio <span className="text-primary-container">Analytics</span>
          </h1>
          <p className="font-body-md text-on-surface-variant flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary-container animate-pulse"></span>
            Live reporting for Zema Artist Studio
          </p>
        </div>
        <div className="hidden md:block">
          <button type="button" className="bg-surface-variant/50 border border-outline-variant px-6 py-3 rounded text-on-surface font-label-sm hover:bg-primary-container hover:text-on-primary transition-all duration-300 cursor-pointer">
            DOWNLOAD PDF REPORT
          </button>
        </div>
      </header>

      {/* Hero Metrics Bento Grid */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
        {/* Metric Card 1 */}
        <div className="glass-panel p-8 rounded-xl flex flex-col justify-between group hover:border-primary-container transition-colors duration-500">
          <div className="flex justify-between items-start">
            <span className="font-label-sm text-on-surface-variant tracking-widest">TOTAL STREAMS</span>
            <span className="material-symbols-outlined text-primary-container">podcasts</span>
          </div>
          <div className="mt-8">
            <div className="text-4xl font-bold text-on-surface mb-1">12.4M</div>
            <div className="font-label-sm text-primary-container flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">trending_up</span>
              +14.2%
            </div>
          </div>
        </div>
        {/* Metric Card 2 */}
        <div className="glass-panel p-8 rounded-xl flex flex-col justify-between group hover:border-primary-container transition-colors duration-500">
          <div className="flex justify-between items-start">
            <span className="font-label-sm text-on-surface-variant tracking-widest">MONTHLY LISTENERS</span>
            <span className="material-symbols-outlined text-primary-container">group</span>
          </div>
          <div className="mt-8">
            <div className="text-4xl font-bold text-on-surface mb-1">842.1K</div>
            <div className="font-label-sm text-primary-container flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">trending_up</span>
              +8.1%
            </div>
          </div>
        </div>
        {/* Metric Card 3 */}
        <div className="glass-panel p-8 rounded-xl flex flex-col justify-between group hover:border-primary-container transition-colors duration-500">
          <div className="flex justify-between items-start">
            <span className="font-label-sm text-on-surface-variant tracking-widest">FOLLOWERS</span>
            <span className="material-symbols-outlined text-primary-container">favorite</span>
          </div>
          <div className="mt-8">
            <div className="text-4xl font-bold text-on-surface mb-1">312.9K</div>
            <div className="font-label-sm text-primary-container flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">trending_up</span>
              +5.4%
            </div>
          </div>
        </div>
        {/* Metric Card 4 */}
        <div className="glass-panel p-8 rounded-xl flex flex-col justify-between group hover:border-primary-container transition-colors duration-500 bg-primary-container/5 border-primary-container/20">
          <div className="flex justify-between items-start">
            <span className="font-label-sm text-primary-container tracking-widest">EST. REVENUE</span>
            <span className="material-symbols-outlined text-primary-container" style={{ fontVariationSettings: "'FILL' 1" }}>
              payments
            </span>
          </div>
          <div className="mt-8">
            <div className="text-4xl font-bold text-on-surface mb-1">$48,204</div>
            <div className="font-label-sm text-primary-container flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">history</span>
              Last 30 Days
            </div>
          </div>
        </div>
      </section>

      {/* Streaming Trends Chart Section */}
      <section className="glass-panel rounded-xl p-8 mb-12 relative overflow-hidden group">
        <div className="flex justify-between items-center mb-12">
          <div>
            <h2 className="text-2xl font-bold text-on-surface mb-1">Streaming Trends</h2>
            <p className="text-on-surface-variant font-body-md">Daily activity across all digital service providers</p>
          </div>
          <div className="flex gap-2">
            {(['7D', '30D', '90D'] as const).map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => setAnalyticsRange(range)}
                className={`px-4 py-2 rounded font-label-sm transition-all cursor-pointer ${
                  analyticsRange === range
                    ? 'bg-primary-container text-on-primary glow-cyan font-bold'
                    : 'bg-surface-variant text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {range}
              </button>
            ))}
          </div>
        </div>

        {/* Chart Container */}
        <div className="h-80 w-full relative flex items-end gap-2 group-hover:opacity-100 transition-opacity">
          {/* SVG Chart Mockup */}
          <svg className="absolute inset-0 w-full h-full preserve-3d" viewBox="0 0 1000 300">
            <defs>
              <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#00ddfa" stopOpacity="0.3"></stop>
                <stop offset="100%" stopColor="#00ddfa" stopOpacity="0"></stop>
              </linearGradient>
            </defs>
            {/* Grid Lines */}
            <line stroke="#3b494c" strokeDasharray="4" strokeWidth="1" x1="0" x2="1000" y1="50" y2="50"></line>
            <line stroke="#3b494c" strokeDasharray="4" strokeWidth="1" x1="0" x2="1000" y1="150" y2="150"></line>
            <line stroke="#3b494c" strokeDasharray="4" strokeWidth="1" x1="0" x2="1000" y1="250" y2="250"></line>
            {/* Path */}
            <path
              d="M0,250 C100,240 150,100 200,120 C250,140 300,280 400,200 C500,120 600,50 700,80 C800,110 900,180 1000,150 L1000,300 L0,300 Z"
              fill="url(#chartGradient)"
            ></path>
            <path
              d="M0,250 C100,240 150,100 200,120 C250,140 300,280 400,200 C500,120 600,50 700,80 C800,110 900,180 1000,150"
              fill="none"
              stroke="#00ddfa"
              strokeLinecap="round"
              strokeWidth="3"
            ></path>
            {/* Interaction Dots */}
            <circle className="animate-pulse" cx="700" cy="80" fill="#00ddfa" r="6"></circle>
          </svg>

          {/* Tooltip Overlay */}
          <div className="absolute left-[70%] top-[10%] glass-panel border-primary-container p-4 rounded shadow-2xl transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
            <div className="font-label-sm text-primary-container mb-1">OCT 24, 2023</div>
            <div className="font-headline-md text-on-surface">542,019 Streams</div>
          </div>
        </div>

        <div className="mt-8 flex justify-between font-label-sm text-on-surface-variant opacity-60">
          <span>01 OCT</span>
          <span>07 OCT</span>
          <span>14 OCT</span>
          <span>21 OCT</span>
          <span>30 OCT</span>
        </div>
      </section>

      {/* Bottom Insights & Milestones Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Top Platform Card */}
        <div className="glass-panel p-8 rounded-xl flex flex-col items-center text-center">
          <span className="font-label-sm text-on-surface-variant tracking-widest mb-6 uppercase">Top Platform</span>
          <div className="w-20 h-20 bg-surface-container-high rounded-full flex items-center justify-center mb-6 border border-outline-variant group hover:border-primary-container transition-all">
            <span className="material-symbols-outlined text-4xl text-primary-container" style={{ fontVariationSettings: "'FILL' 1" }}>
              graphic_eq
            </span>
          </div>
          <h3 className="text-2xl font-bold text-on-surface mb-2">Spotify</h3>
          <p className="text-on-surface-variant font-body-md mb-6">48.2% of total reach</p>
          <div className="w-full h-1 bg-surface-variant rounded-full overflow-hidden">
            <div className="h-full bg-primary-container w-[48%]" style={{ boxShadow: '0 0 10px #00ddfa' }}></div>
          </div>
        </div>

        {/* Top Territory Card */}
        <div className="glass-panel p-8 rounded-xl flex flex-col items-center text-center">
          <span className="font-label-sm text-on-surface-variant tracking-widest mb-6 uppercase">Top Territory</span>
          <div className="w-20 h-20 bg-surface-container-high rounded-full flex items-center justify-center mb-6 border border-outline-variant overflow-hidden">
            <div
              className="w-full h-full bg-cover bg-center grayscale hover:grayscale-0 transition-all duration-500"
              style={{
                backgroundImage:
                  "url('https://lh3.googleusercontent.com/aida-public/AB6AXuAbmlsiqLPDtSknbt191ObfPK1QogX4kHwhwoEXYusFDm982vlXfFJYtFaAdEt9WAwUL3eSvo5dWmFOIMOLqY-XbiopL-dEj90gWLK-VVi0VvsNL1z1d-LixDERZbEx8imOFySjx1oxHDyHDBD3gEKBSRMe2Xd9BGyYbN-w7CJSkYpWUCpj6J1yjQc3xU-tSIW-vZCVLCt1Xf77k3jOh3ppzIFUOlpwXmC4kTVWH5iYV7JonvzHQjy5MZtTPP-5OXNOL9Yo4OfHpoQ')"
              }}
            ></div>
          </div>
          <h3 className="text-2xl font-bold text-on-surface mb-2">United States</h3>
          <p className="text-on-surface-variant font-body-md mb-6">62.1k listeners this month</p>
          <div className="w-full h-1 bg-surface-variant rounded-full overflow-hidden">
            <div className="h-full bg-primary-container w-[35%]" style={{ boxShadow: '0 0 10px #00ddfa' }}></div>
          </div>
        </div>

        {/* Milestones Section */}
        <div className="glass-panel p-8 rounded-xl">
          <div className="flex items-center gap-3 mb-8">
            <span className="material-symbols-outlined text-primary-container" style={{ fontVariationSettings: "'FILL' 1" }}>
              auto_awesome
            </span>
            <h3 className="font-headline-md text-on-surface">Recent Milestones</h3>
          </div>
          <div className="space-y-6">
            <div className="flex items-start gap-4 group">
              <div className="mt-1 w-2 h-2 rounded-full bg-primary-container glow-cyan group-hover:scale-150 transition-transform"></div>
              <div>
                <p className="text-on-surface font-body-md font-semibold">100k Streams Reached</p>
                <p className="text-on-surface-variant font-label-sm">Track: "Neon Horizons" • 2 days ago</p>
              </div>
            </div>
            <div className="flex items-start gap-4 group">
              <div className="mt-1 w-2 h-2 rounded-full bg-primary-container glow-cyan group-hover:scale-150 transition-transform"></div>
              <div>
                <p className="text-on-surface font-body-md font-semibold">Playlist Add: Global Hits</p>
                <p className="text-on-surface-variant font-label-sm">Zema Editorial Team • 5 days ago</p>
              </div>
            </div>
            <div className="flex items-start gap-4 group">
              <div className="mt-1 w-2 h-2 rounded-full bg-outline-variant group-hover:bg-primary-container transition-colors"></div>
              <div>
                <p className="text-on-surface font-body-md font-semibold">50k Monthly Listeners</p>
                <p className="text-on-surface-variant font-label-sm">Studio Milestone • 1 week ago</p>
              </div>
            </div>
          </div>
          <button type="button" className="w-full mt-10 py-3 border border-outline-variant text-on-surface-variant font-label-sm rounded hover:bg-surface-variant transition-colors cursor-pointer">
            VIEW ALL ACHIEVEMENTS
          </button>
        </div>
      </div>

      {/* Secondary Insights / List Section */}
      <section className="mt-12">
        <div className="glass-panel rounded-xl overflow-hidden">
          <div className="p-6 border-b border-outline-variant flex justify-between items-center">
            <h3 className="font-headline-md text-on-surface">Top Performing Tracks</h3>
            <span className="font-label-sm text-primary-container cursor-pointer hover:underline">Full Catalog</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body-md border-collapse">
              <thead className="bg-surface-container text-on-surface-variant font-label-sm">
                <tr>
                  <th className="px-6 py-4">Track Title</th>
                  <th className="px-6 py-4">Streams (30D)</th>
                  <th className="px-6 py-4">Engagement</th>
                  <th className="px-6 py-4">Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {topTracks.map((track, i) => (
                  <tr key={i} className="hover:bg-surface-variant/30 transition-colors">
                    <td className="px-6 py-4 flex items-center gap-4">
                      <div className="w-10 h-10 rounded overflow-hidden bg-surface-container-highest flex-shrink-0">
                        <img className="w-full h-full object-cover" src={track.cover} alt={track.title} />
                      </div>
                      <span className="font-semibold">{track.title}</span>
                    </td>
                    <td className="px-6 py-4">{track.streams}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1">
                        <span className={track.engagementClass}>{track.engagement}</span>
                        <span className="material-symbols-outlined text-[14px] text-on-surface-variant">info</span>
                      </div>
                    </td>
                    <td className={`px-6 py-4 ${track.trendClass}`}>
                      <span className="material-symbols-outlined">{track.trendIcon}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Footer / Signature */}
      <footer className="mt-20 border-t border-outline-variant pt-12 flex flex-col md:flex-row justify-between items-center gap-8 opacity-60">
        <div className="flex items-center gap-4">
          <span className="font-headline-md text-primary-container tracking-tighter">ZEMA</span>
          <span className="font-label-sm text-on-surface-variant">© 2023 Artist Studio Dashboard</span>
        </div>
        <div className="flex gap-8 font-label-sm text-on-surface-variant uppercase tracking-widest">
          <a className="hover:text-primary-container transition-colors" href="#">Data Privacy</a>
          <a className="hover:text-primary-container transition-colors" href="#">API Docs</a>
          <a className="hover:text-primary-container transition-colors" href="#">Support</a>
        </div>
      </footer>
    </div>
  );
};

/* =========================================================================
    SONGS REPOSITORY VIEW
   ========================================================================= */
interface SongsRepositoryViewProps {
  onUploadClick: () => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
}

export const SongsRepositoryView: React.FC<SongsRepositoryViewProps> = ({
  onUploadClick,
  searchQuery,
  setSearchQuery
}) => {
  const songs = [
    {
      title: 'Neon Horizon',
      details: '03:42 • 24-bit WAV',
      album: 'Cybernetic Dreams',
      status: 'Live',
      statusType: 'live',
      plays: '1,240,582',
      trend: '+12.4% this week',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuD2p5Ec1xx8k605JBp8sNBjQNW1FhY-tq4qOU-IPuVsGAR7d3zg6T-qcwexSXqaL51Ad5z02VkcPy_b0_HH8n8c8ZUYGSsQeFIIBumoW1k43MuU1F8jVtn3zrdk7WYDq2Le4xjk0UT2x2gypfVlQF0oRphEkNxjPlw4YngSjzyQsywdHp2Nyz__Dss8cTadFjYbIRy2UswEn-XGK0YAfkvJNUkmBa0QnPDEOiIdSUZGJKzVHHJDZmgQH0YSQgUVC35mhXeE9jCCcig'
    },
    {
      title: 'Data Leak',
      details: '02:15 • 32-bit Float',
      album: 'Internal Errors',
      status: 'Pending',
      statusType: 'pending',
      plays: '0',
      trend: 'Processing metadata...',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDCMSIUGsIXjvm2CIRog3AJlz_7GxKSYv-U__LuMtIzS5E2t7mwzRrdl1UoqNk3chJG-74TzDil_FojkTm4d3vPPLqVcq_FJzsVoz1l96guWUGkk5Uxkw_UhD5Wi9ZcaM4pZWHjhnRTnxuQEyp8N8l-FY7WWLHtj8J70wiaAdh_7ch3zr-Eu7tbvj7H65IPHdMqqYKg82NKymidAT4mEWE6gllGUIuLbfj1gr16xHd--xolGFgofg-YTjImOS9KwGd0X-kLx1yg7eY'
    },
    {
      title: 'Void Walker',
      details: '05:12 • 24-bit WAV',
      album: 'Deep Space',
      status: 'Rejected',
      statusType: 'rejected',
      plays: '12,300',
      trend: 'Takedown order',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuADW5stUqEluh3PScRs0l_Yry28xRknPMyHR-uDvMzQfgcuUo9sS8le_HNAdj8EigKCxeaZCtbo6h00zlC_2ufzqNGoy4JuG0ctUCSU7dnLRGx5TZ2xWmjtCTRUvKbVL8kkJuIESX3-UcyQv8XYk4zRfE9MoXz6UlSGt5HnwcDy82arvwGTbN4aNK8aTQDhraxhvKnz_y0OrGS38Y4gSaw_DCh9jJvRS-Wh4wLpnQ4-Mh_AyuitYAifN8B2nlPtxpuYCU5dxZy3kPQ'
    }
  ];

  return (
    <div className="space-y-8 animate-fadeIn font-body-md">
      {/* Header Section */}
      <header className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-gap-md">
        <div className="space-y-2">
          <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg tracking-tighter">
            Song <span className="text-primary">Repository</span>
          </h1>
          <p className="text-on-surface-variant max-w-xl">
            Manage your artist catalog, monitor real-time streaming performance, and deploy new tracks to global nodes.
          </p>
        </div>
        <button
          type="button"
          onClick={onUploadClick}
          className="bg-primary text-on-primary px-8 py-3 rounded-DEFAULT font-headline-md text-[18px] flex items-center gap-2 hover:brightness-110 active:scale-95 transition-all cyan-glow cursor-pointer"
        >
          <span className="material-symbols-outlined">upload</span>
          Upload New Song
        </button>
      </header>

      {/* Bento Filter Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        {/* Search */}
        <div className="md:col-span-2 glass-panel p-4 rounded-xl flex items-center gap-3">
          <span className="material-symbols-outlined text-outline">search</span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-transparent border-none focus:ring-0 text-on-surface w-full font-body-md placeholder:text-outline outline-none"
            placeholder="Search track, album, or ISRS code..."
          />
        </div>
        {/* Genre Filter */}
        <div className="glass-panel p-4 rounded-xl flex items-center justify-between cursor-pointer group hover:border-primary/50 transition-colors">
          <div className="flex flex-col">
            <span className="text-label-sm font-label-sm text-outline uppercase">Genre</span>
            <span className="font-body-md">All Categories</span>
          </div>
          <span className="material-symbols-outlined text-outline group-hover:text-primary transition-colors">filter_list</span>
        </div>
        {/* Status Filter */}
        <div className="glass-panel p-4 rounded-xl flex items-center justify-between cursor-pointer group hover:border-primary/50 transition-colors">
          <div className="flex flex-col">
            <span className="text-label-sm font-label-sm text-outline uppercase">Distribution</span>
            <span className="font-body-md">Live Status</span>
          </div>
          <span className="material-symbols-outlined text-outline group-hover:text-primary transition-colors">check_circle</span>
        </div>
      </div>

      {/* Management Table Container */}
      <div className="glass-panel rounded-xl overflow-hidden border border-outline-variant/30">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low/50">
                <th className="px-6 py-4 font-label-sm text-label-sm text-outline uppercase tracking-widest">Track Detail</th>
                <th className="px-6 py-4 font-label-sm text-label-sm text-outline uppercase tracking-widest">Album</th>
                <th className="px-6 py-4 font-label-sm text-label-sm text-outline uppercase tracking-widest">Status</th>
                <th className="px-6 py-4 font-label-sm text-label-sm text-outline uppercase tracking-widest text-right">Plays</th>
                <th className="px-6 py-4 font-label-sm text-label-sm text-outline uppercase tracking-widest text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {songs.map((song, i) => (
                <tr key={i} className="group hover:bg-primary/5 transition-colors cursor-default">
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded bg-surface-container-highest overflow-hidden flex-shrink-0 border border-outline-variant">
                        <img className="w-full h-full object-cover" src={song.cover} alt={song.title} />
                      </div>
                      <div>
                        <div className="font-bold text-on-surface">{song.title}</div>
                        <div className="text-label-sm text-outline">{song.details}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <span className="text-on-surface-variant font-medium">{song.album}</span>
                  </td>
                  <td className="px-6 py-5">
                    {song.statusType === 'live' && (
                      <div className="inline-flex items-center bg-primary/10 border border-primary/20 px-3 py-1 rounded-full">
                        <span className="w-2 h-2 rounded-full bg-primary animate-pulse mr-2"></span>
                        <span className="text-primary font-label-sm">Live</span>
                      </div>
                    )}
                    {song.statusType === 'pending' && (
                      <div className="inline-flex items-center bg-secondary-container/30 border border-secondary/20 px-3 py-1 rounded-full">
                        <span className="w-2 h-2 rounded-full bg-secondary mr-2"></span>
                        <span className="text-secondary font-label-sm">Pending</span>
                      </div>
                    )}
                    {song.statusType === 'rejected' && (
                      <div className="inline-flex items-center bg-error-container/20 border border-error/20 px-3 py-1 rounded-full">
                        <span className="w-2 h-2 rounded-full bg-error mr-2"></span>
                        <span className="text-error font-label-sm">Rejected</span>
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-5 text-right font-label-sm">
                    <div className="flex flex-col items-end">
                      <span className="text-on-surface font-bold">{song.plays}</span>
                      <span className={`text-[10px] ${song.statusType === 'rejected' ? 'text-error' : song.statusType === 'pending' ? 'text-outline' : 'text-primary'}`}>
                        {song.trend}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center justify-center gap-3">
                      <button type="button" className="p-2 hover:bg-surface-variant rounded transition-colors text-outline-variant hover:text-primary cursor-pointer" title="Edit">
                        <span className="material-symbols-outlined">edit</span>
                      </button>
                      <button
                        type="button"
                        className={`p-2 rounded transition-colors text-outline-variant ${song.statusType === 'pending' ? 'opacity-30 cursor-not-allowed' : 'hover:bg-surface-variant hover:text-primary cursor-pointer'}`}
                        title="Analytics"
                      >
                        <span className="material-symbols-outlined">monitoring</span>
                      </button>
                      <button type="button" className="p-2 hover:bg-error/10 rounded transition-colors text-outline-variant hover:text-error cursor-pointer" title="Delete">
                        <span className="material-symbols-outlined">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Footer Pagination */}
        <div className="px-6 py-4 flex items-center justify-between bg-surface-container-lowest border-t border-outline-variant/30">
          <span className="text-label-sm text-outline">Showing 1-3 of 42 Tracks</span>
          <div className="flex gap-2">
            <button type="button" className="p-2 rounded border border-outline-variant hover:border-primary text-outline hover:text-primary transition-all cursor-pointer">
              <span className="material-symbols-outlined text-[20px]">chevron_left</span>
            </button>
            <button type="button" className="px-3 py-1 rounded border border-primary bg-primary/10 text-primary font-label-sm cursor-pointer">1</button>
            <button type="button" className="px-3 py-1 rounded border border-outline-variant hover:border-primary text-outline hover:text-primary transition-all font-label-sm cursor-pointer">2</button>
            <button type="button" className="px-3 py-1 rounded border border-outline-variant hover:border-primary text-outline hover:text-primary transition-all font-label-sm cursor-pointer">3</button>
            <button type="button" className="p-2 rounded border border-outline-variant hover:border-primary text-outline hover:text-primary transition-all cursor-pointer">
              <span className="material-symbols-outlined text-[20px]">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick Insights Section (Asymmetric) */}
      <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-panel p-6 rounded-xl flex items-center justify-between relative overflow-hidden group">
          <div className="relative z-10">
            <h3 className="font-headline-md text-primary mb-2">Total Streams Insight</h3>
            <div className="text-4xl font-bold tracking-tighter text-on-surface">2.4M <span className="text-body-md font-normal text-outline">Global plays</span></div>
            <p className="text-on-surface-variant mt-4 max-w-xs">Your audience grew by <span className="text-primary font-bold">18%</span> since the "Neon Horizon" release.</p>
          </div>
          {/* Mini Chart Placeholder */}
          <div className="w-1/3 h-24 flex items-end gap-1 px-4 relative z-10">
            <div className="w-full bg-primary/20 h-1/2 rounded-t transition-all group-hover:h-3/4 duration-500"></div>
            <div className="w-full bg-primary/40 h-3/4 rounded-t transition-all group-hover:h-1/2 duration-500"></div>
            <div className="w-full bg-primary/20 h-2/3 rounded-t transition-all group-hover:h-full duration-500"></div>
            <div className="w-full bg-primary/60 h-full rounded-t transition-all group-hover:h-1/3 duration-500"></div>
            <div className="w-full bg-primary/40 h-4/5 rounded-t transition-all group-hover:h-2/3 duration-500"></div>
          </div>
          <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-primary/5 rounded-full blur-3xl"></div>
        </div>
        <div className="glass-panel p-6 rounded-xl border-l-4 border-l-tertiary flex flex-col justify-between">
          <div>
            <h3 className="font-headline-md text-tertiary mb-2">Copyright Status</h3>
            <p className="text-on-surface-variant text-body-md">All current live tracks are verified. One pending review in European region.</p>
          </div>
          <button type="button" className="mt-6 text-tertiary border border-tertiary/30 px-4 py-2 rounded-DEFAULT hover:bg-tertiary/10 transition-colors self-start font-label-sm cursor-pointer">
            VIEW LEGAL DOCS
          </button>
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
    ALBUMS DISCOGRAPHY VIEW
   ========================================================================= */
interface AlbumsDiscographyViewProps {
  onCreateAlbumClick: () => void;
}

export const AlbumsDiscographyView: React.FC<AlbumsDiscographyViewProps> = ({
  onCreateAlbumClick
}) => {
  const [filter, setFilter] = React.useState<'All' | 'Albums' | 'EPs' | 'Singles'>('All');
  const [toastVisible, setToastVisible] = React.useState(false);

  const handleCreateClick = () => {
    onCreateAlbumClick();
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 4000);
  };

  const albums = [
    {
      title: 'Neon Protocol',
      details: 'Released Dec 12, 2023 • Album',
      status: 'LIVE',
      statusClass: 'text-primary border-primary/20',
      streams: '2.8M',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBxI8UUMFPOgpIfSKpYglJtZTqnS7nBfYOIDDeqranEY00FxKjRtr1Apk3YrOPsfZqspfo56ksGXfEoRzkmiS393-nTheJzyaNw34C2Bur_CEgR22wz1eztYZGnLWtpVRUiB1DOZyf0wIH1V9_b_FC_Xnl3Uo47dhM7HAdU7iMTJfnpuHgooJhB6K1AXrvtuzh4Tkh2893rHbrOUVuN-r4VzJHEJM8Bd1mBALjqISRsTGQRLEeA7Y1g2WQBGT5ukjj4sDMQPYPldrk'
    },
    {
      title: 'Synthetica',
      details: 'Draft • EP',
      status: 'REVIEW',
      statusClass: 'text-tertiary border-tertiary/20',
      streams: '--',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDfoeNsT6p6hz_jKbJ7ULZvp2hjiyTQJk2RrAYTHjuTENsMIoFtAzHJx7xVlAuoTyu8jf2eZRqS8bOQL_azBe7lmPKwGiIA8-Qvh50e7-pH1f1VEUIfPwmrXBKtaTckIGKDMYQKA3CWZ92H2K827SMkCeRHkYIxL-YH2iGtcR97TcWiBr_QyYgMwpCHNJV26tLyQG35nL-fA8YBgJq7XSqQ8I96PHOvtl3h69rlwyCOrtwlHstuN8bdK3NEbM0koe__3HQJuCJpmps'
    },
    {
      title: 'Midnight Transit',
      details: 'Released Aug 22, 2023 • Album',
      status: 'LIVE',
      statusClass: 'text-primary border-primary/20',
      streams: '5.2M',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDYGF-MUTPzhrxbrnb4uHmTUoxMDvt_NcVwXlJ42NzdHCOxr5mviDj0bfh8LjRo43Bzm9rOVittPztCu3uGFsM8H8LqHXy8941nGyyzxOMlctro2Rjb4DvKACmk4Jd8y04zW1AfRl482rasKzDbXFtNfqea6z3bs6XZ2ePUE8UtKGucwKjbAcs6Q-PjXHXrqQVjq0Y2ZsifR8j_F6g42-YhE7QuaWpkIzrtckuFaIyQjuX5cEd9UmYdjMQkfP7m_MUqdOfMJPnsTXg'
    },
    {
      title: 'Architecture',
      details: 'Released Jun 01, 2023 • Single',
      status: 'LIVE',
      statusClass: 'text-primary border-primary/20',
      streams: '940K',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuD7HfKpzYQIhwU69XuwpJ6zuZ3gZbkFF629jQBOtBCyGZeG7l5u17jH31P7YKa1DCn37dRUfoNKrUAP5BKVCmWEYhPigD1fM_pWKGf1-fgFTi_PK1jG9zNhNrO1MInPV0mw1X3jf4OIcCVHYrnydBp743ciqN9O2IwPS5dQsyfuvP-bcDstZsG0Z5NPgyRjp80V3ikTLiNlLegmwFRU6MymajojkELgNyzg-RycyVd8KGsUdOLA5zotx5wIfmqR7nl094OZwGorVw8'
    }
  ];

  return (
    <div className="space-y-8 animate-fadeIn font-body-md relative">
      {/* Header Section */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-lg mb-12">
        <div className="space-y-2">
          <div className="flex items-center gap-xs text-primary mb-1">
            <span className="material-symbols-outlined text-[18px]">album</span>
            <span className="font-label-sm text-label-sm uppercase tracking-widest">Artist Catalog</span>
          </div>
          <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg tracking-tight">Discography</h1>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-xl">
            Manage your albums, EPs, and singles. Monitor performance metrics and prepare upcoming releases for the Zema network.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCreateClick}
          className="group flex items-center gap-md bg-primary-fixed-dim text-on-primary-fixed px-8 py-4 rounded-lg font-bold transition-all hover:scale-105 hover:bg-primary-container active:scale-95 cyan-glow cursor-pointer"
        >
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>add_circle</span>
          <span className="font-headline-md text-[18px]">Create New Album</span>
        </button>
      </header>

      {/* Stats Overview */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-gap-md mb-16">
        <div className="md:col-span-2 glass-card p-8 rounded-xl flex flex-col justify-between min-h-[160px]">
          <span className="font-label-sm text-label-sm text-on-surface-variant">TOTAL CATALOG STREAMS</span>
          <div className="flex items-baseline gap-md mt-4">
            <span className="font-display-lg text-display-lg text-primary">12.4M</span>
            <span className="text-primary-fixed-dim font-label-sm flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">trending_up</span> +8.2%
            </span>
          </div>
        </div>
        <div className="glass-card p-8 rounded-xl flex flex-col justify-between">
          <span className="font-label-sm text-label-sm text-on-surface-variant">ACTIVE RELEASES</span>
          <span className="font-display-lg text-display-lg mt-4">14</span>
        </div>
        <div className="glass-card p-8 rounded-xl flex flex-col justify-between border-primary/20">
          <span className="font-label-sm text-label-sm text-on-surface-variant">PENDING REVIEW</span>
          <span className="font-display-lg text-display-lg mt-4 text-tertiary-fixed-dim">02</span>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row items-center gap-md mb-8">
        <div className="relative flex-grow w-full">
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
          <input
            type="text"
            className="w-full bg-surface-variant/30 border border-outline-variant/30 rounded-lg pl-12 py-3 focus:border-primary focus:ring-0 transition-colors font-body-md outline-none"
            placeholder="Search by title, year, or UPC..."
          />
        </div>
        <div className="flex items-center gap-xs w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
          {(['All', 'Albums', 'EPs', 'Singles'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full font-label-sm text-label-sm transition-all cursor-pointer ${
                filter === f
                  ? 'bg-primary text-on-primary font-bold'
                  : 'bg-surface-variant/50 text-on-surface-variant border border-outline-variant hover:border-primary/50'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Albums Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-gap-lg">
        {albums.map((album, i) => (
          <div key={i} className="album-hover group flex flex-col glass-card rounded-xl overflow-hidden transition-all hover:-translate-y-2">
            <div className="relative aspect-square overflow-hidden bg-surface-container-highest">
              <img className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" src={album.cover} alt={album.title} />
              <div className="hover-overlay absolute inset-0 bg-background/60 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-md">
                <button type="button" className="w-12 h-12 rounded-full bg-primary text-on-primary flex items-center justify-center hover:scale-110 transition-transform cursor-pointer">
                  <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>play_arrow</span>
                </button>
                <button type="button" className="w-12 h-12 rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:scale-110 transition-transform cursor-pointer">
                  <span className="material-symbols-outlined">edit</span>
                </button>
              </div>
              <div className={`absolute top-4 right-4 bg-background/80 backdrop-blur-md px-3 py-1 rounded text-[10px] font-label-sm border ${album.statusClass}`}>
                {album.status}
              </div>
            </div>
            <div className="p-6">
              <h3 className="font-headline-md text-headline-md mb-1 truncate">{album.title}</h3>
              <p className="font-label-sm text-label-sm text-on-surface-variant mb-4">{album.details}</p>
              <div className="flex items-center justify-between pt-4 border-t border-outline-variant/30">
                <div className="flex flex-col">
                  <span className="text-[10px] font-label-sm text-on-surface-variant uppercase">Streams</span>
                  <span className="font-label-sm text-primary">{album.streams}</span>
                </div>
                <span className="material-symbols-outlined text-on-surface-variant hover:text-primary cursor-pointer">more_vert</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination / Load More */}
      <div className="mt-16 flex flex-col items-center gap-md">
        <button type="button" className="bg-surface-variant/30 border border-outline-variant text-on-surface px-12 py-3 rounded-lg font-bold transition-all hover:bg-surface-variant hover:border-primary active:scale-95 cursor-pointer">
          Load More Albums
        </button>
        <p className="font-label-sm text-label-sm text-on-surface-variant">Showing 4 of 16 releases</p>
      </div>

      {/* Footer Toast */}
      {toastVisible && (
        <div className="fixed bottom-8 right-8 glass-card py-4 px-6 rounded-xl flex items-center gap-md shadow-2xl border-primary/30 z-50 animate-fadeIn">
          <span className="material-symbols-outlined text-primary">check_circle</span>
          <span className="font-body-md text-body-md">New release draft initialized.</span>
          <button type="button" onClick={() => setToastVisible(false)} className="material-symbols-outlined text-on-surface-variant hover:text-primary ml-4 cursor-pointer">
            close
          </button>
        </div>
      )}
    </div>
  );
};

/* =========================================================================
    LYRICS MANAGEMENT VIEW
   ========================================================================= */
interface LyricsManagementViewProps {
  onSyncNewLyricsClick: () => void;
  lyricsRawText: string;
  setLyricsRawText: (text: string) => void;
}

export const LyricsManagementView: React.FC<LyricsManagementViewProps> = ({
  onSyncNewLyricsClick,
  lyricsRawText,
  setLyricsRawText
}) => {
  const [selectedSongIndex, setSelectedSongIndex] = React.useState(0);
  const [isSaved, setIsSaved] = React.useState(false);

  const songsList = [
    {
      title: 'Neon Horizon',
      album: 'Cybernetic Dreams',
      duration: '03:42',
      status: 'Synced',
      statusClass: 'bg-primary/10 text-primary border-primary/20',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuD2p5Ec1xx8k605JBp8sNBjQNW1FhY-tq4qOU-IPuVsGAR7d3zg6T-qcwexSXqaL51Ad5z02VkcPy_b0_HH8n8c8ZUYGSsQeFIIBumoW1k43MuU1F8jVtn3zrdk7WYDq2Le4xjk0UT2x2gypfVlQF0oRphEkNxjPlw4YngSjzyQsywdHp2Nyz__Dss8cTadFjYbIRy2UswEn-XGK0YAfkvJNUkmBa0QnPDEOiIdSUZGJKzVHHJDZmgQH0YSQgUVC35mhXeE9jCCcig'
    },
    {
      title: 'Data Leak',
      album: 'Internal Errors',
      duration: '02:15',
      status: 'In Progress',
      statusClass: 'bg-secondary-container/30 text-secondary border-secondary/20',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDCMSIUGsIXjvm2CIRog3AJlz_7GxKSYv-U__LuMtIzS5E2t7mwzRrdl1UoqNk3chJG-74TzDil_FojkTm4d3vPPLqVcq_FJzsVoz1l96guWUGkk5Uxkw_UhD5Wi9ZcaM4pZWHjhnRTnxuQEyp8N8l-FY7WWLHtj8J70wiaAdh_7ch3zr-Eu7tbvj7H65IPHdMqqYKg82NKymidAT4mEWE6gllGUIuLbfj1gr16xHd--xolGFgofg-YTjImOS9KwGd0X-kLx1yg7eY'
    },
    {
      title: 'Void Walker',
      album: 'Deep Space',
      duration: '05:12',
      status: 'Needs Sync',
      statusClass: 'bg-error-container/20 text-error border-error/20',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuADW5stUqEluh3PScRs0l_Yry28xRknPMyHR-uDvMzQfgcuUo9sS8le_HNAdj8EigKCxeaZCtbo6h00zlC_2ufzqNGoy4JuG0ctUCSU7dnLRGx5TZ2xWmjtCTRUvKbVL8kkJuIESX3-UcyQv8XYk4zRfE9MoXz6UlSGt5HnwcDy82arvwGTbN4aNK8aTQDhraxhvKnz_y0OrGS38Y4gSaw_DCh9jJvRS-Wh4wLpnQ4-Mh_AyuitYAifN8B2nlPtxpuYCU5dxZy3kPQ'
    }
  ];

  const currentSong = songsList[selectedSongIndex];

  const handleSave = () => {
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <div className="space-y-8 animate-fadeIn font-body-md">
      {/* Header Section */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div>
          <div className="flex items-center gap-2 text-primary mb-2">
            <span className="material-symbols-outlined text-[20px]">music_note</span>
            <span className="font-label-sm text-label-sm uppercase tracking-widest">Artist Portal</span>
          </div>
          <h1 className="font-display-lg text-display-lg text-on-surface tracking-tighter">Lyrics Management</h1>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-xl mt-2">
            Review, synchronize, and publish high-fidelity lyrics for your discography across global streaming platforms.
          </p>
        </div>
        <div className="flex gap-4">
          <button type="button" className="bg-surface-container-high border border-outline-variant px-6 py-3 rounded-full font-label-sm text-label-sm flex items-center gap-2 hover:bg-surface-variant transition-all active:scale-95 cursor-pointer">
            <span className="material-symbols-outlined text-[18px]">history</span>
            Revision History
          </button>
          <button
            type="button"
            onClick={onSyncNewLyricsClick}
            className="bg-primary-container text-on-primary-container px-8 py-3 rounded-full font-label-sm text-label-sm flex items-center gap-2 glow-cyan hover:brightness-110 transition-all active:scale-95 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">sync_alt</span>
            Sync New Lyrics
          </button>
        </div>
      </header>

      {/* Bento Grid Layout */}
      <div className="grid grid-cols-12 gap-6">
        {/* Song List Panel */}
        <section className="col-span-12 lg:col-span-6 glass-panel rounded-xl overflow-hidden border border-outline-variant">
          <div className="p-6 border-b border-outline-variant flex justify-between items-center bg-surface-container-lowest/50">
            <h2 className="font-headline-md text-headline-md text-on-surface">Catalogue</h2>
            <div className="flex items-center gap-2 bg-surface-container-low px-3 py-1.5 rounded-lg border border-outline-variant">
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant">search</span>
              <input
                type="text"
                className="bg-transparent border-none focus:ring-0 text-body-md font-body-md text-on-surface placeholder:text-outline w-36 outline-none"
                placeholder="Filter songs..."
              />
            </div>
          </div>

          <div className="divide-y divide-outline-variant">
            {songsList.map((song, idx) => (
              <div
                key={idx}
                onClick={() => setSelectedSongIndex(idx)}
                className={`p-4 flex items-center gap-4 hover:bg-surface-variant/30 transition-colors cursor-pointer group ${
                  selectedSongIndex === idx ? 'bg-primary/10 border-l-4 border-l-primary' : ''
                }`}
              >
                <img className="w-16 h-16 rounded-lg object-cover flex-shrink-0 border border-outline-variant" src={song.cover} alt={song.title} />
                <div className="flex-grow">
                  <h3 className="font-bold text-on-surface group-hover:text-primary transition-colors">{song.title}</h3>
                  <p className="text-xs text-on-surface-variant">{song.album} • {song.duration}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-label-sm border ${song.statusClass}`}>
                    {song.status}
                  </span>
                  <button type="button" className="text-xs text-primary font-label-sm hover:underline cursor-pointer">
                    {selectedSongIndex === idx ? 'Editing' : 'Select'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* LRC Synchronizer / Editor Panel */}
        <section className="col-span-12 lg:col-span-6 glass-panel rounded-xl p-6 flex flex-col justify-between border border-outline-variant">
          <div>
            <div className="flex justify-between items-center pb-4 mb-4 border-b border-outline-variant">
              <div>
                <span className="font-label-sm text-[10px] text-primary uppercase tracking-widest">LRC Synchronizer</span>
                <h3 className="font-headline-md text-on-surface">{currentSong.title}</h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse"></span>
                <span className="font-label-sm text-xs text-primary">Time Sync Active</span>
              </div>
            </div>

            <div className="space-y-4">
              <label className="block text-xs font-label-sm text-on-surface-variant uppercase">
                LRC Timestamp Editor
              </label>
              <textarea
                value={lyricsRawText}
                onChange={(e) => setLyricsRawText(e.target.value)}
                rows={10}
                className="w-full bg-[#1c1b1d] border border-outline-variant/40 rounded-xl p-4 font-mono text-xs text-[#aef0ff] focus:border-primary outline-none custom-scrollbar leading-relaxed"
                placeholder="[00:12.40] Line 1..."
              />
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-outline-variant flex items-center justify-between">
            {isSaved ? (
              <span className="text-xs text-primary font-label-sm flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">check_circle</span>
                Lyrics draft saved!
              </span>
            ) : (
              <span className="text-xs text-on-surface-variant font-label-sm">
                4 timestamped LRC lines synced
              </span>
            )}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleSave}
                className="px-5 py-2.5 bg-surface-container-high border border-outline-variant text-on-surface rounded-xl font-label-sm text-xs hover:bg-surface-variant transition-all cursor-pointer"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-6 py-2.5 bg-primary text-on-primary font-bold rounded-xl font-label-sm text-xs hover:brightness-110 cyan-glow transition-all cursor-pointer"
              >
                Publish Lyrics
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

/* =========================================================================
    DASHBOARD OVERVIEW VIEW
   ========================================================================= */
interface DashboardOverviewViewProps {
  onUploadTrack: () => void;
  onManageAllMusic: () => void;
  onPromoteRelease: () => void;
  onEditProfile: () => void;
  onDeepStats: () => void;
  onCampaigns: () => void;
  onStartVerification: () => void;
}

export const DashboardOverviewView: React.FC<DashboardOverviewViewProps> = ({
  onUploadTrack,
  onManageAllMusic,
  onPromoteRelease,
  onEditProfile,
  onDeepStats,
  onCampaigns,
  onStartVerification
}) => {
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fadeIn font-body-md">
      {/* Verification Banner */}
      <div className="bg-primary-container/5 border border-primary-container/20 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-primary-container/20 rounded-full flex items-center justify-center text-primary-container">
            <span className="material-symbols-outlined text-3xl">verified_user</span>
          </div>
          <div>
            <h4 className="font-bold text-on-surface">Your profile is not yet verified</h4>
            <p className="text-sm text-on-surface-variant">
              Verify your identity to unlock revenue features and official badges.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onStartVerification}
          className="bg-primary-container text-on-primary-container px-6 py-2 rounded-full text-sm font-bold hover:brightness-110 transition-all cursor-pointer whitespace-nowrap"
        >
          Start Verification
        </button>
      </div>

      {/* Welcome Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-display-lg text-display-lg text-on-surface mb-2">Welcome back, Zephyr.</h2>
          <p className="text-on-surface-variant">
            Your artist profile has seen a <span className="text-primary font-bold">+12% growth</span> this week.
          </p>
        </div>
        <div className="flex gap-3">
          <button type="button" className="flex items-center gap-2 bg-surface-container-high px-4 py-2 rounded-lg border border-outline-variant hover:border-primary transition-all cursor-pointer">
            <span className="material-symbols-outlined text-sm">calendar_today</span>
            <span className="font-label-sm">Last 30 Days</span>
          </button>
        </div>
      </section>

      {/* Metrics Bento Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Streams */}
        <div className="glass-card p-6 rounded-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <span className="material-symbols-outlined text-6xl text-primary">equalizer</span>
          </div>
          <p className="text-on-surface-variant font-label-sm uppercase tracking-wider mb-2">Total Streams</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-4xl font-bold text-on-surface">1.2M</h3>
            <span className="text-primary text-label-sm flex items-center">
              <span className="material-symbols-outlined text-[16px]">trending_up</span> 8.4%
            </span>
          </div>
          <div className="mt-4 h-1 w-full bg-surface-variant rounded-full overflow-hidden">
            <div className="h-full bg-primary-container w-[72%]"></div>
          </div>
        </div>

        {/* Monthly Listeners */}
        <div className="glass-card p-6 rounded-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <span className="material-symbols-outlined text-6xl text-primary">headphones</span>
          </div>
          <p className="text-on-surface-variant font-label-sm uppercase tracking-wider mb-2">Monthly Listeners</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-4xl font-bold text-on-surface">45.8K</h3>
            <span className="text-primary text-label-sm flex items-center">
              <span className="material-symbols-outlined text-[16px]">trending_up</span> 12.1%
            </span>
          </div>
          <div className="mt-4 h-1 w-full bg-surface-variant rounded-full overflow-hidden">
            <div className="h-full bg-primary-container w-[45%]"></div>
          </div>
        </div>

        {/* Total Followers */}
        <div className="glass-card p-6 rounded-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <span className="material-symbols-outlined text-6xl text-primary">person_add</span>
          </div>
          <p className="text-on-surface-variant font-label-sm uppercase tracking-wider mb-2">Total Followers</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-4xl font-bold text-on-surface">12.4K</h3>
            <span className="text-primary text-label-sm flex items-center">
              <span className="material-symbols-outlined text-[16px]">trending_up</span> 3.2%
            </span>
          </div>
          <div className="mt-4 h-1 w-full bg-surface-variant rounded-full overflow-hidden">
            <div className="h-full bg-primary-container w-[88%]"></div>
          </div>
        </div>
      </section>

      {/* Main Features Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column (Latest Release & Top Tracks) */}
        <div className="lg:col-span-8 space-y-8">
          {/* Latest Release Section */}
          <div className="glass-card rounded-2xl overflow-hidden border border-outline-variant/30">
            <div className="p-6 border-b border-outline-variant/30 flex justify-between items-center bg-surface-container-low/50">
              <h4 className="font-headline-md text-headline-md">Your Latest Release</h4>
              <button type="button" onClick={onManageAllMusic} className="text-primary font-label-sm hover:underline cursor-pointer">
                Manage All
              </button>
            </div>
            <div className="p-8 flex flex-col md:flex-row gap-8 items-center">
              <div className="w-48 h-48 rounded-lg overflow-hidden flex-shrink-0 cyan-glow border border-primary/20">
                <img
                  className="w-full h-full object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuArswtRLSX0GQ7QS-Mx66Ujva3guVF8VxL8VVdzC3ObAXcPf-1BAIl3JFMdIFLIxVbGxa2BVym1OEd1iR8Lc0JlP7G3t9CMTMwtgxSr546gEIwJ_Xv-UczzvCtyefezMAmRRo0gkHOZh_6eT8WvUEdY5I9MyTbg3AwSqK6otK3UgtZTbpfP2vF0dANVDIgsDXzK_m6IvQ6DU5EgchUDnGHsNcD-qW9xSLBJnyxgcJMRXeVfD_-begxgTZ2D-c8pvKbvx7n60Ax6-xg"
                  alt="Neon Horizon"
                />
              </div>
              <div className="flex-1 space-y-4 text-center md:text-left">
                <div>
                  <h5 className="text-3xl font-bold text-on-surface">Neon Horizon</h5>
                  <p className="text-on-surface-variant">Released: Oct 24, 2023 • EP</p>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center md:text-left">
                    <p className="text-label-sm text-on-surface-variant">Streams</p>
                    <p className="text-xl font-bold">128,402</p>
                  </div>
                  <div className="text-center md:text-left">
                    <p className="text-label-sm text-on-surface-variant">Saves</p>
                    <p className="text-xl font-bold">12.1K</p>
                  </div>
                  <div className="text-center md:text-left">
                    <p className="text-label-sm text-on-surface-variant">Shazams</p>
                    <p className="text-xl font-bold">3,892</p>
                  </div>
                  <div className="text-center md:text-left">
                    <p className="text-label-sm text-on-surface-variant">Shares</p>
                    <p className="text-xl font-bold">1,042</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onPromoteRelease}
                  className="mt-4 bg-primary text-on-primary-fixed px-6 py-2 rounded-full font-bold hover:shadow-[0_0_20px_rgba(0,221,250,0.4)] transition-all cursor-pointer"
                >
                  Promote Release
                </button>
              </div>
            </div>
          </div>

          {/* Top Performing Tracks */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-outline-variant/30 flex justify-between items-center">
              <h4 className="font-headline-md text-headline-md">Top Performing Tracks</h4>
              <span className="material-symbols-outlined text-on-surface-variant cursor-pointer">more_horiz</span>
            </div>
            <div className="p-0">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-label-sm text-on-surface-variant border-b border-outline-variant/20 uppercase tracking-widest">
                    <th className="px-6 py-4 font-medium"># Track</th>
                    <th className="px-6 py-4 font-medium">Streams</th>
                    <th className="px-6 py-4 font-medium">Daily Change</th>
                    <th className="px-6 py-4 font-medium text-right">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                  <tr className="hover:bg-surface-variant transition-colors cursor-pointer group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="text-on-surface-variant font-label-sm">01</span>
                        <div className="w-10 h-10 rounded bg-surface-container-highest flex items-center justify-center text-primary">
                          <span className="material-symbols-outlined text-sm">music_note</span>
                        </div>
                        <div>
                          <p className="font-bold text-on-surface">Ethereal Drift</p>
                          <p className="text-xs text-on-surface-variant">Single • 2023</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-label-sm">842,109</td>
                    <td className="px-6 py-4"><span className="text-primary">+1,202</span></td>
                    <td className="px-6 py-4 text-right text-on-surface-variant font-label-sm">3:42</td>
                  </tr>
                  <tr className="hover:bg-surface-variant transition-colors cursor-pointer group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="text-on-surface-variant font-label-sm">02</span>
                        <div className="w-10 h-10 rounded bg-surface-container-highest flex items-center justify-center text-primary">
                          <span className="material-symbols-outlined text-sm">music_note</span>
                        </div>
                        <div>
                          <p className="font-bold text-on-surface">Data Stream</p>
                          <p className="text-xs text-on-surface-variant">Cybernetic • 2022</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-label-sm">512,883</td>
                    <td className="px-6 py-4"><span className="text-primary">+842</span></td>
                    <td className="px-6 py-4 text-right text-on-surface-variant font-label-sm">4:15</td>
                  </tr>
                  <tr className="hover:bg-surface-variant transition-colors cursor-pointer group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="text-on-surface-variant font-label-sm">03</span>
                        <div className="w-10 h-10 rounded bg-surface-container-highest flex items-center justify-center text-primary">
                          <span className="material-symbols-outlined text-sm">music_note</span>
                        </div>
                        <div>
                          <p className="font-bold text-on-surface">Binary Pulse</p>
                          <p className="text-xs text-on-surface-variant">Cybernetic • 2022</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-label-sm">491,002</td>
                    <td className="px-6 py-4"><span className="text-primary">+441</span></td>
                    <td className="px-6 py-4 text-right text-on-surface-variant font-label-sm">3:18</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column (Audience & Quick Actions) */}
        <div className="lg:col-span-4 space-y-8">
          {/* Quick Actions Grid */}
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={onUploadTrack}
              className="flex flex-col items-center justify-center gap-3 p-6 glass-card rounded-2xl hover:border-primary transition-all group active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-3xl text-primary group-hover:scale-110 transition-transform">upload_file</span>
              <span className="font-label-sm">Upload Track</span>
            </button>
            <button
              type="button"
              onClick={onEditProfile}
              className="flex flex-col items-center justify-center gap-3 p-6 glass-card rounded-2xl hover:border-primary transition-all group active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-3xl text-primary group-hover:scale-110 transition-transform">edit_square</span>
              <span className="font-label-sm">Edit Profile</span>
            </button>
            <button
              type="button"
              onClick={onDeepStats}
              className="flex flex-col items-center justify-center gap-3 p-6 glass-card rounded-2xl hover:border-primary transition-all group active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-3xl text-primary group-hover:scale-110 transition-transform">bar_chart</span>
              <span className="font-label-sm">Deep Stats</span>
            </button>
            <button
              type="button"
              onClick={onCampaigns}
              className="flex flex-col items-center justify-center gap-3 p-6 glass-card rounded-2xl hover:border-primary transition-all group active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-3xl text-primary group-hover:scale-110 transition-transform">campaign</span>
              <span className="font-label-sm">Campaigns</span>
            </button>
          </div>

          {/* Audience Geography */}
          <div className="glass-card rounded-2xl p-6 space-y-6">
            <div className="flex justify-between items-center">
              <h4 className="font-headline-md text-headline-md">Top Locations</h4>
              <span className="material-symbols-outlined text-on-surface-variant">map</span>
            </div>
            {/* Map Simulation */}
            <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-surface-container-high">
              <div
                className="absolute inset-0 opacity-40 grayscale contrast-125 bg-cover bg-center"
                style={{
                  backgroundImage:
                    "url('https://lh3.googleusercontent.com/aida-public/AB6AXuD2ysXb8NZvruEPvOz5qNo-kxBIjMQmB15_4gYT0vDoYMDUK8ediRnWNIRbkU0co9qlrthuFYwh6ofbUiqYrfto_QrEY8UbT1tc960vQUwplGnW48XHy1WJsKAQOYGu4wPEHf8ZpG4g8FnXGVDHFhUq9ZIWqp--JRHdwdSvb1ppiHyoYsa5_EZ3W5alrubXE7_wPQMlE9Zljx6PTwODZ-SWSp0p-SKxMANZT6gN6QO6_YyAwzReVxJm5W3jNqERVWjnYKj5Aq-hEnk')"
                }}
              ></div>
              {/* Pulse Indicators */}
              <div className="absolute top-1/4 left-1/4 w-3 h-3 bg-primary rounded-full animate-ping"></div>
              <div className="absolute top-1/3 left-1/2 w-3 h-3 bg-primary rounded-full animate-ping" style={{ animationDelay: '1s' }}></div>
              <div className="absolute top-1/2 left-[80%] w-3 h-3 bg-primary rounded-full animate-ping" style={{ animationDelay: '0.5s' }}></div>
            </div>
            <ul className="space-y-4">
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-primary"></span>
                  <span>United States</span>
                </div>
                <span className="font-label-sm">34%</span>
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-primary opacity-60"></span>
                  <span>United Kingdom</span>
                </div>
                <span className="font-label-sm">18%</span>
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-primary opacity-40"></span>
                  <span>Germany</span>
                </div>
                <span className="font-label-sm">12%</span>
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-primary opacity-20"></span>
                  <span>Japan</span>
                </div>
                <span className="font-label-sm">9%</span>
              </li>
            </ul>
          </div>

          {/* Community Feedback */}
          <div className="glass-card rounded-2xl p-6 bg-gradient-to-br from-surface-container-high to-surface-container-lowest">
            <h4 className="font-headline-md text-headline-md mb-4">Latest Review</h4>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="flex text-primary">
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                </div>
                <span className="text-xs text-on-surface-variant italic">2 hours ago</span>
              </div>
              <p className="text-sm italic text-on-surface">
                "Zephyr continues to push the boundaries of technical production. 'Neon Horizon' is a masterclass in atmospheric layering. Essential listening."
              </p>
              <p className="text-xs font-bold text-primary">— Tech Monthly Reviewer</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
    ARTIST SUPPORT VIEW
   ========================================================================= */
interface ArtistSupportViewProps {
  onBackToDashboard: () => void;
}

export const ArtistSupportView: React.FC<ArtistSupportViewProps> = ({ onBackToDashboard }) => {
  const [chatOpen, setChatOpen] = React.useState(false);

  return (
    <div className="fixed inset-0 z-[100] bg-[#131315] overflow-y-auto p-6 md:p-12 animate-fadeIn font-body-md">
      <div className="max-w-7xl mx-auto space-y-12">
        <button
          type="button"
          onClick={onBackToDashboard}
          className="inline-flex items-center gap-2 text-primary-container hover:text-primary-fixed-dim transition-colors mb-4 group cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px] group-hover:-translate-x-1 transition-transform">arrow_back</span>
          <span className="font-label-sm text-label-sm uppercase tracking-wider">Back to Dashboard</span>
        </button>

        {/* Header Section */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 bg-primary-container rounded flex items-center justify-center">
                <span className="material-symbols-outlined text-on-primary-container text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                  auto_awesome
                </span>
              </span>
              <h1 className="font-headline-md text-headline-md text-on-surface tracking-tight">Zema Artist Support</h1>
            </div>
            <h2 className="font-display-lg text-display-lg-mobile md:text-display-lg max-w-2xl text-on-surface">
              How can we help you scale your career?
            </h2>
          </div>
          {/* Status Indicator */}
          <div className="flex items-center gap-4 bg-surface-container-high px-4 py-2.5 rounded-xl border border-outline-variant/30">
            <div className="relative flex items-center justify-center">
              <div className="w-2.5 h-2.5 bg-primary-container rounded-full cyan-glow"></div>
              <div className="absolute inset-0 bg-primary-container rounded-full animate-ping opacity-20"></div>
            </div>
            <span className="font-label-sm text-label-sm text-on-surface-variant uppercase">All systems operational</span>
          </div>
        </header>

        {/* Search Bar */}
        <section className="relative mb-16 max-w-3xl">
          <div className="relative group">
            <div className="absolute inset-y-0 left-6 flex items-center pointer-events-none">
              <span className="material-symbols-outlined text-outline group-focus-within:text-primary-container transition-colors">search</span>
            </div>
            <input
              className="w-full bg-surface-container-low border border-outline-variant text-body-md py-5 pl-16 pr-6 rounded-2xl focus:ring-1 focus:ring-primary-container focus:border-primary-container transition-all outline-none"
              placeholder="Search Knowledge Base articles..."
              type="text"
            />
            <div className="absolute inset-y-0 right-4 flex items-center gap-2 pointer-events-none">
              <kbd className="px-2 py-1 bg-surface-variant rounded text-[10px] font-label-sm text-on-surface-variant border border-outline-variant/40">CMD</kbd>
              <kbd className="px-2 py-1 bg-surface-variant rounded text-[10px] font-label-sm text-on-surface-variant border border-outline-variant/40">K</kbd>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            <span className="text-label-sm font-label-sm text-on-surface-variant mr-2">Popular tags:</span>
            <button type="button" className="px-3 py-1 bg-surface-container-highest rounded-full text-label-sm font-label-sm text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer">#RoyaltyReports</button>
            <button type="button" className="px-3 py-1 bg-surface-container-highest rounded-full text-label-sm font-label-sm text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer">#SmartUpload</button>
            <button type="button" className="px-3 py-1 bg-surface-container-highest rounded-full text-label-sm font-label-sm text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer">#ContractLaw</button>
          </div>
        </section>

        {/* Main Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-16">
          {/* Video Tutorials (Featured) */}
          <section className="md:col-span-8 glass-card rounded-2xl overflow-hidden p-8 flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-8">
                <h3 className="font-headline-md text-headline-md flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary-container">videocam</span>
                  Getting Started
                </h3>
                <a className="text-label-sm font-label-sm text-primary-container hover:underline" href="#">View all tutorials</a>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="relative group/vid cursor-pointer">
                  <div className="aspect-video rounded-xl bg-surface-container-highest overflow-hidden relative border border-outline-variant/30">
                    <div
                      className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover/vid:scale-105"
                      style={{
                        backgroundImage:
                          "url('https://lh3.googleusercontent.com/aida-public/AB6AXuAXSmVQv4Qk1_TnpC7jAcZLAQqAWWmQ1my6rxx_uItMolNEQc-seN_owGkM8KN49e3ETTy2BQac_tFWen-PHwm_La2ASk9-dDVioI1zGGBm07-ddaZ4ZF5nZfBlk8SKkOPW2A4XiL8kXpVWA46aVClExXCaTbDt6ZpHuP4E5-COqFbd85Ql-rS0B-xQ0ihEjrMfOuBUIL28fqEm3zlWtuJGXMpihhKY3aQSCQR5-aHEdLcnvlN95qd19xJfyUTHq09DsnrG5u8dO00')"
                      }}
                    ></div>
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-hover/vid:bg-black/20 transition-all">
                      <span className="material-symbols-outlined text-white text-5xl opacity-80 group-hover/vid:opacity-100 transition-opacity">play_circle</span>
                    </div>
                    <div className="absolute bottom-3 right-3 px-2 py-1 bg-black/60 backdrop-blur-md rounded text-[10px] font-label-sm text-white">04:20</div>
                  </div>
                  <p className="mt-3 font-body-md text-on-surface font-medium">Your First Release on Zema</p>
                </div>
                <div className="relative group/vid cursor-pointer">
                  <div className="aspect-video rounded-xl bg-surface-container-highest overflow-hidden relative border border-outline-variant/30">
                    <div
                      className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover/vid:scale-105"
                      style={{
                        backgroundImage:
                          "url('https://lh3.googleusercontent.com/aida-public/AB6AXuCUShIYOGp1lpjwA0zrPglXZzci2fCYj34CR87c723izgORo_iLG0RZxvJ4-52k9MVJT-SbEPD_U7I-csY7Pho5f5BlC4IQ1HjnV-AGDOyBKqEGvwj6W1eX3CuWbFLVxROQPNuH0DBUDl1DbbS9uCvSX1u-Z0lEBOHAItlvyR4EsIcVn56lc0PH8v9Y5bTUTxROoI_KpyfhI8e4WBkA_z2M4LjprR18G7SRJ2twTORFtlbw0N_ioLLwFqZgmVnE996onQvYf1sd-h0')"
                      }}
                    ></div>
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-hover/vid:bg-black/20 transition-all">
                      <span className="material-symbols-outlined text-white text-5xl opacity-80 group-hover/vid:opacity-100 transition-opacity">play_circle</span>
                    </div>
                    <div className="absolute bottom-3 right-3 px-2 py-1 bg-black/60 backdrop-blur-md rounded text-[10px] font-label-sm text-white">03:15</div>
                  </div>
                  <p className="mt-3 font-body-md text-on-surface font-medium">Mastering Revenue Streams</p>
                </div>
              </div>
            </div>
          </section>

          {/* Contact Support (Side Bento) */}
          <section className="md:col-span-4 space-y-6">
            <div className="glass-card rounded-2xl p-8 h-full flex flex-col justify-between">
              <div>
                <h3 className="font-headline-md text-headline-md mb-2">Need direct help?</h3>
                <p className="font-body-md text-on-surface-variant mb-8">Our expert managers are available 24/7 for premium tier artists.</p>
              </div>
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setChatOpen(!chatOpen)}
                  className="w-full py-4 px-6 bg-primary-container text-on-primary font-bold rounded-xl flex items-center justify-between hover:brightness-110 transition-all cyan-glow cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <span className="material-symbols-outlined">chat_bubble</span>
                    Live Chat Support
                  </span>
                  <span className="material-symbols-outlined text-sm">arrow_forward_ios</span>
                </button>
                <button
                  type="button"
                  onClick={() => alert('Support ticket form initiated. Check your registered email for details.')}
                  className="w-full py-4 px-6 bg-surface-container-high border border-outline-variant/30 text-on-surface font-bold rounded-xl flex items-center justify-between hover:bg-surface-variant transition-all cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <span className="material-symbols-outlined">mail</span>
                    Email Inquiry
                  </span>
                  <span className="material-symbols-outlined text-sm">arrow_forward_ios</span>
                </button>
              </div>
            </div>
          </section>

          {/* FAQ Section */}
          <section className="md:col-span-12 mt-4">
            <h3 className="font-headline-md text-headline-md mb-8 px-2">Frequently Asked Questions</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* FAQ Card 1 */}
              <div className="glass-card rounded-2xl p-6 group cursor-pointer hover:bg-surface-container-highest transition-all">
                <div className="w-12 h-12 rounded-lg bg-surface-container-highest flex items-center justify-center mb-6 group-hover:bg-primary-container/20 transition-colors">
                  <span className="material-symbols-outlined text-primary-container">cloud_upload</span>
                </div>
                <h4 className="font-headline-md text-[18px] mb-3">How to upload multi-format assets?</h4>
                <p className="font-body-md text-on-surface-variant mb-6 text-sm">Learn about our SmartUpload engine that handles Lossless, MP3, and Dolby Atmos files in one go.</p>
                <div className="flex items-center gap-2 text-primary-container font-label-sm text-label-sm group-hover:gap-4 transition-all">
                  READ ARTICLE <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </div>
              </div>
              {/* FAQ Card 2 */}
              <div className="glass-card rounded-2xl p-6 group cursor-pointer hover:bg-surface-container-highest transition-all">
                <div className="w-12 h-12 rounded-lg bg-surface-container-highest flex items-center justify-center mb-6 group-hover:bg-primary-container/20 transition-colors">
                  <span className="material-symbols-outlined text-primary-container">payments</span>
                </div>
                <h4 className="font-headline-md text-[18px] mb-3">Understanding your royalties</h4>
                <p className="font-body-md text-on-surface-variant mb-6 text-sm">Detailed breakdown of how streaming revenue, mechanicals, and performance rights are calculated.</p>
                <div className="flex items-center gap-2 text-primary-container font-label-sm text-label-sm group-hover:gap-4 transition-all">
                  READ ARTICLE <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </div>
              </div>
              {/* FAQ Card 3 */}
              <div className="glass-card rounded-2xl p-6 group cursor-pointer hover:bg-surface-container-highest transition-all">
                <div className="w-12 h-12 rounded-lg bg-surface-container-highest flex items-center justify-center mb-6 group-hover:bg-primary-container/20 transition-colors">
                  <span className="material-symbols-outlined text-primary-container">gavel</span>
                </div>
                <h4 className="font-headline-md text-[18px] mb-3">Copyright &amp; Legal Info</h4>
                <p className="font-body-md text-on-surface-variant mb-6 text-sm">Everything you need to know about sample clearances, ISRC codes, and your IP protection.</p>
                <div className="flex items-center gap-2 text-primary-container font-label-sm text-label-sm group-hover:gap-4 transition-all">
                  READ ARTICLE <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <footer className="border-t border-outline-variant/30 py-12 flex flex-col md:flex-row justify-between items-center gap-8 opacity-70">
          <div className="flex flex-col gap-2">
            <span className="font-headline-md text-xl text-on-surface">Zema Artist Management</span>
            <p className="font-label-sm text-label-sm text-on-surface-variant">© 2024 Zema Artist Management. High-Performance Dashboard.</p>
          </div>
          <div className="flex gap-8">
            <a className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary-container transition-colors" href="#">Documentation</a>
            <a className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary-container transition-colors" href="#">API Status</a>
            <a className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary-container transition-colors" href="#">Support</a>
          </div>
        </footer>
      </div>
    </div>
  );
};

/* =========================================================================
    ARTIST STUDIO SETTINGS VIEW
   ========================================================================= */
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

/* =========================================================================
    NOTIFICATIONS MODAL OVERLAY
   ========================================================================= */
interface NotificationsModalOverlayProps {
  onClose: () => void;
  onMarkAllRead: () => void;
  onSelectNotification?: (item: any) => void;
  onViewAllNotifications?: () => void;
}

export const NotificationsModalOverlay: React.FC<NotificationsModalOverlayProps> = ({
  onClose,
  onMarkAllRead,
  onSelectNotification,
  onViewAllNotifications
}) => {
  const [notifications, setNotifications] = React.useState([
    {
      id: 'n1',
      type: 'milestone',
      badge: 'Milestone Reached',
      time: '2h ago',
      title: "'100K Total Streams' achieved",
      description: 'Congratulations! Your discography has surpassed the 100,000 streams mark globally.',
      icon: 'stars',
      badgeBg: 'bg-[#00ddfa]/20 text-[#00daf6]',
      iconBg: 'bg-[#00ddfa]/10 border-[#00ddfa]/30 text-[#00daf6]',
      unread: true
    },
    {
      id: 'n2',
      type: 'lyrics',
      badge: 'Lyric Approval',
      time: '5h ago',
      title: "'Ethereal Drift' lyrics are live",
      description: 'Verified lyrics have been synchronized across all major streaming platforms.',
      icon: 'lyrics',
      badgeBg: 'bg-[#4a4b53]/20 text-[#c6c5cf]',
      iconBg: 'bg-[#4a4b53]/10 border-[#4a4b53]/30 text-[#c6c5cf]',
      unread: true
    },
    {
      id: 'n3',
      type: 'system',
      badge: 'System Alert',
      time: '1d ago',
      title: "'Metadata Mismatch' for 'Neon Horizon'",
      description: 'ISRC conflict detected. Please review your metadata to prevent distribution delays.',
      icon: 'warning',
      badgeBg: 'bg-[#ffb4d5]/20 text-[#ffafd3]',
      iconBg: 'bg-[#ffb4d5]/10 border-[#ffb4d5]/30 text-[#ffafd3]',
      unread: true
    }
  ]);

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    onMarkAllRead();
  };

  return (
    <div className="fixed inset-0 z-[120] bg-[#0e0e10]/60 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn font-body-md">
      {/* Background dismissal area */}
      <div className="absolute inset-0 -z-10 cursor-pointer" onClick={onClose} />

      {/* NOTIFICATION MODAL */}
      <div className="glass-panel w-full max-w-lg rounded-xl overflow-hidden glow-cyan flex flex-col shadow-2xl bg-[#131315]/80 backdrop-blur-xl border border-white/10 animate-fadeIn">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-[#3b494c] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[#00daf6]">notifications</span>
            <h3 className="font-headline-md text-xl font-bold text-[#e5e1e4] tracking-tight">Notifications</h3>
          </div>
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="font-mono text-xs text-[#aef0ff] hover:text-[#00ddfa] transition-colors tracking-widest uppercase px-3 py-1 bg-[#aef0ff]/5 rounded-full border border-[#aef0ff]/20 cursor-pointer"
          >
            Mark all as read
          </button>
        </div>

        {/* Notification List */}
        <div className="custom-scrollbar max-h-[614px] overflow-y-auto divide-y divide-[#3b494c]/40">
          {notifications.map((item) => (
            <div
              key={item.id}
              onClick={() => {
                setNotifications((prev) =>
                  prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n))
                );
                if (onSelectNotification) onSelectNotification(item);
              }}
              className={`group p-6 hover:bg-[#353437]/40 transition-all duration-200 cursor-pointer flex items-start gap-4 ${
                item.unread ? 'bg-[#00ddfa]/5' : ''
              }`}
            >
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center border shrink-0 ${item.iconBg}`}>
                <span
                  className="material-symbols-outlined text-lg"
                  style={{ fontVariationSettings: item.type === 'milestone' || item.type === 'system' ? "'FILL' 1" : "'FILL' 0" }}
                >
                  {item.icon}
                </span>
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex justify-between items-start">
                  <span className={`font-mono text-xs px-2 py-0.5 rounded-full ${item.badgeBg}`}>
                    {item.badge}
                  </span>
                  <span className="font-mono text-xs text-[#bac9cd] opacity-60">{item.time}</span>
                </div>
                <h4 className="font-semibold text-base text-[#e5e1e4]">{item.title}</h4>
                <p className="text-[#bac9cd] text-sm">{item.description}</p>
              </div>
              <span className="material-symbols-outlined text-[#bac9cd] opacity-0 group-hover:opacity-100 transition-opacity">
                chevron_right
              </span>
            </div>
          ))}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-[#201f22]/30 flex justify-center border-t border-[#3b494c]/40">
          <button
            type="button"
            onClick={() => {
              onClose();
              if (onViewAllNotifications) onViewAllNotifications();
            }}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#aef0ff] text-[#00363e] font-bold hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
          >
            <span>View All Notifications</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
    NOTIFICATION DETAIL VIEW
   ========================================================================= */
interface NotificationDetailViewProps {
  notification?: any;
  onBackToDashboard: () => void;
}

export const NotificationDetailView: React.FC<NotificationDetailViewProps> = ({
  notification,
  onBackToDashboard
}) => {
  const [sharedToast, setSharedToast] = React.useState<boolean>(false);

  const handleShare = () => {
    setSharedToast(true);
    setTimeout(() => setSharedToast(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#0e0e10] overflow-y-auto min-h-screen text-[#e5e1e4] animate-fadeIn font-body-md">
      {/* Toast Notification */}
      {sharedToast && (
        <div className="fixed top-20 right-6 z-[120] bg-[#00ddfa] text-[#00363e] px-6 py-3 rounded-xl font-bold shadow-2xl flex items-center gap-3 animate-fadeIn">
          <span className="material-symbols-outlined text-xl">share</span>
          <span>Achievement shared to social channels!</span>
        </div>
      )}

      {/* Top Navigation Header */}
      <header className="fixed top-0 w-full bg-[#131315]/80 backdrop-blur-xl border-b border-[#3b494c] z-50 flex justify-between items-center h-16 px-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="flex items-center gap-2 text-[#bac9cd] hover:text-[#aef0ff] transition-colors cursor-pointer active:scale-95 duration-200"
          >
            <span className="material-symbols-outlined">arrow_back</span>
            <span className="font-mono text-xs font-bold tracking-widest">DASHBOARD</span>
          </button>
          <div className="w-px h-6 bg-[#3b494c] mx-2"></div>
          <h1 className="font-semibold text-lg text-[#aef0ff] truncate">
            {notification?.badge || 'Milestone Achievement'}
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="material-symbols-outlined text-[#bac9cd] cursor-pointer hover:text-[#aef0ff] transition-colors">
            notifications
          </span>
          <span className="material-symbols-outlined text-[#bac9cd] cursor-pointer hover:text-[#aef0ff] transition-colors">
            account_circle
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-24 pb-12 px-6 max-w-7xl mx-auto relative">
        {/* Background Atmospheric Element */}
        <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
          <div className="absolute -top-[10%] -right-[10%] w-[60%] h-[60%] rounded-full bg-[#aef0ff]/5 blur-[120px]"></div>
          <div className="absolute bottom-[20%] -left-[5%] w-[40%] h-[40%] rounded-full bg-[#ffdde9]/5 blur-[100px]"></div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Achievement Highlight */}
          <section className="lg:col-span-7 flex flex-col gap-6">
            <div className="glass-card achievement-glow rounded-xl p-8 md:p-12 relative overflow-hidden flex flex-col items-center text-center bg-[#201f22]/60 backdrop-blur-xl border border-[#859397]/10 shadow-[0_0_80px_-20px_rgba(0,218,246,0.15)]">
              {/* Subtle Background Overlay */}
              <div className="absolute inset-0 opacity-20 pointer-events-none"></div>

              {/* Badge/Graphic */}
              <div className="relative z-10 mb-8">
                <div className="w-48 h-48 md:w-64 md:h-64 relative flex items-center justify-center">
                  <div className="absolute inset-0 bg-[#00ddfa]/20 rounded-full blur-3xl animate-pulse"></div>
                  <img
                    className="relative z-20 w-full h-full object-contain"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuBulHFknCdK6LzxAUdp95zDArF4SJWJZlmCth8W8lesGQ9HPYqataC-1ZGUkksvUnn7l7nz2Bo-Pjd8xaxyEcwi1U6ic0bi-CwSnLzsvBNEsjUesvnt8z-ScK45vBFfdwZqf9JsqpY68igY7RkIkfNg6yujnp2FLF5BvI-51D72wYbOaSsiuY9nKQ8RKTmHUJ6bP8F8_Ka6mv-7FUkxrOwMNtbdbaFcoFLxx_tmIq_4Knqh4rgs4ntBzM2CEt9G8_ESXtAYw1WnXsI"
                    alt="10M Global Streams Badge"
                  />
                </div>
              </div>

              <div className="relative z-10 max-w-lg">
                <span className="font-mono text-xs text-[#aef0ff] mb-4 block tracking-widest uppercase">
                  Global Streaming Landmark
                </span>
                <h2 className="text-3xl md:text-5xl font-bold text-[#aef0ff] tracking-tight mb-4">
                  {notification?.title || '10,000,000 Global Streams'}
                </h2>
                <p className="text-[#bac9cd] leading-relaxed text-base">
                  {notification?.description ||
                    'Your artistry has reached ten million ears across the globe. This milestone places you in the top 1% of emerging electronic artists this quarter.'}
                </p>
              </div>

              {/* CTA Actions */}
              <div className="relative z-10 mt-10 flex flex-wrap justify-center gap-4">
                <button
                  type="button"
                  onClick={handleShare}
                  className="bg-[#aef0ff] text-[#00363e] px-8 py-3 rounded-lg font-bold text-base hover:brightness-110 active:scale-95 transition-all flex items-center gap-2 shadow-[0_0_20px_rgba(0,218,246,0.2)] cursor-pointer"
                >
                  <span className="material-symbols-outlined">share</span>
                  Share to Socials
                </button>
                <button
                  type="button"
                  onClick={onBackToDashboard}
                  className="border border-[#aef0ff] text-[#aef0ff] px-8 py-3 rounded-lg font-bold text-base hover:bg-[#aef0ff]/5 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined">analytics</span>
                  View Analytics
                </button>
              </div>
            </div>

            {/* Secondary Cards Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="glass-card rounded-xl p-6 border border-[#3b494c]/50 bg-[#201f22]/60">
                <div className="flex items-center gap-2 text-[#bac9cd] mb-2">
                  <span className="material-symbols-outlined text-[#aef0ff] text-[20px]">trending_up</span>
                  <span className="font-mono text-xs tracking-wider uppercase">GROWTH RATE</span>
                </div>
                <div className="text-2xl font-bold text-[#e5e1e4]">
                  +24.8% <span className="text-[#aef0ff] text-sm font-normal">this month</span>
                </div>
              </div>
              <div className="glass-card rounded-xl p-6 border border-[#3b494c]/50 bg-[#201f22]/60">
                <div className="flex items-center gap-2 text-[#bac9cd] mb-2">
                  <span className="material-symbols-outlined text-[#ffdde9] text-[20px]">favorite</span>
                  <span className="font-mono text-xs tracking-wider uppercase">SAVED TRACKS</span>
                </div>
                <div className="text-2xl font-bold text-[#e5e1e4]">
                  1.2M <span className="text-[#ffdde9] text-sm font-normal">total</span>
                </div>
              </div>
            </div>
          </section>

          {/* Right Column: Breakdown & Details */}
          <aside className="lg:col-span-5 flex flex-col gap-6">
            {/* Region Breakdown */}
            <div className="glass-card rounded-xl p-6 border border-[#3b494c]/50 bg-[#201f22]/60">
              <h3 className="text-xl font-semibold text-[#e5e1e4] mb-6 flex items-center gap-2">
                <span className="material-symbols-outlined text-[#aef0ff]">public</span>
                Regional Impact
              </h3>
              <div className="space-y-6">
                {/* Region Row 1 */}
                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <span className="text-base text-[#e5e1e4]">North America</span>
                    <span className="font-mono text-xs text-[#bac9cd]">42% • 4.2M</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#353437] rounded-full overflow-hidden">
                    <div className="h-full bg-[#aef0ff] w-[42%] rounded-full shadow-[0_0_8px_rgba(0,218,246,0.4)]"></div>
                  </div>
                </div>
                {/* Region Row 2 */}
                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <span className="text-base text-[#e5e1e4]">Europe</span>
                    <span className="font-mono text-xs text-[#bac9cd]">28% • 2.8M</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#353437] rounded-full overflow-hidden">
                    <div className="h-full bg-[#aef0ff] w-[28%] rounded-full shadow-[0_0_8px_rgba(0,218,246,0.4)]"></div>
                  </div>
                </div>
                {/* Region Row 3 */}
                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <span className="text-base text-[#e5e1e4]">Asia Pacific</span>
                    <span className="font-mono text-xs text-[#bac9cd]">15% • 1.5M</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#353437] rounded-full overflow-hidden">
                    <div className="h-full bg-[#aef0ff] w-[15%] rounded-full shadow-[0_0_8px_rgba(0,218,246,0.4)]"></div>
                  </div>
                </div>
                {/* Region Row 4 */}
                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <span className="text-base text-[#e5e1e4]">Latin America</span>
                    <span className="font-mono text-xs text-[#bac9cd]">10% • 1.0M</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#353437] rounded-full overflow-hidden">
                    <div className="h-full bg-[#aef0ff] w-[10%] rounded-full shadow-[0_0_8px_rgba(0,218,246,0.4)]"></div>
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="w-full mt-8 py-3 text-center font-mono text-xs text-[#bac9cd] hover:text-[#aef0ff] transition-colors border-t border-[#3b494c]/40 pt-6 cursor-pointer"
              >
                EXPAND HEATMAP DATA
              </button>
            </div>

            {/* Playlist Placement */}
            <div className="glass-card rounded-xl p-6 border border-[#3b494c]/50 bg-[#201f22]/60">
              <h3 className="text-xl font-semibold text-[#e5e1e4] mb-6 flex items-center gap-2">
                <span className="material-symbols-outlined text-[#ffdde9]">playlist_add_check</span>
                Top Playlists
              </h3>
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between p-4 rounded-lg bg-[#353437]/30 hover:bg-[#353437]/50 transition-colors cursor-pointer group">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded bg-[#353437] flex items-center justify-center overflow-hidden">
                      <img
                        className="w-full h-full object-cover"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuCjt_t6QqGaPFEVC2y3DCoMBEMyHIlNjBivafS1vTezRHUvD3HnhntpaVQCcgH-7an-z3V6soMoj7ZyWM85z7s1ZprPiuvSB_kBpwMbsstQvsVBZt3_D6cCGNXRhIuxukZiAha37-MIahRZK37R4NQWIkrYNtkmBfTlccj6G35wx69sjt2rW-8jzyA6kma_EWBasH3DnDJ_1ku6hYVsqH1zqEktpNO5zTLpvkeD9wzDgILsLTauFlrDmzbOQw9TRUD6GdqCgjGeeSs"
                        alt="Electronic Rising"
                      />
                    </div>
                    <div>
                      <div className="text-base text-[#e5e1e4] group-hover:text-[#aef0ff] transition-colors font-medium">
                        Electronic Rising
                      </div>
                      <div className="text-xs text-[#bac9cd]">Official Curated Playlist</div>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-[#aef0ff]">2.1M streams</span>
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-[#353437]/30 hover:bg-[#353437]/50 transition-colors cursor-pointer group">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded bg-[#353437] flex items-center justify-center overflow-hidden">
                      <img
                        className="w-full h-full object-cover"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuDsIdZDOwlS4lSRPFtbsfmK74dXd9Z3u-1MyIpiHs6GMu8orBd413y953MLRj-AUTNhFwAT5yFYzY6YTd5LOQVOHLB-EYbM6ERUzp9mZzYspVQnbz88j1MK-qyhanHXRQPVwATlZyoOfHxllq2ZlT4Z4JTmN3OLaQoriUp77AsqmXgGrmgIAhLb2xCr0W-q0aJpk-W3gpMqkJZkOTi1nVmFMEeegfcJyBO1bRqpufvm7UuSddx1ofoFl9p6x9yIsE_ewTkIkIGGKks"
                        alt="Pulse & Flow"
                      />
                    </div>
                    <div>
                      <div className="text-base text-[#e5e1e4] group-hover:text-[#aef0ff] transition-colors font-medium">
                        Pulse &amp; Flow
                      </div>
                      <div className="text-xs text-[#bac9cd]">Global Editorial</div>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-[#aef0ff]">840K streams</span>
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-[#353437]/30 hover:bg-[#353437]/50 transition-colors cursor-pointer group">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded bg-[#353437] flex items-center justify-center overflow-hidden">
                      <img
                        className="w-full h-full object-cover"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuDsB6y9EbH0cLOxhgryENZZAal9v2AT69nr0lzuVF5bib3g1D_w7oNZIWn2z84QAjql3MTW81XrcWbM6HF-y411ffvczs_DxK32II6LDM37R49_1QXQWm9mz0kFtyVLL7P1xBMsdj2Fw9h8Upvck_FDjaI5PQttU6m78sAx1kGHIU-6OQRy4S9j1TJSBc6YPmrGVi6oFajUmj207-2ocAl73-LYtHe7YWEFZuWYMUC4GE1z3WoA8b5N3T0uzPFWmgjZnXj1zfOZRGs"
                        alt="Midnight Synthesis"
                      />
                    </div>
                    <div>
                      <div className="text-base text-[#e5e1e4] group-hover:text-[#aef0ff] transition-colors font-medium">
                        Midnight Synthesis
                      </div>
                      <div className="text-xs text-[#bac9cd]">Genre Spotlight</div>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-[#aef0ff]">612K streams</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};






