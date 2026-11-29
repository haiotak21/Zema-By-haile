import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Song, LRCLine } from '../../types';
import { parseLRC } from '../../utils/lrcParser';
import { ArtistUploadView } from '../ArtistUploadView';

interface LyricsManagementViewProps {
  onSyncNewLyricsClick: () => void;
  lyricsRawText: string;
  setLyricsRawText: (text: string) => void;
}

export const LyricsManagementView: React.FC<LyricsManagementViewProps> = ({
  onSyncNewLyricsClick,
  lyricsRawText,
  setLyricsRawText
}) => {
  const [selectedSongIndex, setSelectedSongIndex] = React.useState(0);
  const [isSaved, setIsSaved] = React.useState(false);

  const songsList = [
    {
      title: 'Neon Horizon',
      album: 'Cybernetic Dreams',
      duration: '03:42',
      status: 'Synced',
      statusClass: 'bg-primary/10 text-primary border-primary/20',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuD2p5Ec1xx8k605JBp8sNBjQNW1FhY-tq4qOU-IPuVsGAR7d3zg6T-qcwexSXqaL51Ad5z02VkcPy_b0_HH8n8c8ZUYGSsQeFIIBumoW1k43MuU1F8jVtn3zrdk7WYDq2Le4xjk0UT2x2gypfVlQF0oRphEkNxjPlw4YngSjzyQsywdHp2Nyz__Dss8cTadFjYbIRy2UswEn-XGK0YAfkvJNUkmBa0QnPDEOiIdSUZGJKzVHHJDZmgQH0YSQgUVC35mhXeE9jCCcig'
    },
    {
      title: 'Data Leak',
      album: 'Internal Errors',
      duration: '02:15',
      status: 'In Progress',
      statusClass: 'bg-secondary-container/30 text-secondary border-secondary/20',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDCMSIUGsIXjvm2CIRog3AJlz_7GxKSYv-U__LuMtIzS5E2t7mwzRrdl1UoqNk3chJG-74TzDil_FojkTm4d3vPPLqVcq_FJzsVoz1l96guWUGkk5Uxkw_UhD5Wi9ZcaM4pZWHjhnRTnxuQEyp8N8l-FY7WWLHtj8J70wiaAdh_7ch3zr-Eu7tbvj7H65IPHdMqqYKg82NKymidAT4mEWE6gllGUIuLbfj1gr16xHd--xolGFgofg-YTjImOS9KwGd0X-kLx1yg7eY'
    },
    {
      title: 'Void Walker',
      album: 'Deep Space',
      duration: '05:12',
      status: 'Needs Sync',
      statusClass: 'bg-error-container/20 text-error border-error/20',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuADW5stUqEluh3PScRs0l_Yry28xRknPMyHR-uDvMzQfgcuUo9sS8le_HNAdj8EigKCxeaZCtbo6h00zlC_2ufzqNGoy4JuG0ctUCSU7dnLRGx5TZ2xWmjtCTRUvKbVL8kkJuIESX3-UcyQv8XYk4zRfE9MoXz6UlSGt5HnwcDy82arvwGTbN4aNK8aTQDhraxhvKnz_y0OrGS38Y4gSaw_DCh9jJvRS-Wh4wLpnQ4-Mh_AyuitYAifN8B2nlPtxpuYCU5dxZy3kPQ'
    }
  ];

  const currentSong = songsList[selectedSongIndex];

  const handleSave = () => {
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <div className="space-y-8 animate-fadeIn font-body-md">
      {/* Header Section */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div>
          <div className="flex items-center gap-2 text-primary mb-2">
            <span className="material-symbols-outlined text-[20px]">music_note</span>
            <span className="font-label-sm text-label-sm uppercase tracking-widest">Artist Portal</span>
          </div>
          <h1 className="font-display-lg text-display-lg text-on-surface tracking-tighter">Lyrics Management</h1>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-xl mt-2">
            Review, synchronize, and publish high-fidelity lyrics for your discography across global streaming platforms.
          </p>
        </div>
        <div className="flex gap-4">
          <button type="button" className="bg-surface-container-high border border-outline-variant px-6 py-3 rounded-full font-label-sm text-label-sm flex items-center gap-2 hover:bg-surface-variant transition-all active:scale-95 cursor-pointer">
            <span className="material-symbols-outlined text-[18px]">history</span>
            Revision History
          </button>
          <button
            type="button"
            onClick={onSyncNewLyricsClick}
            className="bg-primary-container text-on-primary-container px-8 py-3 rounded-full font-label-sm text-label-sm flex items-center gap-2 glow-cyan hover:brightness-110 transition-all active:scale-95 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">sync_alt</span>
            Sync New Lyrics
          </button>
        </div>
      </header>

      {/* Bento Grid Layout */}
      <div className="grid grid-cols-12 gap-6">
        {/* Song List Panel */}
        <section className="col-span-12 lg:col-span-6 glass-panel rounded-xl overflow-hidden border border-outline-variant">
          <div className="p-6 border-b border-outline-variant flex justify-between items-center bg-surface-container-lowest/50">
            <h2 className="font-headline-md text-headline-md text-on-surface">Catalogue</h2>
            <div className="flex items-center gap-2 bg-surface-container-low px-3 py-1.5 rounded-lg border border-outline-variant">
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant">search</span>
              <input
                type="text"
                className="bg-transparent border-none focus:ring-0 text-body-md font-body-md text-on-surface placeholder:text-outline w-36 outline-none"
                placeholder="Filter songs..."
              />
            </div>
          </div>

          <div className="divide-y divide-outline-variant">
            {songsList.map((song, idx) => (
              <div
                key={idx}
                onClick={() => setSelectedSongIndex(idx)}
                className={`p-4 flex items-center gap-4 hover:bg-surface-variant/30 transition-colors cursor-pointer group ${
                  selectedSongIndex === idx ? 'bg-primary/10 border-l-4 border-l-primary' : ''
                }`}
              >
                <img className="w-16 h-16 rounded-lg object-cover flex-shrink-0 border border-outline-variant" src={song.cover} alt={song.title} />
                <div className="flex-grow">
                  <h3 className="font-bold text-on-surface group-hover:text-primary transition-colors">{song.title}</h3>
                  <p className="text-xs text-on-surface-variant">{song.album} • {song.duration}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-label-sm border ${song.statusClass}`}>
                    {song.status}
                  </span>
                  <button type="button" className="text-xs text-primary font-label-sm hover:underline cursor-pointer">
                    {selectedSongIndex === idx ? 'Editing' : 'Select'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* LRC Synchronizer / Editor Panel */}
        <section className="col-span-12 lg:col-span-6 glass-panel rounded-xl p-6 flex flex-col justify-between border border-outline-variant">
          <div>
            <div className="flex justify-between items-center pb-4 mb-4 border-b border-outline-variant">
              <div>
                <span className="font-label-sm text-[10px] text-primary uppercase tracking-widest">LRC Synchronizer</span>
                <h3 className="font-headline-md text-on-surface">{currentSong.title}</h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse"></span>
                <span className="font-label-sm text-xs text-primary">Time Sync Active</span>
              </div>
            </div>

            <div className="space-y-4">
              <label className="block text-xs font-label-sm text-on-surface-variant uppercase">
                LRC Timestamp Editor
              </label>
              <textarea
                value={lyricsRawText}
                onChange={(e) => setLyricsRawText(e.target.value)}
                rows={10}
                className="w-full bg-[#1c1b1d] border border-outline-variant/40 rounded-xl p-4 font-mono text-xs text-[#aef0ff] focus:border-primary outline-none custom-scrollbar leading-relaxed"
                placeholder="[00:12.40] Line 1..."
              />
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-outline-variant flex items-center justify-between">
            {isSaved ? (
              <span className="text-xs text-primary font-label-sm flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">check_circle</span>
                Lyrics draft saved!
              </span>
            ) : (
              <span className="text-xs text-on-surface-variant font-label-sm">
                4 timestamped LRC lines synced
              </span>
            )}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleSave}
                className="px-5 py-2.5 bg-surface-container-high border border-outline-variant text-on-surface rounded-xl font-label-sm text-xs hover:bg-surface-variant transition-all cursor-pointer"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-6 py-2.5 bg-primary text-on-primary font-bold rounded-xl font-label-sm text-xs hover:brightness-110 cyan-glow transition-all cursor-pointer"
              >
                Publish Lyrics
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
