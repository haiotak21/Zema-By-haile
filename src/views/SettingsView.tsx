import React, { useState } from 'react';
import { DeleteAccountDialog } from '../components/DeleteAccountDialog';
import { InstallAppButton } from '../components/InstallAppButton';
import {
  User,
  Sliders,
  Database,
  Bell,
  Globe,
  Shield,
  LogOut,
  Zap,
  Headphones,
  Check,
  Smartphone,
  Lock,
  CreditCard,
  Wifi,
  Trash2,
  Edit3,
  Search,
  Cast,
  Key,
  ChevronRight,
  CheckCircle2,
  X,
  Volume2,
  Sparkles,
  Eye,
  SlidersHorizontal,
  Mail,
  Radio,
  Download,
  CheckCircle,
  HelpCircle,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../types';

export const SettingsView: React.FC = () => {
  const { user, role, setRole, canPreviewRole, updateSettings, logout } = useAuth();
  const [showDelete, setShowDelete] = useState(false);
  const { dataSaver, setDataSaver, offlineTracks, removeDownload } = usePlayer();
  const { language, setLanguage } = useLanguage();

  const [activeSubTab, setActiveSubTab] = useState<
    'account' | 'playback' | 'downloads' | 'notifications' | 'language' | 'role'
  >('account');

  // Account tab states
  const [displayName, setDisplayName] = useState<string>(user?.name || 'Dawit Abraham');
  const [isEditingName, setIsEditingName] = useState<boolean>(false);
  const [phoneNumber, setPhoneNumber] = useState<string>('+251 91 234 5678');
  const [isEditingPhone, setIsEditingPhone] = useState<boolean>(false);
  const [sessions, setSessions] = useState([
    { id: '1', device: 'MacBook Pro 16"', location: 'Addis Ababa, ET', status: 'Current Session', isCurrent: true },
    { id: '2', device: 'iPhone 15 Pro', location: 'Active 2 hours ago', status: '', isCurrent: false },
    { id: '3', device: 'iPad Air', location: 'Active 3 days ago', status: '', isCurrent: false },
  ]);

  // Playback tab states
  const [qualityBitrate, setQualityBitrate] = useState<'auto' | '32' | '64' | '96' | '128' | '192'>('auto');
  const [crossfade, setCrossfade] = useState<boolean>(false);
  const [gaplessPlayback, setGaplessPlayback] = useState<boolean>(true);
  const [autoplaySimilar, setAutoplaySimilar] = useState<boolean>(true);

  // Storage & Downloads tab states
  const [downloadQuality, setDownloadQuality] = useState<string>('High (160kbps)');
  const [wifiOnly, setWifiOnly] = useState<boolean>(true);
  const [autoDeleteDays, setAutoDeleteDays] = useState<string>('After 30 days');
  const [cacheCleared, setCacheCleared] = useState<boolean>(false);

  // Notifications tab states
  const [notifyReleases, setNotifyReleases] = useState<boolean>(true);
  const [notifyDownloads, setNotifyDownloads] = useState<boolean>(true);
  const [notifyPush, setNotifyPush] = useState<boolean>(true);
  const [notifyEmail, setNotifyEmail] = useState<boolean>(false);

  // Language & Accessibility tab states
  const [lyricsPriority, setLyricsPriority] = useState<string>('en');
  const [textSizeVal, setTextSizeVal] = useState<number>(3); // 1: Tiny, 2: Small, 3: Medium, 4: Large, 5: XL
  const [highContrast, setHighContrast] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(true);
  const [monoAudio, setMonoAudio] = useState<boolean>(false);
  const [balanceVal, setBalanceVal] = useState<number>(50);
  const [screenReader, setScreenReader] = useState<boolean>(true);

  // Demo offline list items
  const [demoOfflineItems, setDemoOfflineItems] = useState([
    {
      id: 'd1',
      title: 'Tizita (Remastered)',
      artist: 'Aster Aweke',
      size: '8.4 MB',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuAwFU78wzUkx-I-JSNbW3602enM4Qdk54hEbrvu5AM57fF0G7OAMnpAHxtGQg8Eu5lIjrwzp0qypOBpACcPUA0A7yVlptsR137FfErSkrz5Pi74QU2LdlNKK4oduWxxZQ5wsxUt63gpz8f-32VHyeHfj1xRdG7pYl0dEVf4bhU2Q_jOJ2pixKBDxzdZtdxsNr_gfZz0zjvUr8X6wS7IZdNNK_GrldY_0qhqPwNxyy9tbXXN4EznfpXOkHgr0dT9CAL5ZkKhyPBd9Vk',
      downloaded: true,
    },
    {
      id: 'd2',
      title: 'Soul of the Highlands',
      artist: 'Various Artists',
      size: '452.1 MB',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCao_fCnRmylU_2xWxpp6PsAXKXrZrVIT15TguJBv0-kxZRcpR7QRx3ot84wY3icbwNqcs1U2qE9qr5wy-tkQJn9hT3sKRaDFR5Fa9j_lv1sNda1dOgNSgJnY3btxXAOqjWVl7J9MCkFQuJHFaRznZzeG7TMssK3YHgYQQ2VLKp0Dabe5g_40O4TXbswHGzG-Yyj-LWuwSZWyc0PSOrU-YP7q9_WaQHwLR407H8Y-dZlPYXjuoIbQRQEoczf72VT9bMq1DuWBs8COw',
      downloaded: true,
    },
    {
      id: 'd3',
      title: 'The Tech Pulse - Ep. 42',
      artist: 'Downloading... 64%',
      size: '12.2 MB',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuC5-H6A04geDkOaKzMFCSHZ3XBOUk6QK-KVDSuMnmsdIkm5xcxNXDsXqxXjEwcjCpFI7cerphQZ1zmLBtYKA0D_Ph2vP6KQS03mFq2giQkfweAQgHOhswTyV_HlJ2OyfrCLTs4kqIQi6uy13NLj714GeVzskMZ3ROMfc6rXLmPJuV00_kUhS0GIM0HtV66Ol0L8TNyP-avXVdorD-zIB04qVzNm_lKxjrCi3oi3kQmC_TuxAWEnGsYb-OD_vu16JnGfTH1uLlee6OA',
      downloaded: false,
      progress: 64,
    },
  ]);

  const handleClearCache = () => {
    setCacheCleared(true);
    setTimeout(() => setCacheCleared(false), 3000);
  };

  const handleRemoveDevice = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
  };

  const handleRemoveDemoItem = (id: string) => {
    setDemoOfflineItems((prev) => prev.filter((item) => item.id !== id));
  };

  const textSizeLabels = ['Tiny', 'Small', 'Medium', 'Large', 'Extra Large'];

  return (
    <div className="flex flex-col flex-1 min-h-screen text-[#e5e1e4] pb-24 select-none">
      {/* Settings Navigation Sub-Sidebar Header */}
      <div className="mb-8">
        <h1 className="text-4xl md:text-5xl font-extrabold text-[#00ddfa] tracking-tight">
          Settings
        </h1>
        <p className="text-sm text-[#bac9cd] mt-2 max-w-2xl">
          Manage your account preferences, playback, storage, notifications, and language choices.
        </p>
      </div>

      {/* Main Settings Split View */}
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Sub-Sidebar Navigation Buttons */}
        <aside className="w-full lg:w-64 bg-[#1c1b1d] border border-white/10 rounded-2xl p-4 shrink-0 shadow-lg">
          <h4 className="text-[11px] font-bold text-[#bac9cd] uppercase tracking-wider mb-3 px-3">
            Listener Settings
          </h4>
          <nav className="flex flex-row lg:flex-col gap-1 overflow-x-auto lg:overflow-visible custom-scrollbar">
            {/* Account Button */}
            <button
              onClick={() => setActiveSubTab('account')}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all w-full text-left cursor-pointer shrink-0 ${
                activeSubTab === 'account'
                  ? 'bg-[#00ddfa]/10 text-[#00ddfa] border-l-4 lg:border-l-4 border-[#00ddfa] font-bold'
                  : 'text-[#bac9cd] hover:bg-white/5 hover:text-white'
              }`}
            >
              <User className="w-4 h-4" />
              <span>Account</span>
            </button>

            {/* Playback Button */}
            <button
              onClick={() => setActiveSubTab('playback')}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all w-full text-left cursor-pointer shrink-0 ${
                activeSubTab === 'playback'
                  ? 'bg-[#00ddfa]/10 text-[#00ddfa] border-l-4 lg:border-l-4 border-[#00ddfa] font-bold'
                  : 'text-[#bac9cd] hover:bg-white/5 hover:text-white'
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>Playback</span>
            </button>

            {/* Storage & Downloads Button */}
            <button
              onClick={() => setActiveSubTab('downloads')}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all w-full text-left cursor-pointer shrink-0 ${
                activeSubTab === 'downloads'
                  ? 'bg-[#00ddfa]/10 text-[#00ddfa] border-l-4 lg:border-l-4 border-[#00ddfa] font-bold'
                  : 'text-[#bac9cd] hover:bg-white/5 hover:text-white'
              }`}
            >
              <Database className="w-4 h-4" />
              <span>Storage & Downloads</span>
            </button>

            {/* Notifications Button (NEW) */}
            <button
              onClick={() => setActiveSubTab('notifications')}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all w-full text-left cursor-pointer shrink-0 ${
                activeSubTab === 'notifications'
                  ? 'bg-[#00ddfa]/10 text-[#00ddfa] border-l-4 lg:border-l-4 border-[#00ddfa] font-bold'
                  : 'text-[#bac9cd] hover:bg-white/5 hover:text-white'
              }`}
            >
              <Bell className="w-4 h-4" />
              <span>Notifications</span>
            </button>

            {/* Language & Accessibility Button */}
            <button
              onClick={() => setActiveSubTab('language')}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all w-full text-left cursor-pointer shrink-0 ${
                activeSubTab === 'language'
                  ? 'bg-[#00ddfa]/10 text-[#00ddfa] border-l-4 lg:border-l-4 border-[#00ddfa] font-bold'
                  : 'text-[#bac9cd] hover:bg-white/5 hover:text-white'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>Language & Accessibility</span>
            </button>

            {/* Role Switcher Button */}
            <button
              onClick={() => setActiveSubTab('role')}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all w-full text-left cursor-pointer shrink-0 ${
                activeSubTab === 'role'
                  ? 'bg-[#00ddfa]/10 text-[#00ddfa] border-l-4 lg:border-l-4 border-[#00ddfa] font-bold'
                  : 'text-[#bac9cd] hover:bg-white/5 hover:text-white'
              }`}
            >
              <Shield className="w-4 h-4 text-emerald-400" />
              <span>Reviewer Role Switch</span>
            </button>
          </nav>
        </aside>

        {/* Detailed Settings Panel Content */}
        <div className="flex-1 w-full space-y-8">
          {/* =========================================================================
              1. ACCOUNT SUB-PAGE
             ========================================================================= */}
          {activeSubTab === 'account' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h2 className="text-3xl font-extrabold text-white tracking-tight mb-2">Account</h2>
                <p className="text-sm text-[#bac9cd]">Manage your profile, security, and connected apps.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                {/* Left Column: Profile Card */}
                <section className="md:col-span-4 flex flex-col gap-6">
                  <div className="bg-[#1c1b1d]/80 backdrop-blur-xl rounded-2xl p-6 border border-white/10 flex flex-col items-center text-center shadow-xl">
                    <div className="relative group">
                      <div className="w-32 h-32 rounded-full border-2 border-[#00ddfa] p-1 overflow-hidden bg-[#201f22]">
                        <img
                          className="w-full h-full rounded-full object-cover"
                          alt="Profile Avatar"
                          src={
                            user?.avatarUrl ||
                            'https://lh3.googleusercontent.com/aida-public/AB6AXuCrKOAhoUy5TyUgHfgGswRIan7R6IPMniYUbnK-sJ9g7GnvZ4DsA0UqvyLXSEsOZN2i6GDa5PQAiObjQIom_U9lXgH_snJKkpvlExRXA54-p6rPUH_jTP2nFS21hY7-LKkhs-5-CGjFpzbNfAKyhy9uaZNAzYrLicoQaZA_ozvSUmTO9A_F_QqEEne3-P9wGyTxJBray7V7zSpm54IDrHkEqHI25bgu2WW2okes01R_3L21Z8w5ID6Hxgahig8rwsYagXWTbwEWILA'
                          }
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <button
                        onClick={() => setIsEditingName(true)}
                        className="absolute bottom-0 right-0 bg-[#00ddfa] text-[#001f25] p-2 rounded-full shadow-lg hover:scale-105 transition-transform active:scale-95 cursor-pointer"
                        title="Edit profile photo"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </div>

                    <h3 className="mt-4 text-xl font-bold text-white">{displayName}</h3>
                    <p className="text-xs font-semibold text-[#00ddfa] uppercase tracking-wider mt-1">
                      Zema Premium Member
                    </p>
                  </div>

                  {/* Quick Stats / Badges */}
                  <div className="bg-[#1c1b1d]/80 backdrop-blur-xl rounded-2xl p-6 border border-white/10 grid grid-cols-2 gap-4 text-center shadow-xl">
                    <div className="border-r border-white/10 pr-2">
                      <p className="text-[#00ddfa] text-2xl font-extrabold">1.2k</p>
                      <p className="text-[10px] uppercase tracking-widest text-[#bac9cd] font-bold mt-1">
                        Minutes
                      </p>
                    </div>
                    <div className="pl-2">
                      <p className="text-pink-400 text-2xl font-extrabold">24</p>
                      <p className="text-[10px] uppercase tracking-widest text-[#bac9cd] font-bold mt-1">
                        Playlists
                      </p>
                    </div>
                  </div>
                </section>

                {/* Right Column: General Info, Security, Sessions & Danger Zone */}
                <section className="md:col-span-8 flex flex-col gap-8">
                  {/* General Profile Card */}
                  <div className="bg-[#1c1b1d]/80 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden shadow-xl">
                    <div className="px-6 py-4 border-b border-white/10 flex justify-between items-center bg-white/5">
                      <h4 className="font-bold text-lg text-white">General Profile</h4>
                      <User className="w-5 h-5 text-[#00ddfa]" />
                    </div>

                    <div className="p-6 space-y-6">
                      {/* Display Name */}
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-[#bac9cd] uppercase tracking-wider">
                          Display Name
                        </label>
                        <div className="flex items-center bg-[#201f22] border border-white/10 rounded-xl px-4 py-2 focus-within:border-[#00ddfa] transition-all">
                          <input
                            type="text"
                            className="bg-transparent border-none focus:outline-none w-full text-white text-sm"
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            readOnly={!isEditingName}
                          />
                          <button
                            onClick={() => setIsEditingName(!isEditingName)}
                            className="text-[#00ddfa] text-xs font-bold ml-2 hover:underline cursor-pointer"
                          >
                            {isEditingName ? 'Save' : 'Edit'}
                          </button>
                        </div>
                      </div>

                      {/* Email Address */}
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-[#bac9cd] uppercase tracking-wider">
                          Email Address
                        </label>
                        <div className="flex items-center bg-[#201f22] border border-white/10 rounded-xl px-4 py-2 opacity-90">
                          <input
                            type="email"
                            className="bg-transparent border-none focus:outline-none w-full text-white text-sm cursor-not-allowed"
                            value={user?.email || 'dawit.ab@example.com'}
                            readOnly
                          />
                          <span className="flex items-center gap-1 text-[#00ddfa] text-xs font-bold">
                            <CheckCircle2 className="w-4 h-4" /> Verified
                          </span>
                        </div>
                      </div>

                      {/* Phone Number */}
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-[#bac9cd] uppercase tracking-wider">
                          Phone Number
                        </label>
                        <div className="flex items-center bg-[#201f22] border border-white/10 rounded-xl px-4 py-2">
                          <input
                            type="text"
                            className="bg-transparent border-none focus:outline-none w-full text-white text-sm"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                            readOnly={!isEditingPhone}
                          />
                          <button
                            onClick={() => setIsEditingPhone(!isEditingPhone)}
                            className="text-[#00ddfa] text-xs font-bold ml-2 hover:underline cursor-pointer"
                          >
                            {isEditingPhone ? 'Save' : 'Change'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Security & Privacy */}
                  <div className="bg-[#1c1b1d]/80 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden shadow-xl">
                    <div className="px-6 py-4 border-b border-white/10 flex justify-between items-center bg-white/5">
                      <h4 className="font-bold text-lg text-white">Security & Privacy</h4>
                      <Lock className="w-5 h-5 text-[#00ddfa]" />
                    </div>

                    <div className="p-6 space-y-4">
                      <button
                        onClick={() => alert('Password reset email sent to your address!')}
                        className="w-full flex items-center justify-between p-4 bg-[#201f22] border border-white/10 rounded-xl hover:bg-white/5 transition-colors text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-4">
                          <Key className="w-5 h-5 text-[#bac9cd]" />
                          <div>
                            <p className="font-semibold text-sm text-white">Change Password</p>
                            <p className="text-xs text-[#bac9cd]">Last changed 3 months ago</p>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-[#bac9cd]" />
                      </button>

                      <div className="space-y-3 pt-2">
                        <p className="text-xs font-bold text-[#bac9cd] uppercase tracking-wider">
                          Login Methods
                        </p>
                        <div className="flex flex-wrap gap-3">
                          <div className="flex items-center gap-2 px-4 py-2 bg-[#201f22] border border-[#00ddfa]/50 rounded-full text-xs font-bold text-white">
                            <CheckCircle className="w-4 h-4 text-[#00ddfa]" />
                            <span>Email / Password</span>
                          </div>
                          <button
                            onClick={() => alert('Linked Google account successfully!')}
                            className="flex items-center gap-2 px-4 py-2 bg-[#201f22] border border-white/10 rounded-full text-xs text-[#bac9cd] hover:text-white transition-colors cursor-pointer"
                          >
                            <span>+ Google</span>
                          </button>
                          <button
                            onClick={() => alert('Linked Apple ID successfully!')}
                            className="flex items-center gap-2 px-4 py-2 bg-[#201f22] border border-white/10 rounded-full text-xs text-[#bac9cd] hover:text-white transition-colors cursor-pointer"
                          >
                            <span>+ Apple ID</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Active Sessions */}
                  <div className="bg-[#1c1b1d]/80 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden shadow-xl">
                    <div className="px-6 py-4 border-b border-white/10 flex justify-between items-center bg-white/5">
                      <h4 className="font-bold text-lg text-white">Active Sessions</h4>
                      <Smartphone className="w-5 h-5 text-[#00ddfa]" />
                    </div>

                    <div className="divide-y divide-white/10">
                      {sessions.map((session) => (
                        <div
                          key={session.id}
                          className="p-5 flex items-center justify-between hover:bg-white/5 transition-colors"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-[#201f22] flex items-center justify-center text-[#00ddfa] border border-white/5">
                              <Smartphone className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="font-semibold text-sm text-white">{session.device}</p>
                              <p className="text-xs text-[#bac9cd] flex items-center gap-1.5 mt-0.5">
                                {session.isCurrent ? (
                                  <>
                                    <span className="w-2 h-2 bg-[#00ddfa] rounded-full animate-pulse" />
                                    <span className="text-[#00ddfa] font-bold">{session.status}</span>
                                    <span>• {session.location}</span>
                                  </>
                                ) : (
                                  <span>{session.location}</span>
                                )}
                              </p>
                            </div>
                          </div>

                          {!session.isCurrent && (
                            <button
                              onClick={() => handleRemoveDevice(session.id)}
                              className="text-red-400 hover:text-red-300 font-bold text-xs uppercase tracking-wider cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="p-4 bg-red-500/10 text-center border-t border-red-500/20">
                      <button
                        onClick={() => {
                          setSessions((prev) => prev.filter((s) => s.isCurrent));
                          alert('Logged out from all other devices!');
                        }}
                        className="text-red-400 font-bold text-xs uppercase tracking-widest hover:underline cursor-pointer"
                      >
                        LOGOUT FROM ALL DEVICES
                      </button>
                    </div>
                  </div>

                  {/* Danger Zone */}
                  <div className="border border-red-500/30 bg-red-500/10 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
                    <div>
                      <h4 className="font-bold text-lg text-red-400">Danger Zone</h4>
                      <p className="text-xs text-red-300/80 mt-1">
                        Permanently delete your account, playlists, likes and follows.
                      </p>
                    </div>
                    <button
                      onClick={() => setShowDelete(true)}
                      className="px-6 py-2.5 border border-red-500 text-red-400 hover:bg-red-500 hover:text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer whitespace-nowrap"
                    >
                      Delete Account
                    </button>
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* =========================================================================
              2. PLAYBACK SUB-PAGE
             ========================================================================= */}
          {activeSubTab === 'playback' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h2 className="text-3xl font-extrabold text-white tracking-tight mb-2">
                  Playback Settings
                </h2>
                <p className="text-sm text-[#bac9cd]">
                  Optimize streaming bitrate, crossfade, and gapless playback behaviors.
                </p>
              </div>

              {/* Streaming Quality */}
              <section className="space-y-6 bg-[#1c1b1d]/80 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-xl">
                <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                  <Zap className="w-5 h-5 text-[#00ddfa]" />
                  <h3 className="text-xs font-bold text-[#bac9cd] uppercase tracking-widest">
                    Audio Quality
                  </h3>
                </div>
                <p className="text-xs text-[#bac9cd]">
                  Choose your preferred streaming quality. Higher bitrates consume more data but provide superior fidelity.
                </p>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {[
                    { id: 'auto', name: 'Auto', desc: 'Optimized for connection' },
                    { id: '32', name: '32 kbps', desc: 'Extreme data saving' },
                    { id: '64', name: '64 kbps', desc: 'Standard efficiency' },
                    { id: '96', name: '96 kbps', desc: 'Balanced audio' },
                    { id: '128', name: '128 kbps', desc: 'High fidelity' },
                    { id: '192', name: '192 kbps', desc: 'Master quality' },
                  ].map((q) => (
                    <button
                      key={q.id}
                      onClick={() => setQualityBitrate(q.id as any)}
                      className={`flex flex-col p-4 rounded-xl border text-left transition-all cursor-pointer ${
                        qualityBitrate === q.id
                          ? 'border-[#00ddfa] bg-[#00ddfa]/10 text-[#00ddfa] shadow-md shadow-[#00ddfa]/10'
                          : 'border-white/10 bg-[#201f22] text-[#bac9cd] hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <span className="font-bold text-sm text-white">{q.name}</span>
                      <span className="text-[11px] opacity-75 mt-0.5">{q.desc}</span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Efficiency */}
              <section className="space-y-6 bg-[#1c1b1d]/80 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-xl">
                <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                  <SlidersHorizontal className="w-5 h-5 text-[#00ddfa]" />
                  <h3 className="text-xs font-bold text-[#bac9cd] uppercase tracking-widest">
                    Efficiency
                  </h3>
                </div>

                <div className="flex items-center justify-between p-5 rounded-xl border border-white/10 bg-[#201f22] hover:bg-white/5 transition-colors">
                  <div>
                    <h4 className="font-bold text-sm text-white">Data Saver</h4>
                    <p className="text-xs text-[#bac9cd] mt-0.5 max-w-md">
                      Reduces data usage by streaming at lower bitrates when on cellular networks.
                    </p>
                  </div>
                  <button
                    onClick={() => setDataSaver(!dataSaver)}
                    className={`w-11 h-6 rounded-full transition-all relative cursor-pointer shrink-0 ${
                      dataSaver ? 'bg-[#00ddfa]' : 'bg-[#353437]'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white absolute top-[2px] transition-transform ${
                        dataSaver ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              </section>

              {/* Playback Behavior */}
              <section className="space-y-6 bg-[#1c1b1d]/80 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-xl">
                <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                  <Headphones className="w-5 h-5 text-[#00ddfa]" />
                  <h3 className="text-xs font-bold text-[#bac9cd] uppercase tracking-widest">
                    Playback Behavior
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Crossfade */}
                  <div className="flex flex-col p-5 rounded-xl border border-white/10 bg-[#201f22]">
                    <div className="flex justify-between items-start mb-3">
                      <span className="font-bold text-sm text-white">Crossfade</span>
                      <button
                        onClick={() => setCrossfade(!crossfade)}
                        className={`w-11 h-6 rounded-full transition-all relative cursor-pointer shrink-0 ${
                          crossfade ? 'bg-[#00ddfa]' : 'bg-[#353437]'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white absolute top-[2px] transition-transform ${
                            crossfade ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                    <p className="text-xs text-[#bac9cd]">Fades songs into each other for a continuous mix.</p>
                  </div>

                  {/* Gapless Playback */}
                  <div className="flex flex-col p-5 rounded-xl border border-white/10 bg-[#201f22]">
                    <div className="flex justify-between items-start mb-3">
                      <span className="font-bold text-sm text-white">Gapless Playback</span>
                      <button
                        onClick={() => setGaplessPlayback(!gaplessPlayback)}
                        className={`w-11 h-6 rounded-full transition-all relative cursor-pointer shrink-0 ${
                          gaplessPlayback ? 'bg-[#00ddfa]' : 'bg-[#353437]'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white absolute top-[2px] transition-transform ${
                            gaplessPlayback ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                    <p className="text-xs text-[#bac9cd]">Removes silences between tracks in albums.</p>
                  </div>

                  {/* Autoplay similar songs */}
                  <div className="md:col-span-2 flex flex-col p-5 rounded-xl border border-white/10 bg-[#201f22]">
                    <div className="flex justify-between items-start mb-3">
                      <span className="font-bold text-sm text-white">Autoplay similar songs</span>
                      <button
                        onClick={() => setAutoplaySimilar(!autoplaySimilar)}
                        className={`w-11 h-6 rounded-full transition-all relative cursor-pointer shrink-0 ${
                          autoplaySimilar ? 'bg-[#00ddfa]' : 'bg-[#353437]'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white absolute top-[2px] transition-transform ${
                            autoplaySimilar ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                    <p className="text-xs text-[#bac9cd]">
                      Keep the music going. We'll play songs similar to what you were listening to when your queue finishes.
                    </p>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* =========================================================================
              3. STORAGE & DOWNLOADS SUB-PAGE
             ========================================================================= */}
          {activeSubTab === 'downloads' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h2 className="text-3xl font-extrabold text-white tracking-tight mb-2">
                  Downloads & Storage
                </h2>
                <p className="text-sm text-[#bac9cd]">
                  Manage offline content storage, sync settings, and cache options.
                </p>
              </div>

              {/* Storage Overview (Bento Style) */}
              <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 bg-[#1c1b1d]/80 backdrop-blur-xl p-6 rounded-2xl border border-white/10 shadow-xl">
                  <div className="flex justify-between items-end mb-4">
                    <div>
                      <h3 className="text-xs font-bold text-[#bac9cd] uppercase tracking-widest mb-1">
                        Device Storage
                      </h3>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-extrabold text-[#00ddfa]">42.8 GB</span>
                        <span className="text-xs text-[#bac9cd]">used of 128 GB</span>
                      </div>
                    </div>
                    <button
                      onClick={handleClearCache}
                      className="px-4 py-2 bg-[#353437] hover:bg-white/10 text-white text-xs font-bold rounded-xl border border-white/10 transition-all cursor-pointer active:scale-95 flex items-center gap-1.5"
                    >
                      {cacheCleared ? (
                        <span className="text-emerald-400 flex items-center gap-1">
                          <Check className="w-4 h-4" /> Cleared
                        </span>
                      ) : (
                        <span>Clear Cache</span>
                      )}
                    </button>
                  </div>

                  {/* Storage Bar */}
                  <div className="h-3 w-full bg-[#201f22] rounded-full overflow-hidden flex mb-4 border border-white/5">
                    <div className="h-full bg-[#00ddfa]" style={{ width: '28%' }} title="Downloads: 12.4GB" />
                    <div className="h-full bg-pink-400" style={{ width: '15%' }} title="Cache: 6.2GB" />
                    <div className="h-full bg-[#353437]" style={{ width: '45%' }} title="Other Apps: 24.2GB" />
                  </div>

                  <div className="flex gap-6 text-xs font-semibold">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#00ddfa]" />
                      <span className="text-[#bac9cd]">Downloads (12.4 GB)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-pink-400" />
                      <span className="text-[#bac9cd]">Cache (6.2 GB)</span>
                    </div>
                  </div>
                </div>

                <div className="bg-[#1c1b1d]/80 backdrop-blur-xl p-6 rounded-2xl border border-white/10 flex flex-col justify-center items-center text-center shadow-xl">
                  <div className="w-12 h-12 rounded-full bg-[#00ddfa]/20 flex items-center justify-center text-[#00ddfa] mb-3">
                    <Database className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-white">Smart Sync Active</h4>
                  <p className="text-xs text-[#bac9cd] mt-1 leading-relaxed">
                    Your offline library is backed up and synced across 3 devices.
                  </p>
                </div>
              </section>

              {/* Preferences Section */}
              <section className="space-y-4 bg-[#1c1b1d]/80 backdrop-blur-xl p-6 rounded-2xl border border-white/10 shadow-xl">
                <h3 className="text-lg font-bold text-white border-b border-white/10 pb-3">
                  Preferences
                </h3>

                <div className="space-y-4">
                  {/* Quality Setting */}
                  <div className="flex items-center justify-between p-4 bg-[#201f22] rounded-xl border border-white/10">
                    <div className="flex items-center gap-4">
                      <Zap className="w-5 h-5 text-[#00ddfa]" />
                      <div>
                        <p className="text-sm font-bold text-white">Download Quality</p>
                        <p className="text-xs text-[#bac9cd]">Higher quality uses more disk space</p>
                      </div>
                    </div>
                    <select
                      value={downloadQuality}
                      onChange={(e) => setDownloadQuality(e.target.value)}
                      className="bg-[#353437] text-white border border-white/10 rounded-xl text-xs font-semibold px-4 py-2 outline-none cursor-pointer"
                    >
                      <option>Data Saver (24kbps)</option>
                      <option>Normal (96kbps)</option>
                      <option>High (160kbps)</option>
                      <option>Very High (320kbps)</option>
                      <option>Lossless (Hi-Fi)</option>
                    </select>
                  </div>

                  {/* Wi-Fi Only Toggle */}
                  <div className="flex items-center justify-between p-4 bg-[#201f22] rounded-xl border border-white/10">
                    <div className="flex items-center gap-4">
                      <Wifi className="w-5 h-5 text-[#00ddfa]" />
                      <div>
                        <p className="text-sm font-bold text-white">Wi-Fi only downloads</p>
                        <p className="text-xs text-[#bac9cd]">Avoid high data usage on cellular networks</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setWifiOnly(!wifiOnly)}
                      className={`w-11 h-6 rounded-full transition-all relative cursor-pointer shrink-0 ${
                        wifiOnly ? 'bg-[#00ddfa]' : 'bg-[#353437]'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-white absolute top-[2px] transition-transform ${
                          wifiOnly ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Auto-Delete Dropdown */}
                  <div className="flex items-center justify-between p-4 bg-[#201f22] rounded-xl border border-white/10">
                    <div className="flex items-center gap-4">
                      <Trash2 className="w-5 h-5 text-[#00ddfa]" />
                      <div>
                        <p className="text-sm font-bold text-white">Auto-delete downloads</p>
                        <p className="text-xs text-[#bac9cd]">Remove tracks you haven't played recently</p>
                      </div>
                    </div>
                    <select
                      value={autoDeleteDays}
                      onChange={(e) => setAutoDeleteDays(e.target.value)}
                      className="bg-[#353437] text-white border border-white/10 rounded-xl text-xs font-semibold px-4 py-2 outline-none cursor-pointer"
                    >
                      <option>Never</option>
                      <option>After 7 days</option>
                      <option>After 30 days</option>
                      <option>After 90 days</option>
                    </select>
                  </div>
                </div>
              </section>

              {/* Offline Downloads List */}
              <section className="space-y-4 bg-[#1c1b1d]/80 backdrop-blur-xl p-6 rounded-2xl border border-white/10 shadow-xl">
                <div className="flex justify-between items-center border-b border-white/10 pb-3">
                  <h3 className="text-lg font-bold text-white">Offline Content</h3>
                  <span className="text-xs font-bold text-[#00ddfa]">
                    {offlineTracks.length + demoOfflineItems.length} Items
                  </span>
                </div>

                <div className="space-y-2">
                  {/* Real Offline Tracks */}
                  {offlineTracks.map((item) => (
                    <div
                      key={item.song.id}
                      className="flex items-center justify-between p-3.5 bg-[#201f22] rounded-xl border border-white/5 hover:bg-white/5 transition-all"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <img
                          src={item.song.coverUrl}
                          alt={item.song.title}
                          className="w-12 h-12 rounded-lg object-cover border border-white/10 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white truncate">{item.song.title}</p>
                          <p className="text-xs text-[#bac9cd] truncate">
                            {item.song.artistName} • {((item.sizeBytes || 8800000) / (1024 * 1024)).toFixed(1)} MB
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="bg-[#00ddfa]/10 text-[#00ddfa] px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                          <Check className="w-3 h-3" /> Saved
                        </span>
                        <button
                          onClick={() => removeDownload(item.song.id)}
                          className="p-2 text-[#bac9cd] hover:text-red-400 transition-colors cursor-pointer"
                          title="Remove Download"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {/* Demo Offline Items */}
                  {demoOfflineItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-3.5 bg-[#201f22] rounded-xl border border-white/5 hover:bg-white/5 transition-all"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <img
                          src={item.cover}
                          alt={item.title}
                          className="w-12 h-12 rounded-lg object-cover border border-white/10 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white truncate">{item.title}</p>
                          <p className="text-xs text-[#bac9cd] truncate">
                            {item.artist} • {item.size}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {item.downloaded ? (
                          <span className="bg-[#00ddfa]/10 text-[#00ddfa] px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                            <Check className="w-3 h-3" /> Saved
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-[#00ddfa] animate-pulse">
                            {item.progress}%
                          </span>
                        )}
                        <button
                          onClick={() => handleRemoveDemoItem(item.id)}
                          className="p-2 text-[#bac9cd] hover:text-red-400 transition-colors cursor-pointer"
                          title="Delete Download"
                        >
                          {item.downloaded ? <Trash2 className="w-4 h-4" /> : <X className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* =========================================================================
              4. NOTIFICATIONS SUB-PAGE (NEWLY ADDED)
             ========================================================================= */}
          {activeSubTab === 'notifications' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h2 className="text-3xl font-extrabold text-white tracking-tight mb-2">
                  Notifications
                </h2>
                <p className="text-sm text-[#bac9cd]">
                  Configure how and when you want to be reached by Zema Streaming.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6">
                {/* New Releases Section */}
                <div className="bg-[#1c1b1d]/80 backdrop-blur-xl p-6 rounded-2xl border border-white/10 flex items-center justify-between gap-4 shadow-xl">
                  <div className="flex gap-4 items-center">
                    <div className="w-12 h-12 rounded-xl bg-[#00ddfa]/10 flex items-center justify-center text-[#00ddfa] border border-[#00ddfa]/20 shrink-0">
                      <Sparkles className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white">
                        New releases from followed artists
                      </h3>
                      <p className="text-xs text-[#bac9cd] mt-0.5">
                        Get notified immediately when your favorite Ethiopian artists drop new tracks or albums.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => setNotifyReleases(!notifyReleases)}
                    className={`w-11 h-6 rounded-full transition-all relative cursor-pointer shrink-0 ${
                      notifyReleases ? 'bg-[#00ddfa]' : 'bg-[#353437]'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white absolute top-[2px] transition-transform ${
                        notifyReleases ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                {/* Playlist Updates Section */}
                <div className="bg-[#1c1b1d]/80 backdrop-blur-xl p-6 rounded-2xl border border-white/10 flex items-center justify-between gap-4 shadow-xl">
                  <div className="flex gap-4 items-center">
                    <div className="w-12 h-12 rounded-xl bg-pink-500/10 flex items-center justify-center text-pink-400 border border-pink-500/20 shrink-0">
                      <Bell className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white">
                        Playlist / download completion alerts
                      </h3>
                      <p className="text-xs text-[#bac9cd] mt-0.5">
                        Stay informed when your offline library is synchronized or a curated playlist is updated.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => setNotifyDownloads(!notifyDownloads)}
                    className={`w-11 h-6 rounded-full transition-all relative cursor-pointer shrink-0 ${
                      notifyDownloads ? 'bg-[#00ddfa]' : 'bg-[#353437]'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white absolute top-[2px] transition-transform ${
                        notifyDownloads ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                {/* Delivery Methods - Bento Style */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-2">
                  {/* Push Notifications */}
                  <div className="bg-[#1c1b1d]/80 backdrop-blur-xl p-8 rounded-2xl border-l-4 border-[#00ddfa] border border-white/10 shadow-xl">
                    <div className="flex justify-between items-start mb-4">
                      <Bell className="w-8 h-8 text-[#00ddfa]" />
                      <button
                        onClick={() => setNotifyPush(!notifyPush)}
                        className={`w-11 h-6 rounded-full transition-all relative cursor-pointer shrink-0 ${
                          notifyPush ? 'bg-[#00ddfa]' : 'bg-[#353437]'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white absolute top-[2px] transition-transform ${
                            notifyPush ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                    <h4 className="text-lg font-bold text-white mb-1">Push Notifications</h4>
                    <p className="text-xs text-[#bac9cd] leading-relaxed">
                      Real-time alerts directly on your mobile device or desktop. Highly recommended for live events.
                    </p>
                  </div>

                  {/* Email Updates */}
                  <div className="bg-[#1c1b1d]/80 backdrop-blur-xl p-8 rounded-2xl border-l-4 border-slate-500 border border-white/10 shadow-xl">
                    <div className="flex justify-between items-start mb-4">
                      <Mail className="w-8 h-8 text-slate-400" />
                      <button
                        onClick={() => setNotifyEmail(!notifyEmail)}
                        className={`w-11 h-6 rounded-full transition-all relative cursor-pointer shrink-0 ${
                          notifyEmail ? 'bg-[#00ddfa]' : 'bg-[#353437]'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white absolute top-[2px] transition-transform ${
                            notifyEmail ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                    <h4 className="text-lg font-bold text-white mb-1">Email Updates</h4>
                    <p className="text-xs text-[#bac9cd] leading-relaxed">
                      Weekly summaries, personalized discovery digests, and account-related security alerts.
                    </p>
                  </div>
                </div>

                {/* Artist Recommendation Card (Visual Flare) */}
                <div className="relative mt-4 p-0.5 bg-gradient-to-r from-[#00ddfa] to-pink-500 rounded-2xl overflow-hidden shadow-2xl shadow-[#00ddfa]/10">
                  <div className="bg-[#201f22] rounded-[14px] p-8 flex flex-col md:flex-row items-center gap-6">
                    <div className="relative w-36 h-36 shrink-0 rounded-xl overflow-hidden shadow-xl border border-white/10">
                      <img
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuCv-mw45nW5JSRanIq_Sjw4f8-5U6mf6OZF3aywp2be2oEkXDJOpPxKPJOs8S61t1cOUJTA0Xzh-6MCHgRx24k-qVgq7FoJzFwtiSfLZfuHaaPajGHSz8El9bW6A6k-e11VLH1fO2XBOpv5DT4nzCe7C-a9Au7mq_gu00p8YFX3gmYHkW7jDyG9JUhpWnYt24VzC7fe7WtoX1UhMyvG-JcJfI6t_sZ6wL9ZfW4QNH7S4f1HAY_jNx5nkvEVqHD5cSSdKOfRIL2Z58U"
                        alt="Artist Notification"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="flex-1 text-center md:text-left">
                      <span className="text-[10px] font-bold text-[#00ddfa] uppercase tracking-widest block mb-1">
                        Exclusive Feature
                      </span>
                      <h3 className="text-xl font-extrabold text-white mb-2">
                        Follow Artists for Real-Time Updates
                      </h3>
                      <p className="text-xs text-[#bac9cd] leading-relaxed mb-6">
                        Our notification engine ensures you're the first to hear. No more missing out on limited edition drops or surprise tour dates.
                      </p>
                      <div className="flex flex-wrap gap-3 justify-center md:justify-start">
                        <button
                          onClick={() => alert('Redirecting to Manage Following...')}
                          className="px-6 py-2.5 bg-white text-[#131315] font-bold text-xs rounded-full hover:bg-[#00ddfa] transition-colors cursor-pointer"
                        >
                          Manage Following
                        </button>
                        <button
                          onClick={() => alert('Zema Notification Engine uses real-time web socket events.')}
                          className="px-6 py-2.5 border border-white/20 text-white font-bold text-xs rounded-full hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          Learn More
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================================
              5. LANGUAGE & ACCESSIBILITY SUB-PAGE
             ========================================================================= */}
          {activeSubTab === 'language' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h2 className="text-3xl font-extrabold text-white tracking-tight mb-2">
                  Language & Accessibility
                </h2>
                <p className="text-sm text-[#bac9cd]">
                  Customize your listening experience and UI text options to fit your needs.
                </p>
              </div>

              {/* Language Preferences */}
              <section className="bg-[#1c1b1d]/80 backdrop-blur-xl p-8 rounded-2xl border border-white/10 shadow-xl space-y-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-[#00ddfa]/10 rounded-xl text-[#00ddfa] shrink-0">
                    <Globe className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Language Preferences</h3>
                    <p className="text-xs text-[#bac9cd]">
                      Set your preferred regional language for app UI and lyrics translation.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* App Language Dropdown */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#bac9cd] uppercase tracking-wider">
                      App Language
                    </label>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as Language)}
                      className="w-full bg-[#201f22] border-b-2 border-[#00ddfa] text-white py-3 px-4 rounded-t-xl outline-none cursor-pointer text-sm font-semibold"
                    >
                      <option value="am">Amharic (አማርኛ)</option>
                      <option value="en">English (US)</option>
                      <option value="om">Afaan Oromoo</option>
                      <option value="ti">Tigrigna (ትግርኛ)</option>
                    </select>
                  </div>

                  {/* Lyrics Language Priority Dropdown */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#bac9cd] uppercase tracking-wider">
                      Lyrics Language Priority
                    </label>
                    <select
                      value={lyricsPriority}
                      onChange={(e) => setLyricsPriority(e.target.value)}
                      className="w-full bg-[#201f22] border-b-2 border-[#00ddfa] text-white py-3 px-4 rounded-t-xl outline-none cursor-pointer text-sm font-semibold"
                    >
                      <option value="native">Native (As recorded)</option>
                      <option value="am">Amharic Translation</option>
                      <option value="en">English Translation</option>
                      <option value="mixed">Bi-lingual (Native + English)</option>
                    </select>
                  </div>
                </div>
              </section>

              {/* Accessibility Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Visual Section */}
                <section className="bg-[#1c1b1d]/80 backdrop-blur-xl p-8 rounded-2xl border border-white/10 shadow-xl flex flex-col space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                    <Eye className="w-5 h-5 text-pink-400" />
                    <h3 className="text-lg font-bold text-white">Visual Settings</h3>
                  </div>

                  <div className="space-y-6 flex-1">
                    {/* Text Size Slider */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-bold text-[#bac9cd] uppercase tracking-wider">
                          Text Size
                        </label>
                        <span className="text-xs font-bold text-[#00ddfa]">
                          {textSizeLabels[textSizeVal - 1]}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="5"
                        value={textSizeVal}
                        onChange={(e) => setTextSizeVal(parseInt(e.target.value))}
                        className="w-full cursor-pointer accent-[#00ddfa]"
                      />
                    </div>

                    {/* High Contrast Mode Toggle */}
                    <div className="flex items-center justify-between p-4 bg-[#201f22] rounded-xl border border-white/5">
                      <div>
                        <p className="text-sm font-bold text-white">High Contrast Mode</p>
                        <p className="text-xs text-[#bac9cd]">Increases visibility for UI elements.</p>
                      </div>
                      <button
                        onClick={() => setHighContrast(!highContrast)}
                        className={`w-11 h-6 rounded-full transition-all relative cursor-pointer shrink-0 ${
                          highContrast ? 'bg-[#00ddfa]' : 'bg-[#353437]'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white absolute top-[2px] transition-transform ${
                            highContrast ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Reduced Motion Toggle */}
                    <div className="flex items-center justify-between p-4 bg-[#201f22] rounded-xl border border-white/5">
                      <div>
                        <p className="text-sm font-bold text-white">Reduced Motion</p>
                        <p className="text-xs text-[#bac9cd]">Minimizes animations and transitions.</p>
                      </div>
                      <button
                        onClick={() => setReducedMotion(!reducedMotion)}
                        className={`w-11 h-6 rounded-full transition-all relative cursor-pointer shrink-0 ${
                          reducedMotion ? 'bg-[#00ddfa]' : 'bg-[#353437]'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white absolute top-[2px] transition-transform ${
                            reducedMotion ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </section>

                {/* Audio Section */}
                <section className="bg-[#1c1b1d]/80 backdrop-blur-xl p-8 rounded-2xl border border-white/10 shadow-xl flex flex-col space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                    <Volume2 className="w-5 h-5 text-[#00ddfa]" />
                    <h3 className="text-lg font-bold text-white">Audio Settings</h3>
                  </div>

                  <div className="space-y-6 flex-1">
                    {/* Mono Audio Toggle */}
                    <div className="flex items-center justify-between p-4 bg-[#201f22] rounded-xl border border-white/5">
                      <div>
                        <p className="text-sm font-bold text-white">Mono Audio</p>
                        <p className="text-xs text-[#bac9cd]">Combines left and right audio channels.</p>
                      </div>
                      <button
                        onClick={() => setMonoAudio(!monoAudio)}
                        className={`w-11 h-6 rounded-full transition-all relative cursor-pointer shrink-0 ${
                          monoAudio ? 'bg-[#00ddfa]' : 'bg-[#353437]'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white absolute top-[2px] transition-transform ${
                            monoAudio ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Left/Right Balance Slider */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-bold text-[#bac9cd] uppercase tracking-wider">
                          Left/Right Balance
                        </label>
                        <div className="flex gap-4 text-[10px] font-bold text-[#bac9cd]">
                          <span>L</span>
                          <span>C</span>
                          <span>R</span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={balanceVal}
                        onChange={(e) => setBalanceVal(parseInt(e.target.value))}
                        className="w-full cursor-pointer accent-[#00ddfa]"
                      />
                    </div>

                    {/* Screen Reader Support Toggle */}
                    <div className="flex items-center justify-between p-4 bg-[#201f22] rounded-xl border border-white/5">
                      <div>
                        <p className="text-sm font-bold text-white">Screen Reader Support</p>
                        <p className="text-xs text-[#bac9cd]">Optimize navigation for assistive tools.</p>
                      </div>
                      <button
                        onClick={() => setScreenReader(!screenReader)}
                        className={`w-11 h-6 rounded-full transition-all relative cursor-pointer shrink-0 ${
                          screenReader ? 'bg-[#00ddfa]' : 'bg-[#353437]'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white absolute top-[2px] transition-transform ${
                            screenReader ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </section>
              </div>

              {/* Visual Token Illustration */}
              <div className="flex flex-col md:flex-row gap-8 items-center justify-between bg-[#1c1b1d]/80 backdrop-blur-xl p-8 rounded-2xl border border-white/10 overflow-hidden shadow-xl">
                <div className="max-w-md">
                  <h4 className="text-2xl font-bold text-[#00ddfa] mb-2">A Truly Inclusive Zema</h4>
                  <p className="text-xs text-[#bac9cd] leading-relaxed">
                    We believe Ethiopian music is for everyone. These accessibility settings ensure that regardless of language, vision, or hearing preferences, the rhythm of Ethiopia is just one tap away.
                  </p>
                </div>
                <div className="w-full md:w-1/3 aspect-video relative rounded-xl overflow-hidden border border-white/10 shadow-lg shrink-0">
                  <img
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuA0zjkihSaQ981C-moEsv-LT4RQvfGNroe8k6iRu6wfrzwEg0trhjfEi2-4c-IBuROpYNNgaF7p1BjGdz3_o7K_CfoDETx3bKub4mC-J1BCjqFkFgifztckeCG1JXJx-W3B6M7W6ahagxR_PCwBiBLs-xgapKNwzBr9GyWAngPwST9HlsAGoE7KpoVYaz4iLMWpRL_Y8BhkxfTQfgjhGWAXTf8PP42yp2hxyx1DROX1am1txZXd3JfOpSXUEYpoqYE9aw1Yxb2vfBM"
                    alt="Inclusive Zema"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* =========================================================================
              6. REVIEWER ROLE SWITCH SUB-PAGE
             ========================================================================= */}
          {activeSubTab === 'role' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h2 className="text-3xl font-extrabold text-white tracking-tight mb-2">
                  Reviewer Role Switcher
                </h2>
                <p className="text-sm text-[#bac9cd]">
                  Switch views to inspect Listener, Artist Studio, and Admin Control Panel modes.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  {
                    r: 'listener',
                    title: 'Listener Mode',
                    desc: 'Standard music streaming experience with home, search, lyrics, & offline playback.',
                  },
                  {
                    r: 'artist',
                    title: 'Artist Studio Mode',
                    desc: 'Full track upload manager, scale selection, royalties, and fan engagement tools.',
                  },
                  {
                    r: 'admin',
                    title: 'Admin Control Panel',
                    desc: 'System moderation, content approval queue, user management, and security logs.',
                  },
                ]
                  .filter((item) => canPreviewRole(item.r as 'listener' | 'artist' | 'admin'))
                  .map((item) => (
                  <button
                    key={item.r}
                    onClick={() => setRole(item.r as 'listener' | 'artist' | 'admin')}
                    className={`p-6 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-3 shadow-xl ${
                      role === item.r
                        ? 'bg-[#00ddfa]/15 border-[#00ddfa] text-[#00ddfa] shadow-md shadow-[#00ddfa]/10'
                        : 'bg-[#1c1b1d]/80 border-white/10 text-[#bac9cd] hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-base font-bold text-white">{item.title}</span>
                      {role === item.r && (
                        <span className="bg-[#00ddfa] text-[#001f25] px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#bac9cd] leading-relaxed">{item.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="mt-10 flex items-center justify-between gap-4 bg-[#1c1b1d] border border-white/10 rounded-2xl p-5">
        <div>
          <p className="font-bold text-white text-sm">Help & support</p>
          <p className="text-xs text-[#bac9cd] mt-0.5">Questions about your account, Pro or downloads? Ask the Zema team.</p>
        </div>
        <a href="/support" onClick={(e) => { e.preventDefault(); window.history.pushState(null, '', '/support'); window.dispatchEvent(new PopStateEvent('popstate')); }} className="px-4 py-2.5 rounded-full border border-[#00ddfa]/50 text-[#00ddfa] text-sm font-bold hover:bg-[#00ddfa]/10 whitespace-nowrap">
          Contact support
        </a>
      </div>
      <div className="mt-4 flex items-center justify-between gap-4 bg-[#1c1b1d] border border-white/10 rounded-2xl p-5">
        <div>
          <p className="font-bold text-white text-sm">Zema app</p>
          <p className="text-xs text-[#bac9cd] mt-0.5">Install Zema on your phone or computer: it opens like an app and works offline with your downloads.</p>
        </div>
        <InstallAppButton />
      </div>
      <p className="mt-12 text-xs text-[#859397] flex gap-4">
        <a href="/terms" className="hover:text-[#00ddfa]">Terms of Service</a>
        <a href="/privacy" className="hover:text-[#00ddfa]">Privacy Policy</a>
        <a href="/copyright" className="hover:text-[#00ddfa]">Copyright</a>
      </p>
      <DeleteAccountDialog open={showDelete} onClose={() => setShowDelete(false)} />
    </div>
  );
};
