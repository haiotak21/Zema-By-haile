import React from 'react';
import { Home, Search, Library, Music, Download, Mic2, ShieldCheck, Settings, Radio, Wand2, Mic, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  openMusicModal: () => void;
  openVoiceModal: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  openMusicModal,
  openVoiceModal,
}) => {
  const { t } = useLanguage();
  const { role } = useAuth();
  const { offlineTracks } = usePlayer();

  const mainItems = [
    { id: 'home', label: t('home'), icon: Home },
    { id: 'search', label: t('search'), icon: Search },
    { id: 'library', label: t('library'), icon: Library },
  ];

  const contentItems = [
    { id: 'playlists', label: t('playlists'), icon: Music },
    { id: 'offline', label: t('offlineDownloads'), icon: Download, count: offlineTracks.length },
  ];

  if (role === 'artist' || role === 'admin') {
    contentItems.push({ id: 'artist-studio', label: t('artistStudio'), icon: Mic2, count: 0 });
  }

  if (role === 'admin') {
    contentItems.push({ id: 'admin-panel', label: t('adminPanel'), icon: ShieldCheck, count: 0 });
  }

  contentItems.push({ id: 'settings', label: t('settings'), icon: Settings, count: 0 });

  return (
    <aside className="fixed left-0 top-0 h-full z-50 flex flex-col bg-[#0e0e10] border-r border-white/10 w-72 hidden md:flex select-none">
      {/* Brand Logo Header */}
      <div className="flex items-center gap-3 px-6 py-6 cursor-pointer" onClick={() => setCurrentTab('home')}>
        <img
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuCqy586gciMVF_3TRXfKA-D57KRSxF_3OgsdoA4w_loKJvkY8mfgfaLQWojbg9X8aweWwPiy56z7EtYNVk7-V81jRfg8i29Hjl7SXGtA02B9OLStzi4lgU2d2jfF8Uqs_fQGOQLseCENBFuE80b0WAKgEr2dey-5aPq4pRc463HI0H2QwnScjBJjMOoL5dXseBOSKS-IQ2ftsH7vzYsXt6Lkhe5RwWLgyiJKHQUew3XGw13NUY-A4HuOLXBC0jTGeW-VlbMS5vre00"
          alt="Zema Red Logo"
          className="w-auto object-contain h-16"
        />
      </div>

      <div className="flex flex-col px-4 gap-6 overflow-y-auto custom-scrollbar flex-1">
        {/* Navigation Menu Section */}
        <section>
          <p className="px-4 text-[10px] font-bold text-[#bac9cd]/40 uppercase tracking-[0.2em] mb-4">
            {t('menu')}
          </p>
          <nav className="flex flex-col gap-1">
            {mainItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentTab(item.id)}
                  className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all group cursor-pointer ${
                    isActive
                      ? 'bg-[#2a2a2c]/40 text-[#00ddfa] font-semibold'
                      : 'text-[#bac9cd] hover:text-[#00ddfa]'
                  }`}
                >
                  <Icon className="w-6 h-6 shrink-0" />
                  <span className="font-medium text-[15px]">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </section>

        {/* AI Studio Innovations */}
        <section>
          <p className="px-4 text-[10px] font-bold text-amber-400/80 uppercase tracking-[0.2em] mb-3 flex items-center gap-1.5">
            <Wand2 className="w-3 h-3 text-amber-400" /> AI Innovations
          </p>
          <div className="flex flex-col gap-1.5">
            <button
              onClick={openMusicModal}
              className="flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-amber-300 bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/20 transition-all cursor-pointer text-left group"
            >
              <Wand2 className="w-5 h-5 text-amber-400 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-xs flex items-center justify-between">
                  <span>Lyria 3 Studio</span>
                  <span className="px-1.5 py-0.5 text-[9px] font-extrabold uppercase rounded bg-gradient-to-r from-amber-500 to-amber-600 text-black shadow-sm">PRO</span>
                </div>
                <div className="text-[10px] text-amber-400/70 truncate flex items-center gap-1">
                  <span>Lyria Clip & Pro</span>
                  <span className="text-[9px] text-amber-300/80 italic font-medium">(Coming Soon)</span>
                </div>
              </div>
            </button>

            <button
              onClick={openVoiceModal}
              className="flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 hover:bg-cyan-500/20 transition-all cursor-pointer text-left group"
            >
              <Mic className="w-5 h-5 text-cyan-400 shrink-0 animate-pulse" />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-xs flex items-center justify-between">
                  <span>Live Voice Chat</span>
                  <span className="px-1.5 py-0.5 text-[9px] font-extrabold uppercase rounded bg-gradient-to-r from-cyan-500 to-blue-500 text-black shadow-sm">PRO</span>
                </div>
                <div className="text-[10px] text-cyan-400/70 truncate flex items-center gap-1">
                  <span>Gemini 3.1 Live</span>
                  <span className="text-[9px] text-cyan-300/80 italic font-medium">(Coming Soon)</span>
                </div>
              </div>
            </button>
          </div>
        </section>

        {/* Your Content Section */}
        <section>
          <p className="px-4 text-[10px] font-bold text-[#bac9cd]/40 uppercase tracking-[0.2em] mb-4">
            {t('yourContent')}
          </p>
          <nav className="flex flex-col gap-1">
            {contentItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentTab(item.id)}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl transition-all group cursor-pointer ${
                    isActive
                      ? 'bg-[#2a2a2c]/40 text-[#00ddfa] font-semibold'
                      : 'text-[#bac9cd] hover:text-[#00ddfa]'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <Icon className="w-6 h-6 shrink-0" />
                    <span className="font-medium text-[15px] truncate">{item.label}</span>
                  </div>
                  {item.count && item.count > 0 ? (
                    <span className="px-2 py-0.5 text-[10px] font-bold bg-[#00ddfa]/20 text-[#00ddfa] rounded-full border border-[#00ddfa]/30 shrink-0">
                      {item.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </section>
      </div>

      {/* Artist Studio Card */}
      {(role === 'artist' || role === 'admin') && (
        <div className="mt-auto m-4 p-5 rounded-2xl bg-[#1c1b1d] border border-white/10 relative overflow-hidden group transition-transform">
          <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-[#00ddfa]/10 blur-3xl rounded-full" />
          <div className="flex items-center gap-2 mb-3 text-yellow-500">
            <Radio className="w-4 h-4" />
            <span className="text-[10px] font-bold uppercase tracking-wider">{t('artistStudio')}</span>
          </div>
          <p className="text-[12px] text-[#bac9cd] leading-relaxed mb-4 opacity-70">
            Share your tracks with low-data 32k/64k adaptive HLS stream & sync LRC lyrics.
          </p>
          <button
            onClick={() => setCurrentTab('artist-studio')}
            className="w-full py-2 bg-[#00ddfa] hover:bg-[#00daf6] text-black text-xs font-bold rounded-xl transition-colors cursor-pointer"
          >
            {t('enterStudio')}
          </button>
        </div>
      )}
    </aside>
  );
};
