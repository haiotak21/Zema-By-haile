import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { tr } from '../utils/tr';
import { Check, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import type { Artist, Language } from '../types';

export const OnboardingModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const { completeOnboarding } = useAuth();
  const { t, setLanguage } = useLanguage();

  const [step, setStep] = useState<number>(1);
  const [selectedLang, setSelectedLang] = useState<Language>('en');
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [selectedArtists, setSelectedArtists] = useState<string[]>([]); // artist ids
  const [artistsList, setArtistsList] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    if (!isOpen) return;
    api.get<Artist[]>('/api/artists').then((a) => setArtistsList(a.slice(0, 8).map((x) => ({ id: x.id, name: x.stageName })))).catch(() => {});
  }, [isOpen]);

  if (!isOpen) return null;

  const genresList = [
    { id: 'Ethio-Pop', name: 'Ethio-Pop (የኢትዮጵያ ፖፕ)' },
    { id: 'Tizita', name: 'Tizita & Classics (ትዝታ)' },
    { id: 'Ethio-Jazz', name: 'Ethio-Jazz (ኢትዮ ጃዝ)' },
    { id: 'Ethio-EDM', name: 'Ethio-EDM / Fusion (ሮፍናን ቢት)' },
    { id: 'Gospel', name: 'Mezmur & Gospel (መዝሙር)' },
    { id: 'Oromiffa', name: 'Afaan Oromoo Hits' },
    { id: 'Tigrigna', name: 'Tigrigna Beats' },
  ];

  const toggleGenre = (genreId: string) => {
    setSelectedGenres((prev) =>
      prev.includes(genreId) ? prev.filter((g) => g !== genreId) : [...prev, genreId]
    );
  };

  const toggleArtist = (artistId: string) => {
    setSelectedArtists((prev) =>
      prev.includes(artistId) ? prev.filter((a) => a !== artistId) : [...prev, artistId]
    );
  };

  const handleNext = async () => {
    if (step < 3) {
      setStep(step + 1);
    } else {
      setLanguage(selectedLang);
      await completeOnboarding(selectedLang, selectedGenres, selectedArtists);
      // Really follow them, so their new songs reach this person.
      const already = await api.get<string[]>('/api/user/follows').catch(() => [] as string[]);
      await Promise.all(selectedArtists.filter((id) => !already.includes(id)).map((id) => api.post(`/api/artists/${id}/follow`).catch(() => {})));
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-lg bg-[#0a0a0a] border border-white/10 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-5 max-h-[calc(100dvh-2rem)] overflow-y-auto">
        {/* Progress Dots */}
        <div className="flex items-center justify-between pb-3 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-yellow-500 flex items-center justify-center font-bold text-black text-xs">
              {step}/3
            </div>
            <div>
              <h3 className="text-base font-bold text-white">{t('onboardingTitle')}</h3>
              <p className="text-xs text-white/50">{t('onboardingSub')}</p>
            </div>
          </div>
        </div>

        {/* Step 1: Language */}
        {step === 1 && (
          <div className="space-y-3">
            <label className="text-xs font-semibold text-white/40 block uppercase tracking-wider">
              {tr('Step 1: Preferred Interface Language')}
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { code: 'en', label: 'English' },
                { code: 'am', label: 'አማርኛ (Amharic)' },
                { code: 'om', label: 'Afaan Oromoo' },
                { code: 'ti', label: 'ትግርኛ (Tigrigna)' },
              ].map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => setSelectedLang(lang.code as Language)}
                  className={`p-3.5 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer flex items-center justify-between ${
                    selectedLang === lang.code
                      ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-500 shadow-sm'
                      : 'bg-[#121212] border-white/10 text-white/60 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span>{lang.label}</span>
                  {selectedLang === lang.code && <Check className="w-4 h-4 text-yellow-500" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Genres */}
        {step === 2 && (
          <div className="space-y-3">
            <label className="text-xs font-semibold text-white/40 block uppercase tracking-wider">
              {tr('Step 2: Choose Favorite Ethiopian Genres')}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {genresList.map((g) => {
                const isSelected = selectedGenres.includes(g.id);
                return (
                  <button
                    key={g.id}
                    onClick={() => toggleGenre(g.id)}
                    className={`p-3.5 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-500'
                        : 'bg-[#121212] border-white/10 text-white/60 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span>{g.name}</span>
                    {isSelected && <Check className="w-4 h-4 text-yellow-500" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Artists */}
        {step === 3 && (
          <div className="space-y-3">
            <label className="text-xs font-semibold text-white/40 block uppercase tracking-wider">
              {tr('Step 3: Follow Top Ethiopian Artists')}
            </label>
            <div className="space-y-2">
              {artistsList.map((a) => {
                const isSelected = selectedArtists.includes(a.id);
                return (
                  <button
                    key={a.id}
                    onClick={() => toggleArtist(a.id)}
                    className={`w-full p-3.5 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-500'
                        : 'bg-[#121212] border-white/10 text-white/60 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span>{a.name}</span>
                    {isSelected ? (
                      <span className="px-2.5 py-1 rounded-full bg-yellow-500 text-black font-bold text-[10px]">
                        {tr('Following')}
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-white/10 text-white/60 text-[10px]">
                        {tr('+ Follow')}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Action button */}
        <div className="pt-3 border-t border-white/5">
          <button
            onClick={handleNext}
            className="w-full py-3 bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-yellow-500/20"
          >
            <span>{step === 3 ? t('saveAndContinue') : tr('Next Step')}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

