import { tr } from './utils/tr';
import React, { useEffect, useState } from 'react';
import { api } from './lib/api';
import { artistPath, useUrlTab } from './lib/useUrlTab';
import { TermsPage, PrivacyPage, CopyrightPage } from './views/legal/LegalPages';
import { SongPage, ArtistPage, AlbumPage, PlaylistPage, CollectionPage, Shell } from './views/SharePages';
import { PodcastsPage, PodcastShowPage } from './views/content/PodcastPages';
import { NewsPage } from './views/content/NewsPages';
import { SiteAlertStrip } from './components/SiteAlertStrip';
import { LikedSongsPage } from './views/LikedSongsPage';
import { PlaylistDetailPage } from './views/PlaylistDetailPage';
import { ArtistDetailPage } from './views/ArtistDetailPage';
import { AlbumDetailPage } from './views/AlbumDetailPage';
import { SupportCenter } from './components/SupportCenter';
import { VerifyEmailPage, ForgotPasswordPage, ResetPasswordPage } from './views/auth/AccountPages';
import type { User } from './types';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PlayerProvider, usePlayer } from './context/PlayerContext';

import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { MobileNav } from './components/MobileNav';
import { useLanguage } from './context/LanguageContext';
import { FloatingPlayer } from './components/FloatingPlayer';
import { LyricsPane } from './components/LyricsPane';
import { OnboardingModal } from './components/OnboardingModal';
import { AudioQualityModal } from './components/AudioQualityModal';

import { HomeView } from './views/HomeView';
import { LandingView } from './views/LandingView';
import { SearchView } from './views/SearchView';
import { LibraryView } from './views/LibraryView';
import { OfflineView } from './views/OfflineView';
import { SettingsView } from './views/SettingsView';
import { PlaylistsView } from './views/PlaylistsView';
import { NotFoundPage } from './views/NotFoundPage';
// Loaded only when opened, so listeners don't download the Studio, admin and AI code up front.
const ArtistOnboardingView = React.lazy(() => import('./views/ArtistOnboardingView').then((m) => ({ default: m.ArtistOnboardingView })));
const AdminDashboardView = React.lazy(() => import('./views/AdminDashboardView').then((m) => ({ default: m.AdminDashboardView })));
const ArtistDashboardView = React.lazy(() => import('./views/ArtistDashboardView').then((m) => ({ default: m.ArtistDashboardView })));
const LiveVoiceModal = React.lazy(() => import('./components/LiveVoiceModal').then((m) => ({ default: m.LiveVoiceModal })));
const MusicGeneratorModal = React.lazy(() => import('./components/MusicGeneratorModal').then((m) => ({ default: m.MusicGeneratorModal })));

function NoticeBanner({
  message,
  onClose,
  tone,
  action,
}: {
  message: string;
  onClose: () => void;
  tone: 'info' | 'warning';
  action?: { label: string; onClick: () => void };
}) {
  const colors =
    tone === 'warning'
      ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
      : 'bg-[#00ddfa]/10 border-[#00ddfa]/40 text-[#c8f6ff]';
  return (
    <div
      role="status"
      className={`fixed top-4 left-1/2 -translate-x-1/2 z-[200] max-w-xl w-[calc(100%-2rem)] border rounded-xl px-4 py-3 text-sm flex items-start gap-3 shadow-2xl backdrop-blur-xl ${colors}`}
    >
      <span className="flex-1">{message}</span>
      {action && (
        <button onClick={action.onClick} className="font-bold underline underline-offset-2 hover:opacity-80 cursor-pointer whitespace-nowrap">
          {action.label}
        </button>
      )}
      <button onClick={onClose} aria-label={tr('Dismiss')} className="opacity-70 hover:opacity-100 cursor-pointer">
        ✕
      </button>
    </div>
  );
}

