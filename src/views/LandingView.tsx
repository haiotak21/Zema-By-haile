import { tr } from '../utils/tr';
import { ProCheckoutModal } from '../components/ProCheckout';
import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  PlayCircle,
  Download,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Globe,
  Radio,
  Play,
  Pause,
  Quote,
  ChevronLeft,
  ChevronRight,
  Mic2,
  Zap,
  CheckCircle2,
  Sparkles,
  Flame,
  Search,
  Filter,
  TrendingUp,
  Heart,
  Plus,
  Wand2,
  Check,
  Shield,
  Headphones,
  CreditCard,
  HelpCircle,
  Crown,
  Star,
  Award,
  Lock,
  Volume2,
  Layers,
  Database,
  Smartphone,
  Share2,
  MoreVertical,
  ListPlus,
  Wifi,
  WifiOff,
  User,
  Mail,
  Eye,
  EyeOff,
  X,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { useAuth } from '../context/AuthContext';
import type { Song, Artist } from '../types';
import { api } from '../lib/api';
import { artistPath } from '../lib/useUrlTab';

interface LandingViewProps {
  onNavigate?: (tab: string) => void;
  onLoginSuccess?: () => void;
  onStartArtistOnboarding?: () => void;
}

export const LandingView: React.FC<LandingViewProps> = ({
  onNavigate,
  onLoginSuccess,
  onStartArtistOnboarding,
}) => {
  const { playSong, currentSong, isPlaying, togglePlayPause } = usePlayer();
  const { user, login, register, loginWithGoogle, continueAsGuest } = useAuth();
  const carouselRef = useRef<HTMLDivElement>(null);

  // Auth Modal State for Sign In / Sign Up
  const [showAuthModal, setShowAuthModal] = useState<'login' | 'signup' | null>(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);
  const [authError, setAuthError] = useState('');
  // Second step of sign-in (staff with two-step login): which way they were signing in, and the code.
  const [twoStep, setTwoStep] = useState<'password' | 'google' | null>(null);
  const [code, setCode] = useState('');

  const handleEnterApp = () => {
    if (onLoginSuccess) {
      onLoginSuccess();
    } else if (onNavigate) {
      onNavigate('home');
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setIsSubmittingAuth(true);
      setAuthError('');
      const signedIn = await loginWithGoogle(twoStep === 'google' ? code : undefined);
      setTwoStep(null);
      setCode('');
      setShowAuthModal(null);
      if (signedIn.role === 'admin' || signedIn.role === 'superadmin') onNavigate?.('admin-panel');
      else handleEnterApp();
    } catch (err: any) {
      if (err?.code === 'TWO_STEP_REQUIRED') setTwoStep('google');
      setAuthError(err?.message || 'Google Sign In failed');
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (twoStep === 'google') return handleGoogleSignIn();
    try {
      setIsSubmittingAuth(true);
      setAuthError('');
      if (showAuthModal === 'login') {
        if (!authEmail.trim()) {
          setAuthError(tr('Please enter your email or phone number'));
          return;
        }
        if (!authPassword) {
          setAuthError(tr('Please enter your password'));
          return;
        }
        const signedIn = await login(authEmail.trim(), authPassword, twoStep ? code : undefined);
        setTwoStep(null);
        setCode('');
        // Route staff by the role the server returned — never by email address.
        if (signedIn.role === 'admin' || signedIn.role === 'superadmin') {
          setShowAuthModal(null);
          if (onNavigate) {
            onNavigate('admin-panel');
          }
          return;
        }
      } else {
        if (!authName.trim() || (!authEmail.trim() && !authPhone.trim())) {
          setAuthError(tr('Please enter your name and email or phone'));
          return;
        }
        if (authPassword.length < 8) {
          setAuthError(tr('Password must be at least 8 characters'));
          return;
        }
        await register(authName.trim(), authEmail.trim(), authPhone.trim(), authPassword);
      }
      setShowAuthModal(null);
      handleEnterApp();
    } catch (err: any) {
      if (err?.code === 'TWO_STEP_REQUIRED') setTwoStep('password');
      // Stay on the form and show the reason (wrong password, email taken, ...).
      setAuthError(err?.message || 'Authentication error');
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  // Guests browse and listen without an account; anything that saves data asks them to sign up.
  const handleGuestSignIn = () => {
    continueAsGuest();
    setShowAuthModal(null);
    handleEnterApp();
  };

  // Landing tab state: 'discover' | 'trending' | 'library' | 'premium'
  const [activeTab, setActiveTab] = useState<'discover' | 'trending' | 'library' | 'premium'>('discover');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<'pro_monthly' | 'pro_yearly'>('pro_monthly');
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  // Real catalog and prices from the public API: nothing on this page is invented.
  const [songs, setSongs] = useState<Song[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [plans, setPlans] = useState<{ id: string; amount: number; currency: string }[]>([]);
  useEffect(() => {
    api.get<Song[]>('/api/songs?limit=100').then((s) => setSongs(Array.isArray(s) ? s : [])).catch(() => {});
    api.get<Artist[]>('/api/artists').then((a) => setArtists(Array.isArray(a) ? a : [])).catch(() => {});
    api
      .get<{ plans: { id: string; amount: number; currency: string }[] }>('/api/payments/plans')
      .then((r) => setPlans(r.plans || []))
      .catch(() => {});
  }, []);
  const topSongs = useMemo(() => [...songs].sort((a, b) => (b.playCount || 0) - (a.playCount || 0)), [songs]);
  const topArtists = useMemo(() => [...artists].sort((a, b) => (b.totalPlays || 0) - (a.totalPlays || 0)).slice(0, 6), [artists]);
  const monthly = plans.find((p) => p.id === 'pro_monthly');
  const yearly = plans.find((p) => p.id === 'pro_yearly');
  const yearlySaving = monthly && yearly ? Math.round((1 - yearly.amount / (monthly.amount * 12)) * 100) : 0;
  const price = (p?: { amount: number; currency: string }) => (p ? `${p.amount.toLocaleString()} ${p.currency}` : '…');
  const fmtDur = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  const openCheckout = (plan: 'pro_monthly' | 'pro_yearly') => {
    if (!user || user.role === 'guest') return setShowAuthModal('signup');
    setCheckoutPlan(plan);
    setShowPaymentModal(true);
  };

  const handleScroll = (direction: 'left' | 'right') => {
    if (carouselRef.current) {
      const scrollAmount = direction === 'left' ? -300 : 300;
      carouselRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const navToApp = (tab: string) => {
    if (onNavigate) {
      onNavigate(tab);
    }
  };

  // Keep these answers true: they describe what the app does today.
  // (Artist share = ARTIST_REVENUE_SHARE_PERCENT on the server; update the text if that changes.)
  const faqs = [
    {
      q: tr('How much data does Zema use?'),
      a: tr('You choose. 32 kbps uses about 14 MB per hour, 64 kbps about 28 MB and 128 kbps about 56 MB. On Auto, Zema picks the quality from your connection and steps down instead of stopping when the network is slow. Data Saver keeps everything at 32 kbps.'),
    },
    {
      q: tr('Is Zema free?'),
      a: tr('Yes. Listening, downloads for offline, playlists and likes are free, with no ads. Zema Pro is optional.'),
    },
    {
      q: tr('How do I pay for Pro?'),
      a: tr('Through Chapa, with Telebirr, CBE Birr, M-Pesa or a bank card. Pro does not renew automatically: you pay again when you want more time.'),
    },
    {
      q: tr('How are artists paid?'),
      a: tr('Each month 70% of Zema Pro revenue goes to artists, split by how many times their songs were played that month. Artists are paid to their bank account or telebirr.'),
    },
    {
      q: tr('Do I need to install an app?'),
      a: tr('No. Zema works in your browser. On Android or iPhone you can add it to your home screen so it opens like an app.'),
    },
  ];

  return (
    <div className="bg-[#131315] text-[#e5e1e4] min-h-screen font-sans overflow-x-hidden">
      {/* ========================================== */}
      {/* LANDING PAGE HEADER NAVIGATION             */}
      {/* ========================================== */}
      <header className="sticky top-0 w-full z-40 bg-[#131315]/90 backdrop-blur-xl border-b border-[#3b494c]/40">
        <nav className="flex justify-between items-center h-16 px-6 max-w-7xl mx-auto">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('discover')}>
            <img
              alt="Zema Logo"
              className="h-8 w-auto"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuCm4CL6AwY3ygMAX0EYUl3gNzlzCkMbr7JXP-tYYpoZVcpyl0rUmFWJGgA0ZhntL9K1ZfvSr2eWbVNLJS5VdWB5ubno6KHM1AkuGl92dN9CsesHcQYqkXzzcI63WkbHZdKCtnVdoL4wL7BIX5SpJK5cSCMzBOR3e9oD22BsLF0xAU1qu_M2wi0JlAYpyyV9rK2z_JnF6fHVfF1fz6qC08lVRue2dR_a66jiPhzbCq0XLq2d0N1_IxJWqPd4QwMxxGfWRiuhU6uh5vk"
            />
            <span className="font-extrabold text-xl text-[#00ddfa] tracking-tight">Zema</span>
          </div>

          <div className="hidden md:flex items-center gap-8">
            <button
              onClick={() => setActiveTab('discover')}
              className={`font-semibold text-sm transition-colors cursor-pointer ${activeTab === 'discover'
                  ? 'text-[#00daf6] border-b-2 border-[#00daf6] pb-1'
                  : 'text-[#bac9cd] hover:text-[#00daf6]'
                }`}
            >
              {tr('Discover')}
            </button>
            <button
              onClick={() => setActiveTab('trending')}
              className={`font-semibold text-sm transition-colors cursor-pointer ${activeTab === 'trending'
                  ? 'text-[#00daf6] border-b-2 border-[#00daf6] pb-1'
                  : 'text-[#bac9cd] hover:text-[#00daf6]'
                }`}
            >
              {tr('Trending')}
            </button>
            <button
              onClick={() => setActiveTab('library')}
              className={`font-semibold text-sm transition-colors cursor-pointer ${activeTab === 'library'
                  ? 'text-[#00daf6] border-b-2 border-[#00daf6] pb-1'
                  : 'text-[#bac9cd] hover:text-[#00daf6]'
                }`}
            >
              {tr('Library')}
            </button>
            <button
              onClick={() => setActiveTab('premium')}
              className={`font-semibold text-sm transition-colors cursor-pointer ${activeTab === 'premium'
                  ? 'text-[#00daf6] border-b-2 border-[#00daf6] pb-1'
                  : 'text-[#bac9cd] hover:text-[#00daf6]'
                }`}
            >
              {tr('Premium')}
            </button>
          </div>

          <div className="flex items-center gap-1 md:gap-3">
            {user ? (
              <button
                onClick={handleEnterApp}
                className="bg-[#00ddfa] text-[#001f25] px-6 py-2 rounded-full font-bold text-sm hover:scale-105 transition-all shadow-[0_0_20px_rgba(0,218,246,0.2)] cursor-pointer flex items-center gap-2"
              >
                <span>{tr('Enter Player')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button
                  onClick={() => setShowAuthModal('login')}
                  className="px-2 md:px-4 py-2 text-sm md:text-base whitespace-nowrap text-[#aef0ff] font-bold active:opacity-80 transition-all cursor-pointer hover:text-[#00daf6]"
                >
                  {tr('Sign In')}
                </button>
                <button
                  onClick={() => setShowAuthModal('signup')}
                  className="bg-[#00ddfa] text-[#001f25] px-6 py-2 rounded-full font-bold text-sm active:scale-95 transition-all shadow-lg shadow-[#00ddfa]/20 hover:brightness-110 cursor-pointer"
                >
                  {tr('Sign Up')}
                </button>
              </>
            )}
          </div>
        </nav>
        {/* Phones: the same tabs as a row under the header */}
        <div className="md:hidden grid grid-cols-4 border-t border-white/5">
          {(['discover', 'trending', 'library', 'premium'] as const).map((id) => (
            <button key={id} type="button" onClick={() => setActiveTab(id)} aria-current={activeTab === id ? 'page' : undefined} className={`h-11 text-sm font-semibold cursor-pointer ${activeTab === id ? 'text-[#00daf6] border-b-2 border-[#00daf6]' : 'text-[#bac9cd]'}`}>
              {{ discover: tr('Discover'), trending: tr('Trending'), library: tr('Library'), premium: tr('Premium') }[id]}
            </button>
          ))}
        </div>
      </header>

      {/* ========================================== */}
      {/* DYNAMIC CONTENT AREA BASED ON ACTIVE TAB   */}
      {/* ========================================== */}
      <main className="pt-0 min-h-screen">
        {/* ---------------------------------------------------- */}
        {/* TAB 1: DISCOVER (ORIGINAL LANDING CONTENT)            */}
        {/* ---------------------------------------------------- */}
        {activeTab === 'discover' && (
          <div>
            {/* Hero Section */}
            <section className="relative h-[85vh] min-h-[550px] flex items-center justify-center overflow-hidden">
              <div className="absolute inset-0 z-0">
                <div className="absolute inset-0 bg-black/60 z-10" />
                <div
                  className="w-full h-full bg-cover bg-center transition-transform duration-[20s] hover:scale-105"
                  style={{
                    backgroundImage:
                      'url("https://lh3.googleusercontent.com/aida-public/AB6AXuASgG63CtzcKYm17_gavFAm53wicTX8T5CqdCmnt-R6faLVkfI06i1Te9L8gwIgAr8RsxxL3fHl5VHQN1mDt-eRu46yqSC2AS26opCgD9nLWfEt_tXjgEAYYC8dSwx8hlUyZBwc5JC-uT4BzZnAHWHFsz4b5iWlMNHHwZTlp87-bmv6rEUGwVuahTr7IK-1qoEgQb_jz8N0AecJq6kg_btVSBO-18nXKSMK9h_CF_hdhhcw6-AmZxv8Vu4xIv6RQBADmQFZcIowcvE")',
                  }}
                />
              </div>

              <div className="relative z-20 text-center px-6 max-w-4xl mx-auto">
                <h1 className="text-4xl md:text-6xl font-extrabold text-white mb-6 leading-tight tracking-tight">
                  {tr('Experience the')} <span className="text-[#00ddfa]">{tr('Soul of Ethiopia.')}</span>
                </h1>
                <p className="text-base md:text-lg text-[#bac9cd] mb-10 max-w-2xl mx-auto opacity-90 leading-relaxed">
                  {tr('Music streaming made for Ethiopia: clear sound that is careful with your data. Free to listen, in English and Amharic.')}
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <button
                    onClick={() => {
                      if (user) handleEnterApp();
                      else setShowAuthModal('signup');
                    }}
                    className="w-full sm:w-auto bg-[#00ddfa] text-[#001f25] px-8 py-4 rounded-full font-bold text-lg hover:brightness-110 transition-all shadow-[0_0_25px_rgba(0,218,246,0.3)] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <PlayCircle className="w-6 h-6" />
                    <span>{tr('Start Listening Free')}</span>
                  </button>
                  <button
                    onClick={handleEnterApp}
                    className="w-full sm:w-auto border border-[#00daf6] text-[#00daf6] px-8 py-4 rounded-full font-bold text-lg hover:bg-[#00daf6]/10 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-5 h-5" />
                    <span>{tr('Open Web App')}</span>
                  </button>
                </div>
              </div>

              {/* Scroll Indicator */}
              <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 animate-bounce text-[#859397]">
                <ChevronDown className="w-8 h-8" />
              </div>
            </section>

            {/* Features Bento Grid Section */}
            <section className="py-20 px-6 max-w-7xl mx-auto">
              <div className="text-center mb-16">
                <h2 className="text-2xl md:text-3xl font-extrabold text-white mb-4">
                  {tr('Built for the Ethiopian Rhythm')}
                </h2>
                <div className="w-20 h-1 bg-[#00daf6] mx-auto rounded-full" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                <div className="md:col-span-8 bg-[#201f22]/60 backdrop-blur-xl border border-white/10 rounded-2xl p-8 flex flex-col justify-between group hover:border-[#00daf6]/30 transition-all cursor-default shadow-xl">
                  <div>
                    <div className="w-12 h-12 bg-[#00daf6]/10 rounded-xl flex items-center justify-center mb-6 text-[#00daf6]">
                      <Zap className="w-6 h-6" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-3">{tr('Low-Data Optimization')}</h3>
                    <p className="text-[#bac9cd] leading-relaxed text-sm md:text-base">
                      {tr('Choose your quality: 32 kbps uses only about 14 MB an hour. On Auto, Zema follows your connection and steps down instead of stopping when the network is slow.')}
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('premium')}
                    className="mt-8 flex items-center text-[#00daf6] font-bold gap-2 group-hover:translate-x-2 transition-transform cursor-pointer text-sm"
                  >
                    <span>{tr("What's free and what's Pro")}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="md:col-span-4 bg-[#201f22]/60 backdrop-blur-xl border border-white/10 rounded-2xl p-8 group hover:border-[#00daf6]/30 transition-all cursor-default shadow-xl">
                  <div className="w-12 h-12 bg-[#00daf6]/10 rounded-xl flex items-center justify-center mb-6 text-[#00daf6]">
                    <Download className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-3">{tr('Offline Mode')}</h3>
                  <p className="text-[#bac9cd] text-sm leading-relaxed">
                    {tr('Download songs to your phone or computer and listen without internet or data. Free for everyone.')}
                  </p>
                </div>

                <div className="md:col-span-4 bg-[#201f22]/60 backdrop-blur-xl border border-white/10 rounded-2xl p-8 group hover:border-[#00daf6]/30 transition-all cursor-default shadow-xl">
                  <div className="w-12 h-12 bg-[#00daf6]/10 rounded-xl flex items-center justify-center mb-6 text-[#00daf6]">
                    <Globe className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-3">{tr('Amharic & Local Languages')}</h3>
                  <p className="text-[#bac9cd] text-sm leading-relaxed">
                    {tr("Use Zema in English or Amharic, with the main menus also in Afaan Oromoo and Tigrinya. Search finds songs whether you type in Ge'ez or Latin letters, even with spelling mistakes.")}
                  </p>
                </div>

                <div className="md:col-span-8 bg-[#201f22]/60 backdrop-blur-xl border border-white/10 rounded-2xl p-8 flex flex-col md:flex-row items-center gap-8 group hover:border-[#00daf6]/30 transition-all cursor-default shadow-xl">
                  <div className="flex-1">
                    <div className="w-12 h-12 bg-[#00daf6]/10 rounded-xl flex items-center justify-center mb-6 text-[#00daf6]">
                      <Mic2 className="w-6 h-6" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-3">{tr('Artist Studio')}</h3>
                    <p className="text-[#bac9cd] text-sm leading-relaxed">
                      {tr('Upload your songs, add lyrics, and see your plays and earnings. Artists get 70% of Pro revenue, split by plays, paid to a bank account or telebirr.')}
                    </p>
                    <button
                      onClick={() => navToApp('artist-studio')}
                      className="mt-4 px-4 py-2 bg-[#00ddfa]/10 text-[#00ddfa] border border-[#00ddfa]/30 rounded-xl font-bold text-xs hover:bg-[#00ddfa] hover:text-black transition-all cursor-pointer"
                    >
                      {tr('Explore Studio')}
                    </button>
                  </div>
                  <div className="w-full md:w-48 aspect-square rounded-xl bg-[#353437] flex items-center justify-center overflow-hidden shrink-0 border border-white/10 shadow-lg">
                    <img
                      className="w-full h-full object-cover opacity-85 hover:scale-105 transition-transform"
                      alt="Artist Studio Dashboard Interface"
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuCLTr1SUcdtTBFIW8jeWzT2PXEmLUs3LoGsK2Kcx7q7ZcggbLJayOjX5IdUQebiOD7HfcOQBy8vVaAJLwd5Byxa-lGXs8-xGuy3_agKvu8u4BA1y--xeVDXn9_ujnCNhuEKgc_JJR-AjTl8CpPXSkUCOCtHFBT_UA9VEx3QRydMKsvG4vZXPJMHj5pFSSs2_GOkbcOwmVdnwB3Rk0ipCKdjLMav1ROnDP-SBu0OOxlEfhegbZ0FDYEK2uhwIH9Obvt2LJjQwss_jac"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Popular songs (real) */}
            {topSongs.length > 0 && (
            <section className="py-20 bg-[#0e0e10] border-y border-white/5">
              <div className="px-6 max-w-7xl mx-auto">
                <div className="flex justify-between items-end mb-10">
                  <div>
                    <h2 className="text-2xl md:text-3xl font-extrabold text-white mb-2">
                      {tr('Popular on Zema')}
                    </h2>
                    <p className="text-sm text-[#bac9cd]">{tr('The most played songs right now.')}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleScroll('left')}
                      className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-white hover:bg-white/10 transition-all cursor-pointer"
                      title={tr('Previous')}
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleScroll('right')}
                      className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-white hover:bg-white/10 transition-all cursor-pointer"
                      title={tr('Next')}
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div
                  ref={carouselRef}
                  className="flex gap-6 overflow-x-auto no-scrollbar pb-6 scroll-smooth"
                >
                  {topSongs.slice(0, 12).map((song) => (
                    <div
                      key={song.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => playSong(song, topSongs)}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), playSong(song, topSongs))}
                      className="min-w-[200px] md:min-w-[240px] group cursor-pointer bg-[#1c1b1d] p-3 rounded-2xl border border-white/5 hover:border-[#00ddfa]/30 transition-all shadow-lg"
                    >
                      <div className="aspect-square rounded-xl overflow-hidden mb-3 relative">
                        <img
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          alt=""
                          src={song.coverUrl}
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <div className="w-12 h-12 bg-[#00ddfa] rounded-full flex items-center justify-center text-[#001f25] shadow-xl transform scale-90 group-hover:scale-100 transition-transform">
                            <Play className="w-6 h-6 fill-[#001f25] ml-1" />
                          </div>
                        </div>
                      </div>
                      <h4 className="font-bold text-white text-sm group-hover:text-[#00ddfa] transition-colors truncate">
                        {song.title}
                      </h4>
                      <p className="text-[#bac9cd] text-xs truncate mt-0.5">{song.artistName}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
            )}

            {/* Final Call to Action */}
            <section className="py-16 px-6 relative overflow-hidden">
              <div className="relative z-10 text-center max-w-4xl mx-auto py-16 bg-[#201f22]/80 backdrop-blur-2xl rounded-3xl border border-[#00daf6]/20 shadow-2xl px-6">
                <h2 className="text-3xl md:text-5xl font-extrabold text-white mb-6">
                  {tr('Join the Zema Community.')}
                </h2>
                <p className="text-sm md:text-base text-[#bac9cd] mb-8 max-w-xl mx-auto leading-relaxed">
                  {tr('Start with the music that defines a nation. Free to listen, with Zema Pro for those who want to give more back to artists.')}
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <button
                    onClick={() => {
                      if (user) handleEnterApp();
                      else setShowAuthModal('signup');
                    }}
                    className="w-full sm:w-auto bg-[#00ddfa] text-[#001f25] px-10 py-4 rounded-full font-extrabold text-lg hover:scale-105 transition-all shadow-[0_0_25px_rgba(0,218,246,0.3)] cursor-pointer"
                  >
                    {tr('Get Started Now')}
                  </button>
                </div>
                <p className="mt-6 text-xs text-[#859397]">{tr('Works in the browser on Android, iPhone and computers.')}</p>
              </div>
            </section>
          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* TAB 2: TRENDING PAGE UI (EXACT USER DESIGN)          */}
        {/* ---------------------------------------------------- */}
        {activeTab === 'trending' && (
          <div className="max-w-7xl mx-auto px-6 py-10 space-y-12">
            {topSongs.length === 0 ? (
              <p className="py-24 text-center text-[#bac9cd]">{tr('No songs have been published yet. Check back soon.')}</p>
            ) : (
              <>
                {/* #1 song */}
                <section className="relative overflow-hidden rounded-2xl min-h-[340px] md:min-h-[420px] border border-white/10 shadow-2xl">
                  <div className="absolute inset-0 bg-cover bg-center scale-110 blur-sm opacity-60" style={{ backgroundImage: `url('${topSongs[0].coverUrl}')` }} />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#131315] via-[#131315]/80 to-transparent" />
                  <div className="relative z-10 h-full flex flex-col md:flex-row md:items-end gap-8 p-8 md:p-12">
                    <img src={topSongs[0].coverUrl} alt="" className="w-40 h-40 md:w-56 md:h-56 rounded-2xl object-cover shadow-2xl border border-white/10" />
                    <div className="space-y-3">
                      <span className="inline-block px-3.5 py-1 bg-[#aef0ff] text-[#001f25] font-mono text-xs font-bold rounded-full uppercase tracking-wider">
                        {tr('Most played on Zema')}
                      </span>
                      <h1 className="text-3xl md:text-5xl font-extrabold text-white leading-tight tracking-tight">{topSongs[0].title}</h1>
                      <p className="text-[#bac9cd]">
                        {topSongs[0].artistName} · {(topSongs[0].playCount || 0).toLocaleString()} {tr('plays')}
                      </p>
                      <div className="flex flex-wrap gap-3 pt-2">
                        <button
                          onClick={() => playSong(topSongs[0], topSongs)}
                          className="flex items-center gap-2 bg-[#00ddfa] text-[#001f25] px-8 py-3.5 rounded-full font-extrabold text-sm hover:scale-105 transition-all cursor-pointer"
                        >
                          <Play className="w-5 h-5 fill-current" />
                          <span>{tr('Play the chart')}</span>
                        </button>
                        {!user && (
                          <button
                            onClick={() => setShowAuthModal('signup')}
                            className="flex items-center gap-2 border border-[#859397]/60 text-white px-8 py-3.5 rounded-full font-bold text-sm hover:bg-white/10 transition-colors cursor-pointer"
                          >
                            <Plus className="w-5 h-5" />
                            <span>{tr('Sign up free')}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </section>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Chart */}
                  <section className="lg:col-span-2 space-y-4">
                    <div>
                      <h2 className="text-2xl font-bold text-[#aef0ff] tracking-tight">{tr('Top songs')}</h2>
                      <p className="text-sm text-[#bac9cd] mt-1">{tr('Ranked by plays on Zema.')}</p>
                    </div>
                    <div className="bg-[#201f22]/60 border border-[#859397]/20 rounded-xl overflow-hidden">
                      <div className="grid grid-cols-12 px-6 py-3 border-b border-[#3b494c]/30 font-mono text-xs text-[#bac9cd]">
                        <div className="col-span-1">#</div>
                        <div className="col-span-7 md:col-span-6">{tr('TRACK')}</div>
                        <div className="col-span-3 hidden md:block text-right">{tr('PLAYS')}</div>
                        <div className="col-span-4 md:col-span-2 text-right">{tr('TIME')}</div>
                      </div>
                      {topSongs.slice(0, 20).map((s, i) => {
                        const here = currentSong?.id === s.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => (here ? togglePlayPause() : playSong(s, topSongs))}
                            className="w-full text-left grid grid-cols-12 px-6 py-3 items-center hover:bg-[#353437]/30 cursor-pointer transition-colors border-b border-white/5 last:border-0 group"
                          >
                            <div className={`col-span-1 font-mono text-xs font-bold ${here ? 'text-[#00ddfa]' : 'text-[#bac9cd]'}`}>
                              {String(i + 1).padStart(2, '0')}
                            </div>
                            <div className="col-span-7 md:col-span-6 flex items-center gap-3 min-w-0">
                              <img src={s.coverUrl} alt="" className="w-10 h-10 rounded object-cover shrink-0 border border-white/10" />
                              <div className="min-w-0">
                                <p className={`text-sm font-bold truncate ${here ? 'text-[#00ddfa]' : 'text-white group-hover:text-[#00ddfa]'}`}>{s.title}</p>
                                <p className="text-xs text-[#bac9cd] truncate">{s.artistName}</p>
                              </div>
                            </div>
                            <div className="col-span-3 hidden md:block text-right font-mono text-xs text-[#bac9cd]">{(s.playCount || 0).toLocaleString()}</div>
                            <div className="col-span-4 md:col-span-2 text-right font-mono text-xs text-[#bac9cd]">
                              {here && isPlaying ? <Pause className="w-4 h-4 inline text-[#00ddfa]" /> : fmtDur(s.duration)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Artists */}
                  <section className="space-y-4">
                    <h3 className="text-xl font-bold text-white tracking-tight">{tr('Top artists')}</h3>
                    <div className="space-y-3">
                      {topArtists.map((a) => (
                        <a
                          key={a.id}
                          href={artistPath(a.id)}
                          className="bg-[#201f22]/60 border border-[#859397]/20 p-3 rounded-xl flex items-center gap-4 group hover:border-[#00ddfa]/50 transition-all"
                        >
                          <img src={a.imageUrl} alt="" className="w-14 h-14 rounded-full object-cover shrink-0 border border-white/10" />
                          <div className="min-w-0">
                            <p className="font-bold text-white truncate group-hover:text-[#00ddfa]">{a.stageName}</p>
                            <p className="text-xs text-[#bac9cd] truncate">
                              {a.genre ? `${a.genre} · ` : ''}
                              {(a.totalPlays || 0).toLocaleString()} {tr('plays')}
                            </p>
                          </div>
                        </a>
                      ))}
                    </div>
                  </section>
                </div>
              </>
            )}
          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* TAB 3: LIBRARY — what you can do with your own music  */}
        {/* ---------------------------------------------------- */}
        {activeTab === 'library' && (
          <div className="max-w-7xl mx-auto px-6 py-16 space-y-16">
            <section className="text-center max-w-3xl mx-auto">
              <span className="text-xs uppercase tracking-widest text-[#00ddfa] font-mono mb-4 block font-bold">{tr('Your library')}</span>
              <h1 className="text-4xl md:text-6xl font-extrabold mb-6 leading-tight text-white tracking-tight">
                {tr('Keep the songs')} <span className="bg-gradient-to-r from-[#aef0ff] to-[#00daf6] bg-clip-text text-transparent">{tr('you love')}</span>
              </h1>
              <p className="text-base text-[#bac9cd] mb-10 max-w-xl mx-auto leading-relaxed">
                {tr('Like songs, make playlists and download music to play without internet. All free, on any phone or computer.')}
              </p>
              <button
                onClick={() => (user ? handleEnterApp() : setShowAuthModal('signup'))}
                className="px-8 py-4 bg-[#00ddfa] text-[#001f25] font-bold rounded-xl hover:bg-[#00daf6] transition-all active:scale-95 text-sm cursor-pointer"
              >
                {user ? tr('Open my library') : tr('Create a free account')}
              </button>
            </section>

            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                { icon: Heart, title: tr('Liked songs'), text: tr('Tap ♥ in the player and the song is saved to your Liked songs, on every device you sign in to.') },
                { icon: Layers, title: tr('Your playlists'), text: tr('Make as many playlists as you like, add songs straight from the player, rename them or remove songs any time.') },
                { icon: WifiOff, title: tr('Offline downloads'), text: tr('Download songs to your phone or computer and play them with no internet and no data. Choose the download quality to save space.') },
                { icon: Wifi, title: tr('Data saving'), text: tr('Pick 32, 64, 128 or 192 kbps, or leave it on Auto and Zema follows your connection. 32 kbps is about 14 MB per hour.') },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="bg-[#201f22]/60 border border-[#a2eeff]/10 hover:border-[#00ddfa]/40 rounded-3xl p-8 transition-all">
                  <Icon className="text-[#00ddfa] w-9 h-9 mb-4" />
                  <h3 className="text-xl font-bold text-white mb-3">{title}</h3>
                  <p className="text-sm text-[#bac9cd] leading-relaxed">{text}</p>
                </div>
              ))}
            </section>
          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* TAB 4: PREMIUM — real plans and prices from the server */}
        {/* ---------------------------------------------------- */}
        {activeTab === 'premium' && (
          <div className="max-w-7xl mx-auto px-6 py-12 space-y-16">
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#00ddfa]/10 border border-[#00ddfa]/30 text-[#00ddfa] text-xs font-bold uppercase tracking-wider">
                <Crown className="w-4 h-4" />
                <span>{tr('Zema Pro')}</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight leading-tight">
                {tr('Listening is free.')} <span className="text-[#00ddfa]">{tr('Pro pays the artists.')}</span>
              </h1>
              <p className="text-sm md:text-base text-[#bac9cd] leading-relaxed">
                {tr("70% of Pro money goes to Zema's artists, shared by how often their songs are played. Pay with Telebirr, CBE Birr, M-Pesa or a card. Pro never renews by itself.")}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Free */}
              <div className="bg-[#201f22]/60 border border-white/10 rounded-3xl p-8 flex flex-col justify-between gap-8">
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-white">{tr('Free')}</h3>
                  <div className="text-3xl font-extrabold text-white">{tr('0 ETB')}</div>
                  <ul className="space-y-3 pt-4 border-t border-white/10 text-sm text-[#bac9cd]">
                    {[tr('Every song on Zema'), tr('Up to 192 kbps quality'), tr('Offline downloads'), tr('Playlists and likes'), tr('No ads')].map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  onClick={() => (user ? handleEnterApp() : setShowAuthModal('signup'))}
                  className="w-full py-3 bg-[#131315] hover:bg-white/10 text-white font-bold text-sm rounded-xl border border-white/10 cursor-pointer"
                >
                  {user ? tr('Start listening') : tr('Sign up free')}
                </button>
              </div>

              {/* Pro monthly / yearly */}
              {[
                { id: 'pro_monthly' as const, name: tr('Pro · Monthly'), p: monthly, per: tr('30 days'), featured: false },
                { id: 'pro_yearly' as const, name: tr('Pro · Yearly'), p: yearly, per: tr('365 days'), featured: true },
              ].map(({ id, name, p, per, featured }) => (
                <div
                  key={id}
                  className={`rounded-3xl p-8 flex flex-col justify-between gap-8 relative overflow-hidden ${
                    featured ? 'bg-gradient-to-b from-[#00363e] via-[#121b22] to-[#1c1b1d] border-2 border-[#00ddfa]' : 'bg-[#201f22]/60 border border-white/10'
                  }`}
                >
                  {featured && yearlySaving > 0 && (
                    <div className="absolute top-0 right-0 bg-[#00ddfa] text-[#001f25] text-[10px] uppercase font-extrabold px-4 py-1.5 rounded-bl-2xl">
                      {tr('Save {n}%', { n: yearlySaving })}
                    </div>
                  )}
                  <div className="space-y-4">
                    <h3 className="text-xl font-bold text-white">{name}</h3>
                    <div className="text-3xl font-extrabold text-white">
                      {price(p)} <span className="text-xs font-normal text-[#bac9cd]">/ {per}</span>
                    </div>
                    <ul className="space-y-3 pt-4 border-t border-white/10 text-sm text-white">
                      {[tr('Everything in Free'), tr('70% of your payment goes to artists'), tr('AI music studio (coming soon)'), tr('Live Voice (coming soon)'), tr('No automatic renewal')].map((f) => (
                        <li key={f} className="flex items-center gap-2">
                          <Check className="w-4 h-4 text-[#00ddfa] shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    onClick={() => openCheckout(id)}
                    disabled={!p}
                    className={`w-full py-3.5 font-extrabold text-sm rounded-xl cursor-pointer disabled:opacity-50 ${
                      featured ? 'bg-[#00ddfa] text-[#001f25] hover:brightness-110' : 'bg-[#131315] text-white border border-white/10 hover:bg-[#00ddfa] hover:text-[#001f25]'
                    }`}
                  >
                    {tr('Get {name}', { name })}
                  </button>
                </div>
              ))}
            </div>

            {/* FAQ */}
            <div className="max-w-3xl mx-auto space-y-6">
              <h2 className="text-2xl font-bold text-white text-center flex items-center justify-center gap-2">
                <HelpCircle className="w-5 h-5 text-[#00ddfa]" />
                <span>{tr('Frequently asked questions')}</span>
              </h2>
              <div className="space-y-3">
                {faqs.map((faq, idx) => (
                  <div key={idx} className="bg-[#201f22]/60 border border-white/10 rounded-2xl overflow-hidden">
                    <button
                      onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                      aria-expanded={activeFaq === idx}
                      className="w-full p-5 text-left text-sm font-bold text-white flex justify-between items-center cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      {activeFaq === idx ? <ChevronUp className="w-4 h-4 text-[#00ddfa]" /> : <ChevronDown className="w-4 h-4 text-[#bac9cd]" />}
                    </button>
                    {activeFaq === idx && <div className="px-5 pb-5 text-sm text-[#bac9cd] leading-relaxed border-t border-white/5 pt-3">{faq.a}</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ========================================== */}
      {/* UNTOUCHED LANDING PAGE FOOTER              */}
      {/* ========================================== */}
      <footer className="bg-[#0e0e10] border-t border-white/10 mt-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 px-8 py-12 max-w-7xl mx-auto">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 mb-2">
              <img
                alt="Zema Logo"
                className="h-6 w-auto"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDNMhAJGHTnbTWMBg_Hr7eIAjYMFlRwu0n5EZ0dqbYp8v01URIDGfCiC9h2RFXnYIgtODFcXMls9nzfx5VsbsT3wtov14CHwA5sJGD5Cr5Xaq0jijGSPetgvbKyJUyVRGhzc2ViJaqEnhPovSxa1OqR6Y69lw2Y3e-vrBsLDIOkGRA0az7lNpAeRBu6sXDy-kqJhPUmUd32M1aDw6d_FuEyvYEhz0vumBuLkRWuDgLZq4oChwK7h-vnaNRMSGIgxPLO3KkeEI_LARY"
              />
              <span className="text-xl font-bold text-[#00daf6]">Zema</span>
            </div>
            <p className="text-[#bac9cd] text-xs leading-relaxed">
              {tr('Ethiopian music streaming that pays artists fairly and is careful with your data.')}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <h4 className="font-bold text-white text-sm mb-2">{tr('Platform')}</h4>
            <button
              onClick={() => setActiveTab('discover')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              {tr('Discover')}
            </button>
            <button
              onClick={() => setActiveTab('trending')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              {tr('Trending')}
            </button>
            <button
              onClick={() => setActiveTab('library')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              {tr('Library')}
            </button>
            <button
              onClick={() => setActiveTab('premium')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              {tr('Premium Plans')}
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <h4 className="font-bold text-white text-sm mb-2">{tr('For Artists')}</h4>
            <button
              onClick={() => (onStartArtistOnboarding ? onStartArtistOnboarding() : navToApp('artist-onboarding'))}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              {tr('Become an artist')}
            </button>
            <button
              onClick={() => navToApp('artist-studio')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              {tr('Artist Studio')}
            </button>
            <button
              onClick={() => navToApp('support')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              {tr('Help & support')}
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <h4 className="font-bold text-white text-sm mb-2">{tr('Legal')}</h4>
            <button
              onClick={() => navToApp('privacy')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              {tr('Privacy Policy')}
            </button>
            <button
              onClick={() => navToApp('terms')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              {tr('Terms of Service')}
            </button>
            <button
              onClick={() => navToApp('copyright')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              {tr('Copyright')}
            </button>
          </div>
        </div>

        <div className="border-t border-white/5 py-6 px-8 text-center text-[#bac9cd] text-xs">
          <p>© 2026 Zema Music Streaming. All rights reserved.</p>
        </div>
      </footer>


      {/* Modal: Payment Upgrade (real Chapa checkout) */}
      <ProCheckoutModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        initialPlan={checkoutPlan}
      />

      {/* Modal: Login / Sign Up */}
      {showAuthModal && (
        <div
          className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto bg-[#131315]/70 backdrop-blur-md animate-in fade-in duration-300"
          onClick={(e) => e.target === e.currentTarget && setShowAuthModal(null)}
        >
          <div className="w-full max-w-sm relative my-auto">
            {/* Glass Authentication Card — fits the screen and scrolls inside if it ever has to */}
            <div className="glass-card relative rounded-2xl p-5 sm:p-6 shadow-2xl max-h-[calc(100dvh-1.5rem)] overflow-y-auto animate-in zoom-in-95 slide-in-from-bottom-8 duration-500">
              {/* Close Button (inside the card so it's always reachable) */}
              <button
                onClick={() => setShowAuthModal(null)}
                aria-label={tr('Close')}
                className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-full text-[#bac9cd] hover:text-[#00daf6] hover:bg-white/5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[22px]">close</span>
              </button>
              {/* Branding & Heading */}
              <div className="flex flex-col items-center mb-4 text-center">
                <img
                  alt="Zema Brand"
                  className="h-11 w-auto mb-3 mx-auto"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuA-2c86O9Qeobt607xCOsetHQ5C5QXBiTW9ZJwLvSYj_bNy06hUoE8qQUhIkd5yMN7Jx6WlFD2lzk-tSgZYdDARZlk1JxV4ZFgT2WlwWqP6IO_sd1bavPV1nRA5KXBH59RL0mZ0MwQD-8oKzh6fkJ-TvkmEtydvKkUT-tvjxZfx44rmJSeltH0cXqbmisGOckDMXsuBROUENH3elPYj-frvFF_WbKpmE9Upi0YJiZQ-XHQ-aJNZ9Cf16ojB013nCaxqY8JrQJ584f8"
                />
                <h1 className="text-lg font-bold text-[#e5e1e4] mb-1 text-center">
                  {showAuthModal === 'login' ? tr('Sign In to Zema') : tr('Create your Zema account')}
                </h1>
                <p className="text-sm text-[#bac9cd] text-center">
                  {showAuthModal === 'login'
                    ? tr('Enter your details to access your library')
                    : 'Experience music like never before'}
                </p>
              </div>

              {authError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-xs font-medium mb-3">
                  {authError}
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleAuthSubmit} className="w-full space-y-3">
                {/* Full Name field - only for Sign Up */}
                {showAuthModal === 'signup' && (
                  <div className="space-y-1">
                    <label className="font-label-sm text-label-sm text-[#bac9cd] uppercase tracking-wider ml-1 block">
                      {tr('FULL NAME')}
                    </label>
                    <div className="relative group primary-glow">
                      <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[#859397] group-focus-within:text-[#00DDFA] transition-colors">
                        person
                      </span>
                      <input
                        type="text"
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                        placeholder="Abebe Bikila"
                        className="w-full bg-[#353437] border-none border-b-2 border-transparent focus:border-[#00DDFA] focus:ring-0 rounded-lg pl-12 pr-4 py-2.5 text-[#e5e1e4] placeholder-[#859397]/50 transition-all text-sm outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* Email Address / Phone */}
                <div className="space-y-1">
                  <label className="font-label-sm text-label-sm text-[#bac9cd] uppercase tracking-wider ml-1 block">
                    {showAuthModal === 'signup' ? 'EMAIL ADDRESS' : 'EMAIL OR PHONE NUMBER'}
                  </label>
                  <div className="relative group primary-glow">
                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[#859397] group-focus-within:text-[#00DDFA] transition-colors">
                      mail
                    </span>
                    <input
                      type="text"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full bg-[#353437] border-none border-b-2 border-transparent focus:border-[#00DDFA] focus:ring-0 rounded-lg pl-12 pr-4 py-2.5 text-[#e5e1e4] placeholder-[#859397]/50 transition-all text-sm outline-none"
                    />
                  </div>
                </div>

                {/* Password field */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center mb-1">
                    <label className="font-label-sm text-label-sm text-[#bac9cd] uppercase tracking-wider ml-1">
                      {tr('PASSWORD')}
                    </label>
                    {showAuthModal === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowAuthModal(null);
                          onNavigate?.('forgot-password');
                        }}
                        className="font-label-sm text-label-sm text-[#00DDFA] hover:underline cursor-pointer"
                      >
                        {tr('Forgot password?')}
                      </button>
                    )}
                  </div>
                  <div className="relative group primary-glow">
                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[#859397] group-focus-within:text-[#00DDFA] transition-colors">
                      lock
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-[#353437] border-none border-b-2 border-transparent focus:border-[#00DDFA] focus:ring-0 rounded-lg pl-12 pr-12 py-2.5 text-[#e5e1e4] placeholder-[#859397]/50 transition-all text-sm outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#859397] hover:text-[#e5e1e4] transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                {showAuthModal === 'login' && twoStep && (
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    autoFocus
                    autoComplete="one-time-code"
                    aria-label={tr('6-digit code or recovery code')}
                    placeholder={tr('6-digit code or recovery code')}
                    className="w-full bg-[#353437] border border-[#00DDFA] rounded-lg px-4 py-2.5 text-[#e5e1e4] text-sm outline-none"
                  />
                )}

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full bg-[#00DDFA] text-[#001f25] py-2.5 rounded-xl font-bold text-base hover:brightness-110 active:scale-[0.98] transition-all shadow-lg shadow-[#00DDFA]/10 mt-2 cursor-pointer"
                >
                  {isSubmittingAuth
                    ? 'Processing...'
                    : showAuthModal === 'login'
                      ? tr('Sign In')
                      : tr('Create Account')}
                </button>
              </form>

              {/* Disclaimer (only for Sign Up) */}
              {showAuthModal === 'signup' && (
                <p className="font-label-sm text-label-sm text-[#bac9cd] text-center mt-3 leading-relaxed text-xs">
                  {tr('By signing up, you agree to our')}{' '}
                  <a href="/terms" target="_blank" rel="noopener" className="text-[#00DDFA] hover:underline transition-all">
                    {tr('Terms')}
                  </a>{' '}
                  {tr('and')}{' '}
                  <a href="/privacy" target="_blank" rel="noopener" className="text-[#00DDFA] hover:underline transition-all">
                    {tr('Privacy Policy')}
                  </a>
                  .
                </p>
              )}

              {/* Divider */}
              <div className="flex items-center w-full my-4">
                <div className="flex-grow h-[1px] bg-[#3b494c]/60"></div>
                <span className="px-4 font-label-sm text-label-sm text-[#bac9cd] whitespace-nowrap uppercase">
                  {showAuthModal === 'login' ? 'OR CONTINUE WITH' : 'Or sign up with'}
                </span>
                <div className="flex-grow h-[1px] bg-[#3b494c]/60"></div>
              </div>

              {/* Social buttons */}
              <div className="grid grid-cols-2 gap-3 w-full">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSubmittingAuth}
                  className="flex items-center justify-center gap-2 py-2.5 px-4 bg-[#201f22] rounded-xl border border-[#3b494c]/60 hover:bg-[#353437] transition-colors group cursor-pointer"
                >
                  <svg className="w-5 h-5 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    ></path>
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    ></path>
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                      fill="#FBBC05"
                    ></path>
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    ></path>
                  </svg>
                  <span className="font-body-md text-[#e5e1e4] text-sm font-medium">Google</span>
                </button>

                <button
                  type="button"
                  onClick={handleGuestSignIn}
                  disabled={isSubmittingAuth}
                  className="flex items-center justify-center gap-2 py-2.5 px-4 bg-[#201f22] rounded-xl border border-[#3b494c]/60 hover:bg-[#353437] transition-colors group cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[#e5e1e4] group-hover:scale-110 transition-transform text-xl">person</span>
                  <span className="font-body-md text-[#e5e1e4] text-sm font-medium">{tr('Guest')}</span>
                </button>
              </div>

              {/* Toggle mode footer */}
              <div className="mt-4 text-center">
                <p className="text-sm text-[#bac9cd]">
                  {showAuthModal === 'login' ? tr("Don't have an account?") : tr('Already have an account?')}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError('');
                      setShowAuthModal(showAuthModal === 'login' ? 'signup' : 'login');
                    }}
                    className="text-[#00DDFA] font-bold hover:underline transition-all ml-1 cursor-pointer"
                  >
                    {showAuthModal === 'login' ? tr('Sign Up') : tr('Sign In')}
                  </button>
                </p>

                {/* Register as Artist CTA */}
                <div className="mt-3 pt-3 border-t border-[#3b494c]/40">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAuthModal(null);
                      if (onStartArtistOnboarding) {
                        onStartArtistOnboarding();
                      } else if (onNavigate) {
                        onNavigate('artist-onboarding');
                      }
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#201f22] border border-[#00ddfa]/30 text-[#00ddfa] font-bold text-xs hover:bg-[#00ddfa]/10 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{tr('Are you a Creator? Register as an Artist')}</span>
                    <span className="material-symbols-outlined text-sm">arrow_forward</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
