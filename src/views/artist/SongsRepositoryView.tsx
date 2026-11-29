import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Song, LRCLine } from '../../types';
import { parseLRC } from '../../utils/lrcParser';
import { ArtistUploadView } from '../ArtistUploadView';

interface SongsRepositoryViewProps {
  onUploadClick: () => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
}

export const SongsRepositoryView: React.FC<SongsRepositoryViewProps> = ({
  onUploadClick,
  searchQuery,
  setSearchQuery
}) => {
  const songs = [
    {
      title: 'Neon Horizon',
      details: '03:42 • 24-bit WAV',
      album: 'Cybernetic Dreams',
      status: 'Live',
      statusType: 'live',
      plays: '1,240,582',
      trend: '+12.4% this week',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuD2p5Ec1xx8k605JBp8sNBjQNW1FhY-tq4qOU-IPuVsGAR7d3zg6T-qcwexSXqaL51Ad5z02VkcPy_b0_HH8n8c8ZUYGSsQeFIIBumoW1k43MuU1F8jVtn3zrdk7WYDq2Le4xjk0UT2x2gypfVlQF0oRphEkNxjPlw4YngSjzyQsywdHp2Nyz__Dss8cTadFjYbIRy2UswEn-XGK0YAfkvJNUkmBa0QnPDEOiIdSUZGJKzVHHJDZmgQH0YSQgUVC35mhXeE9jCCcig'
    },
    {
      title: 'Data Leak',
      details: '02:15 • 32-bit Float',
      album: 'Internal Errors',
      status: 'Pending',
      statusType: 'pending',
      plays: '0',
      trend: 'Processing metadata...',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDCMSIUGsIXjvm2CIRog3AJlz_7GxKSYv-U__LuMtIzS5E2t7mwzRrdl1UoqNk3chJG-74TzDil_FojkTm4d3vPPLqVcq_FJzsVoz1l96guWUGkk5Uxkw_UhD5Wi9ZcaM4pZWHjhnRTnxuQEyp8N8l-FY7WWLHtj8J70wiaAdh_7ch3zr-Eu7tbvj7H65IPHdMqqYKg82NKymidAT4mEWE6gllGUIuLbfj1gr16xHd--xolGFgofg-YTjImOS9KwGd0X-kLx1yg7eY'
    },
    {
      title: 'Void Walker',
      details: '05:12 • 24-bit WAV',
      album: 'Deep Space',
      status: 'Rejected',
      statusType: 'rejected',
      plays: '12,300',
      trend: 'Takedown order',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuADW5stUqEluh3PScRs0l_Yry28xRknPMyHR-uDvMzQfgcuUo9sS8le_HNAdj8EigKCxeaZCtbo6h00zlC_2ufzqNGoy4JuG0ctUCSU7dnLRGx5TZ2xWmjtCTRUvKbVL8kkJuIESX3-UcyQv8XYk4zRfE9MoXz6UlSGt5HnwcDy82arvwGTbN4aNK8aTQDhraxhvKnz_y0OrGS38Y4gSaw_DCh9jJvRS-Wh4wLpnQ4-Mh_AyuitYAifN8B2nlPtxpuYCU5dxZy3kPQ'
    }
  ];

  return (
    <div className="space-y-8 animate-fadeIn font-body-md">
      {/* Header Section */}
      <header className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-gap-md">
        <div className="space-y-2">
          <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg tracking-tighter">
            Song <span className="text-primary">Repository</span>
          </h1>
          <p className="text-on-surface-variant max-w-xl">
            Manage your artist catalog, monitor real-time streaming performance, and deploy new tracks to global nodes.
          </p>
        </div>
        <button
          type="button"
          onClick={onUploadClick}
          className="bg-primary text-on-primary px-8 py-3 rounded-DEFAULT font-headline-md text-[18px] flex items-center gap-2 hover:brightness-110 active:scale-95 transition-all cyan-glow cursor-pointer"
        >
          <span className="material-symbols-outlined">upload</span>
          Upload New Song
        </button>
      </header>

      {/* Bento Filter Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        {/* Search */}
        <div className="md:col-span-2 glass-panel p-4 rounded-xl flex items-center gap-3">
          <span className="material-symbols-outlined text-outline">search</span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-transparent border-none focus:ring-0 text-on-surface w-full font-body-md placeholder:text-outline outline-none"
            placeholder="Search track, album, or ISRS code..."
          />
        </div>
        {/* Genre Filter */}
        <div className="glass-panel p-4 rounded-xl flex items-center justify-between cursor-pointer group hover:border-primary/50 transition-colors">
          <div className="flex flex-col">
            <span className="text-label-sm font-label-sm text-outline uppercase">Genre</span>
            <span className="font-body-md">All Categories</span>
          </div>
          <span className="material-symbols-outlined text-outline group-hover:text-primary transition-colors">filter_list</span>
        </div>
        {/* Status Filter */}
        <div className="glass-panel p-4 rounded-xl flex items-center justify-between cursor-pointer group hover:border-primary/50 transition-colors">
          <div className="flex flex-col">
            <span className="text-label-sm font-label-sm text-outline uppercase">Distribution</span>
            <span className="font-body-md">Live Status</span>
          </div>
          <span className="material-symbols-outlined text-outline group-hover:text-primary transition-colors">check_circle</span>
        </div>
      </div>

      {/* Management Table Container */}
      <div className="glass-panel rounded-xl overflow-hidden border border-outline-variant/30">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low/50">
                <th className="px-6 py-4 font-label-sm text-label-sm text-outline uppercase tracking-widest">Track Detail</th>
                <th className="px-6 py-4 font-label-sm text-label-sm text-outline uppercase tracking-widest">Album</th>
                <th className="px-6 py-4 font-label-sm text-label-sm text-outline uppercase tracking-widest">Status</th>
                <th className="px-6 py-4 font-label-sm text-label-sm text-outline uppercase tracking-widest text-right">Plays</th>
                <th className="px-6 py-4 font-label-sm text-label-sm text-outline uppercase tracking-widest text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {songs.map((song, i) => (
                <tr key={i} className="group hover:bg-primary/5 transition-colors cursor-default">
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded bg-surface-container-highest overflow-hidden flex-shrink-0 border border-outline-variant">
                        <img className="w-full h-full object-cover" src={song.cover} alt={song.title} />
                      </div>
                      <div>
                        <div className="font-bold text-on-surface">{song.title}</div>
                        <div className="text-label-sm text-outline">{song.details}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <span className="text-on-surface-variant font-medium">{song.album}</span>
                  </td>
                  <td className="px-6 py-5">
                    {song.statusType === 'live' && (
                      <div className="inline-flex items-center bg-primary/10 border border-primary/20 px-3 py-1 rounded-full">
                        <span className="w-2 h-2 rounded-full bg-primary animate-pulse mr-2"></span>
                        <span className="text-primary font-label-sm">Live</span>
                      </div>
                    )}
                    {song.statusType === 'pending' && (
                      <div className="inline-flex items-center bg-secondary-container/30 border border-secondary/20 px-3 py-1 rounded-full">
                        <span className="w-2 h-2 rounded-full bg-secondary mr-2"></span>
                        <span className="text-secondary font-label-sm">Pending</span>
                      </div>
                    )}
                    {song.statusType === 'rejected' && (
                      <div className="inline-flex items-center bg-error-container/20 border border-error/20 px-3 py-1 rounded-full">
                        <span className="w-2 h-2 rounded-full bg-error mr-2"></span>
                        <span className="text-error font-label-sm">Rejected</span>
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-5 text-right font-label-sm">
                    <div className="flex flex-col items-end">
                      <span className="text-on-surface font-bold">{song.plays}</span>
                      <span className={`text-[10px] ${song.statusType === 'rejected' ? 'text-error' : song.statusType === 'pending' ? 'text-outline' : 'text-primary'}`}>
                        {song.trend}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center justify-center gap-3">
                      <button type="button" className="p-2 hover:bg-surface-variant rounded transition-colors text-outline-variant hover:text-primary cursor-pointer" title="Edit">
                        <span className="material-symbols-outlined">edit</span>
                      </button>
                      <button
                        type="button"
                        className={`p-2 rounded transition-colors text-outline-variant ${song.statusType === 'pending' ? 'opacity-30 cursor-not-allowed' : 'hover:bg-surface-variant hover:text-primary cursor-pointer'}`}
                        title="Analytics"
                      >
                        <span className="material-symbols-outlined">monitoring</span>
                      </button>
                      <button type="button" className="p-2 hover:bg-error/10 rounded transition-colors text-outline-variant hover:text-error cursor-pointer" title="Delete">
                        <span className="material-symbols-outlined">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Footer Pagination */}
        <div className="px-6 py-4 flex items-center justify-between bg-surface-container-lowest border-t border-outline-variant/30">
          <span className="text-label-sm text-outline">Showing 1-3 of 42 Tracks</span>
          <div className="flex gap-2">
            <button type="button" className="p-2 rounded border border-outline-variant hover:border-primary text-outline hover:text-primary transition-all cursor-pointer">
              <span className="material-symbols-outlined text-[20px]">chevron_left</span>
            </button>
            <button type="button" className="px-3 py-1 rounded border border-primary bg-primary/10 text-primary font-label-sm cursor-pointer">1</button>
            <button type="button" className="px-3 py-1 rounded border border-outline-variant hover:border-primary text-outline hover:text-primary transition-all font-label-sm cursor-pointer">2</button>
            <button type="button" className="px-3 py-1 rounded border border-outline-variant hover:border-primary text-outline hover:text-primary transition-all font-label-sm cursor-pointer">3</button>
            <button type="button" className="p-2 rounded border border-outline-variant hover:border-primary text-outline hover:text-primary transition-all cursor-pointer">
              <span className="material-symbols-outlined text-[20px]">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick Insights Section (Asymmetric) */}
      <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-panel p-6 rounded-xl flex items-center justify-between relative overflow-hidden group">
          <div className="relative z-10">
            <h3 className="font-headline-md text-primary mb-2">Total Streams Insight</h3>
            <div className="text-4xl font-bold tracking-tighter text-on-surface">2.4M <span className="text-body-md font-normal text-outline">Global plays</span></div>
            <p className="text-on-surface-variant mt-4 max-w-xs">Your audience grew by <span className="text-primary font-bold">18%</span> since the "Neon Horizon" release.</p>
          </div>
          {/* Mini Chart Placeholder */}
          <div className="w-1/3 h-24 flex items-end gap-1 px-4 relative z-10">
            <div className="w-full bg-primary/20 h-1/2 rounded-t transition-all group-hover:h-3/4 duration-500"></div>
            <div className="w-full bg-primary/40 h-3/4 rounded-t transition-all group-hover:h-1/2 duration-500"></div>
            <div className="w-full bg-primary/20 h-2/3 rounded-t transition-all group-hover:h-full duration-500"></div>
            <div className="w-full bg-primary/60 h-full rounded-t transition-all group-hover:h-1/3 duration-500"></div>
            <div className="w-full bg-primary/40 h-4/5 rounded-t transition-all group-hover:h-2/3 duration-500"></div>
          </div>
          <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-primary/5 rounded-full blur-3xl"></div>
        </div>
        <div className="glass-panel p-6 rounded-xl border-l-4 border-l-tertiary flex flex-col justify-between">
          <div>
            <h3 className="font-headline-md text-tertiary mb-2">Copyright Status</h3>
            <p className="text-on-surface-variant text-body-md">All current live tracks are verified. One pending review in European region.</p>
          </div>
          <button type="button" className="mt-6 text-tertiary border border-tertiary/30 px-4 py-2 rounded-DEFAULT hover:bg-tertiary/10 transition-colors self-start font-label-sm cursor-pointer">
            VIEW LEGAL DOCS
          </button>
        </div>
      </div>
    </div>
  );
};
