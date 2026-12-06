// The ⋯ button on a song: play next, add to queue, open album or artist.
import React, { useEffect, useRef, useState } from 'react';
import { MoreHorizontal } from 'lucide-react';
import type { Song } from '../types';
import { usePlayer } from '../context/PlayerContext';
import { albumPath, artistPath, goTo, isAlbum } from '../lib/useUrlTab';
import { tr } from '../utils/tr';

/** `extra` adds actions for the list the song is in (remove from playlist, move up…). */
export const SongMenu: React.FC<{ song: Song; extra?: [string, () => void][] }> = ({ song, extra = [] }) => {
  const { playNext, addToQueue } = usePlayer();
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pos) return;
    const close = (e: Event) => !(e.target instanceof Node && box.current?.contains(e.target)) && setPos(null);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setPos(null);
    document.addEventListener('pointerdown', close);
    document.addEventListener('scroll', close, true);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('scroll', close, true);
      document.removeEventListener('keydown', key);
    };
  }, [pos]);

  const items: [string, () => void][] = [
    [tr('Play next'), () => playNext(song)],
    [tr('Add to queue'), () => addToQueue(song)],
    ...(isAlbum(song.albumTitle) ? [[tr('Open album'), () => goTo(albumPath(song.id))] as [string, () => void]] : []),
    [tr('Open artist'), () => goTo(artistPath(song.artistId))],
    ...extra,
  ];

  return (
    <div ref={box} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      <button
        type="button"
        aria-label={`${tr('More')}: ${song.title}`}
        aria-expanded={Boolean(pos)}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          // Fixed position, so lists with hidden overflow don't cut it off; opens upward near the bottom.
          setPos(pos ? null : { top: r.bottom + 190 > window.innerHeight - 150 ? r.top - 8 - items.length * 40 : r.bottom + 4, right: window.innerWidth - r.right });
        }}
        className="p-2 rounded-full text-[#859397] hover:text-white cursor-pointer"
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>
      {pos && (
        <div role="menu" style={pos} className="fixed z-[80] w-48 bg-[#2a2a2c] border border-white/10 rounded-xl shadow-2xl py-1">
          {items.map(([label, fn]) => (
            <button key={label} type="button" role="menuitem" onClick={() => (setPos(null), fn())} className="w-full text-left px-4 h-10 text-sm text-[#e5e1e4] hover:bg-white/5 cursor-pointer">
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
