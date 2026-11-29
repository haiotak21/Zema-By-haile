import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Song, LRCLine } from '../../types';
import { parseLRC } from '../../utils/lrcParser';
import { ArtistUploadView } from '../ArtistUploadView';

interface DemographicsAnalyticsViewProps {
  demoViewType: 'COUNTRIES' | 'CITIES';
  setDemoViewType: (view: 'COUNTRIES' | 'CITIES') => void;
  onReturnToDashboard?: () => void;
}

export const DemographicsAnalyticsView: React.FC<DemographicsAnalyticsViewProps> = ({
  demoViewType,
  setDemoViewType,
  onReturnToDashboard
}) => {
  const [activePin, setActivePin] = React.useState<string | null>(null);

  const cityHubs = [
    {
      rank: '01',
      city: 'Addis Ababa, ET',
      listeners: '289,102',
      trend: '24%',
      trendIcon: 'trending_up',
      trendClass: 'text-primary',
      avgAge: '21.4',
      deviceIcon: 'smartphone',
      device: 'Mobile (92%)',
      isTopRank: true
    },
    {
      rank: '02',
      city: 'London, UK',
      listeners: '124,540',
      trend: '8%',
      trendIcon: 'trending_up',
      trendClass: 'text-primary',
      avgAge: '28.9',
      deviceIcon: 'computer',
      device: 'Desktop (45%)',
      isTopRank: false
    },
    {
      rank: '03',
      city: 'New York, US',
      listeners: '98,211',
      trend: '0%',
      trendIcon: 'trending_flat',
      trendClass: 'text-on-surface-variant',
      avgAge: '26.1',
      deviceIcon: 'smartphone',
      device: 'Mobile (81%)',
      isTopRank: false
    }
  ];

  return (
    <div className="space-y-12 animate-fadeIn font-body-md relative">
      {/* Back Navigation Bar */}
      <nav className="flex justify-between items-center mb-8">
        <button
          type="button"
          onClick={onReturnToDashboard}
          className="flex items-center gap-2 text-on-surface-variant hover:text-primary transition-colors group cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px] transition-transform group-hover:-translate-x-1">arrow_back</span>
          <span className="font-label-sm text-label-sm">RETURN TO DASHBOARD</span>
        </button>
        <div className="bg-surface-container-high/50 backdrop-blur-md px-4 py-2 rounded-full border border-outline-variant/30 flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-primary-container animate-pulse"></div>
            <span className="font-label-sm text-label-sm text-primary uppercase tracking-widest">Live Audience</span>
          </div>
          <div className="h-4 w-px bg-outline-variant/50"></div>
          <span className="font-label-sm text-label-sm text-on-surface">Updated 2m ago</span>
        </div>
      </nav>

      {/* Header Section */}
      <header className="flex flex-col gap-2">
        <h1 className="font-display-lg text-display-lg text-primary tracking-tighter">Global Demographics</h1>
        <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
          A granular breakdown of your listeners worldwide. Understand who connects with your sound and where the next wave is building.
        </p>
      </header>

      {/* Bento Grid Layout */}
      <section className="grid grid-cols-12 gap-gap-md lg:grid-rows-6 lg:h-[900px]">
        {/* World Map Visualization (Dominant Component) */}
        <div className="col-span-12 lg:col-span-8 lg:row-span-4 glass-panel rounded-xl overflow-hidden relative flex flex-col">
          <div className="p-6 border-b border-outline-variant/20 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">public</span>
              <h2 className="font-headline-md text-headline-md">Geographic Density</h2>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDemoViewType('COUNTRIES')}
                className={`px-3 py-1 rounded font-label-sm text-label-sm border transition-colors cursor-pointer ${
                  demoViewType === 'COUNTRIES'
                    ? 'bg-primary/10 text-primary border-primary/30'
                    : 'bg-surface-variant text-on-surface-variant border-outline-variant/30 hover:border-primary/50'
                }`}
              >
                COUNTRIES
              </button>
              <button
                type="button"
                onClick={() => setDemoViewType('CITIES')}
                className={`px-3 py-1 rounded font-label-sm text-label-sm border transition-colors cursor-pointer ${
                  demoViewType === 'CITIES'
                    ? 'bg-primary/10 text-primary border-primary/30'
                    : 'bg-surface-variant text-on-surface-variant border-outline-variant/30 hover:border-primary/50'
                }`}
              >
                CITIES
              </button>
            </div>
          </div>

          <div className="flex-grow relative bg-surface-container-lowest/30 p-8 flex items-center justify-center min-h-[350px]">
            <img
              className="w-full h-full object-contain opacity-60 grayscale brightness-125 pointer-events-none select-none"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuA5HA2NyuZiVR_ip98KmahHaRY9VrDya4lybVUUcp81cYUCJD8Xt5RxniZ6omytCXbeCTjl5-ueRuT5vbIe-MJVdLCrw2e6YCIbtaFcJZsh4DT6sNZth0V7FLW2Ymdq_HjiwF4V4fGSz5rUEDNOiu3KahaoTKS0s084ZNi171JFOfU_hSKHu3l3PMgD6ohpSZ7uMBgxaGuzu9tHXo8zTXcJmylqZx8iVoHZmA8GCGDWKJf5LEJq3iP_ELDVKs8j4MtIY5ao-uhqzi0"
              alt="World Map"
            />

            {/* Data Points Over Map */}
            {/* London Pin */}
            <div
              className="absolute top-1/4 left-1/3 group cursor-pointer"
              onClick={() => setActivePin(activePin === 'london' ? null : 'london')}
            >
              <div className="w-3 h-3 bg-primary rounded-full animate-ping absolute inset-0"></div>
              <div className="w-3 h-3 bg-primary rounded-full relative cyan-glow hover:scale-125 transition-transform"></div>
              <div className="absolute left-full ml-2 top-0 bg-surface-container-high border border-outline-variant px-3 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                <p className="font-label-sm text-label-sm text-on-surface-variant">London, UK</p>
                <p className="font-headline-md text-[18px] text-primary">124.5k Streams</p>
              </div>
            </div>

            {/* Addis Ababa Pin */}
            <div
              className="absolute top-1/2 left-[55%] group cursor-pointer"
              onClick={() => setActivePin(activePin === 'addis' ? null : 'addis')}
            >
              <div className="w-4 h-4 bg-primary rounded-full animate-ping absolute inset-0"></div>
              <div className="w-4 h-4 bg-primary rounded-full relative cyan-glow hover:scale-125 transition-transform"></div>
              <div className="absolute left-full ml-2 top-0 bg-surface-container-high border border-outline-variant px-3 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                <p className="font-label-sm text-label-sm text-on-surface-variant">Addis Ababa, ET</p>
                <p className="font-headline-md text-[18px] text-primary">289.1k Streams</p>
              </div>
            </div>

            {/* Secondary Pin */}
            <div className="absolute bottom-1/3 left-1/4 group cursor-pointer">
              <div className="w-2 h-2 bg-primary rounded-full animate-pulse-slow absolute inset-0"></div>
              <div className="w-2 h-2 bg-primary rounded-full relative cyan-glow"></div>
            </div>
          </div>

          {/* Map Legend/Stats Row */}
          <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-outline-variant/20 bg-surface-container-low/50">
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant uppercase">Top Country</p>
              <p className="font-headline-md text-[20px] text-on-surface">
                Ethiopia <span className="text-primary text-sm font-normal">+12%</span>
              </p>
            </div>
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant uppercase">Total Regions</p>
              <p className="font-headline-md text-[20px] text-on-surface">142</p>
            </div>
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant uppercase">Growth Node</p>
              <p className="font-headline-md text-[20px] text-tertiary">Southeast Asia</p>
            </div>
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant uppercase">Active Markets</p>
              <p className="font-headline-md text-[20px] text-on-surface">68</p>
            </div>
          </div>
        </div>

        {/* Age Distribution */}
        <div className="col-span-12 lg:col-span-4 lg:row-span-3 glass-panel rounded-xl p-6 flex flex-col gap-6">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">analytics</span>
            <h2 className="font-headline-md text-headline-md">Age Range</h2>
          </div>
          <div className="flex-grow flex items-end gap-3 px-2 min-h-[180px]">
            <div className="flex-1 flex flex-col items-center gap-2 group">
              <div className="w-full bg-surface-variant/50 rounded-t-lg relative overflow-hidden h-[15%] group-hover:bg-primary/20 transition-all">
                <div className="absolute bottom-0 left-0 w-full bg-outline-variant group-hover:bg-primary h-full opacity-30"></div>
              </div>
              <span className="font-label-sm text-[10px] text-on-surface-variant">13-17</span>
            </div>
            <div className="flex-1 flex flex-col items-center gap-2 group">
              <div className="w-full bg-primary-container/20 rounded-t-lg relative overflow-hidden h-[85%] group-hover:h-[88%] transition-all">
                <div className="absolute bottom-0 left-0 w-full bg-primary h-full cyan-glow"></div>
              </div>
              <span className="font-label-sm text-[10px] text-primary font-bold">18-24</span>
            </div>
            <div className="flex-1 flex flex-col items-center gap-2 group">
              <div className="w-full bg-primary-container/20 rounded-t-lg relative overflow-hidden h-[60%] group-hover:h-[63%] transition-all">
                <div className="absolute bottom-0 left-0 w-full bg-primary h-full opacity-70"></div>
              </div>
              <span className="font-label-sm text-[10px] text-on-surface-variant">25-34</span>
            </div>
            <div className="flex-1 flex flex-col items-center gap-2 group">
              <div className="w-full bg-surface-variant/50 rounded-t-lg relative overflow-hidden h-[30%] group-hover:h-[33%] transition-all">
                <div className="absolute bottom-0 left-0 w-full bg-outline-variant h-full opacity-30"></div>
              </div>
              <span className="font-label-sm text-[10px] text-on-surface-variant">35-44</span>
            </div>
            <div className="flex-1 flex flex-col items-center gap-2 group">
              <div className="w-full bg-surface-variant/50 rounded-t-lg relative overflow-hidden h-[10%] group-hover:h-[13%] transition-all">
                <div className="absolute bottom-0 left-0 w-full bg-outline-variant h-full opacity-30"></div>
              </div>
              <span className="font-label-sm text-[10px] text-on-surface-variant">45+</span>
            </div>
          </div>
          <div className="p-4 bg-surface-container-high rounded-lg border border-outline-variant/30">
            <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
              Highest engagement observed in the <span className="text-primary font-bold">18-24 segment</span>, comprising 42% of total playback duration.
            </p>
          </div>
        </div>

        {/* Gender Breakdown (Donut Chart) */}
        <div className="col-span-12 lg:col-span-4 lg:row-span-3 glass-panel rounded-xl p-6 flex flex-col">
          <div className="flex items-center gap-2 mb-6">
            <span className="material-symbols-outlined text-primary">group</span>
            <h2 className="font-headline-md text-headline-md">Gender Equity</h2>
          </div>
          <div className="flex-grow flex items-center justify-around">
            <div className="relative w-40 h-40">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" fill="none" r="15.915" stroke="#353437" strokeWidth="3"></circle>
                <circle className="cyan-glow" cx="18" cy="18" fill="none" r="15.915" stroke="#00DAF6" strokeDasharray="55, 100" strokeLinecap="round" strokeWidth="3"></circle>
                <circle cx="18" cy="18" fill="none" r="15.915" stroke="#FFAFD3" strokeDasharray="35, 100" strokeDashoffset="-55" strokeLinecap="round" strokeWidth="3"></circle>
                <circle cx="18" cy="18" fill="none" r="15.915" stroke="#859397" strokeDasharray="10, 100" strokeDashoffset="-90" strokeLinecap="round" strokeWidth="3"></circle>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display-lg text-[24px] text-on-surface">55%</span>
                <span className="font-label-sm text-[10px] text-on-surface-variant uppercase">Male</span>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-primary"></div>
                <span className="font-label-sm text-label-sm text-on-surface">55% Male</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-tertiary-fixed-dim"></div>
                <span className="font-label-sm text-label-sm text-on-surface">35% Female</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-outline"></div>
                <span className="font-label-sm text-label-sm text-on-surface">10% Non-binary</span>
              </div>
            </div>
          </div>
        </div>

        {/* Listener Profile Insights */}
        <div className="col-span-12 lg:col-span-8 lg:row-span-2 glass-panel rounded-xl overflow-hidden relative group">
          <div className="relative z-10 p-8 h-full flex flex-col justify-between">
            <div>
              <div className="inline-block px-3 py-1 bg-primary/10 border border-primary/20 rounded-full mb-4">
                <span className="font-label-sm text-[10px] text-primary tracking-[0.2em] uppercase">Core Insight</span>
              </div>
              <h3 className="font-display-lg text-display-lg max-w-2xl leading-tight">
                Your music is most popular with <span className="text-primary italic">Gen Z listeners</span> in <span className="text-primary underline decoration-primary/30 underline-offset-8">Addis Ababa</span>.
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-8 mt-6">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface-variant">Avg. Session Time</span>
                <span className="font-headline-md text-headline-md text-on-surface">12m 42s</span>
              </div>
              <div className="w-px h-10 bg-outline-variant/30 hidden sm:block"></div>
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface-variant">Retention Rate</span>
                <span className="font-headline-md text-headline-md text-on-surface">78%</span>
              </div>
              <div className="w-px h-10 bg-outline-variant/30 hidden sm:block"></div>
              <button
                type="button"
                className="ml-auto flex items-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-xl font-headline-md text-[16px] hover:scale-105 transition-transform active:scale-95 shadow-lg shadow-primary/20 cursor-pointer"
              >
                Download Strategy Report
                <span className="material-symbols-outlined">download</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Cities Breakdown List */}
      <section className="glass-panel rounded-xl overflow-hidden mb-12">
        <div className="p-6 border-b border-outline-variant/20 flex justify-between items-center">
          <h2 className="font-headline-md text-headline-md">Top Listener Hubs</h2>
          <div className="flex items-center gap-4 text-on-surface-variant">
            <span className="font-label-sm text-label-sm">VIEW ALL 240 CITIES</span>
            <span className="material-symbols-outlined cursor-pointer hover:text-primary">open_in_full</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-high/50 border-b border-outline-variant/20">
                <th className="px-8 py-4 font-label-sm text-label-sm text-on-surface-variant uppercase">City</th>
                <th className="px-8 py-4 font-label-sm text-label-sm text-on-surface-variant uppercase">Listeners</th>
                <th className="px-8 py-4 font-label-sm text-label-sm text-on-surface-variant uppercase">Trend</th>
                <th className="px-8 py-4 font-label-sm text-label-sm text-on-surface-variant uppercase">Avg. Age</th>
                <th className="px-8 py-4 font-label-sm text-label-sm text-on-surface-variant uppercase">Primary Device</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {cityHubs.map((hub) => (
                <tr
                  key={hub.rank}
                  className="hover:bg-surface-variant/20 transition-all hover:translate-x-1 duration-200 group"
                >
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded bg-surface-container-highest flex items-center justify-center font-label-sm ${hub.isTopRank ? 'text-primary' : 'text-on-surface-variant'}`}>
                        {hub.rank}
                      </div>
                      <span className="font-body-md text-on-surface font-semibold">{hub.city}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5 font-body-md text-on-surface">{hub.listeners}</td>
                  <td className="px-8 py-5">
                    <div className={`flex items-center gap-1 ${hub.trendClass}`}>
                      <span className="material-symbols-outlined text-[18px]">{hub.trendIcon}</span>
                      <span className="font-label-sm">{hub.trend}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5 font-label-sm text-on-surface-variant">{hub.avgAge}</td>
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-on-surface-variant text-[18px]">{hub.deviceIcon}</span>
                      <span className="font-label-sm">{hub.device}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
