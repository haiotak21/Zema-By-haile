import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Song, LRCLine } from '../types';
import { parseLRC } from '../utils/lrcParser';
import { ArtistUploadView } from './ArtistUploadView';
import { PreviewBanner } from './admin/live/ui';
import { PlaysAnalyticsView } from './artist/PlaysAnalyticsView';
import { TopSongsAnalyticsView } from './artist/TopSongsAnalyticsView';
import { DemographicsAnalyticsView } from './artist/DemographicsAnalyticsView';
import { AnalyticsOverviewView } from './artist/AnalyticsOverviewView';
import { SongsRepositoryView } from './artist/SongsRepositoryView';
import { AlbumsDiscographyView } from './artist/AlbumsDiscographyView';
import { LyricsManagementView } from './artist/LyricsManagementView';
import { DashboardOverviewView } from './artist/DashboardOverviewView';
import { ArtistSupportView } from './artist/ArtistSupportView';
import { ArtistSettingsView } from './artist/ArtistSettingsView';
import { NotificationsModalOverlay } from './artist/NotificationsModalOverlay';
import { NotificationDetailView } from './artist/NotificationDetailView';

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
          <>
          <div className="px-8 pt-6 max-w-7xl mx-auto"><PreviewBanner feature="Dashboard statistics" /></div>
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
          </>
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
            <PreviewBanner feature="Artist analytics" />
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
            <PreviewBanner feature="Artist earnings and payouts" />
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
            <PreviewBanner feature="Promotion campaigns" />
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
          <>
          <div className="px-8 pt-6 max-w-7xl mx-auto"><PreviewBanner feature="Artist messages" /></div>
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
          </>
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
