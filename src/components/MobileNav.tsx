// Phone menu: a bar at the bottom with the main screens, and a "More" sheet with everything else.
import React, { useState } from 'react';
import { Home, Search, Library, Menu, Music, Download, Settings, LifeBuoy, Mic2, ShieldCheck, Gauge, Wand2, Mic, LogOut, LogIn, X, Podcast, Newspaper } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { tr } from '../utils/tr';

export const MobileNav: React.FC<{ currentTab: string; setCurrentTab: (t: string) => void; openQuality: () => void; openMusic?: () => void; openVoice?: () => void }> = ({ currentTab, setCurrentTab, openQuality, openMusic, openVoice }) => {
  const { t } = useLanguage();
  const { user, canPreviewRole, logout } = useAuth();
  const [more, setMore] = useState(false);
  const signedIn = Boolean(user && user.role !== 'guest');

  const main = [
    { id: 'home', label: t('home'), icon: Home },
    { id: 'search', label: t('search'), icon: Search },
    { id: 'library', label: t('library'), icon: Library },
  ];
  const rest = [
    { id: 'podcasts', label: tr('Podcasts'), icon: Podcast },
    { id: 'news', label: tr('News'), icon: Newspaper },
    { id: 'playlists', label: t('playlists'), icon: Music },
    { id: 'offline', label: t('offlineDownloads'), icon: Download },
    { id: 'settings', label: t('settings'), icon: Settings },
    { id: 'support', label: tr('Help & support'), icon: LifeBuoy },
    ...(signedIn && canPreviewRole('artist') ? [{ id: 'artist-studio', label: t('artistStudio'), icon: Mic2 }] : []),
    ...(signedIn && canPreviewRole('admin') ? [{ id: 'admin-panel', label: t('adminPanel'), icon: ShieldCheck }] : []),
  ];
  const go = (id: string) => {
    setMore(false);
    setCurrentTab(id);
  };
  const row = 'w-full flex items-center gap-4 px-4 py-3.5 rounded-xl text-left text-[15px] cursor-pointer';

  return (
    <div className="md:hidden">
      {more && (
        <div className="fixed inset-0 z-[60] bg-black/60" onClick={() => setMore(false)}>
          <div role="dialog" aria-label={tr('More')} onClick={(e) => e.stopPropagation()} className="absolute bottom-0 inset-x-0 bg-[#1c1b1d] rounded-t-3xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] max-h-[85dvh] overflow-y-auto">
            <div className="flex items-center justify-between px-4 pb-2">
              <p className="font-bold text-white truncate">{signedIn ? user!.name : tr('Guest')}</p>
              <button type="button" onClick={() => setMore(false)} aria-label={tr('Close')} className="p-2 text-[#bac9cd] cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            {rest.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" onClick={() => go(id)} className={`${row} ${currentTab === id ? 'text-[#00ddfa] bg-white/5 font-semibold' : 'text-[#e5e1e4]'}`}>
                <Icon className="w-5 h-5" /> {label}
              </button>
            ))}
            <button type="button" onClick={() => (setMore(false), openQuality())} className={`${row} text-[#e5e1e4]`}>
              <Gauge className="w-5 h-5" /> {tr('Sound quality & data')}
            </button>
            {openMusic && (
              <button type="button" onClick={() => (setMore(false), openMusic())} className={`${row} text-[#e5e1e4]`}>
                <Wand2 className="w-5 h-5 text-amber-400" /> {tr('AI music studio (coming soon)')}
              </button>
            )}
            {openVoice && (
              <button type="button" onClick={() => (setMore(false), openVoice())} className={`${row} text-[#e5e1e4]`}>
                <Mic className="w-5 h-5 text-cyan-400" /> {tr('Live Voice (coming soon)')}
              </button>
            )}
            {signedIn ? (
              <button type="button" onClick={() => (setMore(false), logout())} className={`${row} text-red-300`}>
                <LogOut className="w-5 h-5" /> {tr('Sign out')}
              </button>
            ) : (
              <button type="button" onClick={() => go('signup')} className={`${row} text-[#00ddfa]`}>
                <LogIn className="w-5 h-5" /> {tr('Sign in or create an account')}
              </button>
            )}
          </div>
        </div>
      )}
      <nav aria-label={t('menu')} className="fixed bottom-0 inset-x-0 z-50 bg-[#0b0b0b] border-t border-white/10 grid grid-cols-4 pb-[env(safe-area-inset-bottom)]">
        {main.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" onClick={() => go(id)} aria-current={currentTab === id ? 'page' : undefined} className={`h-16 flex flex-col items-center justify-center gap-1 text-[11px] cursor-pointer ${currentTab === id ? 'text-[#00ddfa]' : 'text-[#bac9cd]'}`}>
            <Icon className="w-5 h-5" /> <span className="truncate max-w-full px-1">{label}</span>
          </button>
        ))}
        <button type="button" onClick={() => setMore(true)} aria-expanded={more} className={`h-16 flex flex-col items-center justify-center gap-1 text-[11px] cursor-pointer ${rest.some((r) => r.id === currentTab) ? 'text-[#00ddfa]' : 'text-[#bac9cd]'}`}>
          <Menu className="w-5 h-5" /> {tr('More')}
        </button>
      </nav>
    </div>
  );
};
