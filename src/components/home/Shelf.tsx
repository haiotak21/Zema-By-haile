// Building blocks for the Home page: a scrollable row with arrows ("shelf"), square cards with a
// play button that appears on hover, and the compact quick-access tiles at the top.
import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, Pause } from 'lucide-react';
import { tr } from '../../utils/tr';

export const PlayFab: React.FC<{ playing?: boolean; onClick: (e: React.MouseEvent) => void; size?: 'sm' | 'md'; label: string; className?: string }> = ({
  playing,
  onClick,
  size = 'md',
  label,
  className = '',
}) => (
  <button
    type="button"
    aria-label={label}
    onClick={(e) => {
      e.stopPropagation();
      onClick(e);
    }}
    className={`rounded-full bg-[#00ddfa] text-[#001f25] flex items-center justify-center shadow-xl shadow-black/40 hover:scale-105 hover:bg-[#33e6ff] transition-all cursor-pointer ${
      size === 'md' ? 'w-12 h-12' : 'w-10 h-10'
    } ${playing ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus:opacity-100'} ${className}`}
  >
    {playing ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
  </button>
);

/** A titled row that scrolls sideways, with arrow buttons on computers. */
export const Shelf: React.FC<{
  title: React.ReactNode;
  eyebrow?: string;
  onShowAll?: () => void;
  children: React.ReactNode;
  className?: string;
  /** Three rows that scroll sideways together (an artist's top songs), instead of one row of cards. */
  rows?: 3;
  /** Makes the title a button too (with a › after it). */
  onTitle?: () => void;
}> = ({ title, eyebrow, onShowAll, children, className = '', rows, onTitle }) => {
  const row = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const update = () => {
    const el = row.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  };
  useEffect(() => {
    update();
    const el = row.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scroll = (dir: number) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.85, behavior: 'smooth' });
  const arrow = 'w-8 h-8 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-default';

  return (
    <section className={`space-y-3 min-w-0 ${className}`}>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          {eyebrow && <p className="text-xs text-[#bac9cd]">{eyebrow}</p>}
          {onTitle ? (
            <h2 className="text-2xl font-extrabold text-white tracking-tight truncate">
              <button type="button" onClick={onTitle} className="inline-flex items-center gap-1 hover:underline cursor-pointer">
                {title}
                <ChevronRight className="w-6 h-6 text-[#bac9cd]" aria-hidden />
              </button>
            </h2>
          ) : (
            <h2 className="text-2xl font-extrabold text-white tracking-tight truncate">{title}</h2>
          )}
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {onShowAll && (
            <button type="button" onClick={onShowAll} className="text-sm font-bold text-[#bac9cd] hover:text-white hover:underline cursor-pointer">
              {tr('Show all')}
            </button>
          )}
          <div className="hidden md:flex items-center gap-2">
            <button type="button" onClick={() => scroll(-1)} disabled={edges.start} aria-label={tr('Previous')} className={arrow}>
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button type="button" onClick={() => scroll(1)} disabled={edges.end} aria-label={tr('Next')} className={arrow}>
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
      <div
        ref={row}
        onScroll={update}
        className={
          rows === 3
            ? 'grid grid-rows-3 grid-flow-col auto-cols-[88%] sm:auto-cols-[46%] xl:auto-cols-[32%] gap-x-6 overflow-x-auto no-scrollbar snap-x snap-mandatory'
            : 'flex gap-2 overflow-x-auto no-scrollbar snap-x -mx-3 px-1'
        }
      >
        {children}
      </div>
    </section>
  );
};

/** A square card: cover, title, and a line of detail. Tapping opens it; the round button plays it. */
export const MediaCard: React.FC<{
  image: React.ReactNode;
  title: string;
  subtitle?: React.ReactNode;
  round?: boolean;
  onOpen: () => void;
  onPlay?: () => void;
  playing?: boolean;
  width?: string;
}> = ({ image, title, subtitle, round, onOpen, onPlay, playing, width = 'w-40 sm:w-44' }) => (
  <div
    role="button"
    tabIndex={0}
    onClick={onOpen}
    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen())}
    className={`group ${width} shrink-0 snap-start p-3 rounded-xl hover:bg-white/[0.07] transition-colors cursor-pointer`}
  >
    <div className={`relative aspect-square overflow-hidden shadow-lg shadow-black/40 ${round ? 'rounded-full' : 'rounded-lg'}`}>
      {image}
      {onPlay && (
        <span className="absolute right-2 bottom-2">
          <PlayFab playing={playing} onClick={onPlay} label={tr(playing ? 'Pause' : 'Play')} />
        </span>
      )}
    </div>
    <p className={`mt-3 font-bold text-white truncate ${round ? 'text-center' : ''}`}>{title}</p>
    {subtitle && <p className={`text-sm text-[#859397] line-clamp-2 mt-0.5 ${round ? 'text-center' : ''}`}>{subtitle}</p>}
  </div>
);

/** The compact tiles at the top of Home (Liked Songs, playlists, artists you play). */
export const QuickTile: React.FC<{ image: React.ReactNode; title: string; onOpen: () => void; onPlay?: () => void; playing?: boolean }> = ({ image, title, onOpen, onPlay, playing }) => (
  <div
    role="button"
    tabIndex={0}
    onClick={onOpen}
    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen())}
    className="group flex items-center gap-3 h-14 sm:h-16 bg-white/[0.08] hover:bg-white/[0.16] rounded-md overflow-hidden transition-colors cursor-pointer pr-2 shadow-sm"
  >
    <span className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 shadow-[4px_0_12px_rgba(0,0,0,0.35)]">{image}</span>
    <span className={`flex-1 min-w-0 text-sm sm:text-[15px] font-bold line-clamp-2 ${playing ? 'text-[#00ddfa]' : 'text-white'}`}>{title}</span>
    {onPlay && <PlayFab size="sm" playing={playing} onClick={onPlay} label={tr(playing ? 'Pause' : 'Play')} className="hidden sm:flex shrink-0" />}
  </div>
);
