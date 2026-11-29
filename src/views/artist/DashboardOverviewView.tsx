import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Song, LRCLine } from '../../types';
import { parseLRC } from '../../utils/lrcParser';
import { ArtistUploadView } from '../ArtistUploadView';

interface DashboardOverviewViewProps {
  onUploadTrack: () => void;
  onManageAllMusic: () => void;
  onPromoteRelease: () => void;
  onEditProfile: () => void;
  onDeepStats: () => void;
  onCampaigns: () => void;
  onStartVerification: () => void;
}

export const DashboardOverviewView: React.FC<DashboardOverviewViewProps> = ({
  onUploadTrack,
  onManageAllMusic,
  onPromoteRelease,
  onEditProfile,
  onDeepStats,
  onCampaigns,
  onStartVerification
}) => {
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fadeIn font-body-md">
      {/* Verification Banner */}
      <div className="bg-primary-container/5 border border-primary-container/20 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-primary-container/20 rounded-full flex items-center justify-center text-primary-container">
            <span className="material-symbols-outlined text-3xl">verified_user</span>
          </div>
          <div>
            <h4 className="font-bold text-on-surface">Your profile is not yet verified</h4>
            <p className="text-sm text-on-surface-variant">
              Verify your identity to unlock revenue features and official badges.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onStartVerification}
          className="bg-primary-container text-on-primary-container px-6 py-2 rounded-full text-sm font-bold hover:brightness-110 transition-all cursor-pointer whitespace-nowrap"
        >
          Start Verification
        </button>
      </div>

      {/* Welcome Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-display-lg text-display-lg text-on-surface mb-2">Welcome back, Zephyr.</h2>
          <p className="text-on-surface-variant">
            Your artist profile has seen a <span className="text-primary font-bold">+12% growth</span> this week.
          </p>
        </div>
        <div className="flex gap-3">
          <button type="button" className="flex items-center gap-2 bg-surface-container-high px-4 py-2 rounded-lg border border-outline-variant hover:border-primary transition-all cursor-pointer">
            <span className="material-symbols-outlined text-sm">calendar_today</span>
            <span className="font-label-sm">Last 30 Days</span>
          </button>
        </div>
      </section>

      {/* Metrics Bento Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Streams */}
        <div className="glass-card p-6 rounded-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <span className="material-symbols-outlined text-6xl text-primary">equalizer</span>
          </div>
          <p className="text-on-surface-variant font-label-sm uppercase tracking-wider mb-2">Total Streams</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-4xl font-bold text-on-surface">1.2M</h3>
            <span className="text-primary text-label-sm flex items-center">
              <span className="material-symbols-outlined text-[16px]">trending_up</span> 8.4%
            </span>
          </div>
          <div className="mt-4 h-1 w-full bg-surface-variant rounded-full overflow-hidden">
            <div className="h-full bg-primary-container w-[72%]"></div>
          </div>
        </div>

        {/* Monthly Listeners */}
        <div className="glass-card p-6 rounded-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <span className="material-symbols-outlined text-6xl text-primary">headphones</span>
          </div>
          <p className="text-on-surface-variant font-label-sm uppercase tracking-wider mb-2">Monthly Listeners</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-4xl font-bold text-on-surface">45.8K</h3>
            <span className="text-primary text-label-sm flex items-center">
              <span className="material-symbols-outlined text-[16px]">trending_up</span> 12.1%
            </span>
          </div>
          <div className="mt-4 h-1 w-full bg-surface-variant rounded-full overflow-hidden">
            <div className="h-full bg-primary-container w-[45%]"></div>
          </div>
        </div>

        {/* Total Followers */}
        <div className="glass-card p-6 rounded-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <span className="material-symbols-outlined text-6xl text-primary">person_add</span>
          </div>
          <p className="text-on-surface-variant font-label-sm uppercase tracking-wider mb-2">Total Followers</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-4xl font-bold text-on-surface">12.4K</h3>
            <span className="text-primary text-label-sm flex items-center">
              <span className="material-symbols-outlined text-[16px]">trending_up</span> 3.2%
            </span>
          </div>
          <div className="mt-4 h-1 w-full bg-surface-variant rounded-full overflow-hidden">
            <div className="h-full bg-primary-container w-[88%]"></div>
          </div>
        </div>
      </section>

      {/* Main Features Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column (Latest Release & Top Tracks) */}
        <div className="lg:col-span-8 space-y-8">
          {/* Latest Release Section */}
          <div className="glass-card rounded-2xl overflow-hidden border border-outline-variant/30">
            <div className="p-6 border-b border-outline-variant/30 flex justify-between items-center bg-surface-container-low/50">
              <h4 className="font-headline-md text-headline-md">Your Latest Release</h4>
              <button type="button" onClick={onManageAllMusic} className="text-primary font-label-sm hover:underline cursor-pointer">
                Manage All
              </button>
            </div>
            <div className="p-8 flex flex-col md:flex-row gap-8 items-center">
              <div className="w-48 h-48 rounded-lg overflow-hidden flex-shrink-0 cyan-glow border border-primary/20">
                <img
                  className="w-full h-full object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuArswtRLSX0GQ7QS-Mx66Ujva3guVF8VxL8VVdzC3ObAXcPf-1BAIl3JFMdIFLIxVbGxa2BVym1OEd1iR8Lc0JlP7G3t9CMTMwtgxSr546gEIwJ_Xv-UczzvCtyefezMAmRRo0gkHOZh_6eT8WvUEdY5I9MyTbg3AwSqK6otK3UgtZTbpfP2vF0dANVDIgsDXzK_m6IvQ6DU5EgchUDnGHsNcD-qW9xSLBJnyxgcJMRXeVfD_-begxgTZ2D-c8pvKbvx7n60Ax6-xg"
                  alt="Neon Horizon"
                />
              </div>
              <div className="flex-1 space-y-4 text-center md:text-left">
                <div>
                  <h5 className="text-3xl font-bold text-on-surface">Neon Horizon</h5>
                  <p className="text-on-surface-variant">Released: Oct 24, 2023 • EP</p>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center md:text-left">
                    <p className="text-label-sm text-on-surface-variant">Streams</p>
                    <p className="text-xl font-bold">128,402</p>
                  </div>
                  <div className="text-center md:text-left">
                    <p className="text-label-sm text-on-surface-variant">Saves</p>
                    <p className="text-xl font-bold">12.1K</p>
                  </div>
                  <div className="text-center md:text-left">
                    <p className="text-label-sm text-on-surface-variant">Shazams</p>
                    <p className="text-xl font-bold">3,892</p>
                  </div>
                  <div className="text-center md:text-left">
                    <p className="text-label-sm text-on-surface-variant">Shares</p>
                    <p className="text-xl font-bold">1,042</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onPromoteRelease}
                  className="mt-4 bg-primary text-on-primary-fixed px-6 py-2 rounded-full font-bold hover:shadow-[0_0_20px_rgba(0,221,250,0.4)] transition-all cursor-pointer"
                >
                  Promote Release
                </button>
              </div>
            </div>
          </div>

          {/* Top Performing Tracks */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-outline-variant/30 flex justify-between items-center">
              <h4 className="font-headline-md text-headline-md">Top Performing Tracks</h4>
              <span className="material-symbols-outlined text-on-surface-variant cursor-pointer">more_horiz</span>
            </div>
            <div className="p-0">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-label-sm text-on-surface-variant border-b border-outline-variant/20 uppercase tracking-widest">
                    <th className="px-6 py-4 font-medium"># Track</th>
                    <th className="px-6 py-4 font-medium">Streams</th>
                    <th className="px-6 py-4 font-medium">Daily Change</th>
                    <th className="px-6 py-4 font-medium text-right">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                  <tr className="hover:bg-surface-variant transition-colors cursor-pointer group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="text-on-surface-variant font-label-sm">01</span>
                        <div className="w-10 h-10 rounded bg-surface-container-highest flex items-center justify-center text-primary">
                          <span className="material-symbols-outlined text-sm">music_note</span>
                        </div>
                        <div>
                          <p className="font-bold text-on-surface">Ethereal Drift</p>
                          <p className="text-xs text-on-surface-variant">Single • 2023</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-label-sm">842,109</td>
                    <td className="px-6 py-4"><span className="text-primary">+1,202</span></td>
                    <td className="px-6 py-4 text-right text-on-surface-variant font-label-sm">3:42</td>
                  </tr>
                  <tr className="hover:bg-surface-variant transition-colors cursor-pointer group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="text-on-surface-variant font-label-sm">02</span>
                        <div className="w-10 h-10 rounded bg-surface-container-highest flex items-center justify-center text-primary">
                          <span className="material-symbols-outlined text-sm">music_note</span>
                        </div>
                        <div>
                          <p className="font-bold text-on-surface">Data Stream</p>
                          <p className="text-xs text-on-surface-variant">Cybernetic • 2022</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-label-sm">512,883</td>
                    <td className="px-6 py-4"><span className="text-primary">+842</span></td>
                    <td className="px-6 py-4 text-right text-on-surface-variant font-label-sm">4:15</td>
                  </tr>
                  <tr className="hover:bg-surface-variant transition-colors cursor-pointer group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="text-on-surface-variant font-label-sm">03</span>
                        <div className="w-10 h-10 rounded bg-surface-container-highest flex items-center justify-center text-primary">
                          <span className="material-symbols-outlined text-sm">music_note</span>
                        </div>
                        <div>
                          <p className="font-bold text-on-surface">Binary Pulse</p>
                          <p className="text-xs text-on-surface-variant">Cybernetic • 2022</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-label-sm">491,002</td>
                    <td className="px-6 py-4"><span className="text-primary">+441</span></td>
                    <td className="px-6 py-4 text-right text-on-surface-variant font-label-sm">3:18</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column (Audience & Quick Actions) */}
        <div className="lg:col-span-4 space-y-8">
          {/* Quick Actions Grid */}
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={onUploadTrack}
              className="flex flex-col items-center justify-center gap-3 p-6 glass-card rounded-2xl hover:border-primary transition-all group active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-3xl text-primary group-hover:scale-110 transition-transform">upload_file</span>
              <span className="font-label-sm">Upload Track</span>
            </button>
            <button
              type="button"
              onClick={onEditProfile}
              className="flex flex-col items-center justify-center gap-3 p-6 glass-card rounded-2xl hover:border-primary transition-all group active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-3xl text-primary group-hover:scale-110 transition-transform">edit_square</span>
              <span className="font-label-sm">Edit Profile</span>
            </button>
            <button
              type="button"
              onClick={onDeepStats}
              className="flex flex-col items-center justify-center gap-3 p-6 glass-card rounded-2xl hover:border-primary transition-all group active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-3xl text-primary group-hover:scale-110 transition-transform">bar_chart</span>
              <span className="font-label-sm">Deep Stats</span>
            </button>
            <button
              type="button"
              onClick={onCampaigns}
              className="flex flex-col items-center justify-center gap-3 p-6 glass-card rounded-2xl hover:border-primary transition-all group active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-3xl text-primary group-hover:scale-110 transition-transform">campaign</span>
              <span className="font-label-sm">Campaigns</span>
            </button>
          </div>

          {/* Audience Geography */}
          <div className="glass-card rounded-2xl p-6 space-y-6">
            <div className="flex justify-between items-center">
              <h4 className="font-headline-md text-headline-md">Top Locations</h4>
              <span className="material-symbols-outlined text-on-surface-variant">map</span>
            </div>
            {/* Map Simulation */}
            <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-surface-container-high">
              <div
                className="absolute inset-0 opacity-40 grayscale contrast-125 bg-cover bg-center"
                style={{
                  backgroundImage:
                    "url('https://lh3.googleusercontent.com/aida-public/AB6AXuD2ysXb8NZvruEPvOz5qNo-kxBIjMQmB15_4gYT0vDoYMDUK8ediRnWNIRbkU0co9qlrthuFYwh6ofbUiqYrfto_QrEY8UbT1tc960vQUwplGnW48XHy1WJsKAQOYGu4wPEHf8ZpG4g8FnXGVDHFhUq9ZIWqp--JRHdwdSvb1ppiHyoYsa5_EZ3W5alrubXE7_wPQMlE9Zljx6PTwODZ-SWSp0p-SKxMANZT6gN6QO6_YyAwzReVxJm5W3jNqERVWjnYKj5Aq-hEnk')"
                }}
              ></div>
              {/* Pulse Indicators */}
              <div className="absolute top-1/4 left-1/4 w-3 h-3 bg-primary rounded-full animate-ping"></div>
              <div className="absolute top-1/3 left-1/2 w-3 h-3 bg-primary rounded-full animate-ping" style={{ animationDelay: '1s' }}></div>
              <div className="absolute top-1/2 left-[80%] w-3 h-3 bg-primary rounded-full animate-ping" style={{ animationDelay: '0.5s' }}></div>
            </div>
            <ul className="space-y-4">
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-primary"></span>
                  <span>United States</span>
                </div>
                <span className="font-label-sm">34%</span>
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-primary opacity-60"></span>
                  <span>United Kingdom</span>
                </div>
                <span className="font-label-sm">18%</span>
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-primary opacity-40"></span>
                  <span>Germany</span>
                </div>
                <span className="font-label-sm">12%</span>
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-primary opacity-20"></span>
                  <span>Japan</span>
                </div>
                <span className="font-label-sm">9%</span>
              </li>
            </ul>
          </div>

          {/* Community Feedback */}
          <div className="glass-card rounded-2xl p-6 bg-gradient-to-br from-surface-container-high to-surface-container-lowest">
            <h4 className="font-headline-md text-headline-md mb-4">Latest Review</h4>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="flex text-primary">
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                </div>
                <span className="text-xs text-on-surface-variant italic">2 hours ago</span>
              </div>
              <p className="text-sm italic text-on-surface">
                "Zephyr continues to push the boundaries of technical production. 'Neon Horizon' is a masterclass in atmospheric layering. Essential listening."
              </p>
              <p className="text-xs font-bold text-primary">— Tech Monthly Reviewer</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
