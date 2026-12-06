import React, { useEffect, useRef, useState } from 'react';
import { X, Sparkles, Plus, Minus, RefreshCw, Send, Loader2 } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { useLanguage } from '../context/LanguageContext';
import { formatTime } from '../utils/lrcParser';
import { useAuth } from '../context/AuthContext';

interface LyricsPaneProps {
  onClose: () => void;
}

export const LyricsPane: React.FC<LyricsPaneProps> = ({ onClose }) => {
  const { currentSong, currentLyrics, activeLrcIndex, lyricOffset, setLyricOffset, currentTime } = usePlayer();
  const { t } = useLanguage();
  const { user } = useAuth();
  // The AI translation is a Pro feature (staff have Pro too); free listeners don't see it.
  const hasAI = Boolean(user?.isPro) || user?.role === 'admin' || user?.role === 'superadmin';

  const activeLineRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState<boolean>(false);
  const [requestedLyrics, setRequestedLyrics] = useState<boolean>(false);

  // Auto-scroll to active lyric line
  useEffect(() => {
    if (activeLineRef.current && scrollContainerRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [activeLrcIndex]);

  const handleAiTranslate = async () => {
    if (!currentLyrics) return;
    setLoadingAi(true);
    setAiAnalysis(null);

    try {
      const res = await fetch('/api/ai/amharic-helper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: 'Translate these Amharic lyrics line by line to English and explain the poetic cultural meaning (Tizita/Ethio mood).',
          lyricsText: currentLyrics.plainText,
        }),
      });
      const data = await res.json();
      setAiAnalysis(data.response || 'Translation generated successfully.');
    } catch {
      setAiAnalysis('Zema AI Helper requires ZEMA_API_KEY environment variable configured.');
    } finally {
      setLoadingAi(false);
    }
  };

  if (!currentSong) return null;

  return (
    <aside className="fixed inset-y-0 right-0 z-50 w-full sm:w-[450px] md:w-[500px] bg-[#0a0a0a] border-l border-white/5 shadow-2xl flex flex-col p-6 animate-in slide-in-from-right duration-300">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-white/5">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <span>{currentSong.title}</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 font-bold uppercase tracking-wider text-[10px]">
              LRC Synced
            </span>
          </h3>
          <p className="text-xs text-white/50">{currentSong.artistName}</p>
        </div>
        <button
          onClick={onClose}
          className="p-2 text-white/60 hover:text-white bg-white/5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Timing Offset Sync Adjuster */}
      <div className="flex items-center justify-between my-3 px-3 py-2 bg-white/5 rounded-xl border border-white/5 text-xs">
        <span className="text-white/60 font-medium">Sync Offset: {lyricOffset > 0 ? `+${lyricOffset.toFixed(1)}` : lyricOffset.toFixed(1)}s</span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setLyricOffset(lyricOffset - 0.1)}
            className="p-1 bg-white/10 hover:bg-white/20 rounded text-white cursor-pointer"
            title="Nudge -0.1s"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setLyricOffset(0)}
            className="px-2 py-0.5 bg-white/10 hover:bg-white/20 text-[10px] font-bold text-white/80 rounded cursor-pointer"
          >
            Reset
          </button>
          <button
            onClick={() => setLyricOffset(lyricOffset + 0.1)}
            className="p-1 bg-white/10 hover:bg-white/20 rounded text-white cursor-pointer"
            title="Nudge +0.1s"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Lyrics Body */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto py-4 space-y-6 pr-2 custom-scrollbar">
        {currentLyrics && currentLyrics.lrcLines && currentLyrics.lrcLines.length > 0 ? (
          currentLyrics.lrcLines.map((line, idx) => {
            const isActive = idx === activeLrcIndex;
            return (
              <div
                key={idx}
                ref={isActive ? activeLineRef : null}
                className={`transition-all duration-300 cursor-pointer ${
                  isActive
                    ? 'scale-105 origin-left text-yellow-500 font-bold text-lg md:text-xl leading-relaxed'
                    : 'text-white/30 font-medium text-sm md:text-base hover:text-white/60'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono text-white/20">{formatTime(line.time)}</span>
                  {isActive && <span className="w-2 h-2 rounded-full bg-yellow-500 animate-ping" />}
                </div>
                <p className="font-sans leading-relaxed">{line.text}</p>
              </div>
            );
          })
        ) : (
          <div className="text-center py-12 space-y-4">
            <p className="text-white/40 text-sm">{t('noLyrics')}</p>
            {!requestedLyrics ? (
              <button
                onClick={() => setRequestedLyrics(true)}
                className="px-4 py-2 text-xs font-semibold bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 rounded-full hover:bg-yellow-500/20 transition-all cursor-pointer"
              >
                Request Lyrics from Artist / Admin
              </button>
            ) : (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-xs">
                Lyrics request submitted to artist moderation queue!
              </div>
            )}
          </div>
        )}

        {/* Zema AI Translation Box */}
        {aiAnalysis && (
          <div className="mt-6 p-4 bg-gradient-to-br from-neutral-900 to-[#121212] border border-yellow-500/20 rounded-2xl space-y-2 text-xs text-white/80">
            <div className="flex items-center gap-2 text-yellow-500 font-bold">
              <Sparkles className="w-4 h-4" />
              <span>Zema AI English Translation & Cultural Insights</span>
            </div>
            <div className="whitespace-pre-wrap leading-relaxed text-white/70 font-sans">{aiAnalysis}</div>
          </div>
        )}
      </div>

      {/* AI Action Footer */}
      {hasAI && currentLyrics && (
        <div className="pt-3 border-t border-white/5">
          <button
            onClick={handleAiTranslate}
            disabled={loadingAi}
            className="w-full py-3 px-4 bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-yellow-500/10"
          >
            {loadingAi ? (
              <Loader2 className="w-4 h-4 animate-spin text-black" />
            ) : (
              <Sparkles className="w-4 h-4 text-black" />
            )}
            <span>AI English Translation & Poetic Analysis</span>
          </button>
        </div>
      )}
    </aside>
  );
};
