import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Song, LRCLine } from '../../types';
import { parseLRC } from '../../utils/lrcParser';
import { ArtistUploadView } from '../ArtistUploadView';

interface NotificationDetailViewProps {
  notification?: any;
  onBackToDashboard: () => void;
}

export const NotificationDetailView: React.FC<NotificationDetailViewProps> = ({
  notification,
  onBackToDashboard
}) => {
  const [sharedToast, setSharedToast] = React.useState<boolean>(false);

  const handleShare = () => {
    setSharedToast(true);
    setTimeout(() => setSharedToast(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#0e0e10] overflow-y-auto min-h-screen text-[#e5e1e4] animate-fadeIn font-body-md">
      {/* Toast Notification */}
      {sharedToast && (
        <div className="fixed top-20 right-6 z-[120] bg-[#00ddfa] text-[#00363e] px-6 py-3 rounded-xl font-bold shadow-2xl flex items-center gap-3 animate-fadeIn">
          <span className="material-symbols-outlined text-xl">share</span>
          <span>Achievement shared to social channels!</span>
        </div>
      )}

      {/* Top Navigation Header */}
      <header className="fixed top-0 w-full bg-[#131315]/80 backdrop-blur-xl border-b border-[#3b494c] z-50 flex justify-between items-center h-16 px-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="flex items-center gap-2 text-[#bac9cd] hover:text-[#aef0ff] transition-colors cursor-pointer active:scale-95 duration-200"
          >
            <span className="material-symbols-outlined">arrow_back</span>
            <span className="font-mono text-xs font-bold tracking-widest">DASHBOARD</span>
          </button>
          <div className="w-px h-6 bg-[#3b494c] mx-2"></div>
          <h1 className="font-semibold text-lg text-[#aef0ff] truncate">
            {notification?.badge || 'Milestone Achievement'}
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="material-symbols-outlined text-[#bac9cd] cursor-pointer hover:text-[#aef0ff] transition-colors">
            notifications
          </span>
          <span className="material-symbols-outlined text-[#bac9cd] cursor-pointer hover:text-[#aef0ff] transition-colors">
            account_circle
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-24 pb-12 px-6 max-w-7xl mx-auto relative">
        {/* Background Atmospheric Element */}
        <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
          <div className="absolute -top-[10%] -right-[10%] w-[60%] h-[60%] rounded-full bg-[#aef0ff]/5 blur-[120px]"></div>
          <div className="absolute bottom-[20%] -left-[5%] w-[40%] h-[40%] rounded-full bg-[#ffdde9]/5 blur-[100px]"></div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Achievement Highlight */}
          <section className="lg:col-span-7 flex flex-col gap-6">
            <div className="glass-card achievement-glow rounded-xl p-8 md:p-12 relative overflow-hidden flex flex-col items-center text-center bg-[#201f22]/60 backdrop-blur-xl border border-[#859397]/10 shadow-[0_0_80px_-20px_rgba(0,218,246,0.15)]">
              {/* Subtle Background Overlay */}
              <div className="absolute inset-0 opacity-20 pointer-events-none"></div>

              {/* Badge/Graphic */}
              <div className="relative z-10 mb-8">
                <div className="w-48 h-48 md:w-64 md:h-64 relative flex items-center justify-center">
                  <div className="absolute inset-0 bg-[#00ddfa]/20 rounded-full blur-3xl animate-pulse"></div>
                  <img
                    className="relative z-20 w-full h-full object-contain"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuBulHFknCdK6LzxAUdp95zDArF4SJWJZlmCth8W8lesGQ9HPYqataC-1ZGUkksvUnn7l7nz2Bo-Pjd8xaxyEcwi1U6ic0bi-CwSnLzsvBNEsjUesvnt8z-ScK45vBFfdwZqf9JsqpY68igY7RkIkfNg6yujnp2FLF5BvI-51D72wYbOaSsiuY9nKQ8RKTmHUJ6bP8F8_Ka6mv-7FUkxrOwMNtbdbaFcoFLxx_tmIq_4Knqh4rgs4ntBzM2CEt9G8_ESXtAYw1WnXsI"
                    alt="10M Global Streams Badge"
                  />
                </div>
              </div>

              <div className="relative z-10 max-w-lg">
                <span className="font-mono text-xs text-[#aef0ff] mb-4 block tracking-widest uppercase">
                  Global Streaming Landmark
                </span>
                <h2 className="text-3xl md:text-5xl font-bold text-[#aef0ff] tracking-tight mb-4">
                  {notification?.title || '10,000,000 Global Streams'}
                </h2>
                <p className="text-[#bac9cd] leading-relaxed text-base">
                  {notification?.description ||
                    'Your artistry has reached ten million ears across the globe. This milestone places you in the top 1% of emerging electronic artists this quarter.'}
                </p>
              </div>

              {/* CTA Actions */}
              <div className="relative z-10 mt-10 flex flex-wrap justify-center gap-4">
                <button
                  type="button"
                  onClick={handleShare}
                  className="bg-[#aef0ff] text-[#00363e] px-8 py-3 rounded-lg font-bold text-base hover:brightness-110 active:scale-95 transition-all flex items-center gap-2 shadow-[0_0_20px_rgba(0,218,246,0.2)] cursor-pointer"
                >
                  <span className="material-symbols-outlined">share</span>
                  Share to Socials
                </button>
                <button
                  type="button"
                  onClick={onBackToDashboard}
                  className="border border-[#aef0ff] text-[#aef0ff] px-8 py-3 rounded-lg font-bold text-base hover:bg-[#aef0ff]/5 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined">analytics</span>
                  View Analytics
                </button>
              </div>
            </div>

            {/* Secondary Cards Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="glass-card rounded-xl p-6 border border-[#3b494c]/50 bg-[#201f22]/60">
                <div className="flex items-center gap-2 text-[#bac9cd] mb-2">
                  <span className="material-symbols-outlined text-[#aef0ff] text-[20px]">trending_up</span>
                  <span className="font-mono text-xs tracking-wider uppercase">GROWTH RATE</span>
                </div>
                <div className="text-2xl font-bold text-[#e5e1e4]">
                  +24.8% <span className="text-[#aef0ff] text-sm font-normal">this month</span>
                </div>
              </div>
              <div className="glass-card rounded-xl p-6 border border-[#3b494c]/50 bg-[#201f22]/60">
                <div className="flex items-center gap-2 text-[#bac9cd] mb-2">
                  <span className="material-symbols-outlined text-[#ffdde9] text-[20px]">favorite</span>
                  <span className="font-mono text-xs tracking-wider uppercase">SAVED TRACKS</span>
                </div>
                <div className="text-2xl font-bold text-[#e5e1e4]">
                  1.2M <span className="text-[#ffdde9] text-sm font-normal">total</span>
                </div>
              </div>
            </div>
          </section>

          {/* Right Column: Breakdown & Details */}
          <aside className="lg:col-span-5 flex flex-col gap-6">
            {/* Region Breakdown */}
            <div className="glass-card rounded-xl p-6 border border-[#3b494c]/50 bg-[#201f22]/60">
              <h3 className="text-xl font-semibold text-[#e5e1e4] mb-6 flex items-center gap-2">
                <span className="material-symbols-outlined text-[#aef0ff]">public</span>
                Regional Impact
              </h3>
              <div className="space-y-6">
                {/* Region Row 1 */}
                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <span className="text-base text-[#e5e1e4]">North America</span>
                    <span className="font-mono text-xs text-[#bac9cd]">42% • 4.2M</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#353437] rounded-full overflow-hidden">
                    <div className="h-full bg-[#aef0ff] w-[42%] rounded-full shadow-[0_0_8px_rgba(0,218,246,0.4)]"></div>
                  </div>
                </div>
                {/* Region Row 2 */}
                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <span className="text-base text-[#e5e1e4]">Europe</span>
                    <span className="font-mono text-xs text-[#bac9cd]">28% • 2.8M</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#353437] rounded-full overflow-hidden">
                    <div className="h-full bg-[#aef0ff] w-[28%] rounded-full shadow-[0_0_8px_rgba(0,218,246,0.4)]"></div>
                  </div>
                </div>
                {/* Region Row 3 */}
                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <span className="text-base text-[#e5e1e4]">Asia Pacific</span>
                    <span className="font-mono text-xs text-[#bac9cd]">15% • 1.5M</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#353437] rounded-full overflow-hidden">
                    <div className="h-full bg-[#aef0ff] w-[15%] rounded-full shadow-[0_0_8px_rgba(0,218,246,0.4)]"></div>
                  </div>
                </div>
                {/* Region Row 4 */}
                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <span className="text-base text-[#e5e1e4]">Latin America</span>
                    <span className="font-mono text-xs text-[#bac9cd]">10% • 1.0M</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#353437] rounded-full overflow-hidden">
                    <div className="h-full bg-[#aef0ff] w-[10%] rounded-full shadow-[0_0_8px_rgba(0,218,246,0.4)]"></div>
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="w-full mt-8 py-3 text-center font-mono text-xs text-[#bac9cd] hover:text-[#aef0ff] transition-colors border-t border-[#3b494c]/40 pt-6 cursor-pointer"
              >
                EXPAND HEATMAP DATA
              </button>
            </div>

            {/* Playlist Placement */}
            <div className="glass-card rounded-xl p-6 border border-[#3b494c]/50 bg-[#201f22]/60">
              <h3 className="text-xl font-semibold text-[#e5e1e4] mb-6 flex items-center gap-2">
                <span className="material-symbols-outlined text-[#ffdde9]">playlist_add_check</span>
                Top Playlists
              </h3>
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between p-4 rounded-lg bg-[#353437]/30 hover:bg-[#353437]/50 transition-colors cursor-pointer group">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded bg-[#353437] flex items-center justify-center overflow-hidden">
                      <img
                        className="w-full h-full object-cover"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuCjt_t6QqGaPFEVC2y3DCoMBEMyHIlNjBivafS1vTezRHUvD3HnhntpaVQCcgH-7an-z3V6soMoj7ZyWM85z7s1ZprPiuvSB_kBpwMbsstQvsVBZt3_D6cCGNXRhIuxukZiAha37-MIahRZK37R4NQWIkrYNtkmBfTlccj6G35wx69sjt2rW-8jzyA6kma_EWBasH3DnDJ_1ku6hYVsqH1zqEktpNO5zTLpvkeD9wzDgILsLTauFlrDmzbOQw9TRUD6GdqCgjGeeSs"
                        alt="Electronic Rising"
                      />
                    </div>
                    <div>
                      <div className="text-base text-[#e5e1e4] group-hover:text-[#aef0ff] transition-colors font-medium">
                        Electronic Rising
                      </div>
                      <div className="text-xs text-[#bac9cd]">Official Curated Playlist</div>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-[#aef0ff]">2.1M streams</span>
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-[#353437]/30 hover:bg-[#353437]/50 transition-colors cursor-pointer group">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded bg-[#353437] flex items-center justify-center overflow-hidden">
                      <img
                        className="w-full h-full object-cover"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuDsIdZDOwlS4lSRPFtbsfmK74dXd9Z3u-1MyIpiHs6GMu8orBd413y953MLRj-AUTNhFwAT5yFYzY6YTd5LOQVOHLB-EYbM6ERUzp9mZzYspVQnbz88j1MK-qyhanHXRQPVwATlZyoOfHxllq2ZlT4Z4JTmN3OLaQoriUp77AsqmXgGrmgIAhLb2xCr0W-q0aJpk-W3gpMqkJZkOTi1nVmFMEeegfcJyBO1bRqpufvm7UuSddx1ofoFl9p6x9yIsE_ewTkIkIGGKks"
                        alt="Pulse & Flow"
                      />
                    </div>
                    <div>
                      <div className="text-base text-[#e5e1e4] group-hover:text-[#aef0ff] transition-colors font-medium">
                        Pulse &amp; Flow
                      </div>
                      <div className="text-xs text-[#bac9cd]">Global Editorial</div>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-[#aef0ff]">840K streams</span>
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-[#353437]/30 hover:bg-[#353437]/50 transition-colors cursor-pointer group">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded bg-[#353437] flex items-center justify-center overflow-hidden">
                      <img
                        className="w-full h-full object-cover"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuDsB6y9EbH0cLOxhgryENZZAal9v2AT69nr0lzuVF5bib3g1D_w7oNZIWn2z84QAjql3MTW81XrcWbM6HF-y411ffvczs_DxK32II6LDM37R49_1QXQWm9mz0kFtyVLL7P1xBMsdj2Fw9h8Upvck_FDjaI5PQttU6m78sAx1kGHIU-6OQRy4S9j1TJSBc6YPmrGVi6oFajUmj207-2ocAl73-LYtHe7YWEFZuWYMUC4GE1z3WoA8b5N3T0uzPFWmgjZnXj1zfOZRGs"
                        alt="Midnight Synthesis"
                      />
                    </div>
                    <div>
                      <div className="text-base text-[#e5e1e4] group-hover:text-[#aef0ff] transition-colors font-medium">
                        Midnight Synthesis
                      </div>
                      <div className="text-xs text-[#bac9cd]">Genre Spotlight</div>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-[#aef0ff]">612K streams</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};
