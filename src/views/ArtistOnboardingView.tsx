import React, { useEffect, useState } from 'react';
import { useAuth, preloadGoogleSignIn } from '../context/AuthContext';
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
  // Already signed in: the application uses this account, so no name, email or password is asked.
  const signedIn = Boolean(user && user.role !== 'guest');
  useEffect(() => {
    if (!signedIn) preloadGoogleSignIn(); // the "Continue with Google" button is on this step
  }, [signedIn]);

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
    if (signedIn) {
      if (!stageName.trim()) {
        setErrorMessage('Please enter your stage name.');
        return;
      }
      setErrorMessage('');
      setStep(2);
      return;
    }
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
        fullName: fullName || user?.name || 'Ethiopian Musician',
        stageName: stageName || fullName || user?.name || 'Zema Artist',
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

  // Someone who already applied sees their application status instead of the form.
  if (existing && !reapply) {
    return <ApplicationStatus application={existing} onBack={onCancel} onReapply={() => setReapply(true)} onChanged={setExisting} />;
  }

  // Every step fits one laptop screen (no page scrolling); on small screens it scrolls normally.
  const LOGO =
    '/brand/zema-logo.png';
  const field =
    'w-full bg-[#201f22] border border-[#3b494c] rounded-lg py-2.5 px-3 text-sm text-white focus:border-[#00ddfa] outline-none transition-colors placeholder:text-[#bac9cd]/40';
  const label = 'block font-mono text-[11px] text-[#bac9cd] uppercase tracking-wider mb-1';
  const card = 'glass-card rounded-2xl p-5 border border-[#3b494c]/40';

  const Progress = ({ current }: { current: 1 | 2 | 3 }) => (
    <div className="flex items-center gap-3">
      <span className="font-mono text-xs text-[#bac9cd] whitespace-nowrap">Step {current} of 3</span>
      <div className="flex gap-1.5 w-32">
        {[1, 2, 3].map((n) => (
          <div key={n} className={`h-1 flex-1 rounded-full ${n <= current ? 'bg-[#00ddfa]' : 'bg-[#353437]'}`} />
        ))}
      </div>
    </div>
  );

  const ErrorBox = () =>
    errorMessage ? (
      <div role="alert" className="bg-red-500/10 border border-red-500/30 text-red-400 px-3 py-2 rounded-lg text-xs font-medium">
        {errorMessage}
      </div>
    ) : null;

  /** Compact top bar for steps 2 and 3. */
  const TopBar = ({ current, title, subtitle }: { current: 2 | 3; title: string; subtitle: string }) => (
    <header className="w-full max-w-6xl mx-auto flex flex-col gap-3 mb-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <img alt="Zema" className="h-6 w-auto" src={LOGO} />
          <span className="font-bold text-lg text-[#aef0ff] tracking-tight">Artist Studio</span>
        </div>
        <div className="flex items-center gap-5">
          <Progress current={current} />
          {onCancel && (
            <button type="button" onClick={onCancel} className="text-xs text-[#bac9cd] hover:text-white cursor-pointer">
              Back to Zema
            </button>
          )}
        </div>
      </div>
      <div>
        <h1 className="text-2xl font-bold text-white">{title}</h1>
        <p className="text-sm text-[#bac9cd]">{subtitle}</p>
      </div>
    </header>
  );

  // =========================================================================
  // STEP 1: ACCOUNT (split screen)
  // =========================================================================
  if (step === 1) {
    return (
      <div className="flex min-h-[100dvh] lg:h-[100dvh] lg:overflow-y-auto bg-[#131315] text-[#e5e1e4] font-sans selection:bg-[#00ddfa] selection:text-black">
        <main className="w-full lg:w-1/2 flex flex-col px-6 sm:px-10 lg:px-16 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img alt="Zema" className="h-6 w-auto" src={LOGO} />
              <span className="font-bold text-xl text-[#aef0ff] tracking-tight">Artist Studio</span>
            </div>
            {onCancel && (
              <button type="button" onClick={onCancel} className="text-xs font-medium text-[#bac9cd] hover:text-white cursor-pointer">
                Back to Zema
              </button>
            )}
          </div>

          <div className="flex-1 flex flex-col justify-center w-full max-w-md mx-auto py-6 gap-4">
            <Progress current={1} />
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-white">Create Your Artist Profile</h1>
              <p className="text-sm text-[#bac9cd] mt-1">Tell us who you are. Our team reviews every application by hand.</p>
            </div>

            <ErrorBox />
            {signedIn ? (
              <p className="text-sm text-[#bac9cd] bg-[#201f22] border border-[#3b494c]/60 rounded-xl px-4 py-3">
                You're applying with your account <strong className="text-white">{user?.email}</strong>. Just choose the name fans will see.
              </p>
            ) : (
            <>
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={isSubmitting}
              className="flex items-center justify-center gap-3 bg-[#201f22] py-2.5 px-4 rounded-xl border border-[#3b494c]/60 hover:bg-[#353437] transition-all cursor-pointer disabled:opacity-50"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              <span className="text-sm text-[#e5e1e4]">Continue with Google</span>
            </button>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-[#3b494c]/60" />
              <span className="font-mono text-[11px] text-[#bac9cd] uppercase">or with email</span>
              <div className="h-px flex-1 bg-[#3b494c]/60" />
            </div>
            </>
            )}

            <form onSubmit={handleStep1Submit} className="space-y-3">
              <div className={`grid grid-cols-1 gap-3 ${signedIn ? '' : 'sm:grid-cols-2'}`}>
                {!signedIn && (
                <div>
                  <label className={label} htmlFor="ob-full">Full name</label>
                  <input id="ob-full" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Abel Tesfaye" autoComplete="name" className={field} />
                </div>
                )}
                <div>
                  <label className={label} htmlFor="ob-stage">Stage name</label>
                  <input id="ob-stage" type="text" value={stageName} onChange={(e) => setStageName(e.target.value)} placeholder="Your artist name" className={field} />
                </div>
              </div>
              {!signedIn && (
              <>
              <div>
                <label className={label} htmlFor="ob-email">Email</label>
                <input id="ob-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" className={field} />
              </div>
              <div>
                <label className={label} htmlFor="ob-pass">Password</label>
                <div className="relative">
                  <input
                    id="ob-pass"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    className={`${field} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#bac9cd] hover:text-[#00ddfa] cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px]">{showPassword ? 'visibility_off' : 'visibility'}</span>
                  </button>
                </div>
              </div>
              </>
              )}
              <button
                type="submit"
                className="w-full bg-[#00ddfa] text-[#001f25] py-3 rounded-full font-bold text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
              >
                Continue
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
              {!signedIn && (
              <p className="text-center text-sm text-[#bac9cd]">
                Already have an account?{' '}
                <button type="button" onClick={onSwitchToLogin || onCancel} className="text-[#00ddfa] font-bold hover:underline cursor-pointer">
                  Log in
                </button>
              </p>
              )}
            </form>
          </div>

          <footer className="flex justify-between text-[#859397] font-mono text-[11px]">
            <span>© {new Date().getFullYear()} Zema</span>
            <div className="flex gap-4">
              <a className="hover:text-[#00ddfa]" href="/terms" target="_blank" rel="noopener">Terms</a>
              <a className="hover:text-[#00ddfa]" href="/privacy" target="_blank" rel="noopener">Privacy</a>
            </div>
          </footer>
        </main>

        <aside className="hidden lg:block lg:w-1/2 relative overflow-hidden bg-[#0e0e10]">
          <img
            alt=""
            className="absolute inset-0 w-full h-full object-cover grayscale opacity-60 mix-blend-luminosity"
            src="/brand/artist-studio.jpg"
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-[#131315] via-transparent to-[#00ddfa]/10" />
          <div className="absolute bottom-10 left-10 right-10 glass-card p-6 rounded-2xl border-l-4 border-l-[#00ddfa]">
            <h2 className="text-xl text-white font-bold leading-snug">Share your music with Ethiopia and the diaspora.</h2>
            <ul className="mt-3 space-y-1.5 text-sm text-[#bac9cd]">
              <li>• See real plays, listeners and top songs in Artist Studio</li>
              <li>• Earn a share of Zema Pro revenue every month</li>
              <li>• Publish synced lyrics in Amharic and other languages</li>
            </ul>
          </div>
        </aside>
      </div>
    );
  }

  // =========================================================================
  // STEP 2: IDENTITY (photo, bio, genres)
  // =========================================================================
  if (step === 2) {
    return (
      <div className="bg-[#0e0e10] text-[#e5e1e4] font-sans min-h-[100dvh] lg:h-[100dvh] lg:overflow-y-auto flex flex-col px-4 md:px-8 py-5">
        <TopBar current={2} title="Define Your Identity" subtitle="Let listeners know who you are and what makes your sound unique." />

        <main className="w-full max-w-6xl mx-auto flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Photo + guidelines */}
          <div className="flex flex-col gap-4 min-h-0">
            <div className={`${card} flex items-center gap-4`}>
              <label htmlFor="photo-input" className="relative cursor-pointer group flex-shrink-0">
                <div className="w-24 h-24 rounded-full border-2 border-dashed border-[#859397] group-hover:border-[#00ddfa] overflow-hidden bg-[#201f22] flex items-center justify-center">
                  {photoPreview ? (
                    <img src={photoPreview} alt="Your profile" className="w-full h-full object-cover" />
                  ) : (
                    <span className="material-symbols-outlined text-3xl text-[#bac9cd] group-hover:text-[#00ddfa]">account_circle</span>
                  )}
                </div>
                <span className="absolute -bottom-1 -right-1 bg-[#00ddfa] text-[#001f25] p-1.5 rounded-full">
                  <span className="material-symbols-outlined text-sm leading-none">add_a_photo</span>
                </span>
              </label>
              <input id="photo-input" type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              <div className="min-w-0">
                <h3 className="font-bold text-white">Profile photo</h3>
                <p className="font-mono text-[11px] text-[#bac9cd] mt-0.5">Square image, at least 1000×1000px</p>
                <label htmlFor="photo-input" className="inline-block mt-2 px-4 py-1.5 border border-[#859397] rounded-full font-mono text-xs text-white hover:bg-[#353437] cursor-pointer">
                  {photoPreview ? 'Change photo' : 'Upload photo'}
                </label>
              </div>
            </div>

            <aside className={`${card} flex-1 min-h-0`}>
              <h3 className="font-bold text-white flex items-center gap-2 mb-3">
                <span className="material-symbols-outlined text-[#00ddfa] text-xl">verified</span>
                Artist guidelines
              </h3>
              <ul className="space-y-2.5 text-xs text-[#bac9cd]">
                <li><strong className="text-white">Image rights:</strong> only use photos and artwork you own.</li>
                <li><strong className="text-white">Your language:</strong> write your bio in Amharic, Afaan Oromoo, Tigrinya or any language you like.</li>
                <li><strong className="text-white">No links in the bio:</strong> add your social profiles in step 3.</li>
              </ul>
            </aside>
          </div>

          {/* Bio + genres */}
          <div className="lg:col-span-2 flex flex-col gap-4 min-h-0">
            <div className={`${card} flex-1 min-h-0 flex flex-col`}>
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-bold text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#00ddfa] text-xl">description</span>
                  Artist bio
                </h3>
                <span className="font-mono text-xs text-[#bac9cd]">{bio.length} / 500</span>
              </div>
              <textarea
                maxLength={500}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell your story. Where did your journey begin?"
                className="w-full flex-1 min-h-[96px] bg-[#201f22] border border-[#3b494c] rounded-xl p-3 text-sm text-white focus:border-[#00ddfa] outline-none resize-none"
              />
            </div>

            <div className={card}>
              <h3 className="font-bold text-white flex items-center gap-2 mb-3">
                <span className="material-symbols-outlined text-[#00ddfa] text-xl">analytics</span>
                Genres
              </h3>
              <div className="flex flex-wrap gap-2">
                {availableGenres.map((genre) => {
                  const isSelected = selectedGenres.includes(genre);
                  return (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => toggleGenre(genre)}
                      aria-pressed={isSelected}
                      className={`px-3 py-1.5 rounded-full font-mono text-xs border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#00ddfa] text-[#001f25] border-[#00ddfa] font-bold'
                          : 'bg-[#201f22] text-[#e5e1e4] border-[#3b494c] hover:border-[#00ddfa] hover:text-[#00ddfa]'
                      }`}
                    >
                      {genre}
                    </button>
                  );
                })}
                {selectedGenres
                  .filter((g) => !availableGenres.includes(g))
                  .map((genre) => (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => toggleGenre(genre)}
                      className="px-3 py-1.5 rounded-full font-mono text-xs bg-[#00ddfa] text-[#001f25] border border-[#00ddfa] font-bold cursor-pointer"
                    >
                      {genre} ×
                    </button>
                  ))}
                {showCustomGenreInput ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={customGenre}
                      onChange={(e) => setCustomGenre(e.target.value)}
                      placeholder="New genre…"
                      className="bg-[#201f22] border border-[#00ddfa] rounded-full px-3 py-1.5 text-xs text-white outline-none"
                    />
                    <button type="button" onClick={handleAddCustomGenre} className="px-3 py-1.5 bg-[#00ddfa] text-[#001f25] font-bold rounded-full text-xs cursor-pointer">
                      Add
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowCustomGenreInput(true)}
                    aria-label="Add another genre"
                    className="px-3 py-1.5 rounded-full border border-dashed border-[#3b494c] text-[#bac9cd] hover:border-[#00ddfa] hover:text-[#00ddfa] cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm leading-none">add</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </main>

        <footer className="w-full max-w-6xl mx-auto flex items-center justify-between gap-4 pt-4">
          <button type="button" onClick={() => setStep(1)} className="px-5 py-2.5 rounded-full border border-[#3b494c] text-sm text-[#e5e1e4] hover:bg-[#201f22] cursor-pointer">
            Back
          </button>
          <p className="hidden md:block text-sm text-[#bac9cd]">Next: your social profiles and proof of identity.</p>
          <button
            type="button"
            onClick={() => setStep(3)}
            className="px-6 py-2.5 bg-[#00ddfa] text-[#001f25] rounded-full font-bold text-sm flex items-center gap-2 hover:brightness-110 cursor-pointer"
          >
            Continue
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </button>
        </footer>
      </div>
    );
  }

  // =========================================================================
  // STEP 3: SOCIALS & PROOF OF IDENTITY
  // =========================================================================
  return (
    <div className="bg-[#131315] text-[#e5e1e4] font-sans selection:bg-[#00ddfa] selection:text-black min-h-[100dvh] lg:h-[100dvh] lg:overflow-y-auto flex flex-col px-4 md:px-8 py-5">
      <TopBar current={3} title="Verification & Socials" subtitle="Connect your profiles and prove your identity so we can approve you." />

      <form onSubmit={handleFinalSubmit} className="w-full max-w-6xl mx-auto flex-1 min-h-0 flex flex-col gap-4">
        <ErrorBox />
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className={`${card} flex flex-col gap-3`}>
            <h2 className="font-bold text-white flex items-center gap-2">
              <span className="material-symbols-outlined text-[#00ddfa] text-xl">share</span>
              Social profiles <span className="font-normal text-xs text-[#859397]">(optional)</span>
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={label} htmlFor="ob-ig">Instagram</label>
                <input id="ob-ig" type="text" value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="@username" className={field} />
              </div>
              <div>
                <label className={label} htmlFor="ob-tt">TikTok</label>
                <input id="ob-tt" type="text" value={tiktok} onChange={(e) => setTiktok(e.target.value)} placeholder="@username" className={field} />
              </div>
            </div>
            <div>
              <label className={label} htmlFor="ob-fb">Facebook page</label>
              <input id="ob-fb" type="url" value={facebook} onChange={(e) => setFacebook(e.target.value)} placeholder="https://facebook.com/yourpage" className={field} />
            </div>
            <div>
              <label className={label} htmlFor="ob-port">Portfolio or existing work</label>
              <input id="ob-port" type="url" value={portfolioLink} onChange={(e) => setPortfolioLink(e.target.value)} placeholder="YouTube, Spotify or SoundCloud link" className={field} />
            </div>
          </section>

          <section className={`${card} flex flex-col gap-3`}>
            <h2 className="font-bold text-white flex items-center gap-2">
              <span className="material-symbols-outlined text-[#00ddfa] text-xl">verified_user</span>
              Proof of identity <span className="font-normal text-xs text-[#ffb4ab]">(required)</span>
            </h2>
            <input id="doc-upload" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={handleDocUpload} className="hidden" />
            <label
              htmlFor="doc-upload"
              className={`flex-1 min-h-[120px] flex flex-col items-center justify-center text-center border-2 border-dashed rounded-xl p-4 cursor-pointer transition-colors bg-[#1c1b1d]/50 hover:border-[#00ddfa] ${
                idDocumentName ? 'border-[#00ddfa]/60' : 'border-[#3b494c]'
              }`}
            >
              <span className="material-symbols-outlined text-3xl text-[#859397] mb-1">{idDocumentName ? 'task' : 'upload_file'}</span>
              <span className="text-sm font-bold text-white break-all">{idDocumentName ? idDocumentName : 'Upload your passport, Kebele / national ID'}</span>
              <span className="font-mono text-[11px] text-[#bac9cd] mt-1">{idDocumentName ? 'Click to choose a different file' : 'PDF, JPG, PNG or WebP · max 8 MB'}</span>
            </label>
            <p className="text-[11px] text-[#859397]">Only Zema staff can see it, and it is deleted as soon as your application is reviewed.</p>
          </section>
        </div>

        <footer className="flex flex-col md:flex-row items-center justify-between gap-3">
          <label htmlFor="terms" className="flex items-center gap-2 text-sm text-[#bac9cd] cursor-pointer">
            <input
              type="checkbox"
              id="terms"
              checked={agreedToTerms}
              onChange={(e) => setAgreedToTerms(e.target.checked)}
              className="w-4 h-4 rounded border-[#3b494c] bg-[#353437] text-[#00ddfa] focus:ring-[#00ddfa] cursor-pointer"
            />
            <span>
              I agree to the{' '}
              <a href="/terms" target="_blank" rel="noopener" className="text-[#00ddfa] hover:underline">Terms of Service</a>
              {' '}and confirm I own the rights to the music I upload.
            </span>
          </label>
          <div className="flex gap-3 w-full md:w-auto">
            <button type="button" onClick={() => setStep(2)} className="px-5 py-2.5 rounded-full border border-[#3b494c] text-sm text-[#e5e1e4] hover:bg-[#201f22] cursor-pointer">
              Back
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 md:flex-none px-8 py-2.5 bg-[#00ddfa] text-[#001f25] rounded-full font-bold text-sm hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Submitting…' : 'Submit application'}
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
};