function MainApp() {
  useLanguage(); // re-render every screen when the language changes (tr() reads it)
  const { user, sessionExpiredNotice, clearSessionExpiredNotice, setSessionUser, canPreviewRole } = useAuth();
  const [appNotice, setAppNotice] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<{ id: string; title: string; body: string } | null>(null);

  // Back from Chapa checkout (?payment=<txRef>): ask the server to verify, then refresh Pro status.
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const txRef = params.get('payment');
    if (!txRef) return;
    params.delete('payment');
    const qs = params.toString();
    window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash);
    api
      .post<{ status: string; user?: User }>(`/api/payments/verify/${encodeURIComponent(txRef)}`)
      .then((r) => {
        if (r.user) setSessionUser(r.user);
        setAppNotice(
          r.status === 'success'
            ? 'Payment confirmed — welcome to Zema Pro! 🎉'
            : r.status === 'failed'
              ? 'Your payment could not be confirmed. If money left your account, please contact support with your payment reference.'
              : "We haven't received confirmation from Chapa yet. If you completed the payment, Pro will activate within a few minutes."
        );
      })
      .catch((e) => setAppNotice(e instanceof Error ? e.message : 'Could not verify your payment.'));
  }, []);

  // Latest staff announcement the user hasn't dismissed.
  React.useEffect(() => {
    if (!user || user.role === 'guest') return;
    api
      .get<{ id: string; title: string; body: string }[]>('/api/announcements')
      .then((list) => {
        const dismissed = JSON.parse(localStorage.getItem('zema_dismissed_announcements') || '[]') as string[];
        setAnnouncement(list.find((a) => !dismissed.includes(a.id)) || null);
      })
      .catch(() => {});
  }, [user?.id]);

  // Remind people to confirm their email only when it's blocking them: an artist application can't be
  // approved without it. Ordinary listeners don't need it to listen, so they aren't nagged.
  // (Buying Pro also needs it; the checkout window explains that itself.)
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);
  const [verifyDismissed, setVerifyDismissed] = useState(false);
  const [hasPendingApplication, setHasPendingApplication] = useState(false);
  const emailUnconfirmed = Boolean(
    user && user.role !== 'guest' && user.emailVerified === false && !user.email.endsWith('@phone.zema.et')
  );
  useEffect(() => {
    if (!emailUnconfirmed) return setHasPendingApplication(false);
    api
      .get<{ application: { status: string } | null }>('/api/artist/application')
      .then((r) => setHasPendingApplication(r.application?.status === 'pending'))
      .catch(() => setHasPendingApplication(false));
  }, [user?.id, emailUnconfirmed]);
  const needsEmailConfirmation = !verifyDismissed && emailUnconfirmed && hasPendingApplication;
  const resendVerification = async () => {
    try {
      await api.post('/api/auth/resend-verification');
      setVerifyNotice(`We sent a new confirmation link to ${user?.email}.`);
    } catch (e) {
      setVerifyNotice(e instanceof Error ? e.message : 'Could not send the email.');
    }
  };

  const dismissAnnouncement = () => {
    if (!announcement) return;
    const dismissed = JSON.parse(localStorage.getItem('zema_dismissed_announcements') || '[]') as string[];
    localStorage.setItem('zema_dismissed_announcements', JSON.stringify([...dismissed, announcement.id].slice(-100)));
    setAnnouncement(null);
  };
  const { isLyricsOpen, setIsLyricsOpen, playSong } = usePlayer();

  const [urlTab, setCurrentTab] = useUrlTab();
  const isStaff = user?.role === 'admin' || user?.role === 'superadmin';
  // /admin is only for staff and /studio only for artists (and staff). Every API behind them is also
  // checked on the server; this just keeps other people from seeing an empty shell.
  const signedIn = Boolean(user && user.role !== 'guest');
  // AI features (Lyria studio, Live Voice, lyrics translation) are shown to Pro members only.
  const hasAI = Boolean(user?.isPro) || isStaff;
  // Where a page someone may not open sends them instead, and whether the sign-in form opens.
  let currentTab = urlTab;
  let authMode: 'login' | 'signup' | null = null;
  let authNotice: string | null = null;
  let redirectTo: string | null = null;
  if (urlTab === 'signin' || urlTab === 'signup') {
    if (signedIn) (currentTab = 'home'), (redirectTo = '/home');
    else (currentTab = 'landing'), (authMode = urlTab === 'signin' ? 'login' : 'signup');
  } else if (urlTab === 'admin-panel' && !(signedIn && isStaff)) {
    if (signedIn) (currentTab = 'home'), (redirectTo = '/home');
    else (currentTab = 'landing'), (authMode = 'login'), (authNotice = tr('Sign in with your admin account.'));
  } else if (urlTab === 'artist-studio' && !(signedIn && canPreviewRole('artist'))) {
    if (signedIn) (currentTab = 'artist-onboarding'), (redirectTo = '/become-an-artist');
    else (currentTab = 'landing'), (authMode = 'login'), (authNotice = tr('Sign in to open Artist Studio. New here? Create an account, then apply as an artist.'));
  } else if (urlTab === 'support' && !signedIn) {
    currentTab = 'landing'; // the public help page (answers, and sign in to message the team)
  }
  React.useEffect(() => {
    if (redirectTo) window.history.replaceState(null, '', redirectTo);
  }, [redirectTo]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showQualityModal, setShowQualityModal] = useState<boolean>(false);
  const [showMusicModal, setShowMusicModal] = useState<boolean>(false);
  const [showVoiceModal, setShowVoiceModal] = useState<boolean>(false);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    user ? !user.onboardingCompleted : false
  );

  // Staff land in the admin panel, except on shared pages (a song, a podcast, a news post) they opened.
  const PUBLIC_PAGES = ['song', 'artist', 'album', 'playlist', 'collection', 'podcast', 'podcasts', 'news'];
  React.useEffect(() => {
    if (user) {
      if (user.role === 'admin' || user.role === 'superadmin') {
        if (currentTab !== 'admin-panel' && !PUBLIC_PAGES.includes(currentTab)) setCurrentTab('admin-panel');
      }
    }
  }, [user?.role]);

  const renderView = () => {
    switch (currentTab) {
      case 'home':
        return <HomeView onNavigateToArtist={(id) => setCurrentTab(artistPath(id))} />;
      case 'search':
        return <SearchView query={searchQuery} setQuery={setSearchQuery} />;
      case 'library':
        return <LibraryView />;
      case 'playlists':
        return <PlaylistsView />;
      case 'offline':
        return <OfflineView />;
      case 'artist-studio':
        return <ArtistDashboardView onSwitchToListener={() => setCurrentTab('home')} />;
      case 'admin-panel':
        return <AdminDashboardView />;
      case 'settings':
        return <SettingsView />;
      case 'support':
        return <SupportCenter />;
      case 'liked':
        return <LikedSongsPage />;
      case 'playlist':
        return <PlaylistDetailPage />;
      case 'artist':
        return <ArtistDetailPage onNavigate={setCurrentTab} />;
      case 'album':
        return <AlbumDetailPage onNavigate={setCurrentTab} />;
      case 'podcasts':
        return <PodcastsPage />;
      case 'podcast':
        return <PodcastShowPage onNavigate={setCurrentTab} />;
      case 'news':
        return <NewsPage />;
      default:
        return <HomeView onNavigateToArtist={(id) => setCurrentTab(artistPath(id))} />;
    }
  };

  // Pages opened from email links work whether or not anyone is signed in.
  if (currentTab === 'verify-email') {
    return <VerifyEmailPage onDone={() => setCurrentTab(user ? 'home' : 'landing')} />;
  }
  // Legal pages are public.
  // Shared song / artist links open for everyone, signed in or not.
  // Podcasts and news: in the app for signed-in people, as a public page for everyone else (and staff).
  const ContentPage = currentTab === 'podcasts' ? PodcastsPage : currentTab === 'podcast' ? PodcastShowPage : currentTab === 'news' ? NewsPage : null;
  if (ContentPage && (!signedIn || isStaff)) {
    return (
      <>
        <Shell onNavigate={setCurrentTab}>
          <SiteAlertStrip className="mb-6" />
          <ContentPage onNavigate={setCurrentTab} />
        </Shell>
        <FloatingPlayer aboveNav={Boolean(user) && !isStaff} openLyrics={() => setIsLyricsOpen(!isLyricsOpen)} />
        {user && !isStaff && <MobileNav currentTab={currentTab} setCurrentTab={setCurrentTab} openQuality={() => setCurrentTab('settings')} />}
        {isLyricsOpen && <LyricsPane onClose={() => setIsLyricsOpen(false)} />}
      </>
    );
  }
  // Playlists, artists and albums open inside the app for signed-in listeners; a public page for others.
  const inApp = signedIn && !isStaff;
  const SharePage = { song: SongPage, artist: inApp ? undefined : ArtistPage, album: inApp ? undefined : AlbumPage, playlist: inApp ? undefined : PlaylistPage, collection: CollectionPage }[currentTab];
  if (SharePage) {
    return (
      <>
        <SharePage onNavigate={setCurrentTab} />
        <FloatingPlayer aboveNav={Boolean(user)} openLyrics={() => setIsLyricsOpen(!isLyricsOpen)} />
        {user && <MobileNav currentTab={currentTab} setCurrentTab={setCurrentTab} openQuality={() => setCurrentTab('settings')} />}
        {isLyricsOpen && <LyricsPane onClose={() => setIsLyricsOpen(false)} />}
      </>
    );
  }
  if (currentTab === 'not-found') return <NotFoundPage onHome={() => setCurrentTab(user ? 'home' : 'landing')} />;
  if (currentTab === 'terms') return <TermsPage onNavigate={setCurrentTab} />;
  if (currentTab === 'privacy') return <PrivacyPage onNavigate={setCurrentTab} />;
  if (currentTab === 'copyright') return <CopyrightPage onNavigate={setCurrentTab} />;
  if (currentTab === 'forgot-password') {
    return <ForgotPasswordPage onBack={() => setCurrentTab('signin')} />;
  }
  if (currentTab === 'reset-password') {
    return (
      <ResetPasswordPage
        onDone={(u) => {
          setAppNotice('Your password was changed. You are signed in, and other devices were signed out.');
          setCurrentTab(u.role === 'admin' || u.role === 'superadmin' ? 'admin-panel' : 'home');
        }}
        onForgot={() => setCurrentTab('forgot-password')}
      />
    );
  }

  // If on artist-onboarding flow
  if (currentTab === 'artist-onboarding') {
    return (
      <ArtistOnboardingView
        onComplete={() => {
          setAppNotice(
            "Your artist application was submitted. Confirm your email (check your inbox), then you'll get Artist Studio access as soon as an admin approves it."
          );
          setCurrentTab('home');
        }}
        onCancel={() => setCurrentTab('landing')}
        onSwitchToLogin={() => setCurrentTab('signin')}
      />
    );
  }

  // Standalone full-screen layout for Artist Studio
  if (currentTab === 'artist-studio') {
    return (
      <div className="min-h-screen bg-[#131315] text-[#e5e1e4] font-sans antialiased select-none">
        <ArtistDashboardView onSwitchToListener={() => setCurrentTab('home')} />
        <FloatingPlayer openLyrics={() => setIsLyricsOpen(!isLyricsOpen)} />
        {isLyricsOpen && <LyricsPane onClose={() => setIsLyricsOpen(false)} />}
        {showVoiceModal && <LiveVoiceModal isOpen onClose={() => setShowVoiceModal(false)} />}
      </div>
    );
  }

  // Standalone full-screen layout for Admin Panel
  if (currentTab === 'admin-panel' || (user && (user.role === 'admin' || user.role === 'superadmin') && currentTab === 'landing')) {
    return (
      <div className="min-h-screen bg-[#131315] text-[#e5e1e4] font-sans antialiased select-none">
        <AdminDashboardView onSwitchToListener={() => setCurrentTab('home')} />
        <FloatingPlayer openLyrics={() => setIsLyricsOpen(!isLyricsOpen)} />
        {isLyricsOpen && <LyricsPane onClose={() => setIsLyricsOpen(false)} />}
      </div>
    );
  }

  // If user is unauthenticated or on landing page, display standalone landing view
  if (!user || currentTab === 'landing') {
    return (
      <div className="min-h-screen bg-[#131315] text-[#e5e1e4] font-sans antialiased select-none">
        <LandingView
          authMode={authMode}
          authNotice={authNotice}
          onNavigate={(tab) => {
            setCurrentTab(tab);
          }}
          onLoginSuccess={() => {
            // Signed in from a page that needed it (Studio, admin): go back there.
            if (urlTab === 'artist-studio' || urlTab === 'admin-panel') return setCurrentTab(urlTab);
            const saved = localStorage.getItem('zema_user');
            if (saved) {
              try {
                const parsed = JSON.parse(saved);
                if (parsed.role === 'admin' || parsed.role === 'superadmin') {
                  setCurrentTab('admin-panel');
                  return;
                }
              } catch {}
            }
            setCurrentTab('home');
          }}
          onStartArtistOnboarding={() => setCurrentTab('artist-onboarding')}
        />
        {sessionExpiredNotice && (
          <NoticeBanner tone="warning" message={sessionExpiredNotice} onClose={clearSessionExpiredNotice} />
        )}
        {appNotice && <NoticeBanner tone="info" message={appNotice} onClose={() => setAppNotice(null)} />}
        {/* Floating Bottom Music Player Bar if track is playing */}
        <FloatingPlayer openLyrics={() => setIsLyricsOpen(!isLyricsOpen)} />
        {isLyricsOpen && <LyricsPane onClose={() => setIsLyricsOpen(false)} />}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#131315] text-[#e5e1e4] font-sans antialiased select-none selection:bg-[#00ddfa] selection:text-black">
      {/* Sidebar Navigation */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        openMusicModal={hasAI ? () => setShowMusicModal(true) : undefined}
        openVoiceModal={hasAI ? () => setShowVoiceModal(true) : undefined}
      />

      {/* Top Navbar */}
      <Navbar
        searchQuery={searchQuery}
        setSearchQuery={(q) => {
          setSearchQuery(q);
          if (currentTab !== 'search') setCurrentTab('search');
        }}
        onSearchFocus={() => {
          if (currentTab !== 'search') setCurrentTab('search');
        }}
        openQualityModal={() => setShowQualityModal(true)}
        openMusicModal={hasAI ? () => setShowMusicModal(true) : undefined}
        openVoiceModal={hasAI ? () => setShowVoiceModal(true) : undefined}
      />

      {appNotice && <NoticeBanner tone="info" message={appNotice} onClose={() => setAppNotice(null)} />}
      {!appNotice && needsEmailConfirmation && (
        <NoticeBanner
          tone="warning"
          message={verifyNotice || `Confirm your email so we can approve your artist application. We sent a link to ${user?.email}.`}
          onClose={() => setVerifyDismissed(true)}
          action={verifyNotice ? undefined : { label: 'Resend email', onClick: resendVerification }}
        />
      )}
      {!appNotice && !needsEmailConfirmation && announcement && (
        <NoticeBanner tone="info" message={`📣 ${announcement.title} — ${announcement.body}`} onClose={dismissAnnouncement} />
      )}

      {/* Main Content Area */}
      <main className="pt-24 pb-44 md:pb-32 px-4 md:px-8 md:ml-72 min-h-screen bg-[#131315]">
        <SiteAlertStrip className="mb-6" />
        {renderView()}
      </main>

      {/* Floating Bottom Music Player Bar */}
      <FloatingPlayer aboveNav openLyrics={() => setIsLyricsOpen(!isLyricsOpen)} />
      <MobileNav currentTab={currentTab} setCurrentTab={setCurrentTab} openQuality={() => setShowQualityModal(true)} openMusic={hasAI ? () => setShowMusicModal(true) : undefined} openVoice={hasAI ? () => setShowVoiceModal(true) : undefined} />

      {/* Synchronized LRC Lyrics Side Drawer */}
      {isLyricsOpen && <LyricsPane onClose={() => setIsLyricsOpen(false)} />}

      {/* Audio Quality & Data Saver Modal */}
      <AudioQualityModal
        isOpen={showQualityModal}
        onClose={() => setShowQualityModal(false)}
      />

      {/* Lyria 3 AI Music Generator Studio Modal */}
      {hasAI && showMusicModal && (
      <MusicGeneratorModal
        isOpen={showMusicModal}
        onClose={() => setShowMusicModal(false)}
        onTrackCreated={(track) => {
          playSong(track);
        }}
      />
      )}

      {/* Zema 3.1 Live Voice Conversation Modal */}
      {hasAI && showVoiceModal && <LiveVoiceModal isOpen onClose={() => setShowVoiceModal(false)} />}

      {/* User Onboarding Preferences Modal */}
      <OnboardingModal
        isOpen={showOnboarding}
        onClose={() => setShowOnboarding(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <PlayerProvider>
          <React.Suspense fallback={<div className="min-h-screen bg-[#131315]" aria-busy="true" />}>
            <MainApp />
          </React.Suspense>
        </PlayerProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
