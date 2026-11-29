import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Song, LRCLine } from '../../types';
import { parseLRC } from '../../utils/lrcParser';
import { ArtistUploadView } from '../ArtistUploadView';

interface AnalyticsOverviewViewProps {
  analyticsRange: '7D' | '30D' | '90D';
  setAnalyticsRange: (range: '7D' | '30D' | '90D') => void;
}

export const AnalyticsOverviewView: React.FC<AnalyticsOverviewViewProps> = ({
  analyticsRange,
  setAnalyticsRange
}) => {
  const topTracks = [
    {
      title: 'Neon Horizons',
      streams: '1,204,912',
      engagement: '4.2%',
      engagementClass: 'text-primary-container',
      trendIcon: 'trending_up',
      trendClass: 'text-primary-container',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBL4COEuRLuefaR55IFsRfPTuW4WAeHF4PqdF0xbP4dZF1FfMl5TJr7oSU0Om2Ov-pSPpP2zFXItmQtZImKf7wJiSwceMJObwhGfTGFl_bfINaNejjpVdwxTuABuXdAntLEm038SwnilhI-FwbpU75o_7G0_EaIeIJG6NyScFUrNK8y9g45xuan2LdGzPXU9bbDJP7Etgy3U0eUzgtLOt33Z0hjBPioSRChDd7YwoQPl_gInEg9c810naC2QjE9EAx7y4EJoDSlgDw'
    },
    {
      title: 'Midnight Pulse',
      streams: '892,104',
      engagement: '3.8%',
      engagementClass: 'text-on-surface-variant',
      trendIcon: 'trending_up',
      trendClass: 'text-primary-container',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDR0-ww8U02v_21Oh5xC6nfwD5OfjT7tiamFPtm7xTvAf3vZXGdshcNQgsiYsY3IVs_d3rkBnmDlUHZlEaEG21N2DNyTlAIuhVpnTqH-DGApLjfoPeVfw8jKFPfHxNz7K9CxbApHqxJ3bJaQNUOC3IqiJlYybalkHF3yhMIp74rkf1IAygrLOx6d0_qjVxWRPh1-HrnQNdGo6Wi_v7PFYyUio4DAEjJISW0mT1of5fbzoLVvx1GkRR_QfuNe9B6tN10eFM9sasRe_s'
    },
    {
      title: 'Silent Void',
      streams: '421,002',
      engagement: '2.1%',
      engagementClass: 'text-error',
      trendIcon: 'trending_flat',
      trendClass: 'text-on-surface-variant',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCy5XKoYUD1B1f4RSW0gNWA0z042PJYQHWSEuJLUnS5Epeq1qtaw-4YZlVMTcqMwLoL86OWZDb8ZvPzSNtL3X23yiEx7xDWeodo702UW2cFBxED1h1wo03XqrRP03vqAAmK1RlwX9McDWFnLVT0OOD27tIzYlPjcHcNx2AFLcixLg90TSWnFtoJizBYaf2mGnH3RN8KICbINky0fCULVLcDj0vmR_2WZB9lFNwi3w6RrIGSGeiHrUdWFhzwFeZVKMbFChVzEZFk8CY'
    }
  ];

  return (
    <div className="space-y-12 animate-fadeIn font-body-md">
      {/* Header Section */}
      <header className="mb-16 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="font-display-lg text-display-lg text-on-surface tracking-tighter mb-2">
            Studio <span className="text-primary-container">Analytics</span>
          </h1>
          <p className="font-body-md text-on-surface-variant flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary-container animate-pulse"></span>
            Live reporting for Zema Artist Studio
          </p>
        </div>
        <div className="hidden md:block">
          <button type="button" className="bg-surface-variant/50 border border-outline-variant px-6 py-3 rounded text-on-surface font-label-sm hover:bg-primary-container hover:text-on-primary transition-all duration-300 cursor-pointer">
            DOWNLOAD PDF REPORT
          </button>
        </div>
      </header>

      {/* Hero Metrics Bento Grid */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
        {/* Metric Card 1 */}
        <div className="glass-panel p-8 rounded-xl flex flex-col justify-between group hover:border-primary-container transition-colors duration-500">
          <div className="flex justify-between items-start">
            <span className="font-label-sm text-on-surface-variant tracking-widest">TOTAL STREAMS</span>
            <span className="material-symbols-outlined text-primary-container">podcasts</span>
          </div>
          <div className="mt-8">
            <div className="text-4xl font-bold text-on-surface mb-1">12.4M</div>
            <div className="font-label-sm text-primary-container flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">trending_up</span>
              +14.2%
            </div>
          </div>
        </div>
        {/* Metric Card 2 */}
        <div className="glass-panel p-8 rounded-xl flex flex-col justify-between group hover:border-primary-container transition-colors duration-500">
          <div className="flex justify-between items-start">
            <span className="font-label-sm text-on-surface-variant tracking-widest">MONTHLY LISTENERS</span>
            <span className="material-symbols-outlined text-primary-container">group</span>
          </div>
          <div className="mt-8">
            <div className="text-4xl font-bold text-on-surface mb-1">842.1K</div>
            <div className="font-label-sm text-primary-container flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">trending_up</span>
              +8.1%
            </div>
          </div>
        </div>
        {/* Metric Card 3 */}
        <div className="glass-panel p-8 rounded-xl flex flex-col justify-between group hover:border-primary-container transition-colors duration-500">
          <div className="flex justify-between items-start">
            <span className="font-label-sm text-on-surface-variant tracking-widest">FOLLOWERS</span>
            <span className="material-symbols-outlined text-primary-container">favorite</span>
          </div>
          <div className="mt-8">
            <div className="text-4xl font-bold text-on-surface mb-1">312.9K</div>
            <div className="font-label-sm text-primary-container flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">trending_up</span>
              +5.4%
            </div>
          </div>
        </div>
        {/* Metric Card 4 */}
        <div className="glass-panel p-8 rounded-xl flex flex-col justify-between group hover:border-primary-container transition-colors duration-500 bg-primary-container/5 border-primary-container/20">
          <div className="flex justify-between items-start">
            <span className="font-label-sm text-primary-container tracking-widest">EST. REVENUE</span>
            <span className="material-symbols-outlined text-primary-container" style={{ fontVariationSettings: "'FILL' 1" }}>
              payments
            </span>
          </div>
          <div className="mt-8">
            <div className="text-4xl font-bold text-on-surface mb-1">$48,204</div>
            <div className="font-label-sm text-primary-container flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">history</span>
              Last 30 Days
            </div>
          </div>
        </div>
      </section>

      {/* Streaming Trends Chart Section */}
      <section className="glass-panel rounded-xl p-8 mb-12 relative overflow-hidden group">
        <div className="flex justify-between items-center mb-12">
          <div>
            <h2 className="text-2xl font-bold text-on-surface mb-1">Streaming Trends</h2>
            <p className="text-on-surface-variant font-body-md">Daily activity across all digital service providers</p>
          </div>
          <div className="flex gap-2">
            {(['7D', '30D', '90D'] as const).map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => setAnalyticsRange(range)}
                className={`px-4 py-2 rounded font-label-sm transition-all cursor-pointer ${
                  analyticsRange === range
                    ? 'bg-primary-container text-on-primary glow-cyan font-bold'
                    : 'bg-surface-variant text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {range}
              </button>
            ))}
          </div>
        </div>

        {/* Chart Container */}
        <div className="h-80 w-full relative flex items-end gap-2 group-hover:opacity-100 transition-opacity">
          {/* SVG Chart Mockup */}
          <svg className="absolute inset-0 w-full h-full preserve-3d" viewBox="0 0 1000 300">
            <defs>
              <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#00ddfa" stopOpacity="0.3"></stop>
                <stop offset="100%" stopColor="#00ddfa" stopOpacity="0"></stop>
              </linearGradient>
            </defs>
            {/* Grid Lines */}
            <line stroke="#3b494c" strokeDasharray="4" strokeWidth="1" x1="0" x2="1000" y1="50" y2="50"></line>
            <line stroke="#3b494c" strokeDasharray="4" strokeWidth="1" x1="0" x2="1000" y1="150" y2="150"></line>
            <line stroke="#3b494c" strokeDasharray="4" strokeWidth="1" x1="0" x2="1000" y1="250" y2="250"></line>
            {/* Path */}
            <path
              d="M0,250 C100,240 150,100 200,120 C250,140 300,280 400,200 C500,120 600,50 700,80 C800,110 900,180 1000,150 L1000,300 L0,300 Z"
              fill="url(#chartGradient)"
            ></path>
            <path
              d="M0,250 C100,240 150,100 200,120 C250,140 300,280 400,200 C500,120 600,50 700,80 C800,110 900,180 1000,150"
              fill="none"
              stroke="#00ddfa"
              strokeLinecap="round"
              strokeWidth="3"
            ></path>
            {/* Interaction Dots */}
            <circle className="animate-pulse" cx="700" cy="80" fill="#00ddfa" r="6"></circle>
          </svg>

          {/* Tooltip Overlay */}
          <div className="absolute left-[70%] top-[10%] glass-panel border-primary-container p-4 rounded shadow-2xl transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
            <div className="font-label-sm text-primary-container mb-1">OCT 24, 2023</div>
            <div className="font-headline-md text-on-surface">542,019 Streams</div>
          </div>
        </div>

        <div className="mt-8 flex justify-between font-label-sm text-on-surface-variant opacity-60">
          <span>01 OCT</span>
          <span>07 OCT</span>
          <span>14 OCT</span>
          <span>21 OCT</span>
          <span>30 OCT</span>
        </div>
      </section>

      {/* Bottom Insights & Milestones Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Top Platform Card */}
        <div className="glass-panel p-8 rounded-xl flex flex-col items-center text-center">
          <span className="font-label-sm text-on-surface-variant tracking-widest mb-6 uppercase">Top Platform</span>
          <div className="w-20 h-20 bg-surface-container-high rounded-full flex items-center justify-center mb-6 border border-outline-variant group hover:border-primary-container transition-all">
            <span className="material-symbols-outlined text-4xl text-primary-container" style={{ fontVariationSettings: "'FILL' 1" }}>
              graphic_eq
            </span>
          </div>
          <h3 className="text-2xl font-bold text-on-surface mb-2">Spotify</h3>
          <p className="text-on-surface-variant font-body-md mb-6">48.2% of total reach</p>
          <div className="w-full h-1 bg-surface-variant rounded-full overflow-hidden">
            <div className="h-full bg-primary-container w-[48%]" style={{ boxShadow: '0 0 10px #00ddfa' }}></div>
          </div>
        </div>

        {/* Top Territory Card */}
        <div className="glass-panel p-8 rounded-xl flex flex-col items-center text-center">
          <span className="font-label-sm text-on-surface-variant tracking-widest mb-6 uppercase">Top Territory</span>
          <div className="w-20 h-20 bg-surface-container-high rounded-full flex items-center justify-center mb-6 border border-outline-variant overflow-hidden">
            <div
              className="w-full h-full bg-cover bg-center grayscale hover:grayscale-0 transition-all duration-500"
              style={{
                backgroundImage:
                  "url('https://lh3.googleusercontent.com/aida-public/AB6AXuAbmlsiqLPDtSknbt191ObfPK1QogX4kHwhwoEXYusFDm982vlXfFJYtFaAdEt9WAwUL3eSvo5dWmFOIMOLqY-XbiopL-dEj90gWLK-VVi0VvsNL1z1d-LixDERZbEx8imOFySjx1oxHDyHDBD3gEKBSRMe2Xd9BGyYbN-w7CJSkYpWUCpj6J1yjQc3xU-tSIW-vZCVLCt1Xf77k3jOh3ppzIFUOlpwXmC4kTVWH5iYV7JonvzHQjy5MZtTPP-5OXNOL9Yo4OfHpoQ')"
              }}
            ></div>
          </div>
          <h3 className="text-2xl font-bold text-on-surface mb-2">United States</h3>
          <p className="text-on-surface-variant font-body-md mb-6">62.1k listeners this month</p>
          <div className="w-full h-1 bg-surface-variant rounded-full overflow-hidden">
            <div className="h-full bg-primary-container w-[35%]" style={{ boxShadow: '0 0 10px #00ddfa' }}></div>
          </div>
        </div>

        {/* Milestones Section */}
        <div className="glass-panel p-8 rounded-xl">
          <div className="flex items-center gap-3 mb-8">
            <span className="material-symbols-outlined text-primary-container" style={{ fontVariationSettings: "'FILL' 1" }}>
              auto_awesome
            </span>
            <h3 className="font-headline-md text-on-surface">Recent Milestones</h3>
          </div>
          <div className="space-y-6">
            <div className="flex items-start gap-4 group">
              <div className="mt-1 w-2 h-2 rounded-full bg-primary-container glow-cyan group-hover:scale-150 transition-transform"></div>
              <div>
                <p className="text-on-surface font-body-md font-semibold">100k Streams Reached</p>
                <p className="text-on-surface-variant font-label-sm">Track: "Neon Horizons" • 2 days ago</p>
              </div>
            </div>
            <div className="flex items-start gap-4 group">
              <div className="mt-1 w-2 h-2 rounded-full bg-primary-container glow-cyan group-hover:scale-150 transition-transform"></div>
              <div>
                <p className="text-on-surface font-body-md font-semibold">Playlist Add: Global Hits</p>
                <p className="text-on-surface-variant font-label-sm">Zema Editorial Team • 5 days ago</p>
              </div>
            </div>
            <div className="flex items-start gap-4 group">
              <div className="mt-1 w-2 h-2 rounded-full bg-outline-variant group-hover:bg-primary-container transition-colors"></div>
              <div>
                <p className="text-on-surface font-body-md font-semibold">50k Monthly Listeners</p>
                <p className="text-on-surface-variant font-label-sm">Studio Milestone • 1 week ago</p>
              </div>
            </div>
          </div>
          <button type="button" className="w-full mt-10 py-3 border border-outline-variant text-on-surface-variant font-label-sm rounded hover:bg-surface-variant transition-colors cursor-pointer">
            VIEW ALL ACHIEVEMENTS
          </button>
        </div>
      </div>

      {/* Secondary Insights / List Section */}
      <section className="mt-12">
        <div className="glass-panel rounded-xl overflow-hidden">
          <div className="p-6 border-b border-outline-variant flex justify-between items-center">
            <h3 className="font-headline-md text-on-surface">Top Performing Tracks</h3>
            <span className="font-label-sm text-primary-container cursor-pointer hover:underline">Full Catalog</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body-md border-collapse">
              <thead className="bg-surface-container text-on-surface-variant font-label-sm">
                <tr>
                  <th className="px-6 py-4">Track Title</th>
                  <th className="px-6 py-4">Streams (30D)</th>
                  <th className="px-6 py-4">Engagement</th>
                  <th className="px-6 py-4">Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {topTracks.map((track, i) => (
                  <tr key={i} className="hover:bg-surface-variant/30 transition-colors">
                    <td className="px-6 py-4 flex items-center gap-4">
                      <div className="w-10 h-10 rounded overflow-hidden bg-surface-container-highest flex-shrink-0">
                        <img className="w-full h-full object-cover" src={track.cover} alt={track.title} />
                      </div>
                      <span className="font-semibold">{track.title}</span>
                    </td>
                    <td className="px-6 py-4">{track.streams}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1">
                        <span className={track.engagementClass}>{track.engagement}</span>
                        <span className="material-symbols-outlined text-[14px] text-on-surface-variant">info</span>
                      </div>
                    </td>
                    <td className={`px-6 py-4 ${track.trendClass}`}>
                      <span className="material-symbols-outlined">{track.trendIcon}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Footer / Signature */}
      <footer className="mt-20 border-t border-outline-variant pt-12 flex flex-col md:flex-row justify-between items-center gap-8 opacity-60">
        <div className="flex items-center gap-4">
          <span className="font-headline-md text-primary-container tracking-tighter">ZEMA</span>
          <span className="font-label-sm text-on-surface-variant">© 2023 Artist Studio Dashboard</span>
        </div>
        <div className="flex gap-8 font-label-sm text-on-surface-variant uppercase tracking-widest">
          <a className="hover:text-primary-container transition-colors" href="#">Data Privacy</a>
          <a className="hover:text-primary-container transition-colors" href="#">API Docs</a>
          <a className="hover:text-primary-container transition-colors" href="#">Support</a>
        </div>
      </footer>
    </div>
  );
};
