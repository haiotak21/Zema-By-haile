// A list of songs: tap to play, ⋯ for queue / album / artist. Used by albums, playlists, collections and Home.
import React from 'react';
import { Pause, Play } from 'lucide-react';
import type { Song } from '../types';
import { usePlayer } from '../context/PlayerContext';
import { SongMenu } from './SongMenu';

export const fmtDuration = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

export const SongRows: React.FC<{ songs: Song[]; numbered?: boolean }> = ({ songs, numbered }) => {
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayer();
  return (
    <ul className="divide-y divide-white/5">
      {songs.map((s, i) => {
        const here = currentSong?.id === s.id;
        return (
          <li key={s.id} className="flex items-center gap-1 py-1.5">
            <button type="button" onClick={() => (here ? togglePlay() : playSong(s, songs))} className="flex items-center gap-3 flex-1 min-w-0 text-left py-1 cursor-pointer">
              {numbered && <span className="w-5 text-right text-sm text-[#859397] tabular-nums shrink-0">{i + 1}</span>}
              <span className="relative w-11 h-11 shrink-0">
                <img src={s.coverUrl} alt="" loading="lazy" className="w-11 h-11 rounded-md object-cover" />
                {here && (
                  <span className="absolute inset-0 bg-black/50 rounded-md flex items-center justify-center text-[#00ddfa]">
                    {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                  </span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block font-semibold truncate ${here ? 'text-[#00ddfa]' : 'text-white'}`}>{s.title}</span>
                <span className="block text-xs text-[#859397] truncate">{s.artistName}</span>
              </span>
              <span className="text-xs text-[#859397] tabular-nums">{fmtDuration(s.duration)}</span>
            </button>
            <SongMenu song={s} />
          </li>
        );
      })}
    </ul>
  );
};
