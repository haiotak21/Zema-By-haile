import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Song, LRCLine } from '../../types';
import { parseLRC } from '../../utils/lrcParser';
import { ArtistUploadView } from '../ArtistUploadView';

interface TopSongsAnalyticsViewProps {
  topSongsFilter: '7 DAYS' | '28 DAYS' | 'ALL TIME';
  setTopSongsFilter: (filter: '7 DAYS' | '28 DAYS' | 'ALL TIME') => void;
}

export const TopSongsAnalyticsView: React.FC<TopSongsAnalyticsViewProps> = ({
  topSongsFilter,
  setTopSongsFilter
}) => {
  const [animated, setAnimated] = React.useState(false);

  React.useEffect(() => {
    setAnimated(false);
    const timer = setTimeout(() => setAnimated(true), 150);
    return () => clearTimeout(timer);
  }, [topSongsFilter]);

  const tracks = [
    {
      rank: '01',
      name: 'Neon Horizon',
      artist: 'Astra Project • 3:42',
      streams: '1,248,392',
      saves: '45,102',
      shares: '12,840',
      bars: ['40%', '60%', '55%', '80%', '95%', '70%', '100%'],
      barColor: 'bg-primary',
      statusIcon: 'trending_up',
      statusClass: 'text-primary',
      isPrimaryRank: true,
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuC0xT7HdWFTnDQrLafL7b7B7Fzrrp5igOErIW38NLOdzqAHXiF6otEfB6YvkgCMIX0Kg_mHpYpNefx8ucMbgFrr_Bi0tZQDVkoKLbwBUwcVQXX57Ec9UomIuNjPaonK0t-duiMcpXZBrc-RBF6xd9wByWotC0SAxb6nGYes_-ScFGALeX4qfNWjxkTiRsAtz_yN1oiGremOJ6PNFlz6TDcmkRHFPGLx1jDAmRH8v8gLubU7kmZQa3SG7TjpFS5rd1TZTe0Z09R33HA'
    },
    {
      rank: '02',
      name: 'Data Stream',
      artist: 'Astra Project • 2:58',
      streams: '942,005',
      saves: '38,291',
      shares: '8,422',
      bars: ['90%', '85%', '75%', '60%', '50%', '45%', '40%'],
      barColor: 'bg-primary/40',
      statusIcon: 'trending_down',
      statusClass: 'text-on-surface-variant/50',
      isPrimaryRank: false,
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuAnXjgUGx2sPLKftPB4iGGM7QNtoDulDZmvbd2NTJYtOUbItXgSRMkqzCDfZpyPGUqQf50k7XIfgYkgP3s4wqQz8HPO1GPGBU3Je454J7iBKQ2WsiYGLufoG2S7UjNE6LhZTdP7qXcKjxXBjvRyf4EPAaZ_Wo5ZxeKCvsHrXW0aoXyQ0abQztW65knG-rZsQJ_WgF0FpxUGv5jBbx3QfrVNlIV51HWPblHKFGMc-r7Frjs9QqISelZ6JH5984eZiHhSKjqYcqlhBVI'
    },
    {
      rank: '03',
      name: 'Vector Void',
      artist: 'Astra Project • 4:15',
      streams: '811,234',
      saves: '29,180',
      shares: '7,552',
      bars: ['30%', '45%', '40%', '60%', '75%', '85%', '90%'],
      barColor: 'bg-primary',
      statusIcon: 'trending_up',
      statusClass: 'text-primary',
      isPrimaryRank: false,
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDKd1V4Ds-fYZnIn6xjD6N351g2NKXrWDSBo6ifRHhyLVpUE7bpKqp2iwVZ7RhCAH7JnCZPXSkFWq4vfMqiXHkIODjS2gfKaQnkKz8cZJi6pLFglHkzHw7RtYIuLv35nbj-7vwtIBK3PX1AZMgcd8ldyAzqHAiH9KgfgAOXRvPY7V3yJ84xM__6DqoJC4nfSyNBaPxOEZNAWhrzbr28oDqcDyYNbyUh7yT5JUdP6OvpAorDvyWX62QD8csV6E8TNiyxvAGkSBssUX8'
    },
    {
      rank: '04',
      name: 'Cyber Echo',
      artist: 'Astra Project • 3:10',
      streams: '654,120',
      saves: '18,502',
      shares: '4,210',
      bars: ['60%', '65%', '70%', '68%', '72%', '70%', '71%'],
      barColor: 'bg-primary/40',
      statusIcon: 'trending_flat',
      statusClass: 'text-on-surface-variant/40',
      isPrimaryRank: false,
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBt3QyvBdwA0wgmDBcy0-Nh78-puamokTGVxAPPek70lAYVtv2Ij7B1E4ciMNPd-8lFXk5CvMI8JykRjLOsUw9kJz4QeaukYAZF97PhSB0HXDD5Ekt782za_44uwUiCf6km8xf1c5-rW2IUanR1TAhg--NqoFpETtc44qwA-u1qctRNSk0o3GetsPZuwTNvUDD2AaEngoeL-1t0SbdxDFt5TK9B4OocPfZI9zB0sniWX592jiVQptiQ-gTymkVKvi7s9RrwuFdqmOg'
    }
  ];

  return (
    <div className="space-y-12 animate-fadeIn font-body-md">
      {/* Header Section */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-md mb-12">
        <div>
          <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg text-primary tracking-tighter mb-2">
            Top Songs Analytics
          </h1>
          <p className="font-body-md text-on-surface-variant max-w-xl">
            Performance breakdown of your most impactful releases. Real-time engagement signals across the Zema ecosystem.
          </p>
        </div>
        {/* Time Filter */}
        <div className="flex items-center p-1 bg-surface-container rounded-lg border border-outline-variant w-fit h-fit">
          {(['7 DAYS', '28 DAYS', 'ALL TIME'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setTopSongsFilter(filter)}
              className={`px-4 py-2 font-label-sm text-label-sm rounded transition-all duration-200 cursor-pointer ${
                topSongsFilter === filter
                  ? 'bg-primary-container/10 text-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </header>

      {/* Stats Overview Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gap-md mb-8">
        <div className="glass-card p-6 rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <span className="text-on-surface-variant font-label-sm uppercase tracking-widest">Total Streams</span>
            <span className="material-symbols-outlined text-primary">equalizer</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">4.2M</span>
            <span className="text-primary text-xs font-medium">+12.4%</span>
          </div>
        </div>
        <div className="glass-card p-6 rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <span className="text-on-surface-variant font-label-sm uppercase tracking-widest">Global Reach</span>
            <span className="material-symbols-outlined text-primary">public</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">184k</span>
            <span className="text-primary text-xs font-medium">+5.2%</span>
          </div>
        </div>
        <div className="glass-card p-6 rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <span className="text-on-surface-variant font-label-sm uppercase tracking-widest">Engagement Rate</span>
            <span className="material-symbols-outlined text-primary">ads_click</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight">8.9%</span>
            <span className="text-error text-xs font-medium">-1.1%</span>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="glass-card rounded-xl overflow-hidden border border-outline-variant/30 glow-cyan">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-high/50 border-b border-outline-variant">
                <th className="py-5 px-6 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Rank</th>
                <th className="py-5 px-6 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Track Name</th>
                <th className="py-5 px-6 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider text-right">Streams</th>
                <th className="py-5 px-6 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider text-right">Saves</th>
                <th className="py-5 px-6 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider text-right">Shares</th>
                <th className="py-5 px-6 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">7D Trend</th>
                <th className="py-5 px-6 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {tracks.map((track) => (
                <tr key={track.rank} className="hover:bg-surface-variant/20 transition-colors group">
                  <td className="py-6 px-6">
                    <span className={`font-label-sm font-bold text-lg ${track.isPrimaryRank ? 'text-primary' : 'text-on-surface-variant'}`}>
                      {track.rank}
                    </span>
                  </td>
                  <td className="py-6 px-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded bg-surface-container flex-shrink-0 overflow-hidden border border-outline-variant/40">
                        <img className="w-full h-full object-cover" src={track.cover} alt={track.name} />
                      </div>
                      <div>
                        <div className="font-headline-md text-body-md font-semibold text-on-surface">{track.name}</div>
                        <div className="text-xs text-on-surface-variant">{track.artist}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-6 px-6 text-right font-label-sm">{track.streams}</td>
                  <td className="py-6 px-6 text-right font-label-sm">{track.saves}</td>
                  <td className="py-6 px-6 text-right font-label-sm">{track.shares}</td>
                  <td className="py-6 px-6">
                    <div className="flex items-end gap-1 h-8 w-24">
                      {track.bars.map((height, i) => (
                        <div
                          key={i}
                          className={`mini-chart-bar w-2 rounded-t-sm ${track.barColor}`}
                          style={{ height: animated ? height : '0%' }}
                        />
                      ))}
                    </div>
                  </td>
                  <td className="py-6 px-6 text-center">
                    <span className={`material-symbols-outlined scale-125 ${track.statusClass}`} style={{ fontVariationSettings: "'FILL' 1" }}>
                      {track.statusIcon}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Table Footer/Actions */}
        <div className="p-6 bg-surface-container-low/30 border-t border-outline-variant flex items-center justify-between">
          <button className="font-label-sm text-on-surface-variant hover:text-primary transition-colors flex items-center gap-2 cursor-pointer">
            <span className="material-symbols-outlined text-[18px]">download</span>
            EXPORT TABLE
          </button>
          <div className="flex items-center gap-4">
            <span className="text-xs text-on-surface-variant">Showing 4 of 24 tracks</span>
            <div className="flex gap-1">
              <button className="w-8 h-8 flex items-center justify-center border border-outline-variant rounded hover:bg-surface-variant transition-colors cursor-pointer">
                <span className="material-symbols-outlined text-[18px]">chevron_left</span>
              </button>
              <button className="w-8 h-8 flex items-center justify-center border border-outline-variant rounded hover:bg-surface-variant transition-colors cursor-pointer">
                <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Secondary Insights (Asymmetric Bento) */}
      <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-gap-md">
        {/* Playlists Card */}
        <div className="lg:col-span-8 glass-card rounded-xl p-8 overflow-hidden relative group">
          <div className="flex flex-col h-full relative z-10">
            <h3 className="font-headline-md text-primary mb-2">Playlist Inclusions</h3>
            <p className="text-on-surface-variant text-body-md mb-8 max-w-md">Your tracks were added to 1,420 editorial and listener-curated playlists this week.</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-lg bg-surface-container-high/40 border border-outline-variant/20 hover:border-primary/50 transition-all cursor-default">
                <div className="text-xs font-label-sm text-on-surface-variant uppercase mb-1">Electronic Mix</div>
                <div className="text-xl font-bold">12k Reach</div>
              </div>
              <div className="p-4 rounded-lg bg-surface-container-high/40 border border-outline-variant/20 hover:border-primary/50 transition-all cursor-default">
                <div className="text-xs font-label-sm text-on-surface-variant uppercase mb-1">Future Beats</div>
                <div className="text-xl font-bold">4.2k Reach</div>
              </div>
              <div className="p-4 rounded-lg bg-surface-container-high/40 border border-outline-variant/20 hover:border-primary/50 transition-all cursor-default">
                <div className="text-xs font-label-sm text-on-surface-variant uppercase mb-1">Cyber Vibes</div>
                <div className="text-xl font-bold">8.1k Reach</div>
              </div>
              <div className="p-4 rounded-lg bg-surface-container-high/40 border border-outline-variant/20 hover:border-primary/50 transition-all cursor-default">
                <div className="text-xs font-label-sm text-on-surface-variant uppercase mb-1">Deep Coding</div>
                <div className="text-xl font-bold">2.5k Reach</div>
              </div>
            </div>
          </div>
          {/* Subtle Background Graphic */}
          <div className="absolute -right-16 -bottom-16 opacity-10 group-hover:opacity-20 transition-opacity duration-1000">
            <span className="material-symbols-outlined text-[300px] text-primary rotate-12">playlist_add_check</span>
          </div>
        </div>

        {/* Global Listener Distribution */}
        <div className="lg:col-span-4 glass-card rounded-xl p-8 flex flex-col justify-between">
          <div>
            <h3 className="font-headline-md text-primary mb-6">Top Territories</h3>
            <ul className="space-y-4">
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-on-surface-variant">01</span>
                  <span className="text-body-md font-medium">United States</span>
                </div>
                <span className="font-label-sm text-primary">32%</span>
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-on-surface-variant">02</span>
                  <span className="text-body-md font-medium">Germany</span>
                </div>
                <span className="font-label-sm text-primary">18%</span>
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-on-surface-variant">03</span>
                  <span className="text-body-md font-medium">Japan</span>
                </div>
                <span className="font-label-sm text-primary">14%</span>
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-on-surface-variant">04</span>
                  <span className="text-body-md font-medium">United Kingdom</span>
                </div>
                <span className="font-label-sm text-primary">11%</span>
              </li>
            </ul>
          </div>
          <button type="button" className="mt-8 w-full py-3 border border-primary text-primary font-label-sm uppercase hover:bg-primary hover:text-on-primary transition-all rounded cursor-pointer">
            View Global Map
          </button>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-20 pt-8 border-t border-outline-variant/30 flex flex-col md:flex-row items-center justify-between gap-md text-on-surface-variant">
        <div className="flex items-center gap-2">
          <span className="font-bold text-primary tracking-tighter">ASTRA</span>
          <span className="font-label-sm">ANALYTICS v2.4.0</span>
        </div>
        <div className="flex items-center gap-8 text-xs font-label-sm">
          <a className="hover:text-primary transition-colors" href="#">PRIVACY</a>
          <a className="hover:text-primary transition-colors" href="#">LEGAL</a>
          <a className="hover:text-primary transition-colors" href="#">SUPPORT</a>
          <span className="opacity-50">© 2024 ZEMA ARTIST STUDIO</span>
        </div>
      </footer>
    </div>
  );
};
