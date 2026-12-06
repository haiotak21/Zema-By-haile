// Lyrics inside the full-screen player: the line being sung is highlighted and kept in view,
// and tapping a line jumps the song to it.
import React, { useEffect, useRef } from 'react';
import { Minus, Plus } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { tr } from '../utils/tr';

export const FullScreenLyrics: React.FC = () => {
  const { currentLyrics, activeLrcIndex, seek, lyricOffset, setLyricOffset } = usePlayer();
  const box = useRef<HTMLDivElement>(null);
  const lines = currentLyrics?.lrcLines ?? [];

  // Keep the current line about a third of the way down, scrolling only this box (never the page).
  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>(`[data-line="${activeLrcIndex}"]`);
    if (!box.current || !el) return;
    box.current.scrollTo({ top: el.offsetTop - box.current.clientHeight / 3, behavior: 'smooth' });
  }, [activeLrcIndex]);

  if (lines.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-center px-6">
        <p className="text-[#bac9cd]">{tr('No lyrics for this song yet.')}</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col min-h-0">
      <div ref={box} className="group relative flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-7 md:space-y-10 py-[30%] pr-2 [scrollbar-width:none] [mask-image:linear-gradient(transparent,black_10%,black_88%,transparent)]">
        {lines.map((line, i) => {
          const active = i === activeLrcIndex;
          // Lines further from the one being sung are softer, so the eye stays on the current line.
          const distance = activeLrcIndex < 0 ? 2 : Math.abs(i - activeLrcIndex);
          const blur = active ? 'blur-0' : distance === 1 ? 'blur-[1.5px]' : 'blur-[3px]';
          return (
            <button
              key={i}
              type="button"
              data-line={i}
              onClick={() => seek(Math.max(0, line.time - lyricOffset))}
              aria-current={active ? 'true' : undefined}
              className={`block w-full text-left font-extrabold tracking-tight leading-[1.15] text-[1.7rem] md:text-5xl transition-all duration-500 ease-out cursor-pointer origin-left group-hover:blur-0 ${blur} ${
                active ? 'text-white opacity-100 scale-100' : 'text-white opacity-35 scale-[0.97] hover:opacity-70'
              }`}
            >
              {line.text}
            </button>
          );
        })}
      </div>
      {/* Some recordings start a little earlier or later than the lyric times: nudge them. */}
      <div className="shrink-0 flex items-center justify-end gap-2 pt-3 text-xs text-white/60">
        <span>
          {tr('Lyrics timing')} {lyricOffset > 0 ? '+' : ''}
          {lyricOffset.toFixed(1)}s
        </span>
        <button type="button" onClick={() => setLyricOffset(lyricOffset - 0.5)} aria-label={tr('Show lyrics later')} className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 cursor-pointer">
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={() => setLyricOffset(lyricOffset + 0.5)} aria-label={tr('Show lyrics earlier')} className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 cursor-pointer">
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
