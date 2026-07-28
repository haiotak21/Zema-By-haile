import React, { useState } from 'react';
import { ArtistRequestsView } from './ArtistRequestsView';
import { SystemAlertsView } from './SystemAlertsView';
import { SecurityFlagsView } from './SecurityFlagsView';
import { RevenueMilestonesView } from './RevenueMilestonesView';

interface NotificationsDashboardViewProps {
  onBack?: () => void;
}

export const NotificationsDashboardView: React.FC<NotificationsDashboardViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [activeSubView, setActiveSubView] = useState<string | null>(null);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [unreadOnly, setUnreadOnly] = useState<boolean>(false);

  if (activeSubView === 'artist') {
    return <ArtistRequestsView onBack={() => setActiveSubView(null)} />;
  }

  if (activeSubView === 'system') {
    return <SystemAlertsView onBack={() => setActiveSubView(null)} />;
  }

  if (activeSubView === 'security') {
    return <SecurityFlagsView onBack={() => setActiveSubView(null)} />;
  }

  if (activeSubView === 'revenue') {
    return <RevenueMilestonesView onBack={() => setActiveSubView(null)} />;
  }

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleMarkAllRead = () => {
    setReadIds(['n-1', 'n-2', 'n-3', 'n-4']);
    showToast('All notifications marked as read');
  };

  const handleArchiveAll = () => {
    showToast('All notifications archived');
  };

  const toggleItemRead = (id: string) => {
    setReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  return (
    <div className="fixed inset-0 z-[60] bg-[#0b0b0b] overflow-y-auto text-[#e5e2e1] font-sans antialiased selection:bg-[#00daf6] selection:text-black">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/30 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium text-[#e5e2e1]">{toastMessage}</span>
        </div>
      )}

      {/* Full-Screen Fixed Top Header Bar */}
      <header className="fixed top-0 left-0 w-full z-50 bg-[#0b0b0b]/90 backdrop-blur-xl border-b border-[#3b494c]/20 px-6 h-[72px] flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#201f1f] hover:bg-[#353534] transition-all text-[#e5e2e1] group cursor-pointer active:scale-95 border border-[#3b494c]/30"
          >
            <span className="material-symbols-outlined text-[20px] group-hover:-translate-x-1 transition-transform">
              arrow_back
            </span>
            <span className="font-mono text-xs uppercase font-bold">Back to Dashboard</span>
          </button>

          <div className="h-6 w-[1px] bg-[#3b494c]/30 mx-2"></div>

          <h1 className="text-xl font-bold text-[#e5e2e1] flex items-center gap-3">
            Notifications
            <span className="bg-[#00daf6]/20 text-[#00daf6] text-xs px-2.5 py-0.5 rounded-full font-bold">
              12 New
            </span>
          </h1>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => showToast('Opening Notification Settings...')}
            className="flex items-center gap-2 text-[#bac9cd] hover:text-[#00daf6] transition-colors cursor-pointer text-xs font-mono font-bold uppercase"
          >
            <span className="material-symbols-outlined text-[20px]">settings</span>
            <span>Settings</span>
          </button>

          <div className="flex items-center gap-1 p-1 bg-[#1c1b1b] rounded-lg border border-[#3b494c]/20">
            <button
              type="button"
              onClick={() => setUnreadOnly(false)}
              className={`px-4 py-1.5 rounded font-mono text-xs uppercase font-bold transition-all cursor-pointer ${!unreadOnly ? 'bg-[#00daf6] text-[#0b0b0b]' : 'text-[#bac9cd] hover:bg-[#353534]'
                }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setUnreadOnly(true)}
              className={`px-4 py-1.5 rounded font-mono text-xs uppercase font-bold transition-all cursor-pointer ${unreadOnly ? 'bg-[#00daf6] text-[#0b0b0b]' : 'text-[#bac9cd] hover:bg-[#353534]'
                }`}
            >
              Unread
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Layout */}
      <main className="pt-[96px] pb-12 px-6 max-w-[1400px] mx-auto grid grid-cols-12 gap-8">
        {/* Left Sidebar: Filters & Quick Tools */}
        <aside className="col-span-12 lg:col-span-3 space-y-6">
          <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
            <h2 className="font-mono text-xs uppercase text-[#00daf6] mb-6 tracking-widest font-bold">
              Categories
            </h2>
            <nav className="space-y-2">
              <button
                type="button"
                onClick={() => setFilterCategory('all')}
                className={`w-full flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors text-sm ${filterCategory === 'all'
                    ? 'bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/20 font-bold'
                    : 'text-[#bac9cd] hover:bg-[#353534]/50'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[20px]">grid_view</span>
                  <span className="font-medium">All Alerts</span>
                </div>
                <span className="text-xs font-mono font-bold">48</span>
              </button>

              <button
                type="button"
                onClick={() => setFilterCategory('system')}
                className={`w-full flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors text-sm ${filterCategory === 'system'
                    ? 'bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/20 font-bold'
                    : 'text-[#bac9cd] hover:bg-[#353534]/50'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[20px]">bolt</span>
                  <span>System Alerts</span>
                </div>
                <span className="text-xs font-mono font-bold">3</span>
              </button>

              <button
                type="button"
                onClick={() => setFilterCategory('artist')}
                className={`w-full flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors text-sm ${filterCategory === 'artist'
                    ? 'bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/20 font-bold'
                    : 'text-[#bac9cd] hover:bg-[#353534]/50'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[20px]">person_add</span>
                  <span>Artist Requests</span>
                </div>
                <span className="text-xs font-mono font-bold">12</span>
              </button>

              <button
                type="button"
                onClick={() => setFilterCategory('security')}
                className={`w-full flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors text-sm ${filterCategory === 'security'
                    ? 'bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/20 font-bold'
                    : 'text-[#bac9cd] hover:bg-[#353534]/50'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[20px]">security</span>
                  <span>Security Flags</span>
                </div>
                <span className="text-xs font-mono font-bold">2</span>
              </button>

              <button
                type="button"
                onClick={() => setFilterCategory('revenue')}
                className={`w-full flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors text-sm ${filterCategory === 'revenue'
                    ? 'bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/20 font-bold'
                    : 'text-[#bac9cd] hover:bg-[#353534]/50'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[20px]">payments</span>
                  <span>Revenue Milestones</span>
                </div>
                <span className="text-xs font-mono font-bold">31</span>
              </button>
            </nav>
          </div>

          {/* Bulk Actions */}
          <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
            <h2 className="font-mono text-xs uppercase text-[#bac9cd] mb-6 tracking-widest font-bold">
              Bulk Actions
            </h2>
            <div className="space-y-3 font-sans text-sm">
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="w-full flex items-center gap-3 p-3 rounded-lg border border-[#3b494c]/30 hover:border-[#00daf6]/50 hover:bg-[#00daf6]/5 transition-all text-[#e5e2e1] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">done_all</span>
                <span>Mark all as Read</span>
              </button>
              <button
                type="button"
                onClick={handleArchiveAll}
                className="w-full flex items-center gap-3 p-3 rounded-lg border border-[#3b494c]/30 hover:border-[#ffb4ab]/50 hover:bg-[#93000a]/10 transition-all text-[#e5e2e1] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">archive</span>
                <span>Archive All</span>
              </button>
            </div>
          </div>

          {/* Visual Context Banner */}
          <div className="relative rounded-2xl overflow-hidden h-44 border border-[#3b494c]/20 bg-[#1c1b1b] p-4 flex items-end">
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0b] to-transparent"></div>
            <p className="relative z-10 font-mono text-[10px] uppercase text-[#00daf6] leading-tight">
              Live Network Status: <span className="text-white font-bold">Optimal</span>
            </p>
          </div>
        </aside>

        {/* Right Content: Notification List */}
        <section className="col-span-12 lg:col-span-9 space-y-4">
          {/* Notification Item: Critical Security */}
          {(filterCategory === 'all' || filterCategory === 'security') && (
            <div
              onClick={() => toggleItemRead('n-1')}
              className={`glass-card p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 border-l-4 border-l-[#ffb4ab] flex flex-col md:flex-row md:items-center gap-6 cursor-pointer transition-all ${readIds.includes('n-1') ? 'opacity-60' : 'opacity-100'
                }`}
            >
              <div className="flex items-center gap-4 min-w-[140px]">
                <div className="w-10 h-10 rounded-lg bg-[#93000a]/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[#ffb4ab]" style={{ fontVariationSettings: "'FILL' 1" }}>
                    warning
                  </span>
                </div>
                <div>
                  <p className="font-mono text-xs text-[#ffb4ab] uppercase font-bold">Critical</p>
                  <p className="text-[11px] text-[#bac9cd]">2m ago</p>
                </div>
              </div>
              <div className="flex-grow">
                <p className="font-mono text-[10px] text-[#bac9cd] uppercase mb-1">Security Flags • Auth-Server-04</p>
                <h3 className="text-base font-bold text-[#e5e2e1] mb-1">Unusual Login Attempt Detected</h3>
                <p className="text-xs text-[#bac9cd]">
                  Multiple failed login attempts from IP 185.212.118.42 targeting Super Admin root account.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFilterCategory('security');
                  }}
                  className="px-5 py-2 bg-[#93000a] text-[#ffdad6] rounded-full text-xs font-bold font-mono uppercase hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                >
                  Investigate Login
                </button>
              </div>
            </div>
          )}

          {/* Notification Item: System Alert */}
          {(filterCategory === 'all' || filterCategory === 'system') && (
            <div
              onClick={() => toggleItemRead('n-2')}
              className={`glass-card p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 border-l-4 border-l-[#FFD700] flex flex-col md:flex-row md:items-center gap-6 cursor-pointer transition-all ${readIds.includes('n-2') ? 'opacity-60' : 'opacity-100'
                }`}
            >
              <div className="flex items-center gap-4 min-w-[140px]">
                <div className="w-10 h-10 rounded-lg bg-[#FFD700]/10 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[#FFD700]">database</span>
                </div>
                <div>
                  <p className="font-mono text-xs text-[#FFD700] uppercase font-bold">Warning</p>
                  <p className="text-[11px] text-[#bac9cd]">15m ago</p>
                </div>
              </div>
              <div className="flex-grow">
                <p className="font-mono text-[10px] text-[#bac9cd] uppercase mb-1">System Alerts • Storage Node B</p>
                <h3 className="text-base font-bold text-[#e5e2e1] mb-1">High Storage Utilization (89%)</h3>
                <p className="text-xs text-[#bac9cd]">
                  Media storage cluster 'Tizita-Main' is reaching capacity. Inbound uploads may be throttled.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFilterCategory('system');
                  }}
                  className="px-5 py-2 bg-[#FFD700] text-[#131313] rounded-full text-xs font-bold font-mono uppercase hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                >
                  Expand Storage
                </button>
              </div>
            </div>
          )}

          {/* Notification Item: Artist Request */}
          {(filterCategory === 'all' || filterCategory === 'artist') && (
            <div
              onClick={() => toggleItemRead('n-3')}
              className={`glass-card p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 border-l-4 border-l-[#00daf6] flex flex-col md:flex-row md:items-center gap-6 cursor-pointer transition-all ${readIds.includes('n-3') ? 'opacity-60' : 'opacity-100'
                }`}
            >
              <div className="flex items-center gap-4 min-w-[140px]">
                <div className="w-10 h-10 rounded-lg overflow-hidden border border-[#00daf6]/30">
                  <img
                    className="w-full h-full object-cover"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuD5PwnjSSt6Qa7n6mzZI_Hl4PV49di3XXopE6zK6XGz865I3WCJbPJXF6UTCco6jsR5DdxWp2ruhw0E4BIecZBetQKZ23lke5FkIRZWaEsqWYM0Xz7_fEc63XeNNEMsaO8wqiLUDRGdHAuWC7ZaxuVjvPON5J2YJrbkWTx24-vmhpkrk8hT4zBKTjuH5F84d5QGCrDAHYglDj3R8DsKLxXPUYKwJHkMuKXT21YIhxfEnObn83NW3TvoNW6yk-gcb5wESofTvn9l9dk"
                    alt="Artist Request"
                  />
                </div>
                <div>
                  <p className="font-mono text-xs text-[#00daf6] uppercase font-bold">Info</p>
                  <p className="text-[11px] text-[#bac9cd]">1h ago</p>
                </div>
              </div>
              <div className="flex-grow">
                <p className="font-mono text-[10px] text-[#bac9cd] uppercase mb-1">Artist Requests • Verification</p>
                <h3 className="text-base font-bold text-[#e5e2e1] mb-1">New Profile Verification Request</h3>
                <p className="text-xs text-[#bac9cd]">
                  Artist 'Abebe Dessie' has submitted documents for identity verification and catalogue claiming.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFilterCategory('artist');
                  }}
                  className="px-5 py-2 bg-[#00daf6] text-[#00363e] rounded-full text-xs font-bold font-mono uppercase hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                >
                  Review Mismatch
                </button>
              </div>
            </div>
          )}

          {/* Notification Item: Revenue Milestone */}
          {(filterCategory === 'all' || filterCategory === 'revenue') && (
            <div
              onClick={() => toggleItemRead('n-4')}
              className={`glass-card p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 border-l-4 border-l-[#00daf6] flex flex-col md:flex-row md:items-center gap-6 cursor-pointer transition-all ${readIds.includes('n-4') ? 'opacity-60' : 'opacity-100'
                }`}
            >
              <div className="flex items-center gap-4 min-w-[140px]">
                <div className="w-10 h-10 rounded-lg bg-[#00daf6]/10 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[#00daf6]">star</span>
                </div>
                <div>
                  <p className="font-mono text-xs text-[#00daf6] uppercase font-bold">Info</p>
                  <p className="text-[11px] text-[#bac9cd]">4h ago</p>
                </div>
              </div>
              <div className="flex-grow">
                <p className="font-mono text-[10px] text-[#bac9cd] uppercase mb-1">Revenue Milestones • Analytics</p>
                <h3 className="text-base font-bold text-[#e5e2e1] mb-1">Daily Payout Threshold Reached</h3>
                <p className="text-xs text-[#bac9cd]">
                  Aggregate daily revenue for the Premium Tier has exceeded $50,000 ETB. Processing payouts.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFilterCategory('revenue');
                  }}
                  className="px-5 py-2 border border-[#00daf6] text-[#00daf6] rounded-full text-xs font-bold font-mono uppercase hover:bg-[#00daf6]/10 active:scale-95 transition-all cursor-pointer"
                >
                  View Report
                </button>
              </div>
            </div>
          )}

          {/* Earlier Notifications Divider */}
          <div className="flex items-center gap-4 py-6">
            <div className="h-[1px] flex-grow bg-[#3b494c]/20"></div>
            <span className="font-mono text-xs uppercase text-[#bac9cd] tracking-widest font-bold">
              Earlier this week
            </span>
            <div className="h-[1px] flex-grow bg-[#3b494c]/20"></div>
          </div>

          {/* Generic Archive Cards */}
          <div className="glass-card p-4 rounded-xl bg-[#201f1f]/40 backdrop-blur-xl border border-[#3b494c]/20 opacity-60 hover:opacity-100 transition-opacity flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="material-symbols-outlined text-[#bac9cd]">history</span>
              <div>
                <p className="text-sm font-bold text-[#e5e2e1]">Weekly Infrastructure Report Prepared</p>
                <p className="text-xs text-[#bac9cd]">Sept 12, 2026 • System Root</p>
              </div>
            </div>
            <button type="button" className="text-[#00daf6] font-mono text-xs uppercase font-bold cursor-pointer">
              Details
            </button>
          </div>

          <div className="glass-card p-4 rounded-xl bg-[#201f1f]/40 backdrop-blur-xl border border-[#3b494c]/20 opacity-60 hover:opacity-100 transition-opacity flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="material-symbols-outlined text-[#bac9cd]">inventory_2</span>
              <div>
                <p className="text-sm font-bold text-[#e5e2e1]">Catalog Import: 'Ethio-Jazz Essentials'</p>
                <p className="text-xs text-[#bac9cd]">Sept 11, 2026 • Content Ops</p>
              </div>
            </div>
            <button type="button" className="text-[#00daf6] font-mono text-xs uppercase font-bold cursor-pointer">
              Details
            </button>
          </div>

          {/* Load More */}
          <div className="flex justify-center pt-8">
            <button
              type="button"
              onClick={() => showToast('Loading archived notifications log...')}
              className="group flex items-center gap-2 text-[#bac9cd] hover:text-[#00daf6] transition-colors cursor-pointer font-mono text-xs uppercase tracking-widest font-bold"
            >
              <span>Load Archived Notifications</span>
              <span className="material-symbols-outlined group-hover:translate-y-1 transition-transform">
                keyboard_double_arrow_down
              </span>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
