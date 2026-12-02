// What plays next: see, reorder, remove and jump to songs in the queue.
import React from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { tr } from '../utils/tr';

export const QueuePanel: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { queue, currentSong, playSong, removeFromQueue, moveInQueue, isShuffle, autoPlayNext } = usePlayer();
  const at = queue.findIndex((s) => s.id === currentSong?.id);
  const upcoming = at < 0 ? queue : queue.slice(at + 1);

  return (
    <aside role="dialog" aria-label={tr('Queue')} className="fixed inset-y-0 right-0 z-[70] w-full sm:w-[400px] bg-[#0e0e10] border-l border-white/10 shadow-2xl flex flex-col">
      <header className="flex items-center justify-between px-5 h-16 border-b border-white/10 shrink-0">
        <h3 className="font-bold text-white">{tr('Queue')}</h3>
        <button type="button" onClick={onClose} aria-label={tr('Close')} className="p-2 rounded-full text-[#bac9cd] hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
      </header>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {currentSong && (
          <section>
            <p className="text-xs text-[#859397] mb-2">{tr('Now playing')}</p>
            <div className="flex items-center gap-3">
              <img src={currentSong.coverUrl} alt="" className="w-11 h-11 rounded-md object-cover" />
              <div className="min-w-0">
                <p className="font-semibold text-[#00ddfa] truncate">{currentSong.title}</p>
                <p className="text-xs text-[#859397] truncate">{currentSong.artistName}</p>
              </div>
            </div>
          </section>
        )}
        <section>
          <p className="text-xs text-[#859397] mb-2">{tr('Next')}</p>
          {isShuffle && upcoming.length > 0 && <p className="text-xs text-amber-300 mb-2">{tr('Shuffle is on, so the order is random.')}</p>}
          {!autoPlayNext && <p className="text-xs text-amber-300 mb-2">{tr('Auto-play next is off in Settings.')}</p>}
          {upcoming.length === 0 ? (
            <p className="text-sm text-[#859397]">{tr('Nothing is waiting. Use the ⋯ button on a song to add it here.')}</p>
          ) : (
            <ul className="divide-y divide-white/5">
              {upcoming.map((s, i) => (
                <li key={s.id} className="flex items-center gap-2 py-2">
                  <button type="button" onClick={() => playSong(s)} className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer">
                    <img src={s.coverUrl} alt="" className="w-10 h-10 rounded-md object-cover" />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-white truncate">{s.title}</span>
                      <span className="block text-xs text-[#859397] truncate">{s.artistName}</span>
                    </span>
                  </button>
                  <button type="button" disabled={i === 0} onClick={() => moveInQueue(s.id, -1)} aria-label={`${tr('Move up')}: ${s.title}`} className="p-1.5 text-[#859397] hover:text-white disabled:opacity-20 cursor-pointer"><ChevronUp className="w-4 h-4" /></button>
                  <button type="button" disabled={i === upcoming.length - 1} onClick={() => moveInQueue(s.id, 1)} aria-label={`${tr('Move down')}: ${s.title}`} className="p-1.5 text-[#859397] hover:text-white disabled:opacity-20 cursor-pointer"><ChevronDown className="w-4 h-4" /></button>
                  <button type="button" onClick={() => removeFromQueue(s.id)} aria-label={`${tr('Remove')}: ${s.title}`} className="p-1.5 text-[#859397] hover:text-red-300 cursor-pointer"><X className="w-4 h-4" /></button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </aside>
  );
};
