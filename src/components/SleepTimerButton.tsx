// Stops the music after a while (or after the current song).
import React, { useEffect, useRef, useState } from 'react';
import { Moon } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { tr } from '../utils/tr';

export const SleepTimerButton: React.FC = () => {
  const { sleepAt, setSleepTimer } = usePlayer();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);
  const left = typeof sleepAt === 'number' ? Math.max(1, Math.ceil((sleepAt - Date.now()) / 60_000)) : null;
  const choose = (v: Parameters<typeof setSleepTimer>[0]) => (setSleepTimer(v), setOpen(false));
  const item = 'w-full text-left px-4 h-10 text-sm hover:bg-white/5 cursor-pointer';

  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={tr('Sleep timer')} title={tr('Sleep timer')} className={`flex items-center gap-1 cursor-pointer ${sleepAt ? 'text-[#00ddfa]' : 'text-[#bac9cd] hover:text-white'}`}>
        <Moon className="w-5 h-5" />
        {left !== null && <span className="text-[11px] tabular-nums">{left}m</span>}
      </button>
      {open && (
        <div className="absolute bottom-9 right-0 z-[80] w-44 bg-[#2a2a2c] border border-white/10 rounded-xl shadow-2xl py-1 text-[#e5e1e4]">
          {[15, 30, 45, 60].map((m) => (
            <button key={m} type="button" onClick={() => choose({ minutes: m })} className={item}>{tr('{n} minutes', { n: m })}</button>
          ))}
          <button type="button" onClick={() => choose('song')} className={`${item} ${sleepAt === 'song' ? 'text-[#00ddfa]' : ''}`}>{tr('After this song')}</button>
          {sleepAt && <button type="button" onClick={() => choose(null)} className={`${item} text-red-300`}>{tr('Turn off')}</button>}
        </div>
      )}
    </div>
  );
};
