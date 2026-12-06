import { tr } from '../utils/tr';
import React, { useState } from 'react';
import { Search, Globe, ChevronDown, Wand2, Mic, LogOut, LogIn } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth, preloadGoogleSignIn } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { NotificationBell } from './NotificationBell';

interface NavbarProps {
  onSearchFocus?: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  openQualityModal: () => void;
  /** Left out for people without Pro: the AI buttons are hidden. */
  openMusicModal?: () => void;
  openVoiceModal?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onSearchFocus,
  searchQuery,
  setSearchQuery,
  openQualityModal,
  openMusicModal,
  openVoiceModal,
}) => {
  const { language, setLanguage, t } = useLanguage();
  const { user, loginWithGoogle, logout, role, setRole, canPreviewRole, isFirebaseConnected } = useAuth();
  const { network, dataSaver, bitrate, effectiveQuality } = usePlayer();

  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const [showLangDropdown, setShowLangDropdown] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const handleGoogleAuth = async () => {
    try {
      setIsSigningIn(true);
      await loginWithGoogle();
    } catch (err) {
      console.error('Google Sign In error:', err);
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <header className="fixed top-0 right-0 left-0 md:left-72 h-20 flex justify-between items-center gap-3 px-4 md:px-8 z-40 bg-[#131315]/85 backdrop-blur-3xl border-b border-white/5 select-none">
      {/* Search Input Container */}
      <div className="flex items-center gap-4 flex-1 max-w-sm">
        <div className="relative w-full group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#bac9cd]/60 w-4 h-4" />
          <input
            type="text"
            value={searchQuery}
            maxLength={100}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={onSearchFocus}
            placeholder={t('searchPlaceholder')}
            className="w-full bg-[#1c1b1d] border border-white/10 rounded-full pl-11 pr-4 py-2 text-xs md:text-sm text-[#e5e1e4] focus:ring-1 focus:ring-[#00ddfa]/50 focus:bg-[#201f22] transition-all placeholder:text-[#bac9cd]/40 outline-none"
          />
        </div>
      </div>

      {/* Header Controls & Quick AI Buttons */}
      <div className="flex items-center gap-2.5 md:gap-3">
        {/* Lyria 3 Music Generator Button */}
        {openMusicModal && (
        <button
          onClick={openMusicModal}
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-amber-500/20 to-amber-600/20 text-amber-300 hover:from-amber-500/30 hover:to-amber-600/30 text-xs font-semibold border border-amber-500/40 transition-all cursor-pointer shadow-sm shadow-amber-500/10"
        >
          <Wand2 className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden lg:inline">Lyria 3 Studio</span>
          <span className="px-1.5 py-0.2 text-[9px] font-extrabold uppercase rounded bg-amber-500 text-black">PRO</span>
        </button>
        )}

        {/* Zema Live Voice Assistant Button */}
        {openVoiceModal && (
        <button
          onClick={openVoiceModal}
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-cyan-500/20 to-blue-600/20 text-cyan-300 hover:from-cyan-500/30 hover:to-blue-600/30 text-xs font-semibold border border-cyan-500/40 transition-all cursor-pointer shadow-sm shadow-cyan-500/10"
        >
          <Mic className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
          <span className="hidden lg:inline">Live Voice</span>
          <span className="px-1.5 py-0.2 text-[9px] font-extrabold uppercase rounded bg-cyan-400 text-black">PRO</span>
        </button>
        )}

        {/* Network Status Badge */}
        <span
          role="status"
          className={`hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold border transition-all ${
            network === 'good'
              ? 'bg-green-500/10 text-green-500 border-green-500/20'
              : network === 'slow'
              ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
              : 'bg-red-500/10 text-red-400 border-red-500/20'
          }`}
          title={
            network === 'offline'
              ? 'No internet: only downloaded songs play'
              : network === 'slow'
                ? 'Slow connection: streaming at a lower quality to keep music playing'
                : 'Good connection'
          }
        >
          <div
            className={`w-1.5 h-1.5 rounded-full ${
              network === 'good'
                ? 'bg-green-500 animate-pulse'
                : network === 'slow'
                ? 'bg-yellow-500 animate-pulse'
                : 'bg-red-400'
            }`}
          />
          <span>
            {network === 'good'
              ? t('networkGood')
              : network === 'slow'
              ? t('networkSlow')
              : t('networkOffline')}
          </span>
        </span>

        {/* Data Saver Mode Active */}
        <button
          onClick={openQualityModal}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-orange-500/10 text-orange-400 text-[10px] font-bold border border-orange-500/20 uppercase tracking-wider transition-all cursor-pointer hover:bg-orange-500/20"
          title="Data Saver Stream Settings"
        >
          <div className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
          <span>{dataSaver ? t('dataSaverActive') : `${t('stream')}: ${bitrate === 'auto' ? `auto · ${effectiveQuality}` : effectiveQuality}`}</span>
        </button>

        <div className="h-6 w-px bg-white/10 mx-1 hidden sm:block" />

        {/* Language Switcher */}
        <div className="relative">
          <button
            onClick={() => setShowLangDropdown(!showLangDropdown)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-[#201f22] transition-colors text-[#bac9cd] text-xs cursor-pointer border border-white/10"
          >
            <Globe className="w-3.5 h-3.5 text-[#00ddfa]" />
            <span className="font-bold uppercase text-[#00ddfa]">{language}</span>
            <ChevronDown className="w-3 h-3" />
          </button>

          {showLangDropdown && (
            <div className="absolute right-0 mt-2 w-44 bg-[#1c1b1d] border border-white/10 rounded-xl shadow-2xl py-2 z-50">
              <button
                onClick={() => { setLanguage('am'); setShowLangDropdown(false); }}
                className={`w-full text-left px-4 py-2 text-xs cursor-pointer ${
                  language === 'am' ? 'text-[#00ddfa] font-bold bg-white/5' : 'text-[#bac9cd] hover:bg-white/5'
                }`}
              >
                አማርኛ (Amharic)
              </button>
              <button
                onClick={() => { setLanguage('en'); setShowLangDropdown(false); }}
                className={`w-full text-left px-4 py-2 text-xs cursor-pointer ${
                  language === 'en' ? 'text-[#00ddfa] font-bold bg-white/5' : 'text-[#bac9cd] hover:bg-white/5'
                }`}
              >
                English (EN)
              </button>
              <button
                onClick={() => { setLanguage('om'); setShowLangDropdown(false); }}
                className={`w-full text-left px-4 py-2 text-xs cursor-pointer ${
                  language === 'om' ? 'text-[#00ddfa] font-bold bg-white/5' : 'text-[#bac9cd] hover:bg-white/5'
                }`}
              >
                Afaan Oromoo (OM)
              </button>
              <button
                onClick={() => { setLanguage('ti'); setShowLangDropdown(false); }}
                className={`w-full text-left px-4 py-2 text-xs cursor-pointer ${
                  language === 'ti' ? 'text-[#00ddfa] font-bold bg-white/5' : 'text-[#bac9cd] hover:bg-white/5'
                }`}
              >
                ትግርኛ (Tigrinya)
              </button>
            </div>
          )}
        </div>

        <NotificationBell />

        {/* User Auth Profile & Google Firebase Auth */}
        <div className="relative">
          {user ? (
            <div
              onClick={() => setShowRoleDropdown(!showRoleDropdown)}
              className="flex items-center gap-2.5 ml-1 group cursor-pointer"
            >
              <div className="text-right hidden md:block">
                <p className="text-xs font-bold text-[#e5e1e4] leading-none truncate max-w-[120px]">
                  {user.name}
                </p>
                <p className="text-[9px] text-[#00ddfa] font-medium uppercase tracking-wider capitalize mt-0.5">
                  {isFirebaseConnected ? 'Firebase Auth' : t(role)}
                </p>
              </div>
              <div className="w-9 h-9 rounded-full border-2 border-amber-500/40 bg-[#2a2a2c] flex items-center justify-center text-[#e5e1e4] font-bold text-xs overflow-hidden group-hover:ring-2 ring-[#00ddfa] transition-all">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  <span>{user.name.charAt(0).toUpperCase()}</span>
                )}
              </div>
            </div>
          ) : (
            <button
              onPointerEnter={() => preloadGoogleSignIn()}
              onFocus={() => preloadGoogleSignIn()}
              onClick={handleGoogleAuth}
              disabled={isSigningIn}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white hover:bg-zinc-100 text-zinc-900 text-xs font-bold transition shadow-sm cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>{isSigningIn ? 'Connecting...' : 'Google Sign In'}</span>
            </button>
          )}

          {showRoleDropdown && user && (
            <div className="absolute right-0 mt-2 w-52 bg-[#1c1b1d] border border-white/10 rounded-xl shadow-2xl py-2 z-50 text-xs">
              <div className="px-4 py-1.5 border-b border-white/5 mb-1">
                <p className="font-bold text-white truncate">{user.name}</p>
                <p className="text-[10px] text-zinc-400 truncate">{user.email}</p>
              </div>

              <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-white/30">
                {t('selectRole')}
              </div>
              <button
                onClick={() => { setRole('listener'); setShowRoleDropdown(false); }}
                className={`w-full text-left px-4 py-2 cursor-pointer ${
                  role === 'listener' ? 'text-[#00ddfa] font-bold bg-white/5' : 'text-[#bac9cd] hover:bg-white/5'
                }`}
              >
                {t('listener')}
              </button>
              {canPreviewRole('artist') && (<button
                onClick={() => { setRole('artist'); setShowRoleDropdown(false); }}
                className={`w-full text-left px-4 py-2 cursor-pointer ${
                  role === 'artist' ? 'text-[#00ddfa] font-bold bg-white/5' : 'text-[#bac9cd] hover:bg-white/5'
                }`}
              >
                {t('artistStudio')}
              </button>)}
              {canPreviewRole('admin') && (<button
                onClick={() => { setRole('admin'); setShowRoleDropdown(false); }}
                className={`w-full text-left px-4 py-2 cursor-pointer ${
                  role === 'admin' ? 'text-[#00ddfa] font-bold bg-white/5' : 'text-[#bac9cd] hover:bg-white/5'
                }`}
              >
                {t('adminPanel')}
              </button>)}

              <div className="border-t border-white/10 my-1" />
              <button
                onClick={() => { logout(); setShowRoleDropdown(false); }}
                className="w-full text-left px-4 py-2 text-red-400 hover:bg-red-500/10 cursor-pointer flex items-center gap-2"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{tr('Sign Out')}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
