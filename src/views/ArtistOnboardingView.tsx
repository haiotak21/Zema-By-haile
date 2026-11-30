import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ApplicationStatus, type MyApplication } from './artist/ApplicationStatus';

interface ArtistOnboardingViewProps {
  onComplete: () => void;
  onCancel?: () => void;
  onSwitchToLogin?: () => void;
}

export const ArtistOnboardingView: React.FC<ArtistOnboardingViewProps> = ({
  onComplete,
  onCancel,
  onSwitchToLogin,
}) => {
  const { registerArtist, loginWithGoogle, user } = useAuth();

  // Someone who already applied sees the status of that application instead of the form.
  const [existing, setExisting] = useState<MyApplication | null>(null);
  const [reapply, setReapply] = useState(false);
  useEffect(() => {
    if (!user || user.role === 'guest') return;
    fetch('/api/artist/application')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setExisting(d?.application ?? null))
      .catch(() => {});
  }, [user?.id]);

  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1 State
  const [fullName, setFullName] = useState('');
  const [stageName, setStageName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Step 2 State
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [bio, setBio] = useState('');
  const [selectedGenres, setSelectedGenres] = useState<string[]>(['Tizita', 'Ethio-Jazz']);
  const [customGenre, setCustomGenre] = useState('');
  const [showCustomGenreInput, setShowCustomGenreInput] = useState(false);

  // Step 3 State
  const [instagram, setInstagram] = useState('');
  const [tiktok, setTiktok] = useState('');
  const [facebook, setFacebook] = useState('');
  const [portfolioLink, setPortfolioLink] = useState('');
  const [idDocumentName, setIdDocumentName] = useState<string | null>(null);
  const [idDocument, setIdDocument] = useState<File | null>(null);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableGenres = [
    'Ethio-Jazz',
    'Tizita',
    'Amharic Pop',
    'Ethio-Electronic',
    'Gonder Music',
    'Traditional',
    'Hip-Hop',
  ];

  const handleStep1Submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) {
      setErrorMessage('Please provide your name and email address.');
      return;
    }
    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters.');
      return;
    }
    setErrorMessage('');
    setStep(2);
  };

  const handleGoogleAuth = async () => {
    try {
      setIsSubmitting(true);
      setErrorMessage('');
      const googleUser = await loginWithGoogle();
      if (!fullName) setFullName(googleUser.name);
      if (!email) setEmail(googleUser.email);
      setStep(2);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Google sign-in failed. Please try again or use email.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setPhotoPreview(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleGenre = (genre: string) => {
    if (selectedGenres.includes(genre)) {
      setSelectedGenres(selectedGenres.filter((g) => g !== genre));
    } else {
      setSelectedGenres([...selectedGenres, genre]);
    }
  };

  const handleAddCustomGenre = () => {
    if (customGenre.trim() && !selectedGenres.includes(customGenre.trim())) {
      setSelectedGenres([...selectedGenres, customGenre.trim()]);
      setCustomGenre('');
      setShowCustomGenreInput(false);
    }
  };

  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setErrorMessage('The ID document is too large (max 8 MB). Try a smaller photo or a PDF.');
      return;
    }
    setErrorMessage('');
    setIdDocument(file);
    setIdDocumentName(file.name);
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreedToTerms) {
      setErrorMessage('You must agree to the Terms & Artist Agreement to complete registration.');
      return;
    }
    if (!idDocument) {
      setErrorMessage('Please upload proof of identity (passport, ID card or official artist document).');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage('');
      await registerArtist({
        fullName: fullName || 'Ethiopian Musician',
        stageName: stageName || fullName || 'Zema Artist',
        email: email.trim(),
        password,
        avatarUrl: photoPreview || undefined,
        bio,
        genres: selectedGenres,
        socials: { instagram, tiktok, facebook },
        portfolioLink,
        idDocument,
      });
      onComplete();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to complete registration');
    } finally {
      setIsSubmitting(false);
    }
  };

  // =========================================================================
  // STEP 1: CREATE ARTIST PROFILE (Split Screen)
  // =========================================================================
  if (existing && !reapply) {
    return <ApplicationStatus application={existing} onBack={onCancel} onReapply={() => setReapply(true)} onChanged={setExisting} />;
  }

  if (step === 1) {
    return (
      <div className="flex min-h-screen bg-[#131315] text-[#e5e1e4] font-sans overflow-x-hidden selection:bg-[#00ddfa] selection:text-black">
        {/* Split Screen: Left (Content/Form) */}
        <main className="w-full lg:w-1/2 flex flex-col p-8 md:p-12 lg:p-20 overflow-y-auto">
          {/* Brand Header */}
          <div className="flex items-center justify-between mb-12">
            <div className="flex items-center gap-3">
              <img
                alt="Zema Logo"
                className="h-14 w-auto"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuBO-mARj64kC2OowoPrqgi0lXDMIYSxy1iJiScxvSMqWwyOUBjuA2-PIpbzw4jv0WaNbPGlBRtid04i2BQ3h0YIlnyhPplLvV9xmYOvMxrgEQX8VnvcJvCVRCDwTEprFCtXAyJBv6dlY_qGH8lHlvVfiUSRAuIBLO-kaUxMkfR4KophlyMwjJXJnExeWzUNMJAa_XIx5ksMpSGePWv4TgFvd7t1IbOgCoC8M9jtn3dEfbI89_FVrXdsHNIbospIVCyI7H-vaz5kNWw"
              />
              <span className="font-bold text-2xl text-[#aef0ff] tracking-tight">Artist Studio</span>
            </div>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="text-xs font-medium text-[#bac9cd] hover:text-white transition-colors cursor-pointer"
              >
                Back to Zema
              </button>
            )}
          </div>

          {/* Onboarding Progress */}
          <div className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <span className="font-mono text-xs text-[#aef0ff] uppercase tracking-widest">
                Onboarding Journey
              </span>
              <span className="font-mono text-xs text-[#bac9cd]">Step 1 of 3</span>
            </div>
            <div className="flex gap-2 h-1 w-full bg-[#201f22] rounded-full overflow-hidden">
              <div className="w-1/3 bg-[#00ddfa] rounded-full h-full shadow-[0_0_10px_rgba(0,221,250,0.3)]" />
              <div className="w-1/3 bg-[#353437] h-full" />
              <div className="w-1/3 bg-[#353437] h-full" />
            </div>
          </div>

          {/* Headline */}
          <div className="mb-10">
            <h1 className="text-3xl md:text-4xl font-bold mb-4 text-white">Create Your Artist Profile</h1>
            <p className="text-base text-[#bac9cd] max-w-lg">
              Join a global community of elite musicians. Tell us who you are so we can start building your digital presence.
            </p>
          </div>

          {errorMessage && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-xs font-medium mb-6">
              {errorMessage}
            </div>
          )}

          {/* Social Sign On */}
          <div className="grid grid-cols-2 gap-4 mb-8">
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={isSubmitting}
              className="flex items-center justify-center gap-3 bg-[#201f22] py-3.5 px-4 rounded-xl border border-[#3b494c]/60 hover:bg-[#353437] transition-all active:scale-95 cursor-pointer"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 12-4.53z" fill="#EA4335" />
              </svg>
              <span className="font-mono text-xs text-[#e5e1e4]">Continue with Google</span>
            </button>
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={isSubmitting}
              className="flex items-center justify-center gap-3 bg-[#201f22] py-3.5 px-4 rounded-xl border border-[#3b494c]/60 hover:bg-[#353437] transition-all active:scale-95 cursor-pointer"
            >
              <svg className="w-5 h-5 fill-white" viewBox="0 0 384 512" xmlns="http://www.w3.org/2000/svg">
                <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
              </svg>
              <span className="font-mono text-xs text-[#e5e1e4]">Continue with Apple</span>
            </button>
          </div>

          <div className="flex items-center gap-4 mb-8">
            <div className="h-px flex-1 bg-[#3b494c]/60" />
            <span className="font-mono text-[11px] text-[#bac9cd] uppercase tracking-tighter">or sign up with email</span>
            <div className="h-px flex-1 bg-[#3b494c]/60" />
          </div>

          {/* Onboarding Form */}
          <form onSubmit={handleStep1Submit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex flex-col gap-2">
                <label className="font-mono text-xs text-[#bac9cd] ml-1">Full Name</label>
                <div className="relative">
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Abel Tesfaye"
                    className="w-full bg-[#353437]/30 border-b border-[#3b494c] py-4 px-2 text-[#e5e1e4] focus:border-[#00ddfa] outline-none transition-colors placeholder:text-[#bac9cd]/40 text-sm"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <label className="font-mono text-xs text-[#bac9cd] ml-1">Artist/Stage Name</label>
                <div className="relative">
                  <input
                    type="text"
                    value={stageName}
                    onChange={(e) => setStageName(e.target.value)}
                    placeholder="The Weeknd"
                    className="w-full bg-[#353437]/30 border-b border-[#3b494c] py-4 px-2 text-[#e5e1e4] focus:border-[#00ddfa] outline-none transition-colors placeholder:text-[#bac9cd]/40 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="font-mono text-xs text-[#bac9cd] ml-1">Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="artist@zema.studio"
                  className="w-full bg-[#353437]/30 border-b border-[#3b494c] py-4 px-2 text-[#e5e1e4] focus:border-[#00ddfa] outline-none transition-colors placeholder:text-[#bac9cd]/40 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="font-mono text-xs text-[#bac9cd] ml-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-[#353437]/30 border-b border-[#3b494c] py-4 px-2 text-[#e5e1e4] focus:border-[#00ddfa] outline-none transition-colors placeholder:text-[#bac9cd]/40 text-sm pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#bac9cd] cursor-pointer hover:text-[#00ddfa] transition-colors"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <div className="pt-4">
              <button
                type="submit"
                className="w-full bg-[#00ddfa] text-[#001f25] py-4 px-8 rounded-full font-bold text-base flex items-center justify-center gap-3 hover:brightness-110 active:scale-[0.98] transition-all shadow-[0_12px_24px_rgba(0,221,250,0.2)] cursor-pointer"
              >
                <span>Create Artist Account</span>
                <span className="material-symbols-outlined">arrow_forward</span>
              </button>
            </div>

            <p className="text-center text-sm text-[#bac9cd]">
              Already have an account?{' '}
              <button
                type="button"
                onClick={onSwitchToLogin || onCancel}
                className="text-[#00ddfa] font-bold hover:underline underline-offset-4 cursor-pointer"
              >
                Log in
              </button>
            </p>
          </form>

          <footer className="mt-auto pt-12 flex justify-between text-[#bac9cd] font-mono text-xs">
            <span>© 2024 Zema Artist Network</span>
            <div className="flex gap-4">
              <a className="hover:text-[#00ddfa]" href="#">Terms</a>
              <a className="hover:text-[#00ddfa]" href="#">Privacy</a>
            </div>
          </footer>
        </main>

        {/* Split Screen: Right (Visual) */}
        <aside className="hidden lg:block lg:w-1/2 relative overflow-hidden bg-[#0e0e10]">
          <div className="absolute inset-0 z-0">
            <img
              alt="Ethiopian Musician Studio"
              className="w-full h-full object-cover grayscale opacity-60 mix-blend-luminosity"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuCevvYs_eaEUHIWm1a3_AZW0EqJQ1npEY93Z4YV6qjr7QeehkXN8g_Kr4qKLXasr6q21Ok4NS9nBI3j_yoPjSCbJOvIek0Ar_88yIL_PKTlKvYVJYr2qC59r67j2ogpiFph32hylnT38fUt2GaVcDNNxkM2q-4aTHbgplVSztqURQ_bWdj3hLp1HfGc_zA7Tpv9Ho0kj1zP_Iuc4FmD7H1zwPbAgFt62TfoKX6u1XnSYJE4oIWSybtLeeuAWtYV2bH9vctBfpX6BOo"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-tr from-[#131315] via-transparent to-[#00ddfa]/10" />

          {/* Floating Glass Content */}
          <div className="absolute bottom-20 left-12 right-12 glass-card p-8 rounded-3xl z-10 border-l-4 border-l-[#00ddfa]">
            <div className="flex items-center gap-4 mb-6">
              <div className="flex -space-x-4">
                <img
                  className="w-12 h-12 rounded-full border-2 border-[#0e0e10] object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuDUwElcA9tYnpXyOxvALEr3GQxnyFFZHTvchsKC_PwQcYxQOKsgEQ9NXJJUML-GrdDSk_NCLFFIWsUEydLRr2rx2gtQjJxsXw-FTjMN99elQFUUim_DovD2nmE2Q9irzVZ-D9h6J3Vuexbz8AFGbuxXooRMmyyHVPb6bP0ZK6jHexelBzNJIlhKUKVgludfJsTJvgxi_b15KAn0bx43bJJMfaYKYtVeh4ki6FGoCjutQ0tgXvQhq5ZbAqNDLC8JLq1L9PS414HrYFY"
                  alt="Artist 1"
                />
                <img
                  className="w-12 h-12 rounded-full border-2 border-[#0e0e10] object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuAg9T0F9CtObcuNqTmsO8YT1v5WbTvlgJBSQ71sNpm_sahK-pRIh0FgVGdpI9sU2JHf-IZrveOYk6qmpHn7xMYWmy4QYoEw1WfCLNwiixwZv4hvzbN8XJY00K1J3snpqofmo17oHQaCablZO8kv3x6jPXR61GB2UOIy2Imj7UkkYuUWtIUxJCXms5WTqL50f9BrZJFB187UcPQ8ZptFxHe2jJ1rar4RdpYf6jnLls1OOLTlxm0RqcTGFDS1nCSK7GglGVobHzEaQtE"
                  alt="Artist 2"
                />
                <img
                  className="w-12 h-12 rounded-full border-2 border-[#0e0e10] object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuABo4WuTgD9NA_w1wiBo-D3Ngozn35pp0F9rHuRIT89cr-XxJ86Enixs7HIuIHbgElB70SE-3Isyf6f1hsaxT0ppwxdsxyR_Ucvs9ZJ_dkOTYR-u8aPqk1U4OU8YZOmalJgHjfDbo8A44NGeAzDnbOpOOzfItiWYztEdaC3bpnRz9C2esJ7eLtqCVmKqlXXyiJfDnNhing9W0vGK1ywunZ02JHT8xQuY4t9nIcjnQ28ThhbSWJFDyfj99oj6TksTRRqWtP7rz3LAdA"
                  alt="Artist 3"
                />
              </div>
              <span className="text-sm text-[#e5e1e4]">Joined by 1,200+ local artists this month</span>
            </div>
            <h2 className="text-2xl text-white leading-tight mb-4 italic font-bold">
              "Zema didn't just give me a platform; it gave me an identity in the digital age."
            </h2>
            <div className="flex items-center gap-2 text-[#aef0ff] font-mono text-xs tracking-widest uppercase">
              <span className="w-8 h-px bg-[#00ddfa]" />
              Sintayehu Tesfaye, Contemporary Jazz
            </div>
          </div>

          {/* Floating UI Accents */}
          <div className="absolute top-12 right-12 glass-card px-6 py-3 rounded-full flex items-center gap-3 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-[#00ddfa] shadow-[0_0_8px_#00ddfa]" />
            <span className="font-mono text-xs text-white">Live in 12 African Hubs</span>
          </div>
        </aside>
      </div>
    );
  }

  // =========================================================================
  // STEP 2: DEFINE YOUR IDENTITY (Profile Setup Bento Grid)
  // =========================================================================
  if (step === 2) {
    return (
      <div className="bg-[#0e0e10] text-[#e5e1e4] font-sans overflow-x-hidden min-h-screen relative select-none">
        <div className="relative min-h-screen flex flex-col items-center pt-8 pb-16 px-4 md:px-8 max-w-7xl mx-auto">
          {/* Header Section */}
          <header className="w-full mb-8 flex flex-col items-center">
            <img
              alt="Zema Brand Logo"
              className="h-12 md:h-16 mb-6 object-contain"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuCfzW9tm2zZp0CK3YJQyUV5SLXCbWtd8S4JskNqvg-kNTi-EFRcKYF1LNlT4uGkI97So0s6K3sHOaXiGyPgQN4DHME5HqvMUZ0C9uI_9ruUOqAZoTCxUYr1b95mRJ-pk7rUwbOm32XkK3BKYT42QiUh2_NgH8OPYCdDS87SPYlQ3A6Uom60R7IybFQ-lvA1kt9fJHZUPRBFOs4vnf0WRUwW-RKMNuT4dGFtxPltVa4bmXZrxoOb0wKmUW4Tf5PjX_G-_62ZyhNFDLdWKA"
            />
            <div className="w-full max-w-xl mb-4">
              <div className="flex justify-between items-center mb-2">
                <span className="font-mono text-xs text-[#bac9cd] uppercase tracking-widest">
                  Step 2 of 3
                </span>
                <span className="font-mono text-xs text-[#aef0ff]">66% Complete</span>
              </div>
              <div className="h-1 w-full bg-[#353437] rounded-full overflow-hidden">
                <div className="h-full bg-[#00ddfa] rounded-full transition-all duration-500" style={{ width: '66%' }} />
              </div>
            </div>
            <h1 className="text-3xl md:text-5xl font-bold text-white text-center mt-4">
              Define Your Identity
            </h1>
            <p className="text-base text-[#bac9cd] text-center max-w-lg mt-2">
              Let listeners know who you are and what makes your sound unique.
            </p>
          </header>

          {/* Main Content Bento Grid */}
          <main className="w-full grid grid-cols-12 gap-6 mt-4">
            {/* Profile Photo Section (Bento: spans 5) */}
            <div className="col-span-12 md:col-span-5 glass-card p-8 rounded-2xl flex flex-col items-center justify-center text-center">
              <div className="relative group cursor-pointer">
                <label htmlFor="photo-input" className="cursor-pointer block">
                  <div className="w-48 h-48 rounded-full border-2 border-dashed border-[#859397] flex items-center justify-center overflow-hidden transition-all duration-300 group-hover:border-[#00ddfa]">
                    {photoPreview ? (
                      <img src={photoPreview} alt="Artist Preview" className="w-full h-full object-cover" />
                    ) : (
                      <div className="absolute inset-0 bg-[#201f22] flex flex-col items-center justify-center group-hover:bg-[#353437] transition-colors">
                        <span className="material-symbols-outlined text-4xl text-[#bac9cd] group-hover:text-[#00ddfa] mb-2">
                          account_circle
                        </span>
                        <span className="font-mono text-xs text-[#bac9cd]">Click to upload</span>
                      </div>
                    )}
                  </div>
                  <div className="absolute -bottom-2 -right-2 bg-[#00ddfa] text-[#001f25] p-3 rounded-full shadow-lg active:scale-95 transition-transform">
                    <span className="material-symbols-outlined text-base">add_a_photo</span>
                  </div>
                </label>
                <input
                  id="photo-input"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </div>

              <div className="mt-8">
                <h3 className="text-xl font-bold text-white mb-2">Profile Photo</h3>
                <p className="font-mono text-xs text-[#bac9cd] mb-6">
                  High quality square images recommended (2000x2000px)
                </p>
                <label
                  htmlFor="photo-input"
                  className="inline-block px-6 py-2.5 border border-[#859397] rounded-full font-mono text-xs text-white hover:bg-[#353437] transition-all cursor-pointer"
                >
                  {photoPreview ? 'Change Photo' : 'Upload Photo'}
                </label>
              </div>
            </div>

            {/* Bio & Genre Section (Bento: spans 7) */}
            <div className="col-span-12 md:col-span-7 space-y-6">
              {/* Bio Card */}
              <div className="glass-card p-8 rounded-2xl">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#00ddfa]">description</span>
                    Artist Bio
                  </h3>
                  <span className="font-mono text-xs text-[#bac9cd]">
                    {bio.length} / 500
                  </span>
                </div>
                <textarea
                  maxLength={500}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell your story. Where did your journey begin?"
                  className="w-full bg-[#201f22] border border-[#3b494c] rounded-xl p-4 text-sm text-white focus:ring-1 focus:ring-[#00ddfa] focus:border-[#00ddfa] outline-none transition-all min-h-[160px] resize-none"
                />
              </div>

              {/* Musical Identity Card */}
              <div className="glass-card p-8 rounded-2xl">
                <h3 className="text-xl font-bold text-white flex items-center gap-2 mb-6">
                  <span className="material-symbols-outlined text-[#00ddfa]">analytics</span>
                  Musical Identity
                </h3>
                <p className="font-mono text-xs text-[#bac9cd] mb-4 uppercase tracking-tighter">
                  Primary Genres
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {availableGenres.map((genre) => {
                    const isSelected = selectedGenres.includes(genre);
                    return (
                      <button
                        key={genre}
                        type="button"
                        onClick={() => toggleGenre(genre)}
                        className={`px-4 py-2 rounded-full font-mono text-xs border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#00ddfa] text-[#001f25] border-[#00ddfa] font-bold shadow-sm shadow-[#00ddfa]/20'
                            : 'bg-[#201f22] text-[#e5e1e4] border-[#3b494c] hover:border-[#00ddfa] hover:text-[#00ddfa]'
                        }`}
                      >
                        {genre}
                      </button>
                    );
                  })}

                  {/* Render custom added genres */}
                  {selectedGenres
                    .filter((g) => !availableGenres.includes(g))
                    .map((genre) => (
                      <button
                        key={genre}
                        type="button"
                        onClick={() => toggleGenre(genre)}
                        className="px-4 py-2 rounded-full font-mono text-xs bg-[#00ddfa] text-[#001f25] border border-[#00ddfa] font-bold cursor-pointer"
                      >
                        {genre} ×
                      </button>
                    ))}

                  {/* Add Custom Genre Button */}
                  {showCustomGenreInput ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={customGenre}
                        onChange={(e) => setCustomGenre(e.target.value)}
                        placeholder="New Genre..."
                        className="bg-[#201f22] border border-[#00ddfa] rounded-full px-3 py-1.5 text-xs text-white outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomGenre}
                        className="px-3 py-1.5 bg-[#00ddfa] text-[#001f25] font-bold rounded-full text-xs cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowCustomGenreInput(true)}
                      className="p-2 px-3 rounded-full border border-dashed border-[#3b494c] font-mono text-xs text-[#bac9cd] hover:border-[#00ddfa] hover:text-[#00ddfa] transition-all cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm leading-none">add</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Guidelines Sidebar (Bento: spans 4) */}
            <aside className="col-span-12 md:col-span-4 glass-card p-8 rounded-2xl">
              <h3 className="text-xl font-bold text-white flex items-center gap-2 mb-6">
                <span className="material-symbols-outlined text-[#00ddfa]">verified</span>
                Artist Guidelines
              </h3>
              <ul className="space-y-6">
                <li className="flex gap-4">
                  <span className="material-symbols-outlined text-[#bac9cd] flex-shrink-0">
                    photo_library
                  </span>
                  <div>
                    <p className="font-mono text-xs font-bold text-white">Image Rights</p>
                    <p className="text-xs text-[#bac9cd] mt-1">
                      Ensure you own the rights to all uploaded photography and cover art.
                    </p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="material-symbols-outlined text-[#bac9cd] flex-shrink-0">
                    translate
                  </span>
                  <div>
                    <p className="font-mono text-xs font-bold text-white">Local Preservation</p>
                    <p className="text-xs text-[#bac9cd] mt-1">
                      Include Ge'ez scripts in your bio if it helps preserve your artistic authenticity.
                    </p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="material-symbols-outlined text-[#bac9cd] flex-shrink-0">
                    gavel
                  </span>
                  <div>
                    <p className="font-mono text-xs font-bold text-white">No Self-Promotion</p>
                    <p className="text-xs text-[#bac9cd] mt-1">
                      Avoid links to external stores or social platforms in your bio; we'll add those in Step 3.
                    </p>
                  </div>
                </li>
              </ul>
              <div className="mt-8 pt-6 border-t border-[#3b494c]/60">
                <div className="flex items-center gap-3 bg-[#00ddfa]/10 p-4 rounded-xl border border-[#00ddfa]/20">
                  <span className="material-symbols-outlined text-[#00ddfa]">lightbulb</span>
                  <p className="font-mono text-xs text-[#aef0ff]">
                    Pro Tip: Artists with clear bios get 40% more discovery in Review Queue.
                  </p>
                </div>
              </div>
            </aside>

            {/* Completion/Next Card (Bento: spans 8) */}
            <div className="col-span-12 md:col-span-8 glass-card p-8 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-6">
                <div className="w-14 h-14 rounded-xl bg-[#353437] flex items-center justify-center">
                  <span className="material-symbols-outlined text-3xl text-[#00ddfa]">
                    auto_awesome
                  </span>
                </div>
                <div>
                  <h4 className="text-xl font-bold text-white">Ready for Review?</h4>
                  <p className="text-sm text-[#bac9cd]">Next step: Link your socials and banking info.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="w-full md:w-auto px-8 py-4 bg-[#00ddfa] text-[#001f25] rounded-full font-bold text-base flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition-all shadow-[0_0_20px_rgba(0,221,250,0.15)] cursor-pointer"
              >
                <span>Continue to Step 3</span>
                <span className="material-symbols-outlined">arrow_forward</span>
              </button>
            </div>
          </main>

          <footer className="w-full mt-12 py-6 border-t border-[#3b494c]/30 flex justify-between items-center opacity-60 text-xs font-mono">
            <p>© 2024 Zema Artist Portal. All Rights Reserved.</p>
            <div className="flex gap-4">
              <a className="hover:text-[#00ddfa]" href="/copyright" target="_blank" rel="noopener">Copyright</a>
              <a className="hover:text-[#00ddfa]" href="#">Terms</a>
            </div>
          </footer>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 3: VERIFICATION & SOCIALS
  // =========================================================================
  return (
    <div className="bg-[#131315] text-[#e5e1e4] font-sans selection:bg-[#00ddfa] selection:text-black min-h-screen relative">
      <main className="pt-16 pb-24 px-6 md:px-12 max-w-4xl mx-auto min-h-screen relative">
        {/* Progress Stepper */}
        <div className="flex justify-center mb-8">
          <img
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuDYc8epOZZHuGy5d_PYVgxh6uVCWAj78OS2fYCIhkV1JO3Dc8VWF3P1AsiF8N9BUZuJQD4pUqKKrmbJTswAZR7iK6dq1aMHfMAeB-IlMySZ6VufYAdnWBcxD-12cpFs6WUQN4q-uEF-15RtxFG7eLr5oF6pgo_z7w-t4qf1SCwWAhwYCAtwHsqLvxZICBczpBM6Dw15xpR7YX1EZlZBhpPiefoZEltqYWlN1G-CRn5TfrO1lqoO2Qn7TRMI5vEzWn73Zdlk7i6wGgQ"
            alt="Zema Logo"
            className="h-12 w-auto object-contain"
          />
        </div>

        <div className="flex items-center justify-center gap-4 mb-12">
          <div className="w-8 h-8 rounded-full border border-[#00ddfa] flex items-center justify-center text-[#00ddfa] font-mono text-xs font-bold">
            1
          </div>
          <div className="h-[1px] w-12 bg-[#3b494c]" />
          <div className="w-8 h-8 rounded-full border border-[#00ddfa] flex items-center justify-center text-[#00ddfa] font-mono text-xs font-bold">
            2
          </div>
          <div className="h-[1px] w-12 bg-[#3b494c]" />
          <div className="w-8 h-8 rounded-full bg-[#00ddfa] text-[#001f25] shadow-[0_0_15px_rgba(0,218,246,0.4)] flex items-center justify-center font-mono text-xs font-bold">
            3
          </div>
        </div>

        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-5xl font-bold text-white mb-3">Verification &amp; Socials</h1>
          <p className="text-base text-[#bac9cd] max-w-xl mx-auto">
            Connect your professional profiles and verify your identity to join our premium artist roster.
          </p>
        </div>

        {errorMessage && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl text-sm font-medium mb-8 text-center">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleFinalSubmit} className="space-y-8">
          {/* Social Media Section */}
          <section className="glass-card rounded-2xl p-8 border border-[#3b494c]/40">
            <div className="flex items-center gap-3 mb-8">
              <span className="material-symbols-outlined text-[#00ddfa]">share</span>
              <h2 className="text-xl font-bold text-white">Social Media Profiles</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="font-mono text-xs text-[#bac9cd] uppercase tracking-widest">
                  Instagram Handle
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#bac9cd] text-sm font-bold">
                    @
                  </span>
                  <input
                    type="text"
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    placeholder="username"
                    className="w-full bg-[#353437]/30 border-b border-[#3b494c] py-4 pl-10 pr-4 text-sm text-white focus:border-[#00ddfa] outline-none transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="font-mono text-xs text-[#bac9cd] uppercase tracking-widest">
                  TikTok Handle
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#bac9cd] text-sm font-bold">
                    @
                  </span>
                  <input
                    type="text"
                    value={tiktok}
                    onChange={(e) => setTiktok(e.target.value)}
                    placeholder="username"
                    className="w-full bg-[#353437]/30 border-b border-[#3b494c] py-4 pl-10 pr-4 text-sm text-white focus:border-[#00ddfa] outline-none transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2 md:col-span-2">
                <label className="font-mono text-xs text-[#bac9cd] uppercase tracking-widest">
                  Facebook Page URL
                </label>
                <input
                  type="url"
                  value={facebook}
                  onChange={(e) => setFacebook(e.target.value)}
                  placeholder="https://facebook.com/yourpage"
                  className="w-full bg-[#353437]/30 border-b border-[#3b494c] py-4 px-4 text-sm text-white focus:border-[#00ddfa] outline-none transition-all"
                />
              </div>
            </div>
          </section>

          {/* Verification Section */}
          <section className="glass-card rounded-2xl p-8 border border-[#3b494c]/40">
            <div className="flex items-center gap-3 mb-8">
              <span className="material-symbols-outlined text-[#00ddfa]">verified_user</span>
              <h2 className="text-xl font-bold text-white">Verify Identity</h2>
            </div>
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="font-mono text-xs text-[#bac9cd] uppercase tracking-widest">
                  Portfolio or Existing Work Link
                </label>
                <input
                  type="url"
                  value={portfolioLink}
                  onChange={(e) => setPortfolioLink(e.target.value)}
                  placeholder="https://spotify.com/artist/..."
                  className="w-full bg-[#353437]/30 border-b border-[#3b494c] py-4 px-4 text-sm text-white focus:border-[#00ddfa] outline-none transition-all"
                />
                <p className="font-mono text-xs text-[#859397] pt-1">
                  Link to your Spotify, Apple Music, or SoundCloud profile.
                </p>
              </div>

              <div className="relative group">
                <input
                  id="doc-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleDocUpload}
                  className="hidden"
                />
                <label
                  htmlFor="doc-upload"
                  className="flex flex-col items-center justify-center border-2 border-dashed border-[#3b494c] rounded-2xl p-10 cursor-pointer group-hover:border-[#00ddfa] transition-colors bg-[#1c1b1d]/50"
                >
                  <span className="material-symbols-outlined text-4xl text-[#859397] group-hover:text-[#00ddfa] transition-colors mb-3">
                    upload_file
                  </span>
                  <span className="text-sm font-bold text-white mb-1">
                    {idDocumentName ? `Selected: ${idDocumentName}` : 'Upload Proof of Identity'}
                  </span>
                  <span className="font-mono text-xs text-[#bac9cd] text-center max-w-sm">
                    {idDocumentName
                      ? 'Click to replace document'
                      : 'Required. A PDF or photo (JPG, PNG, WebP, max 8 MB) of your passport, Kebele/national ID, or official artist documentation. Only Zema staff can see it, and it is deleted as soon as your application is reviewed.'}
                  </span>
                </label>
              </div>
            </div>
          </section>

          {/* Submission and Terms */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pt-4">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="terms"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="w-5 h-5 rounded border-[#3b494c] bg-[#353437] text-[#00ddfa] focus:ring-[#00ddfa] cursor-pointer"
              />
              <label htmlFor="terms" className="text-sm text-[#bac9cd] cursor-pointer">
                I agree to the{' '}
                <a href="#" onClick={(e) => e.preventDefault()} className="text-[#00ddfa] hover:underline">
                  Terms &amp; Artist Agreement
                </a>
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full md:w-auto px-10 py-4 bg-[#00ddfa] text-[#001f25] rounded-full font-bold text-base shadow-lg shadow-[#00ddfa]/20 hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 transition-all cursor-pointer"
            >
              {isSubmitting ? 'Finalizing Profile...' : 'Finish Registration'}
            </button>
          </div>
        </form>
      </main>

      {/* Footer */}
      <footer className="bg-[#0e0e10] border-t border-[#3b494c]/20 w-full py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 px-8 max-w-7xl mx-auto">
          <div className="col-span-2 md:col-span-1">
            <div className="font-bold text-xl text-[#00ddfa] mb-3">Zema</div>
            <p className="font-mono text-xs text-[#bac9cd]">
              © 2024 Zema Music Streaming. High-fidelity Ethiopian sounds.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <h4 className="font-mono text-xs text-[#aef0ff] uppercase tracking-widest mb-1">Company</h4>
            <a className="font-mono text-xs text-[#bac9cd] hover:text-[#00ddfa] transition-colors" href="#">About Us</a>
            <a className="font-mono text-xs text-[#bac9cd] hover:text-[#00ddfa] transition-colors" href="#">Artists</a>
          </div>
          <div className="flex flex-col gap-2">
            <h4 className="font-mono text-xs text-[#aef0ff] uppercase tracking-widest mb-1">Support</h4>
            <a className="font-mono text-xs text-[#bac9cd] hover:text-[#00ddfa] transition-colors" href="/copyright" target="_blank" rel="noopener">Copyright</a>
            <a className="font-mono text-xs text-[#bac9cd] hover:text-[#00ddfa] transition-colors" href="/privacy" target="_blank" rel="noopener">Privacy Policy</a>
          </div>
          <div className="flex flex-col gap-2">
            <h4 className="font-mono text-xs text-[#aef0ff] uppercase tracking-widest mb-1">Legal</h4>
            <a className="font-mono text-xs text-[#bac9cd] hover:text-[#00ddfa] transition-colors" href="/terms" target="_blank" rel="noopener">Terms of Service</a>
          </div>
        </div>
      </footer>
    </div>
  );
};
