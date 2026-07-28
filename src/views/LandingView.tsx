import React, { useState, useRef } from 'react';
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
import { Song } from '../types';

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
  const { user, login, register, loginWithGoogle } = useAuth();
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
      await loginWithGoogle();
      setShowAuthModal(null);
      handleEnterApp();
    } catch (err: any) {
      setAuthError(err?.message || 'Google Sign In failed');
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSubmittingAuth(true);
      setAuthError('');
      if (showAuthModal === 'login') {
        if (!authEmail.trim()) {
          setAuthError('Please enter your email or phone number');
          return;
        }
        await login(authEmail.trim(), authPassword);
        const cleanEmail = authEmail.trim().toLowerCase();
        const isAdminUser = cleanEmail === 'haileatzema@gmail.com' || cleanEmail === 'haileadmin@gmail.com';
        if (isAdminUser) {
          setShowAuthModal(null);
          if (onNavigate) {
            onNavigate('admin-panel');
          }
          return;
        }
      } else {
        if (!authName.trim() || (!authEmail.trim() && !authPhone.trim())) {
          setAuthError('Please enter your name and email or phone');
          return;
        }
        await register(authName.trim(), authEmail.trim(), authPhone.trim());
      }
      setShowAuthModal(null);
      handleEnterApp();
    } catch (err: any) {
      setAuthError(err?.message || 'Authentication error');
      handleEnterApp();
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleGuestSignIn = async () => {
    try {
      setIsSubmittingAuth(true);
      await login('guest@zema.et');
      setShowAuthModal(null);
      handleEnterApp();
    } catch {
      handleEnterApp();
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  // Landing tab state: 'discover' | 'trending' | 'library' | 'premium'
  const [activeTab, setActiveTab] = useState<'discover' | 'trending' | 'library' | 'premium'>('discover');

  // Interactive states for Trending sub-page
  const [trendingSearch, setTrendingSearch] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [trendingSort, setTrendingSort] = useState('telemetry');

  // Interactive states for Library sub-page
  const [libraryFilter, setLibraryFilter] = useState('all');
  const [isOfflineSyncActive, setIsOfflineSyncActive] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPlaylistTitle, setNewPlaylistTitle] = useState('');
  const [customPlaylists, setCustomPlaylists] = useState([
    { id: 'p1', title: 'Late Night Tizita & Ethio-Jazz', count: '18 tracks', duration: '1h 12m', cover: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80' },
    { id: 'p2', title: 'Addis Electro Groove 2026', count: '24 tracks', duration: '1h 35m', cover: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&auto=format&fit=crop&q=80' },
    { id: 'p3', title: 'Highland Acoustic Melodies', count: '15 tracks', duration: '58m', cover: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=400&auto=format&fit=crop&q=80' },
  ]);

  // Interactive states for Premium sub-page
  const [selectedPlan, setSelectedPlan] = useState<'free' | 'pro' | 'family'>('pro');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  // Mock songs for Trending
  const trendingSongsList: (Song & { rank: number; trend: string; weeklyStreams: string; scale: string })[] = [
    {
      id: 'trend-1',
      rank: 1,
      title: 'Tizita Revival (Addis Remix)',
      artistName: 'Mulatu Astatke & Rophnan',
      albumTitle: 'Addis Electro Jazz Vol. 1',
      genre: 'Ethio-Jazz Electro',
      scale: 'Tizita Minor',
      duration: 215,
      weeklyStreams: '1,420,800',
      trend: '+38%',
      coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
      fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
      artistId: 'a1',
      playCount: 1420800,
      approved: true,
      releaseDate: '2026-02-10',
    },
    {
      id: 'trend-2',
      rank: 2,
      title: 'Selam (Soul of Abyssinia)',
      artistName: 'Aster Aweke ft. Teddy Afro',
      albumTitle: 'Highland Echoes',
      genre: 'Ethio-Pop',
      scale: 'Bati Major',
      duration: 240,
      weeklyStreams: '1,180,400',
      trend: '+24%',
      coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
      fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
      artistId: 'a2',
      playCount: 1180400,
      approved: true,
      releaseDate: '2026-01-20',
    },
    {
      id: 'trend-3',
      rank: 3,
      title: 'Bati Synth Wave',
      artistName: 'Gigi & DJ Kass',
      albumTitle: 'Cyber Addis 2026',
      genre: 'Experimental Ethio',
      scale: 'Bati Minor',
      duration: 198,
      weeklyStreams: '985,200',
      trend: '+19%',
      coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
      fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
      artistId: 'a3',
      playCount: 985200,
      approved: true,
      releaseDate: '2026-02-01',
    },
    {
      id: 'trend-4',
      rank: 4,
      title: 'Ambassel Acoustic Solitude',
      artistName: 'Sileshi Demisse (Gash Abera)',
      albumTitle: 'Acoustic Ethiopia',
      genre: 'Traditional Folk',
      scale: 'Ambassel',
      duration: 280,
      weeklyStreams: '850,600',
      trend: '+12%',
      coverUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=600&auto=format&fit=crop&q=80',
      fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
      artistId: 'a4',
      playCount: 850600,
      approved: true,
      releaseDate: '2025-11-15',
    },
    {
      id: 'trend-5',
      rank: 5,
      title: 'Guragigna Fiesta Beat',
      artistName: 'Teddy Yo & Hawassa Brass',
      albumTitle: 'Rhythm of the South',
      genre: 'Guragigna Electro',
      scale: 'Anchihoye',
      duration: 210,
      weeklyStreams: '790,100',
      trend: '+45%',
      coverUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&auto=format&fit=crop&q=80',
      fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3' },
      artistId: 'a5',
      playCount: 790100,
      approved: true,
      releaseDate: '2026-02-14',
    },
    {
      id: 'trend-6',
      rank: 6,
      title: 'Oromo Beat Horizon',
      artistName: 'Ali Birra Tribute Ensemble',
      albumTitle: 'Oromia Rhythms',
      genre: 'Afaan Oromo Beat',
      scale: 'Bati Major',
      duration: 232,
      weeklyStreams: '720,400',
      trend: '+15%',
      coverUrl: 'https://images.unsplash.com/photo-1511735111819-9a3f7709049c?w=600&auto=format&fit=crop&q=80',
      fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3' },
      artistId: 'a6',
      playCount: 720400,
      approved: true,
      releaseDate: '2026-01-10',
    },
  ];

  const filteredTrending = trendingSongsList.filter((s) => {
    const matchSearch =
      s.title.toLowerCase().includes(trendingSearch.toLowerCase()) ||
      s.artistName.toLowerCase().includes(trendingSearch.toLowerCase()) ||
      s.genre.toLowerCase().includes(trendingSearch.toLowerCase());
    const matchGenre = selectedGenre === 'All' || s.genre.toLowerCase().includes(selectedGenre.toLowerCase());
    return matchSearch && matchGenre;
  });

  const trendingAlbums: { id: string; title: string; artist: string; cover: string; song: Song }[] = [
    {
      id: 'alb-1',
      title: 'Ethio-Jazz Revival',
      artist: 'Mulatu Astatke & Friends',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBCeNudzXY7BkuXW197mr1w_6BxGkavv_y4wTIyqwemSRSsn9IAp_Du6a0EIiGTpLPJfOWDoP0RP3sfDMrP-nWmQkJ4ItCOmQqjwG0IATpdbszh7y54RKGUNqJqE--a6OEs2VleblcAL5gAGQYk3bcu6DtOTlmbAfLHcin7WtbNLiI0KHpQR2RmMVFzj7mOtMQN7iPn-NZo5oWttKjom8hMqZvlgw8tznm-NEld4Y7rSA_7H0XeUTWqvArUeWBQXxyQy6c_2PGkAf4',
      song: {
        id: 'land-1',
        title: 'Ethio-Jazz Revival',
        artistName: 'Mulatu Astatke & Friends',
        coverUrl:
          'https://lh3.googleusercontent.com/aida-public/AB6AXuBCeNudzXY7BkuXW197mr1w_6BxGkavv_y4wTIyqwemSRSsn9IAp_Du6a0EIiGTpLPJfOWDoP0RP3sfDMrP-nWmQkJ4ItCOmQqjwG0IATpdbszh7y54RKGUNqJqE--a6OEs2VleblcAL5gAGQYk3bcu6DtOTlmbAfLHcin7WtbNLiI0KHpQR2RmMVFzj7mOtMQN7iPn-NZo5oWttKjom8hMqZvlgw8tznm-NEld4Y7rSA_7H0XeUTWqvArUeWBQXxyQy6c_2PGkAf4',
        fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
        duration: 280,
        artistId: 'artist-1',
        genre: 'Ethio-Jazz',
        playCount: 410000,
        approved: true,
        releaseDate: '2023-05-10',
      },
    },
    {
      id: 'alb-2',
      title: 'Highland Echoes',
      artist: 'Zema Collective',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuAU_0VKFrB2oq1zJmZBpS_n1M3GCdRDJMv55J9muoYnwNsU_rLfz8TfhvB3_yCXsmY3G6681WOrUN5LPw8VRdYRCPpNsMubNekZQz-DMacmLrKgtdiyBcWQb4gVHh0BgXJ9sPLo0MMGgZ7upQIbnUNCV4IWKX8gzRMigyR3Np92GrygxnMuY9jjIpFWL2rnZXo3FlzIz108fHuss4XfNHCDN4WxUSaXd1b1BfAeZ1SdQONXpIVG6g-vRxS6jNDJ_0i0DEbEl1KAI7k',
      song: {
        id: 'land-2',
        title: 'Highland Echoes',
        artistName: 'Zema Collective',
        coverUrl:
          'https://lh3.googleusercontent.com/aida-public/AB6AXuAU_0VKFrB2oq1zJmZBpS_n1M3GCdRDJMv55J9muoYnwNsU_rLfz8TfhvB3_yCXsmY3G6681WOrUN5LPw8VRdYRCPpNsMubNekZQz-DMacmLrKgtdiyBcWQb4gVHh0BgXJ9sPLo0MMGgZ7upQIbnUNCV4IWKX8gzRMigyR3Np92GrygxnMuY9jjIpFWL2rnZXo3FlzIz108fHuss4XfNHCDN4WxUSaXd1b1BfAeZ1SdQONXpIVG6g-vRxS6jNDJ_0i0DEbEl1KAI7k',
        fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
        duration: 245,
        artistId: 'artist-2',
        genre: 'Tradition',
        playCount: 185000,
        approved: true,
        releaseDate: '2023-08-15',
      },
    },
    {
      id: 'alb-3',
      title: 'Lasta Waves',
      artist: 'Aster Aweke',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDV13d5eYBWr_-rLZZtsOpHrEEHYzhMpGF0VgmQ_XkOBH3qlNouznjzrAJv6ELbvBKBIJ9F68uuuaknTHFDWF63XnBsyOqbtKQLQee6XPjfviC49Wzs8epNW4-V1Rg0GpzluYQKcLC1ddfg0Tdp375_Y0gOh1YS0FcBnRGQPkjRofKRNeY77KoQpAkZgv-AYyLPp4M3x4MLkyM1S_MbxWEmHNoZbSDRXxHm9msPhsOT52sFLt4UtsYmFlk7BHAK-VlXR1TopCVEYHk',
      song: {
        id: 'land-3',
        title: 'Lasta Waves',
        artistName: 'Aster Aweke',
        coverUrl:
          'https://lh3.googleusercontent.com/aida-public/AB6AXuDV13d5eYBWr_-rLZZtsOpHrEEHYzhMpGF0VgmQ_XkOBH3qlNouznjzrAJv6ELbvBKBIJ9F68uuuaknTHFDWF63XnBsyOqbtKQLQee6XPjfviC49Wzs8epNW4-V1Rg0GpzluYQKcLC1ddfg0Tdp375_Y0gOh1YS0FcBnRGQPkjRofKRNeY77KoQpAkZgv-AYyLPp4M3x4MLkyM1S_MbxWEmHNoZbSDRXxHm9msPhsOT52sFLt4UtsYmFlk7BHAK-VlXR1TopCVEYHk',
        fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
        duration: 215,
        artistId: 'artist-3',
        genre: 'Ethio-Pop',
        playCount: 520000,
        approved: true,
        releaseDate: '2023-01-05',
      },
    },
    {
      id: 'alb-4',
      title: 'City Lights',
      artist: 'Teddy Yo',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuA_avIpicusd6-3KvU8GJtlsDn5W-9_ZJNOdk3bYmcEq1ufPNIEet6HXufHFc-0PEFJQXoIzY8rc2k8kJtFxhMwKXUaQ2ap1TUaBjR9ytXNVAZkfceG6-fDX3_YtmH4L3evYfLwFZNR2mFzj7b-OnUTloR7EUQXaXcPQbvJzG7CT5RpxgKIgiGeOxH29o1k0o-F6yOWgaj1rjXlbX3UTnyOo7EmPZ9TrfslUSL6mND4iMyVNnW6IzGm6FE9qyqda0QwEU_VNA0e2pg',
      song: {
        id: 'land-4',
        title: 'City Lights',
        artistName: 'Teddy Yo',
        coverUrl:
          'https://lh3.googleusercontent.com/aida-public/AB6AXuA_avIpicusd6-3KvU8GJtlsDn5W-9_ZJNOdk3bYmcEq1ufPNIEet6HXufHFc-0PEFJQXoIzY8rc2k8kJtFxhMwKXUaQ2ap1TUaBjR9ytXNVAZkfceG6-fDX3_YtmH4L3evYfLwFZNR2mFzj7b-OnUTloR7EUQXaXcPQbvJzG7CT5RpxgKIgiGeOxH29o1k0o-F6yOWgaj1rjXlbX3UTnyOo7EmPZ9TrfslUSL6mND4iMyVNnW6IzGm6FE9qyqda0QwEU_VNA0e2pg',
        fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
        duration: 198,
        artistId: 'artist-4',
        genre: 'Hip-Hop',
        playCount: 310000,
        approved: true,
        releaseDate: '2023-09-20',
      },
    },
    {
      id: 'alb-5',
      title: 'Eternal Mezmure',
      artist: 'Various Artists',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBRg17LleP06HB-XyJivZZ1VXW5PLWz1auwnxa20Vlygvp-ftNUyTpeJlZ-mzU6pKGzjisGxJ93ussw1c2FajIYCsBPaqSFzZR3P4Fx5UjWrvPU49rbkE8zZmz4Y4PjoRo3ZLMg05To4fnSNw84AYsAjlEIOZqFB-QyiJ_M5EdnVUcEJDvNe636EIsEnhIaYrj52XhNR5BM7BK7Mm4XWonLv1PBiui5-eaCHag1-l4cHEDB4D8MokfjMUeYt3MU3d519lJ-gq5k6kk',
      song: {
        id: 'land-5',
        title: 'Eternal Mezmure',
        artistName: 'Various Artists',
        coverUrl:
          'https://lh3.googleusercontent.com/aida-public/AB6AXuBRg17LleP06HB-XyJivZZ1VXW5PLWz1auwnxa20Vlygvp-ftNUyTpeJlZ-mzU6pKGzjisGxJ93ussw1c2FajIYCsBPaqSFzZR3P4Fx5UjWrvPU49rbkE8zZmz4Y4PjoRo3ZLMg05To4fnSNw84AYsAjlEIOZqFB-QyiJ_M5EdnVUcEJDvNe636EIsEnhIaYrj52XhNR5BM7BK7Mm4XWonLv1PBiui5-eaCHag1-l4cHEDB4D8MokfjMUeYt3MU3d519lJ-gq5k6kk',
        fileUrls: { '32k': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3' },
        duration: 260,
        artistId: 'artist-5',
        genre: 'Spiritual',
        playCount: 290000,
        approved: true,
        releaseDate: '2023-04-18',
      },
    },
  ];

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

  const handleCreatePlaylist = () => {
    if (!newPlaylistTitle.trim()) return;
    setCustomPlaylists((prev) => [
      ...prev,
      {
        id: `pl-${Date.now()}`,
        title: newPlaylistTitle.trim(),
        count: '0 tracks',
        duration: '0m',
        cover: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80',
      },
    ]);
    setNewPlaylistTitle('');
    setShowCreateModal(false);
  };

  const faqs = [
    {
      q: 'How does low-data stream technology work in Ethiopia?',
      a: 'Zema uses custom audio codecs optimized for Ethio Telecom mobile networks, compressing files by up to 60% without perceptible audio degradation. Lossless FLAC streams seamlessly on 4G & 5G.',
    },
    {
      q: 'Can I pay for Zema Pro Master using local mobile payment methods?',
      a: 'Yes! We support direct one-tap payments via Telebirr, CBE Birr, Chapa, credit/debit cards, and PayPal for diaspora listeners worldwide.',
    },
    {
      q: 'How does Smart Offline Sync manage my storage?',
      a: 'You can set storage limits in settings. Zema automatically caches your top listened tracks, favorite scales, and custom playlists so they are available offline with zero cellular data.',
    },
    {
      q: 'How do artists benefit from Zema Pro Master subscriptions?',
      a: '80% of Pro subscription revenue goes directly into our Ethiopian Artist Development Fund, paying up to 3x higher royalties per stream compared to global platforms.',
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
              Discover
            </button>
            <button
              onClick={() => setActiveTab('trending')}
              className={`font-semibold text-sm transition-colors cursor-pointer ${activeTab === 'trending'
                  ? 'text-[#00daf6] border-b-2 border-[#00daf6] pb-1'
                  : 'text-[#bac9cd] hover:text-[#00daf6]'
                }`}
            >
              Trending
            </button>
            <button
              onClick={() => setActiveTab('library')}
              className={`font-semibold text-sm transition-colors cursor-pointer ${activeTab === 'library'
                  ? 'text-[#00daf6] border-b-2 border-[#00daf6] pb-1'
                  : 'text-[#bac9cd] hover:text-[#00daf6]'
                }`}
            >
              Library
            </button>
            <button
              onClick={() => setActiveTab('premium')}
              className={`font-semibold text-sm transition-colors cursor-pointer ${activeTab === 'premium'
                  ? 'text-[#00daf6] border-b-2 border-[#00daf6] pb-1'
                  : 'text-[#bac9cd] hover:text-[#00daf6]'
                }`}
            >
              Premium
            </button>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <button
                onClick={handleEnterApp}
                className="bg-[#00ddfa] text-[#001f25] px-6 py-2 rounded-full font-bold text-sm hover:scale-105 transition-all shadow-[0_0_20px_rgba(0,218,246,0.2)] cursor-pointer flex items-center gap-2"
              >
                <span>Enter Player</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button
                  onClick={() => setShowAuthModal('login')}
                  className="hidden md:block px-4 py-2 text-[#aef0ff] font-bold active:opacity-80 transition-all cursor-pointer hover:text-[#00daf6]"
                >
                  Sign In
                </button>
                <button
                  onClick={() => setShowAuthModal('signup')}
                  className="bg-[#00ddfa] text-[#001f25] px-6 py-2 rounded-full font-bold text-sm active:scale-95 transition-all shadow-lg shadow-[#00ddfa]/20 hover:brightness-110 cursor-pointer"
                >
                  Sign Up
                </button>
              </>
            )}
          </div>
        </nav>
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
                  Experience the <span className="text-[#00ddfa]">Soul of Ethiopia.</span>
                </h1>
                <p className="text-base md:text-lg text-[#bac9cd] mb-10 max-w-2xl mx-auto opacity-90 leading-relaxed">
                  The first music streaming platform optimized for Ethiopia. High fidelity music, low-data usage.
                  Connect with the rhythm of the highlands.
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
                    <span>Start Listening Free</span>
                  </button>
                  <button
                    onClick={handleEnterApp}
                    className="w-full sm:w-auto border border-[#00daf6] text-[#00daf6] px-8 py-4 rounded-full font-bold text-lg hover:bg-[#00daf6]/10 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-5 h-5" />
                    <span>Open Web App</span>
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
                  Built for the Ethiopian Rhythm
                </h2>
                <div className="w-20 h-1 bg-[#00daf6] mx-auto rounded-full" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                <div className="md:col-span-8 bg-[#201f22]/60 backdrop-blur-xl border border-white/10 rounded-2xl p-8 flex flex-col justify-between group hover:border-[#00daf6]/30 transition-all cursor-default shadow-xl">
                  <div>
                    <div className="w-12 h-12 bg-[#00daf6]/10 rounded-xl flex items-center justify-center mb-6 text-[#00daf6]">
                      <Zap className="w-6 h-6" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-3">Low-Data Optimization</h3>
                    <p className="text-[#bac9cd] leading-relaxed text-sm md:text-base">
                      Our proprietary compression technology allows you to stream crystal clear audio while
                      consuming up to 60% less data than traditional platforms. Perfect for mobile networks.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('premium')}
                    className="mt-8 flex items-center text-[#00daf6] font-bold gap-2 group-hover:translate-x-2 transition-transform cursor-pointer text-sm"
                  >
                    <span>Learn about Zema-Sync</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="md:col-span-4 bg-[#201f22]/60 backdrop-blur-xl border border-white/10 rounded-2xl p-8 group hover:border-[#00daf6]/30 transition-all cursor-default shadow-xl">
                  <div className="w-12 h-12 bg-[#00daf6]/10 rounded-xl flex items-center justify-center mb-6 text-[#00daf6]">
                    <Download className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-3">Offline Mode</h3>
                  <p className="text-[#bac9cd] text-sm leading-relaxed">
                    Take your music anywhere. Download your favorite albums and playlists directly to your device
                    and listen without an internet connection.
                  </p>
                </div>

                <div className="md:col-span-4 bg-[#201f22]/60 backdrop-blur-xl border border-white/10 rounded-2xl p-8 group hover:border-[#00daf6]/30 transition-all cursor-default shadow-xl">
                  <div className="w-12 h-12 bg-[#00daf6]/10 rounded-xl flex items-center justify-center mb-6 text-[#00daf6]">
                    <Globe className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-3">Amharic &amp; Local Languages</h3>
                  <p className="text-[#bac9cd] text-sm leading-relaxed">
                    A fully localized experience in Amharic, Afaan Oromoo, Tigrinya, and more. Music search and
                    interface tailored for you.
                  </p>
                </div>

                <div className="md:col-span-8 bg-[#201f22]/60 backdrop-blur-xl border border-white/10 rounded-2xl p-8 flex flex-col md:flex-row items-center gap-8 group hover:border-[#00daf6]/30 transition-all cursor-default shadow-xl">
                  <div className="flex-1">
                    <div className="w-12 h-12 bg-[#00daf6]/10 rounded-xl flex items-center justify-center mb-6 text-[#00daf6]">
                      <Mic2 className="w-6 h-6" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-3">Artist Studio</h3>
                    <p className="text-[#bac9cd] text-sm leading-relaxed">
                      Professional tools for Ethiopian creators. Upload your tracks, manage your presence, and
                      view deep analytics of your fans across the country.
                    </p>
                    <button
                      onClick={() => navToApp('artist-studio')}
                      className="mt-4 px-4 py-2 bg-[#00ddfa]/10 text-[#00ddfa] border border-[#00ddfa]/30 rounded-xl font-bold text-xs hover:bg-[#00ddfa] hover:text-black transition-all cursor-pointer"
                    >
                      Explore Studio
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

            {/* Curated Trending Section */}
            <section className="py-20 bg-[#0e0e10] border-y border-white/5">
              <div className="px-6 max-w-7xl mx-auto">
                <div className="flex justify-between items-end mb-10">
                  <div>
                    <h2 className="text-2xl md:text-3xl font-extrabold text-white mb-2">
                      Trending Now in Addis
                    </h2>
                    <p className="text-sm text-[#bac9cd]">The hottest tracks moving the capital today.</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleScroll('left')}
                      className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-white hover:bg-white/10 transition-all cursor-pointer"
                      title="Previous"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleScroll('right')}
                      className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-white hover:bg-white/10 transition-all cursor-pointer"
                      title="Next"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div
                  ref={carouselRef}
                  className="flex gap-6 overflow-x-auto no-scrollbar pb-6 scroll-smooth"
                >
                  {trendingAlbums.map((alb) => (
                    <div
                      key={alb.id}
                      onClick={() => playSong(alb.song)}
                      className="min-w-[200px] md:min-w-[240px] group cursor-pointer bg-[#1c1b1d] p-3 rounded-2xl border border-white/5 hover:border-[#00ddfa]/30 transition-all shadow-lg"
                    >
                      <div className="aspect-square rounded-xl overflow-hidden mb-3 relative">
                        <img
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          alt={alb.title}
                          src={alb.cover}
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <div className="w-12 h-12 bg-[#00ddfa] rounded-full flex items-center justify-center text-[#001f25] shadow-xl transform scale-90 group-hover:scale-100 transition-transform">
                            <Play className="w-6 h-6 fill-[#001f25] ml-1" />
                          </div>
                        </div>
                      </div>
                      <h4 className="font-bold text-white text-sm group-hover:text-[#00ddfa] transition-colors truncate">
                        {alb.title}
                      </h4>
                      <p className="text-[#bac9cd] text-xs truncate mt-0.5">{alb.artist}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Testimonials Section */}
            <section className="py-20 px-6 max-w-7xl mx-auto">
              <h2 className="text-2xl md:text-3xl font-extrabold text-white text-center mb-16">
                Trusted by the Community
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="bg-[#201f22]/60 backdrop-blur-xl p-8 rounded-2xl border border-white/10 relative shadow-xl flex flex-col justify-between">
                  <Quote className="w-8 h-8 text-[#00daf6]/30 absolute top-6 right-6" />
                  <p className="italic text-[#e5e1e4] mb-8 leading-relaxed text-sm">
                    "Zema has finally given Ethiopian artists a platform that understands our needs and our
                    audience. The Artist Studio tools are world-class."
                  </p>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-[#353437] shrink-0 border border-white/10">
                      <img
                        className="w-full h-full object-cover"
                        alt="Elias T."
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuASUQZ-g1lmp8Y-aFrXjr5-94PwsiTt4tC65HC61yWHiMpF_2LSRsO672T2vqqOr2jG-CrYTsvCgEHydvw5QxW2KePg3s5Eiz_SqMrA3PRHV6msC55WXLr3ZtYWAEuYGack6n9F0DS6N0ktUW20KFZyZ4igyOLRmgBh3oBOU4Uzs773vymX0IYXnE2bpBbBhuiAv9_mPrkz_O0s2CkxICWWlbSKcB0m_54WBIYWEARa61OgXqp0M11bySQat9V7xUwFlHvsBgKcyoo"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div>
                      <p className="font-bold text-white text-sm">Elias T.</p>
                      <p className="text-[11px] text-[#00daf6] uppercase tracking-wider font-semibold">
                        Producer &amp; Artist
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-[#201f22]/60 backdrop-blur-xl p-8 rounded-2xl border border-white/10 relative shadow-xl flex flex-col justify-between">
                  <Quote className="w-8 h-8 text-[#00daf6]/30 absolute top-6 right-6" />
                  <p className="italic text-[#e5e1e4] mb-8 leading-relaxed text-sm">
                    "Living in Gondar, data is expensive. Zema's low-data mode allows me to enjoy music all day
                    without worrying about my balance. Truly a game changer."
                  </p>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-[#353437] shrink-0 border border-white/10">
                      <img
                        className="w-full h-full object-cover"
                        alt="Sara M."
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuCIk1CLKeU1eBzb7dzIt4UYQVmBvlHPRzxb1Z0-VBwz24vqEFmq4kGh3W9cl-uISEzbk1D7kH5dWnG7x6iZvMSqB3SMtu1W3SfZ0m1TE0RhpkI-ULKe0pvM5BHdvjNLpepiuBW5x-fdFd4FChb4jmbvtlUoVAiv-eV8ChUGnsX_EjuajNQCOOWznPWfxddLuEUt648oMLGzSDKgzEK_HDRShwX1JObFRgrYELcy5vVXsdc552IMAZzkkC2p0NDMOatxdZgD4PYgs-g"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div>
                      <p className="font-bold text-white text-sm">Sara M.</p>
                      <p className="text-[11px] text-[#00daf6] uppercase tracking-wider font-semibold">
                        Music Lover
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-[#201f22]/60 backdrop-blur-xl p-8 rounded-2xl border border-white/10 relative shadow-xl flex flex-col justify-between">
                  <Quote className="w-8 h-8 text-[#00daf6]/30 absolute top-6 right-6" />
                  <p className="italic text-[#e5e1e4] mb-8 leading-relaxed text-sm">
                    "The localized experience is perfect. Searching for music in Amharic works flawlessly. It feels
                    like a product made specifically for us."
                  </p>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-[#353437] shrink-0 border border-white/10">
                      <img
                        className="w-full h-full object-cover"
                        alt="Dawit B."
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuD34Ul4X80lO6R8gaJRzWnI1iIe1ElFtprLe3FCEqk3GplnapIyvbafY2Cybx1DbAlXcsq1WYZ_aCb4zLSNX9zcG25yQlSFCo_kjt59l_5MDnZkZzYJa17UPCflRXEDS_p8tAHoFHOqv4zxbLDJzRzJbTUH-tlBgcOenCHjdue0_g4UKC25auVNeC8BIAcpM9JflNIroG8y6PGfsjqm2TpgEQboyQ4WVD98_Hq6W0mUyN3i2u_5H8qI-8m-iT9X33S1Wgk-atSee2w"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div>
                      <p className="font-bold text-white text-sm">Dawit B.</p>
                      <p className="text-[11px] text-[#00daf6] uppercase tracking-wider font-semibold">
                        Software Engineer
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Final Call to Action */}
            <section className="py-16 px-6 relative overflow-hidden">
              <div className="relative z-10 text-center max-w-4xl mx-auto py-16 bg-[#201f22]/80 backdrop-blur-2xl rounded-3xl border border-[#00daf6]/20 shadow-2xl px-6">
                <h2 className="text-3xl md:text-5xl font-extrabold text-white mb-6">
                  Join the Zema Community.
                </h2>
                <p className="text-sm md:text-base text-[#bac9cd] mb-8 max-w-xl mx-auto leading-relaxed">
                  Start your journey with the music that defines a nation. Free forever, with premium features for
                  those who want more.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <button
                    onClick={() => {
                      if (user) handleEnterApp();
                      else setShowAuthModal('signup');
                    }}
                    className="w-full sm:w-auto bg-[#00ddfa] text-[#001f25] px-10 py-4 rounded-full font-extrabold text-lg hover:scale-105 transition-all shadow-[0_0_25px_rgba(0,218,246,0.3)] cursor-pointer"
                  >
                    Get Started Now
                  </button>
                </div>
                <p className="mt-6 text-xs text-[#859397]">Available on Android, iOS, and Web.</p>
              </div>
            </section>
          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* TAB 2: TRENDING PAGE UI (EXACT USER DESIGN)          */}
        {/* ---------------------------------------------------- */}
        {activeTab === 'trending' && (
          <div className="max-w-7xl mx-auto px-6 py-8 space-y-16">
            {/* Hero Trending Section */}
            <section className="relative overflow-hidden rounded-2xl h-[450px] md:h-[520px] group shadow-2xl border border-white/10">
              <div className="absolute inset-0 z-0">
                <div className="absolute inset-0 bg-gradient-to-t from-[#131315] via-[#131315]/40 to-transparent z-10" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#131315] via-[#131315]/70 to-transparent z-10" />
                <div
                  className="w-full h-full bg-cover bg-center group-hover:scale-105 transition-transform duration-1000"
                  style={{
                    backgroundImage: `url('https://lh3.googleusercontent.com/aida-public/AB6AXuD_UwUX55pTvxr9z9PzgYtorcMBTCv8ZK8Z1EiAx77aBO9oqnfsHEVAOfEHAT7DQdgcr6UAOyazwZPCozDK3scLIa0Ugi6fq2lFTCmSRP0lY7vrHqOoYz6OeQinmAajdP_CUTNwM1fi2PfgJxWdTOC1B56V4lIIsgq2Sqxw_MhGg44ZX6g23jOuRFxJgmJ7fUDZurCmXJvUWldOW0mndqeC0IpKTRFY_6wg5t6giulFC7cZ2YkKFxNB7lMJjiU3aqdAwnaA0wzwtbA')`,
                  }}
                />
              </div>
              <div className="relative z-20 h-full flex flex-col justify-end p-8 md:p-12 space-y-4">
                <span className="inline-block px-3.5 py-1 bg-[#aef0ff] text-[#001f25] font-mono text-xs font-bold rounded-full w-fit shadow-md uppercase tracking-wider">
                  NOW TRENDING
                </span>
                <h1 className="text-3xl md:text-5xl font-extrabold text-white max-w-2xl leading-tight tracking-tight">
                  Viral Ethiopian Hits: The Soul of Addis
                </h1>
                <p className="text-sm md:text-base text-[#bac9cd] max-w-xl leading-relaxed">
                  Experience the heartbeat of Ethiopia with this week's most-streamed tracks from the capital and beyond.
                </p>
                <div className="flex flex-wrap gap-4 pt-2">
                  <button
                    onClick={() => playSong(trendingSongsList[0], trendingSongsList)}
                    className="flex items-center gap-2 bg-[#00ddfa] text-[#001f25] px-8 py-3.5 rounded-full font-extrabold text-sm hover:scale-105 active:scale-95 transition-all shadow-[0_0_20px_rgba(0,221,250,0.3)] cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    <span>Listen Now</span>
                  </button>
                  <button
                    onClick={() => {
                      if (user) handleEnterApp();
                      else setShowAuthModal('signup');
                    }}
                    className="flex items-center gap-2 border border-[#859397]/60 text-white px-8 py-3.5 rounded-full font-bold text-sm hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Add to Library</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Top 50 Addis Grid */}
            <section className="space-y-6">
              <div className="flex justify-between items-end">
                <div>
                  <h2 className="text-2xl font-bold text-[#aef0ff] tracking-tight">Top 50 Addis</h2>
                  <p className="text-sm text-[#bac9cd] mt-1">The biggest tracks currently dominating the city's airwaves.</p>
                </div>
                <button
                  onClick={handleEnterApp}
                  className="text-[#aef0ff] font-mono text-xs font-bold hover:underline cursor-pointer tracking-wider"
                >
                  VIEW ALL
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Bento Chart Card 1 */}
                <div
                  onClick={() => playSong(trendingSongsList[0], trendingSongsList)}
                  className="bg-[#201f22]/60 backdrop-blur-xl border border-[#859397]/20 p-6 rounded-xl flex items-center gap-4 hover:bg-[#353437]/40 transition-all cursor-pointer group hover:border-[#00ddfa]/40 shadow-lg"
                >
                  <span className="text-3xl text-[#3b494c] font-bold group-hover:text-[#00ddfa] transition-colors font-mono">01</span>
                  <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-white/10">
                    <img
                      className="w-full h-full object-cover"
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuCFl3Fcw_vT4NvxzkYXiDeIOYWXWLjfiZmaIN14FOIr4VXpUeIQZ0KtrdOPd7TXX0zsM26KKVAJlUxYqFiGeYbl20rcr6sFc6B_9HNPkZLpuiC1xS4vBZfXvtmCxsJ2BiGBL7hqqKSj_jbi4_LzrsGUQE_SCQHbiQ-I2_jpco9_wnbK7RPq2Y6pYKDcFvFqlHhNnPBk70KqN32MJjR5QeblYi9KhRU99o63R3yYgOPFkbkLqczKTISnzfsPKYfzVAENA5a2zBggNc4"
                      alt="Selamta (Remix)"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="flex-grow min-w-0">
                    <h4 className="text-sm font-bold text-[#e5e1e4] truncate group-hover:text-[#00ddfa] transition-colors">Selamta (Remix)</h4>
                    <p className="text-xs text-[#bac9cd] truncate font-mono mt-0.5">Abinet Agonafir</p>
                  </div>
                  <div className="flex flex-col items-end shrink-0">
                    <TrendingUp className="w-5 h-5 text-[#00ddfa]" />
                    <span className="text-[10px] font-mono text-[#00ddfa] font-bold mt-1">+12%</span>
                  </div>
                </div>

                {/* Card 2 */}
                <div
                  onClick={() => playSong(trendingSongsList[1] || trendingSongsList[0], trendingSongsList)}
                  className="bg-[#201f22]/60 backdrop-blur-xl border border-[#859397]/20 p-6 rounded-xl flex items-center gap-4 hover:bg-[#353437]/40 transition-all cursor-pointer group hover:border-[#00ddfa]/40 shadow-lg"
                >
                  <span className="text-3xl text-[#3b494c] font-bold group-hover:text-[#00ddfa] transition-colors font-mono">02</span>
                  <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-white/10">
                    <img
                      className="w-full h-full object-cover"
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuB8oFhJx2DHoAIMwXy5EZkKXNLDYII_SyeCjtnZsX_D-vRkdIt8n9oqAP_PMCJ34gbGEsLA2d6QkUQYkwvURNxqIhKkjcpGu4qfMcME65qgkGQKS-YrwVgI8PnzRMqk7CPctBhvyxu_Kq1qNDKRyJtiNBxJaq_2qlcmWOze4GA4e57nn_BWkh9UZFx7_VXGIofMSYxhbtYZDmfVtBIHNgOqnoblu0z6CVDoxtea4IVnPZCgoiO2IvqJfjyIYn80UFpMtfLgrJjcf9o"
                      alt="Addis Morning"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="flex-grow min-w-0">
                    <h4 className="text-sm font-bold text-[#e5e1e4] truncate group-hover:text-[#00ddfa] transition-colors">Addis Morning</h4>
                    <p className="text-xs text-[#bac9cd] truncate font-mono mt-0.5">Rophnan</p>
                  </div>
                  <div className="flex flex-col items-end shrink-0">
                    <div className="w-4 h-0.5 bg-[#bac9cd] my-2" />
                    <span className="text-[10px] font-mono text-[#bac9cd]">STABLE</span>
                  </div>
                </div>

                {/* Card 3 */}
                <div
                  onClick={() => playSong(trendingSongsList[2] || trendingSongsList[0], trendingSongsList)}
                  className="bg-[#201f22]/60 backdrop-blur-xl border border-[#859397]/20 p-6 rounded-xl flex items-center gap-4 hover:bg-[#353437]/40 transition-all cursor-pointer group hover:border-[#00ddfa]/40 shadow-lg"
                >
                  <span className="text-3xl text-[#3b494c] font-bold group-hover:text-[#00ddfa] transition-colors font-mono">03</span>
                  <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-white/10">
                    <img
                      className="w-full h-full object-cover"
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuCavuQkyNqZxTRZU8VPEwkg2Dc1rBNH4ElAfN-L0-oq4xxmvGcMilXdj1068uxEl9BS9-TlUv2a5P2USw_CdPbS-DRgaL_KKBofs4r-ZAUo8cZk65GSoG7uwx80qw91Ac5_iPfVHYnPajTTva4bAf6ekcig9xk62v1TzVdE6L8N3qz6XQAzsylwMKTeyymOmj7h1U3XynNpSEMbBc6WMKVPQMHoMGclpkd0EFJWAzA3OPiX6d2iy0xt-OofVNahA2ivl9L38Vrfr90"
                      alt="Blue Nile Blues"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="flex-grow min-w-0">
                    <h4 className="text-sm font-bold text-[#e5e1e4] truncate group-hover:text-[#00ddfa] transition-colors">Blue Nile Blues</h4>
                    <p className="text-xs text-[#bac9cd] truncate font-mono mt-0.5">Jano Band</p>
                  </div>
                  <div className="flex flex-col items-end shrink-0">
                    <TrendingUp className="w-5 h-5 text-[#00ddfa]" />
                    <span className="text-[10px] font-mono text-[#00ddfa] font-bold mt-1">+5%</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Breakthrough Artists & Viral Hits Chart */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Artist Column */}
              <div className="lg:col-span-1 space-y-6">
                <h3 className="text-xl font-bold text-white tracking-tight">Breakthrough Artists</h3>
                <div className="space-y-4">
                  {/* Artist 1 */}
                  <div className="bg-[#201f22]/60 backdrop-blur-xl border border-[#859397]/20 p-4 rounded-xl flex items-center gap-4 group cursor-pointer hover:border-[#00ddfa]/50 transition-all shadow-md">
                    <div className="relative w-20 h-20 rounded-full overflow-hidden shrink-0 border-2 border-transparent group-hover:border-[#00ddfa] transition-all">
                      <img
                        className="w-full h-full object-cover"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuA348dgZatG5XuoFSyQ9M0TdU6frHqGkPC85AY8uB1FytWx09vI5DAf33eXsTEe_Pj_agILJln3OJ_1sFm_n6S7dUR4pRxByzIANE3AmHUFWUoeracdTBBnF_DtHldWPwsZI7YyJiZEW7Yvpj1YXV6pGNUHuywpPunLju8THsmF0Z-8iuJ7xWEHaLmpGwBX2R4da5h6JriU_BFUsVOJEg6XkLGW1v8seWIzM7KXRzoWbzEp2knpKtGTpd428LRDHs-IU7NwMxRbBzE"
                        alt="Lulita"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div>
                      <h5 className="text-base font-bold text-white">Lulita</h5>
                      <p className="text-xs text-[#bac9cd] mb-2 font-mono">Soul / Contemporary</p>
                      <span className="text-[10px] px-2 py-0.5 bg-[#353437] rounded text-[#00ddfa] font-mono font-bold">
                        FOLLOWING
                      </span>
                    </div>
                  </div>

                  {/* Artist 2 */}
                  <div className="bg-[#201f22]/60 backdrop-blur-xl border border-[#859397]/20 p-4 rounded-xl flex items-center gap-4 group cursor-pointer hover:border-[#00ddfa]/50 transition-all shadow-md">
                    <div className="relative w-20 h-20 rounded-full overflow-hidden shrink-0 border-2 border-transparent group-hover:border-[#00ddfa] transition-all">
                      <img
                        className="w-full h-full object-cover"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuDVU6Yd_9XKFbQ2NdKIOHQ3DDvM-wbSCPpgvYrp0zg469uAsFH8qG3NpkU-htBw1zEIpNxoTL2Fy8DSqFyPR8Gc6KGxzQH6xp64845AeKX74CphVJDuBp-LFV4huRYTTZ2gpjNBvzM6a3b79xGigh6UshLhqgtYH-WuS15gqjk38sR82Bk47F_3tTYDSX9UqWDnOgSPUgLSFxJSOv-sHTcJTh3M4ExseTJ2dOf1tHf7lP48LoRNMk5QwRR19R57Qpi6a8ZrYIFupPM"
                        alt="Teddy Pro"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div>
                      <h5 className="text-base font-bold text-white">Teddy Pro</h5>
                      <p className="text-xs text-[#bac9cd] mb-2 font-mono">Electronic / Afrobeats</p>
                      <span className="text-[10px] px-2 py-0.5 bg-[#00ddfa]/20 rounded text-[#00ddfa] font-mono font-bold">
                        WATCHING
                      </span>
                    </div>
                  </div>

                  {/* Artist 3 */}
                  <div className="bg-[#201f22]/60 backdrop-blur-xl border border-[#859397]/20 p-4 rounded-xl flex items-center gap-4 group cursor-pointer hover:border-[#00ddfa]/50 transition-all shadow-md">
                    <div className="relative w-20 h-20 rounded-full overflow-hidden shrink-0 border-2 border-transparent group-hover:border-[#00ddfa] transition-all">
                      <img
                        className="w-full h-full object-cover"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuDhDDE2W0ueEDjwOVpCReWY2CmeG6It7mq8JOucYsB01xQb6JKmx3DgVdcnfanacn4rvG9qQikZGKnfmhn_GERPPSKFedWes5x33xG2TNA4NHPHn1KL7dMxo3biDR4t-soQTzubwh1iOKTABZ8LutX04TjvckX_UBr-RTPRLywKqzA4SgiREB9ajMuyeo7UXmkTOM8OQbV3s3wIDRILGcrg26LdZ2n8bNH2r_sNVrO2zioF8youfvRY9Mso2OKbVCl38aBSOjQn9Kk"
                        alt="Henok G."
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div>
                      <h5 className="text-base font-bold text-white">Henok G.</h5>
                      <p className="text-xs text-[#bac9cd] mb-2 font-mono">Ethio-Jazz</p>
                      <span className="text-[10px] px-2 py-0.5 bg-[#00ddfa]/20 rounded text-[#00ddfa] font-mono font-bold">
                        VIRAL
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Global Charts Column */}
              <div className="lg:col-span-2 space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold text-white tracking-tight">Viral Hits Chart</h3>
                  <div className="flex gap-2">
                    <button className="p-2 bg-[#201f22]/60 backdrop-blur-xl border border-[#859397]/20 rounded-lg text-[#bac9cd] hover:text-[#00ddfa] transition-colors cursor-pointer">
                      <Filter className="w-4 h-4" />
                    </button>
                    <button className="p-2 bg-[#201f22]/60 backdrop-blur-xl border border-[#859397]/20 rounded-lg text-[#bac9cd] hover:text-[#00ddfa] transition-colors cursor-pointer">
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="bg-[#201f22]/60 backdrop-blur-xl border border-[#859397]/20 rounded-xl overflow-hidden shadow-xl">
                  <div className="grid grid-cols-12 px-6 py-4 border-b border-[#3b494c]/30 font-mono text-xs text-[#bac9cd]">
                    <div className="col-span-1">#</div>
                    <div className="col-span-6">TRACK</div>
                    <div className="col-span-3 hidden md:block">ALBUM</div>
                    <div className="col-span-2 text-right">TIME</div>
                  </div>

                  <div className="max-h-[400px] overflow-y-auto no-scrollbar">
                    {/* Item 04 */}
                    <div
                      onClick={() => playSong(trendingSongsList[3] || trendingSongsList[0], trendingSongsList)}
                      className="grid grid-cols-12 px-6 py-4 items-center hover:bg-[#353437]/30 cursor-pointer transition-colors border-b border-white/5 group"
                    >
                      <div className="col-span-1 font-mono text-xs text-[#bac9cd] group-hover:text-[#00ddfa] transition-colors font-bold">
                        04
                      </div>
                      <div className="col-span-6 flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded bg-[#353437] shrink-0 overflow-hidden border border-white/10">
                          <img
                            className="w-full h-full object-cover"
                            src="https://lh3.googleusercontent.com/aida-public/AB6AXuCURWgvNgoiLG4taca5VAxcLr7tkFTXK18k9tdkI62TiAtauWJ4_vrhf_rdMPRwxbcQaYXR1hkp1gfoV82MxxqSK-bENKYaVqBtBRF9J4gHSQ80qRP451A2VYedeIiQfVW8cXg5-nAcZGuqLVhWhwRhN4w_wnMT1WeCSXARLtuyYnP-xiJSWso932t4bsooL_vGS5RKxNWJSw7IZUhmQu-ihdYgledyOtdTube97WAjxtvKB7yz62-a2LJ_vfsIOQcOtkkHSSon03c"
                            alt="Fikir Edme"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white group-hover:text-[#00ddfa] transition-colors truncate">
                            Fikir Edme
                          </p>
                          <p className="text-xs text-[#bac9cd] truncate">Aster Aweke</p>
                        </div>
                      </div>
                      <div className="col-span-3 hidden md:block font-mono text-xs text-[#bac9cd]">Legacy</div>
                      <div className="col-span-2 text-right font-mono text-xs text-[#bac9cd]">4:12</div>
                    </div>

                    {/* Item 05 */}
                    <div
                      onClick={() => playSong(trendingSongsList[4] || trendingSongsList[0], trendingSongsList)}
                      className="grid grid-cols-12 px-6 py-4 items-center hover:bg-[#353437]/30 cursor-pointer transition-colors border-b border-white/5 group"
                    >
                      <div className="col-span-1 font-mono text-xs text-[#bac9cd] group-hover:text-[#00ddfa] transition-colors font-bold">
                        05
                      </div>
                      <div className="col-span-6 flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded bg-[#353437] shrink-0 overflow-hidden border border-white/10">
                          <img
                            className="w-full h-full object-cover"
                            src="https://lh3.googleusercontent.com/aida-public/AB6AXuAKcEW5XytKDqZnsNxxh5eqvB6liT6Wtwbzfy4m3emfJ4h5poShQ1SV-0TQvNvf1q7OAPW5WwTGTQKhCfCEzXgSdABOyxEAapuedqLtpV8qqWA-XOy6nA1RQLqyX6MiYcd0bihEyMRRXuRAeZ7RHdze8yrvVMzF3vSSRNPuzj25cFPZDpTgJXOBl8PK9RY0VqpK7j8XP44xVxVGIZY69t1R-yjuNazXuN30qM7CHnbqqrA50X090f6jBHCgEih5zf5BToyZn-jCuBU"
                            alt="Zelessegna"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white group-hover:text-[#00ddfa] transition-colors truncate">
                            Zelessegna
                          </p>
                          <p className="text-xs text-[#bac9cd] truncate">Hamelmal Abate</p>
                        </div>
                      </div>
                      <div className="col-span-3 hidden md:block font-mono text-xs text-[#bac9cd]">Evergreens</div>
                      <div className="col-span-2 text-right font-mono text-xs text-[#bac9cd]">5:45</div>
                    </div>

                    {/* Item 06 */}
                    <div
                      onClick={() => playSong(trendingSongsList[5] || trendingSongsList[0], trendingSongsList)}
                      className="grid grid-cols-12 px-6 py-4 items-center hover:bg-[#353437]/30 cursor-pointer transition-colors border-b border-white/5 group"
                    >
                      <div className="col-span-1 font-mono text-xs text-[#bac9cd] group-hover:text-[#00ddfa] transition-colors font-bold">
                        06
                      </div>
                      <div className="col-span-6 flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded bg-[#353437] shrink-0 overflow-hidden border border-white/10">
                          <img
                            className="w-full h-full object-cover"
                            src="https://lh3.googleusercontent.com/aida-public/AB6AXuC9mMy226g0dUKii7zJgLTrwYzgkqZn097s624_35p5un0cg4SffBvUjGBfGJOOICrUzeztpaGU5z8Ozl3ZbVu6ddK4ZXwWh81RRIoULCb81J_igNgZx0IiRRQVjxSGIth5TusYNaeBPMMw-3WE_P1MFnsIhpFpSDpk3czayqTrMaeG5gBqDhFKogOzxTh6Tlmj5fhv409OPy7eFuyMn7aG2ZGowrtntsAt2XTOVyMVsZNTcbWPavmS_ZQ-OH5Gqxpc3YPjnLjgH_s"
                            alt="Piassa Night"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white group-hover:text-[#00ddfa] transition-colors truncate">
                            Piassa Night
                          </p>
                          <p className="text-xs text-[#bac9cd] truncate">The Addis Project</p>
                        </div>
                      </div>
                      <div className="col-span-3 hidden md:block font-mono text-xs text-[#bac9cd]">Urban Ethio</div>
                      <div className="col-span-2 text-right font-mono text-xs text-[#bac9cd]">3:50</div>
                    </div>

                    {/* Item 07 */}
                    <div
                      onClick={() => playSong(trendingSongsList[6] || trendingSongsList[0], trendingSongsList)}
                      className="grid grid-cols-12 px-6 py-4 items-center hover:bg-[#353437]/30 cursor-pointer transition-colors border-b border-white/5 group"
                    >
                      <div className="col-span-1 font-mono text-xs text-[#bac9cd] group-hover:text-[#00ddfa] transition-colors font-bold">
                        07
                      </div>
                      <div className="col-span-6 flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded bg-[#353437] shrink-0 overflow-hidden border border-white/10">
                          <img
                            className="w-full h-full object-cover"
                            src="https://lh3.googleusercontent.com/aida-public/AB6AXuBfY125Bs4QoBNJMLjkmXPMFWLwp2StMSkkui1gxSlqBcXFKbuF9-3hxqi_cHNvoLmhKMNzStih0ZznmPZ8zaoZBsuJZntFdyuBa8AtE3iiXSrf9cEHzZ-tT6Q8d1ixOPC9VhM1i6XVt0qnnGb8pMLzRJ_1gitCbMbf4XVUU_4n3J7OwgaObqdV6lDs7BoopJIEBrfNfQgCHruYEFaGXqDWYnmerRMIO6CTSOsL8mLGLg0znaBsPBOcmJxKj0pCdp6z6DlnqHwJwSg"
                            alt="Rush Hour"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white group-hover:text-[#00ddfa] transition-colors truncate">
                            Rush Hour
                          </p>
                          <p className="text-xs text-[#bac9cd] truncate">DJ Teddy</p>
                        </div>
                      </div>
                      <div className="col-span-3 hidden md:block font-mono text-xs text-[#bac9cd]">Speed of Light</div>
                      <div className="col-span-2 text-right font-mono text-xs text-[#bac9cd]">4:02</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* TAB 3: LIBRARY PAGE UI (EXACT USER DESIGN)           */}
        {/* ---------------------------------------------------- */}
        {activeTab === 'library' && (
          <div className="space-y-32 py-12">
            {/* Hero Section */}
            <section className="relative max-w-7xl mx-auto px-6 overflow-hidden">
              <div className="relative z-10 text-center max-w-3xl mx-auto">
                <span className="text-xs uppercase tracking-widest text-[#00ddfa] font-mono mb-4 block font-bold">
                  Personal Archive
                </span>
                <h1 className="text-4xl md:text-6xl font-extrabold mb-6 leading-tight text-white tracking-tight">
                  Collect the <span className="bg-gradient-to-r from-[#aef0ff] to-[#00daf6] bg-clip-text text-transparent">Soul of Ethiopia</span>
                </h1>
                <p className="text-base text-[#bac9cd] mb-10 max-w-xl mx-auto leading-relaxed">
                  Your personal sanctuary for high-fidelity Ethio-Jazz, Tizita, and modern rhythms. Build a legacy of sound that evolves with you.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <button
                    onClick={() => {
                      if (user) handleEnterApp();
                      else setShowAuthModal('signup');
                    }}
                    className="px-8 py-4 bg-[#00ddfa] text-[#001f25] font-bold rounded-xl hover:bg-[#00daf6] transition-all active:scale-95 shadow-[0_0_20px_rgba(0,221,250,0.25)] text-sm cursor-pointer"
                  >
                    Start Your Collection
                  </button>
                  <button
                    onClick={() => playSong(trendingSongsList[0])}
                    className="px-8 py-4 border border-[#859397]/50 text-[#00daf6] font-bold rounded-xl hover:bg-[#201f22]/50 transition-all active:scale-95 text-sm cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Watch Demo</span>
                  </button>
                </div>
              </div>

              {/* Hero Mockup Container */}
              <div className="mt-16 relative max-w-5xl mx-auto">
                <div className="bg-[#201f22]/60 backdrop-blur-xl border border-[#a2eeff]/10 rounded-3xl p-4 md:p-8 animate-float shadow-2xl">
                  <div
                    className="w-full aspect-video rounded-2xl bg-cover bg-center shadow-2xl relative border border-white/10"
                    style={{
                      backgroundImage: `url('https://lh3.googleusercontent.com/aida-public/AB6AXuDsE019t9dhKap6RraCxuIwbLoPE9yuZN8YGRun7KcbGWiE2TnPbmb4o2fBiW_SjRD1zRTPItFbZnd1ji0HRKRbmudICKxhgG9KydoG4_qIjfnK92oBH568FgdQhy2GjPAXSoZmidUnRPZu1I7d-jcO0VK0A6n5vYgG1ZQtNKUec-MBBJrYpQAiKSGD967m_vzxwQoYiCIlx7xLQZ1_uertmex92yprCXbbfyAgeZCUPKUGG6I5GlNFLKkXGRuZRB1Vo8AJCwV9HFE')`,
                    }}
                  />
                </div>
                {/* Floating Elements */}
                <div className="absolute -top-6 -right-6 hidden lg:block w-48 h-48 bg-[#201f22]/80 backdrop-blur-xl border border-[#a2eeff]/20 rounded-2xl p-6 shadow-[0_0_25px_rgba(0,221,250,0.15)]">
                  <Heart className="text-[#00ddfa] mb-3 w-8 h-8 fill-[#00ddfa]/20" />
                  <p className="text-xs font-bold text-white font-mono">3.4k Saved Anthems</p>
                </div>
                <div className="absolute -bottom-6 -left-8 hidden lg:block w-56 h-32 bg-[#201f22]/80 backdrop-blur-xl border border-[#a2eeff]/20 rounded-2xl p-6 shadow-[0_0_25px_rgba(0,221,250,0.15)]">
                  <Download className="text-[#00ddfa] mb-3 w-8 h-8" />
                  <p className="text-xs font-bold text-white font-mono mb-2">Offline Mode: Active</p>
                  <div className="w-full bg-[#353437] h-1.5 rounded-full overflow-hidden">
                    <div className="bg-[#00ddfa] h-full w-3/4 shadow-[0_0_10px_#00daf6]" />
                  </div>
                </div>
              </div>
            </section>

            {/* Features Bento Grid */}
            <section className="max-w-7xl mx-auto px-6">
              <h2 className="text-2xl md:text-3xl font-extrabold mb-12 text-center text-white">Built for Discovery</h2>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                {/* Infinite Playlists */}
                <div className="md:col-span-8 bg-[#201f22]/60 backdrop-blur-xl border border-[#a2eeff]/10 hover:border-[#00ddfa]/40 rounded-3xl p-8 transition-all group shadow-xl">
                  <div className="flex flex-col md:flex-row gap-8 items-center">
                    <div className="flex-1 space-y-4">
                      <Layers className="text-[#00ddfa] w-10 h-10" />
                      <h3 className="text-2xl font-bold text-white">Infinite Playlists</h3>
                      <p className="text-sm text-[#bac9cd] leading-relaxed">
                        Organize your journey through Ethiopian sound. From ancient chants to future funk, create limitless collections with smart auto-sorting tags.
                      </p>
                      <ul className="space-y-3 pt-2">
                        <li className="flex items-center gap-3 text-sm text-white">
                          <CheckCircle2 className="text-[#00ddfa] w-5 h-5 shrink-0" />
                          <span>Dynamic mood matching</span>
                        </li>
                        <li className="flex items-center gap-3 text-sm text-white">
                          <CheckCircle2 className="text-[#00ddfa] w-5 h-5 shrink-0" />
                          <span>Collaborative curator vaults</span>
                        </li>
                      </ul>
                    </div>
                    <div className="flex-1 w-full aspect-square bg-[#201f22] rounded-2xl overflow-hidden relative border border-white/10">
                      <div
                        className="w-full h-full bg-cover bg-center"
                        style={{
                          backgroundImage: `url('https://lh3.googleusercontent.com/aida-public/AB6AXuC9JSqguUxNn0_ot1Zyz1FLFU1A5eB2TVscAm026VamM7hXURUkS3fFCwZ4zniEcxTveC67bTRkZ07rpkLRcsjh5fE_zCG7ySze_eFjrb-ntt9RjEjSNRKzpByZLcNXTsZmx9zjckTPVzhh3hxpi04BJzPTbXa9pDQaFWfiBAh4i05fpZRh7smiaqO_NYSLYCauykOSdC0MYPPlEA1WjpaNE1o9IdlW9XTpI0QGLnDYr7-rvZcgHJvQ9Uv5z6MqXlU4fwgPIB4UyYE')`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Smart Offline */}
                <div className="md:col-span-4 bg-[#201f22]/60 backdrop-blur-xl border border-[#a2eeff]/10 hover:border-[#00ddfa]/40 rounded-3xl p-8 transition-all flex flex-col justify-between shadow-xl">
                  <div>
                    <WifiOff className="text-[#00ddfa] w-10 h-10 mb-4" />
                    <h3 className="text-2xl font-bold text-white mb-4">Smart Offline Sync</h3>
                    <p className="text-sm text-[#bac9cd] leading-relaxed">
                      Perfect for low-data areas. Zema learns your habits and pre-caches your favorites automatically.
                    </p>
                  </div>
                  <div className="mt-8 pt-8 border-t border-white/10">
                    <div className="flex justify-between items-center mb-2 text-xs font-mono">
                      <span className="text-[#bac9cd]">System Storage</span>
                      <span className="text-[#00ddfa] font-bold">High Fidelity</span>
                    </div>
                    <div className="w-full h-2 bg-[#1c1b1d] rounded-full overflow-hidden">
                      <div className="w-2/3 h-full bg-[#00ddfa] shadow-[0_0_10px_#00daf6]" />
                    </div>
                  </div>
                </div>

                {/* Personalized Radios */}
                <div className="md:col-span-4 bg-[#201f22]/60 backdrop-blur-xl border border-[#a2eeff]/10 hover:border-[#00ddfa]/40 rounded-3xl p-8 transition-all shadow-xl">
                  <Radio className="text-[#00ddfa] w-10 h-10 mb-4" />
                  <h3 className="text-2xl font-bold text-white mb-4">Personalized Radios</h3>
                  <p className="text-sm text-[#bac9cd] mb-6 leading-relaxed">
                    AI-curated stations that understand the nuances of Ethiopian musical modes and traditional instruments.
                  </p>
                  <div className="space-y-3">
                    <div className="flex items-center gap-4 bg-[#2a2a2c] p-3 rounded-xl border border-white/5">
                      <div className="w-10 h-10 rounded-lg bg-[#00ddfa]/20 border border-[#00ddfa]/30 flex items-center justify-center">
                        <Radio className="w-5 h-5 text-[#00ddfa]" />
                      </div>
                      <div className="flex-1">
                        <div className="h-2 w-24 bg-[#bac9cd]/30 rounded-full mb-1.5" />
                        <div className="h-2 w-16 bg-[#00ddfa]/60 rounded-full" />
                      </div>
                    </div>
                    <div className="flex items-center gap-4 bg-[#2a2a2c] p-3 rounded-xl opacity-50 border border-white/5">
                      <div className="w-10 h-10 rounded-lg bg-[#353437] flex items-center justify-center">
                        <Sparkles className="w-5 h-5 text-[#bac9cd]" />
                      </div>
                      <div className="flex-1">
                        <div className="h-2 w-20 bg-[#bac9cd]/30 rounded-full mb-1.5" />
                        <div className="h-2 w-28 bg-[#bac9cd]/15 rounded-full" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Global Sync */}
                <div className="md:col-span-8 bg-[#201f22]/60 backdrop-blur-xl border border-[#a2eeff]/10 hover:border-[#00ddfa]/40 rounded-3xl p-8 transition-all overflow-hidden relative group shadow-xl">
                  <div className="flex flex-col md:flex-row gap-8 items-center h-full">
                    <div className="flex-1 relative z-10 space-y-4">
                      <h3 className="text-2xl font-bold text-white">Universal Sync</h3>
                      <p className="text-sm text-[#bac9cd] leading-relaxed">
                        Start listening on your desktop, continue on your phone, and cast to your home system. Your library follows you everywhere.
                      </p>
                      <button
                        onClick={() => setActiveTab('premium')}
                        className="mt-4 flex items-center gap-2 text-[#00ddfa] font-bold text-sm hover:gap-3 transition-all cursor-pointer"
                      >
                        <span>Learn about Premium Sync</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex-1 w-full relative min-h-[180px] flex items-center justify-center">
                      <div className="w-32 h-32 bg-[#00ddfa]/20 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700" />
                      <Smartphone className="w-24 h-24 text-[#00ddfa]/40 group-hover:text-[#00ddfa]/70 transition-all duration-500" />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* High Fidelity Showcase */}
            <section className="bg-[#0e0e10] py-20 border-y border-white/10 -mx-6 px-6">
              <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-16">
                <div className="flex-1 text-left space-y-6">
                  <h2 className="text-3xl md:text-5xl font-extrabold text-white leading-tight">
                    Designed for <span className="text-[#00ddfa]">Clarity</span>
                  </h2>
                  <p className="text-sm md:text-base text-[#bac9cd] leading-relaxed">
                    The Zema library isn't just a list—it's a canvas. Experience your music through a high-fidelity interface that respects the artistry of the creators and the focus of the listeners.
                  </p>
                  <div className="grid grid-cols-2 gap-8 pt-4">
                    <div className="border-l-2 border-[#00ddfa] pl-4 space-y-1">
                      <h4 className="font-bold text-[#00ddfa] text-base">Lossless Audio</h4>
                      <p className="text-xs text-[#bac9cd] uppercase tracking-wider font-mono">Studio Quality Output</p>
                    </div>
                    <div className="border-l-2 border-[#00ddfa] pl-4 space-y-1">
                      <h4 className="font-bold text-[#00ddfa] text-base">Mode Analysis</h4>
                      <p className="text-xs text-[#bac9cd] uppercase tracking-wider font-mono">Cultural Metadata</p>
                    </div>
                  </div>
                </div>
                <div className="flex-1 relative w-full">
                  <div className="relative z-10 bg-[#201f22]/60 backdrop-blur-xl rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
                    <div
                      className="w-full aspect-square bg-cover bg-center"
                      style={{
                        backgroundImage: `url('https://lh3.googleusercontent.com/aida-public/AB6AXuBODa3VZ96KKcVket61g18DzfhHOOvc9lWypmT0FvjffwP1wA6WNQWnmKbap-cJIcb3MiomBsSpa6t-OR-qYXEB7PlVJuosflE94u2YU3ZkRp7oUgSiUd4i1NgWVuJzm52fwh27FRcWYuWUaQzH1LegRJLuIQjUnrEsU9QKY3xwuPaV9iaxHww_u-OIImlRl-Lyvw12zeod1Vvivmf_iZu-h7ApPAE-9uL5md42tTCQaVyprB0ZWzH-YAEqrDoQMyr2ZDbnB8GdnMU')`,
                      }}
                    />
                  </div>
                  {/* Decoration */}
                  <div className="absolute -top-10 -right-10 w-64 h-64 bg-[#00ddfa]/10 rounded-full blur-[100px]" />
                  <div className="absolute -bottom-10 -left-10 w-64 h-64 bg-pink-500/10 rounded-full blur-[100px]" />
                </div>
              </div>
            </section>

            {/* Final CTA */}
            <section className="max-w-7xl mx-auto px-6 text-center">
              <div className="bg-[#201f22]/80 backdrop-blur-2xl py-16 px-8 rounded-[2.5rem] border border-[#00ddfa]/20 relative overflow-hidden shadow-2xl">
                <div className="absolute inset-0 bg-gradient-to-br from-[#00ddfa]/5 to-transparent" />
                <div className="relative z-10 space-y-6">
                  <h2 className="text-3xl md:text-5xl font-extrabold text-white leading-tight">
                    The soul of Ethiopia is waiting.
                  </h2>
                  <p className="text-sm md:text-base text-[#bac9cd] max-w-2xl mx-auto leading-relaxed">
                    Join thousands of curators and listeners who are preserving and celebrating the rich musical heritage of Ethiopia in stunning high fidelity.
                  </p>
                  <div className="flex flex-wrap justify-center gap-4 pt-4">
                    <button
                      onClick={() => {
                        if (user) handleEnterApp();
                        else setShowAuthModal('signup');
                      }}
                      className="px-10 py-4 bg-[#00ddfa] text-[#001f25] font-extrabold rounded-2xl hover:bg-[#00daf6] transition-all active:scale-95 shadow-[0_0_25px_rgba(0,221,250,0.3)] text-sm cursor-pointer"
                    >
                      Get Started for Free
                    </button>
                    <button
                      onClick={() => setActiveTab('premium')}
                      className="px-10 py-4 bg-[#201f22] text-white font-bold rounded-2xl hover:bg-[#2a2a2c] transition-all active:scale-95 border border-white/20 text-sm cursor-pointer"
                    >
                      View Premium Plans
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* TAB 4: PREMIUM PAGE UI (EXACT USER DESIGN)          */}
        {/* ---------------------------------------------------- */}
        {activeTab === 'premium' && (
          <div className="max-w-7xl mx-auto px-6 py-12 space-y-16">
            {/* Header Hero Section */}
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#00ddfa]/10 border border-[#00ddfa]/30 text-[#00ddfa] text-xs font-bold uppercase tracking-wider">
                <Crown className="w-4 h-4 text-[#00ddfa]" />
                <span>Zema Premium | High-Fidelity Ethiopian Sounds</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight leading-tight">
                The Music You Love, <span className="text-[#00ddfa]">Without Limits.</span>
              </h1>
              <p className="text-sm md:text-base text-[#bac9cd] leading-relaxed">
                Support local artists directly, unlock master-quality 24-bit audio streaming, and enjoy zero-data offline caching anywhere in the world.
              </p>

              {/* Billing Cycle Switcher */}
              <div className="inline-flex items-center p-1.5 rounded-2xl bg-[#201f22] border border-white/10 mt-4">
                <button
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${billingCycle === 'monthly' ? 'bg-[#00ddfa] text-[#001f25] shadow-lg' : 'text-[#bac9cd]'
                    }`}
                >
                  Monthly Billing
                </button>
                <button
                  onClick={() => setBillingCycle('yearly')}
                  className={`px-5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${billingCycle === 'yearly' ? 'bg-[#00ddfa] text-[#001f25] shadow-lg' : 'text-[#bac9cd]'
                    }`}
                >
                  <span>Yearly Billing</span>
                  <span className="bg-amber-400 text-zinc-950 text-[9px] font-extrabold px-1.5 py-0.5 rounded-md uppercase">Save 25%</span>
                </button>
              </div>
            </div>

            {/* Subscription Plans Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Plan 1: Free */}
              <div className="bg-[#201f22]/60 backdrop-blur-xl border border-white/10 rounded-3xl p-8 flex flex-col justify-between space-y-8 shadow-xl">
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-white">Zema Free</h3>
                  <p className="text-xs text-[#bac9cd]">Essential Ethiopian streaming with ad-supported playback.</p>
                  <div className="text-3xl font-extrabold text-white">
                    $0 <span className="text-xs font-normal text-[#bac9cd]">/ forever</span>
                  </div>

                  <ul className="space-y-3 pt-4 border-t border-white/10 text-xs text-[#bac9cd]">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Standard 128kbps AAC Audio</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Ad-supported listening</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Up to 50 Offline Tracks</span>
                    </li>
                    <li className="flex items-center gap-2 opacity-50">
                      <Lock className="w-4 h-4 text-zinc-500" />
                      <span>No 24-bit FLAC Master Quality</span>
                    </li>
                  </ul>
                </div>

                <button
                  onClick={() => navToApp('home')}
                  className="w-full py-3 bg-[#131315] hover:bg-white/10 text-white font-bold text-xs rounded-xl border border-white/10 transition-colors cursor-pointer"
                >
                  Current Plan
                </button>
              </div>

              {/* Plan 2: Pro Master (Featured) */}
              <div className="bg-gradient-to-b from-[#00363e] via-[#121b22] to-[#1c1b1d] border-2 border-[#00ddfa] rounded-3xl p-8 flex flex-col justify-between space-y-8 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 bg-[#00ddfa] text-[#001f25] text-[10px] uppercase font-extrabold px-4 py-1.5 rounded-bl-2xl shadow">
                  MOST POPULAR
                </div>

                <div className="space-y-4">
                  <div className="inline-flex items-center gap-1.5 text-[#00ddfa] text-xs font-extrabold">
                    <Star className="w-4 h-4 fill-current" />
                    <span>PRO MASTER</span>
                  </div>
                  <h3 className="text-2xl font-extrabold text-white">Zema Pro Master</h3>
                  <p className="text-xs text-[#bac9cd]">Unrestricted master fidelity, zero ads, and 3x artist royalty contribution.</p>

                  <div className="text-4xl font-extrabold text-white">
                    {billingCycle === 'yearly' ? '$3.75' : '$4.99'}
                    <span className="text-xs font-normal text-[#bac9cd]">/ month (~450 ETB)</span>
                  </div>

                  <ul className="space-y-3 pt-4 border-t border-white/10 text-xs text-white">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#00ddfa]" />
                      <span className="font-bold">24-bit / 192kHz Lossless FLAC Quality</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#00ddfa]" />
                      <span>Zero Ads &amp; Unlimited Skips</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#00ddfa]" />
                      <span>Unlimited Smart Offline Caching</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#00ddfa]" />
                      <span>3x Direct Artist Royalty Multiplier</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#00ddfa]" />
                      <span>Lyria AI Song Generator Unlocked</span>
                    </li>
                  </ul>
                </div>

                <button
                  onClick={() => setShowPaymentModal(true)}
                  className="w-full py-3.5 bg-[#00ddfa] hover:brightness-110 text-[#001f25] font-extrabold text-xs rounded-xl shadow-xl transition-all cursor-pointer hover:scale-[1.02]"
                >
                  Upgrade to Pro Master
                </button>
              </div>

              {/* Plan 3: Family / Diaspora */}
              <div className="bg-[#201f22]/60 backdrop-blur-xl border border-white/10 rounded-3xl p-8 flex flex-col justify-between space-y-8 shadow-xl">
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-white">Diaspora Family Plan</h3>
                  <p className="text-xs text-[#bac9cd]">Up to 6 accounts with full Pro Master privileges worldwide.</p>
                  <div className="text-3xl font-extrabold text-white">
                    {billingCycle === 'yearly' ? '$7.49' : '$9.99'}
                    <span className="text-xs font-normal text-[#bac9cd]">/ month</span>
                  </div>

                  <ul className="space-y-3 pt-4 border-t border-white/10 text-xs text-[#bac9cd]">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>6 Individual Pro Accounts</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Master Audio Quality for All</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Shared Family Mix &amp; Scale Radios</span>
                    </li>
                  </ul>
                </div>

                <button
                  onClick={() => setShowPaymentModal(true)}
                  className="w-full py-3 bg-[#131315] hover:bg-[#00ddfa] hover:text-[#001f25] text-white font-bold text-xs rounded-xl border border-white/10 transition-colors cursor-pointer"
                >
                  Choose Family Plan
                </button>
              </div>
            </div>

            {/* Bento Feature Comparison Grid */}
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-white text-center">Why Upgrade to Zema Pro?</h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-[#201f22]/60 border border-white/10 rounded-2xl p-6 space-y-3 shadow-xl">
                  <div className="w-10 h-10 rounded-xl bg-[#00ddfa]/10 text-[#00ddfa] flex items-center justify-center">
                    <Headphones className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-white">Studio Master Audio</h3>
                  <p className="text-xs text-[#bac9cd] leading-relaxed">
                    Hear every resonance of the Masinko, Kebero, and Washint flute in studio-grade 24-bit depth.
                  </p>
                </div>

                <div className="bg-[#201f22]/60 border border-white/10 rounded-2xl p-6 space-y-3 shadow-xl">
                  <div className="w-10 h-10 rounded-xl bg-[#00ddfa]/10 text-[#00ddfa] flex items-center justify-center">
                    <Shield className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-white">Direct Artist Support</h3>
                  <p className="text-xs text-[#bac9cd] leading-relaxed">
                    Your subscription directly empowers local musicians, ensuring creator sustainability in Ethiopia.
                  </p>
                </div>

                <div className="bg-[#201f22]/60 border border-white/10 rounded-2xl p-6 space-y-3 shadow-xl">
                  <div className="w-10 h-10 rounded-xl bg-[#00ddfa]/10 text-[#00ddfa] flex items-center justify-center">
                    <Zap className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-white">Zero Data Loss</h3>
                  <p className="text-xs text-[#bac9cd] leading-relaxed">
                    Instant offline downloads keep your music playing seamlessly through any network disruption.
                  </p>
                </div>
              </div>
            </div>

            {/* FAQ Section */}
            <div className="max-w-3xl mx-auto space-y-6">
              <h2 className="text-2xl font-bold text-white text-center flex items-center justify-center gap-2">
                <HelpCircle className="w-5 h-5 text-[#00ddfa]" />
                <span>Frequently Asked Questions</span>
              </h2>

              <div className="space-y-3">
                {faqs.map((faq, idx) => (
                  <div
                    key={idx}
                    className="bg-[#201f22]/60 border border-white/10 rounded-2xl overflow-hidden transition-colors"
                  >
                    <button
                      onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                      className="w-full p-5 text-left text-sm font-bold text-white flex justify-between items-center cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      {activeFaq === idx ? <ChevronUp className="w-4 h-4 text-[#00ddfa]" /> : <ChevronDown className="w-4 h-4 text-[#bac9cd]" />}
                    </button>
                    {activeFaq === idx && (
                      <div className="px-5 pb-5 text-xs text-[#bac9cd] leading-relaxed border-t border-white/5 pt-3">
                        {faq.a}
                      </div>
                    )}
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
              Empowering Ethiopian artists and connecting listeners through high-fidelity local streaming.
            </p>
            <div className="flex gap-3 mt-2">
              <a
                href="#"
                onClick={(e) => e.preventDefault()}
                className="w-8 h-8 rounded-full bg-[#353437] flex items-center justify-center text-[#bac9cd] hover:text-[#00daf6] transition-colors"
              >
                <Globe className="w-4 h-4" />
              </a>
              <a
                href="#"
                onClick={(e) => e.preventDefault()}
                className="w-8 h-8 rounded-full bg-[#353437] flex items-center justify-center text-[#bac9cd] hover:text-[#00daf6] transition-colors"
              >
                <Radio className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <h4 className="font-bold text-white text-sm mb-2">Platform</h4>
            <button
              onClick={() => setActiveTab('discover')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              Discover
            </button>
            <button
              onClick={() => setActiveTab('trending')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              Trending
            </button>
            <button
              onClick={() => setActiveTab('library')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              Library
            </button>
            <button
              onClick={() => setActiveTab('premium')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              Premium Plans
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <h4 className="font-bold text-white text-sm mb-2">For Artists</h4>
            <button
              onClick={() => navToApp('artist-studio')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              Artist Portal
            </button>
            <button
              onClick={() => navToApp('artist-studio')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              Distribution
            </button>
            <button
              onClick={() => navToApp('artist-studio')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              Promotion
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <h4 className="font-bold text-white text-sm mb-2">Legal</h4>
            <button
              onClick={() => navToApp('settings')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              onClick={() => navToApp('settings')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              Terms of Service
            </button>
            <button
              onClick={() => navToApp('settings')}
              className="text-left text-[#bac9cd] hover:text-[#00daf6] text-xs transition-colors cursor-pointer"
            >
              Help Center
            </button>
          </div>
        </div>

        <div className="border-t border-white/5 py-6 px-8 text-center text-[#bac9cd] text-xs">
          <p>© 2026 Zema Music Streaming. All rights reserved.</p>
        </div>
      </footer>

      {/* Modal: Create Playlist */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-sm bg-[#1c1b1d] border border-white/10 rounded-2xl p-6 space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-white">Create New Ethiopian Playlist</h3>
            <input
              type="text"
              value={newPlaylistTitle}
              onChange={(e) => setNewPlaylistTitle(e.target.value)}
              placeholder="e.g. Traditional Guragigna & Tizita"
              className="w-full px-4 py-2.5 bg-[#131315] border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-[#00ddfa]"
            />
            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleCreatePlaylist}
                className="flex-1 py-2.5 bg-[#00ddfa] hover:bg-[#00daf6] text-[#001f25] text-xs font-bold rounded-xl cursor-pointer"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Payment Upgrade */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-[#1c1b1d] border border-[#00ddfa]/30 rounded-3xl p-6 space-y-6 shadow-2xl">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-[#00ddfa]" />
                <h3 className="text-base font-extrabold text-white">Upgrade to Zema Pro Master</h3>
              </div>
              <button
                onClick={() => setShowPaymentModal(false)}
                className="text-[#bac9cd] hover:text-white text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 bg-[#131315] p-4 rounded-2xl border border-white/10 text-xs">
              <div className="flex justify-between text-white font-bold">
                <span>Zema Pro Master ({billingCycle})</span>
                <span className="text-[#00ddfa]">{billingCycle === 'yearly' ? '$45.00 / yr' : '$4.99 / mo'}</span>
              </div>
              <p className="text-[#bac9cd] text-[11px]">Instant access to 24-bit/192kHz audio, unlimited offline sync, and zero ads.</p>
            </div>

            <div className="space-y-3">
              <label className="text-xs font-bold text-white block">Select Payment Method</label>
              <div className="grid grid-cols-2 gap-3">
                <button className="p-3 rounded-xl bg-[#201f22] border border-[#00ddfa] text-xs font-bold text-white flex items-center gap-2 cursor-pointer">
                  <div className="w-2 h-2 rounded-full bg-[#00ddfa]" />
                  <span>Telebirr</span>
                </button>
                <button className="p-3 rounded-xl bg-[#201f22] border border-white/10 text-xs font-bold text-[#bac9cd] hover:text-white flex items-center gap-2 cursor-pointer">
                  <span>CBE Birr</span>
                </button>
                <button className="p-3 rounded-xl bg-[#201f22] border border-white/10 text-xs font-bold text-[#bac9cd] hover:text-white flex items-center gap-2 cursor-pointer">
                  <span>Chapa</span>
                </button>
                <button className="p-3 rounded-xl bg-[#201f22] border border-white/10 text-xs font-bold text-[#bac9cd] hover:text-white flex items-center gap-2 cursor-pointer">
                  <span>Credit Card / PayPal</span>
                </button>
              </div>
            </div>

            <button
              onClick={() => {
                alert('Pro Master Subscription successfully activated!');
                setShowPaymentModal(false);
              }}
              className="w-full py-3.5 bg-[#00ddfa] text-[#001f25] font-extrabold text-xs rounded-xl shadow-xl hover:scale-[1.02] transition-transform cursor-pointer"
            >
              Confirm &amp; Activate Pro
            </button>
          </div>
        </div>
      )}

      {/* Modal: Login / Sign Up */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#131315]/70 backdrop-blur-md animate-in fade-in duration-300">
          <div className="w-full max-w-md relative">
            {/* Close Button */}
            <button
              onClick={() => setShowAuthModal(null)}
              className="absolute -top-12 right-0 md:-right-12 text-[#bac9cd] hover:text-[#00daf6] transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[32px]">close</span>
            </button>

            {/* Glass Authentication Card */}
            <div className="glass-card rounded-2xl p-8 md:p-10 shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-8 duration-500">
              {/* Branding & Heading */}
              <div className="flex flex-col items-center mb-8 text-center">
                <img
                  alt="Zema Brand"
                  className="h-20 w-auto mb-6 mx-auto"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuA-2c86O9Qeobt607xCOsetHQ5C5QXBiTW9ZJwLvSYj_bNy06hUoE8qQUhIkd5yMN7Jx6WlFD2lzk-tSgZYdDARZlk1JxV4ZFgT2WlwWqP6IO_sd1bavPV1nRA5KXBH59RL0mZ0MwQD-8oKzh6fkJ-TvkmEtydvKkUT-tvjxZfx44rmJSeltH0cXqbmisGOckDMXsuBROUENH3elPYj-frvFF_WbKpmE9Upi0YJiZQ-XHQ-aJNZ9Cf16ojB013nCaxqY8JrQJ584f8"
                />
                <h1 className="font-headline-md text-headline-md font-bold text-[#e5e1e4] mb-2 text-center">
                  {showAuthModal === 'login' ? 'Sign In to Zema' : 'Create your Zema account'}
                </h1>
                <p className="font-body-md text-body-md text-[#bac9cd] text-center">
                  {showAuthModal === 'login'
                    ? 'Enter your details to access your library'
                    : 'Experience music like never before'}
                </p>
              </div>

              {authError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-xs font-medium mb-6">
                  {authError}
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleAuthSubmit} className="w-full space-y-4">
                {/* Full Name field - only for Sign Up */}
                {showAuthModal === 'signup' && (
                  <div className="space-y-1">
                    <label className="font-label-sm text-label-sm text-[#bac9cd] uppercase tracking-wider ml-1 block">
                      FULL NAME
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
                        className="w-full bg-[#353437] border-none border-b-2 border-transparent focus:border-[#00DDFA] focus:ring-0 rounded-lg pl-12 pr-4 py-3 text-[#e5e1e4] placeholder-[#859397]/50 transition-all text-sm outline-none"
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
                      className="w-full bg-[#353437] border-none border-b-2 border-transparent focus:border-[#00DDFA] focus:ring-0 rounded-lg pl-12 pr-4 py-3 text-[#e5e1e4] placeholder-[#859397]/50 transition-all text-sm outline-none"
                    />
                  </div>
                </div>

                {/* Password field */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center mb-1">
                    <label className="font-label-sm text-label-sm text-[#bac9cd] uppercase tracking-wider ml-1">
                      PASSWORD
                    </label>
                    {showAuthModal === 'login' && (
                      <button
                        type="button"
                        onClick={() => alert('Password reset details sent if account exists.')}
                        className="font-label-sm text-label-sm text-[#00DDFA] hover:underline cursor-pointer"
                      >
                        Forgot password?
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
                      className="w-full bg-[#353437] border-none border-b-2 border-transparent focus:border-[#00DDFA] focus:ring-0 rounded-lg pl-12 pr-12 py-3 text-[#e5e1e4] placeholder-[#859397]/50 transition-all text-sm outline-none"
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

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full bg-[#00DDFA] text-[#001f25] py-4 rounded-xl font-bold text-lg hover:brightness-110 active:scale-[0.98] transition-all shadow-lg shadow-[#00DDFA]/10 mt-2 cursor-pointer"
                >
                  {isSubmittingAuth
                    ? 'Processing...'
                    : showAuthModal === 'login'
                      ? 'Sign In'
                      : 'Create Account'}
                </button>
              </form>

              {/* Disclaimer (only for Sign Up) */}
              {showAuthModal === 'signup' && (
                <p className="font-label-sm text-label-sm text-[#bac9cd] text-center mt-6 leading-relaxed">
                  By signing up, you agree to our{' '}
                  <a href="#" onClick={(e) => e.preventDefault()} className="text-[#00DDFA] hover:underline transition-all">
                    Terms
                  </a>{' '}
                  and{' '}
                  <a href="#" onClick={(e) => e.preventDefault()} className="text-[#00DDFA] hover:underline transition-all">
                    Privacy Policy
                  </a>
                  .
                </p>
              )}

              {/* Divider */}
              <div className="flex items-center w-full my-6">
                <div className="flex-grow h-[1px] bg-[#3b494c]/60"></div>
                <span className="px-4 font-label-sm text-label-sm text-[#bac9cd] whitespace-nowrap uppercase">
                  {showAuthModal === 'login' ? 'OR CONTINUE WITH' : 'Or sign up with'}
                </span>
                <div className="flex-grow h-[1px] bg-[#3b494c]/60"></div>
              </div>

              {/* Social buttons */}
              <div className="grid grid-cols-2 gap-4 w-full">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSubmittingAuth}
                  className="flex items-center justify-center gap-2 py-3 px-4 bg-[#201f22] rounded-xl border border-[#3b494c]/60 hover:bg-[#353437] transition-colors group cursor-pointer"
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
                  className="flex items-center justify-center gap-2 py-3 px-4 bg-[#201f22] rounded-xl border border-[#3b494c]/60 hover:bg-[#353437] transition-colors group cursor-pointer"
                >
                  <svg className="w-5 h-5 fill-[#e5e1e4] group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                    <path d="M17.05 20.28c-.96 0-2.04-.6-3.23-.6-1.23 0-2.34.61-3.23.61-1.4 0-4.08-1.99-4.08-5.74 0-3.66 2.37-5.59 4.62-5.59.91 0 1.94.57 2.68.57.69 0 1.83-.62 2.9-.62 1.12 0 2.21.43 2.98 1.18-.1.08-1.85 1.54-1.85 3.75 0 2.68 2.26 3.61 2.31 3.63-.02.05-.36 1.25-1.25 2.53-.78 1.12-1.58 2.26-2.85 2.28zm-2.45-14.73c.75-.92 1.25-2.2 1.25-3.48 0-.17-.02-.34-.05-.5-1.2.05-2.66.81-3.52 1.82-.74.85-1.39 2.16-1.39 3.42 0 .19.03.37.07.49 1.34.1 2.7-.49 3.64-1.75z"></path>
                  </svg>
                  <span className="font-body-md text-[#e5e1e4] text-sm font-medium">Apple</span>
                </button>
              </div>

              {/* Toggle mode footer */}
              <div className="mt-8 text-center">
                <p className="font-body-md text-[#bac9cd]">
                  {showAuthModal === 'login' ? "Don't have an account?" : 'Already have an account?'}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError('');
                      setShowAuthModal(showAuthModal === 'login' ? 'signup' : 'login');
                    }}
                    className="text-[#00DDFA] font-bold hover:underline transition-all ml-1 cursor-pointer"
                  >
                    {showAuthModal === 'login' ? 'Sign Up' : 'Sign In'}
                  </button>
                </p>

                {/* Register as Artist CTA */}
                <div className="mt-4 pt-4 border-t border-[#3b494c]/40">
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
                    <span>Are you a Creator? Register as an Artist</span>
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
