import React, { useState } from 'react';

interface AnnouncementsDashboardViewProps {
  onBack?: () => void;
}

export const AnnouncementsDashboardView: React.FC<AnnouncementsDashboardViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [targetAudience, setTargetAudience] = useState<'all' | 'listeners' | 'artists'>('all');
  const [contentType, setContentType] = useState<'banner' | 'push' | 'inbox'>('banner');
  const [headline, setHeadline] = useState('');
  const [message, setMessage] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleBroadcastNow = () => {
    if (!headline.trim()) {
      showToast('Please enter a headline before broadcasting');
      return;
    }
    showToast(`Broadcast "${headline}" sent to 4.2M users!`);
    setHeadline('');
    setMessage('');
  };

  return (
    <div className="fixed inset-0 z-[60] bg-[#0b0b0b] overflow-y-auto text-[#e5e2e1] font-sans antialiased selection:bg-[#00daf6] selection:text-[#0b0b0b] p-6 md:p-8 animate-fadeIn">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/30 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium text-[#e5e2e1]">{toastMessage}</span>
        </div>
      )}

      <div className="max-w-[1280px] mx-auto space-y-8 pb-12">
        {/* Top Navigation & Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-[#2a2a2a]">
          <div>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="flex items-center gap-1.5 text-[#00daf6] font-mono text-xs uppercase tracking-widest mb-2 hover:-translate-x-1 transition-transform cursor-pointer group font-bold"
              >
                <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-1 transition-transform">
                  arrow_back
                </span>
                <span>Back to Dashboard</span>
              </button>
            )}
            <div className="flex items-center gap-2 text-[#00daf6] mb-1">
              <span className="material-symbols-outlined text-lg">campaign</span>
              <span className="font-mono text-xs uppercase tracking-widest font-bold">
                BROADCAST CONTROL ENGINE
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-[#e5e2e1]">
              Announcements & Notifications
            </h1>
            <p className="text-[#bac9cd] text-sm max-w-xl mt-1">
              Broadcast platform updates, maintenance notices, and featured concert events to listeners and artists.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-[#1c1b1b] p-3 rounded-2xl border border-[#3b494c]/20 font-mono text-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-[#00daf6] animate-pulse"></span>
            <span className="text-[#00daf6] font-bold">BROADCAST NODE ACTIVE</span>
          </div>
        </header>

        {/* Hero Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-panel p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex items-center gap-4 hover:-translate-y-1 transition-all">
            <div className="w-12 h-12 bg-[#00daf6]/10 text-[#00daf6] rounded-xl flex items-center justify-center">
              <span className="material-symbols-outlined text-2xl">outgoing_mail</span>
            </div>
            <div>
              <p className="font-mono text-xs text-[#bac9cd] uppercase font-bold">Reach Rate</p>
              <h2 className="text-2xl font-bold text-[#a2efff]">88.4%</h2>
            </div>
          </div>

          <div className="glass-panel p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex items-center gap-4 hover:-translate-y-1 transition-all">
            <div className="w-12 h-12 bg-[#FFD700]/10 text-[#FFD700] rounded-xl flex items-center justify-center">
              <span className="material-symbols-outlined text-2xl">schedule</span>
            </div>
            <div>
              <p className="font-mono text-xs text-[#bac9cd] uppercase font-bold">Scheduled</p>
              <h2 className="text-2xl font-bold text-[#e5e2e1]">12 Queued</h2>
            </div>
          </div>

          <div className="glass-panel p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex items-center gap-4 hover:-translate-y-1 transition-all">
            <div className="w-12 h-12 bg-[#00daf6]/10 text-[#00daf6] rounded-xl flex items-center justify-center">
              <span className="material-symbols-outlined text-2xl">history</span>
            </div>
            <div>
              <p className="font-mono text-xs text-[#bac9cd] uppercase font-bold">Total Sent</p>
              <h2 className="text-2xl font-bold text-[#e5e2e1]">1,402</h2>
            </div>
          </div>
        </div>

        {/* Main Interactive Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Announcement Creator (Col 8) */}
          <div className="lg:col-span-8 glass-panel rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 overflow-hidden flex flex-col">
            <div className="p-4 border-b border-[#3b494c]/20 bg-[#1c1b1b]/50 flex justify-between items-center">
              <h3 className="text-lg font-bold text-[#e5e2e1]">Compose Broadcast</h3>
              <span className="px-3 py-1 bg-[#00daf6]/10 border border-[#00daf6]/20 text-[#00daf6] text-[10px] font-mono font-bold rounded uppercase">
                Draft Auto-Saved
              </span>
            </div>

            <div className="p-6 space-y-6">
              {/* Targeting Row */}
              <div className="space-y-2">
                <label className="font-mono text-xs text-[#bac9cd] uppercase font-bold flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px]">target</span> Target Audience
                </label>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setTargetAudience('all')}
                    className={`flex-1 py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all cursor-pointer text-sm ${targetAudience === 'all'
                        ? 'bg-[#00daf6] text-[#00363e] shadow-[0_0_15px_rgba(0,218,246,0.3)]'
                        : 'border border-[#3b494c]/30 text-[#bac9cd] hover:bg-[#2a2a2a]'
                      }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">groups</span> All Users
                  </button>

                  <button
                    type="button"
                    onClick={() => setTargetAudience('listeners')}
                    className={`flex-1 py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all cursor-pointer text-sm ${targetAudience === 'listeners'
                        ? 'bg-[#00daf6] text-[#00363e] shadow-[0_0_15px_rgba(0,218,246,0.3)]'
                        : 'border border-[#3b494c]/30 text-[#bac9cd] hover:bg-[#2a2a2a]'
                      }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">person</span> Listeners Only
                  </button>

                  <button
                    type="button"
                    onClick={() => setTargetAudience('artists')}
                    className={`flex-1 py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all cursor-pointer text-sm ${targetAudience === 'artists'
                        ? 'bg-[#00daf6] text-[#00363e] shadow-[0_0_15px_rgba(0,218,246,0.3)]'
                        : 'border border-[#3b494c]/30 text-[#bac9cd] hover:bg-[#2a2a2a]'
                      }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">mic</span> Artists Only
                  </button>
                </div>
              </div>

              {/* Content Type Toggle */}
              <div className="flex gap-4 border-b border-[#3b494c]/20 pb-4 font-mono text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setContentType('banner')}
                  className={`flex items-center gap-2 pb-2 px-2 transition-all cursor-pointer ${contentType === 'banner'
                      ? 'text-[#00daf6] border-b-2 border-[#00daf6]'
                      : 'text-[#bac9cd] hover:text-[#e5e2e1]'
                    }`}
                >
                  <span className="material-symbols-outlined text-[18px]">smart_button</span> App Banner
                </button>

                <button
                  type="button"
                  onClick={() => setContentType('push')}
                  className={`flex items-center gap-2 pb-2 px-2 transition-all cursor-pointer ${contentType === 'push'
                      ? 'text-[#00daf6] border-b-2 border-[#00daf6]'
                      : 'text-[#bac9cd] hover:text-[#e5e2e1]'
                    }`}
                >
                  <span className="material-symbols-outlined text-[18px]">notification_add</span> Push Notification
                </button>

                <button
                  type="button"
                  onClick={() => setContentType('inbox')}
                  className={`flex items-center gap-2 pb-2 px-2 transition-all cursor-pointer ${contentType === 'inbox'
                      ? 'text-[#00daf6] border-b-2 border-[#00daf6]'
                      : 'text-[#bac9cd] hover:text-[#e5e2e1]'
                    }`}
                >
                  <span className="material-symbols-outlined text-[18px]">mail</span> System Inbox
                </button>
              </div>

              {/* Headline & Message Input */}
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="font-mono text-xs text-[#bac9cd] uppercase font-bold">Headline</label>
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g. New Feature Release: Zema Studio"
                    className="w-full bg-[#353534] border border-[#3b494c]/30 rounded-xl p-4 focus:ring-2 focus:ring-[#00daf6] text-[#e5e2e1] font-bold text-base outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-mono text-xs text-[#bac9cd] uppercase font-bold">Message Content</label>
                  <div className="w-full bg-[#353534] rounded-xl overflow-hidden border border-[#3b494c]/20">
                    <div className="flex items-center gap-3 p-2 bg-[#201f1f] border-b border-[#3b494c]/20 text-[#bac9cd]">
                      <button type="button" onClick={() => showToast('Bold text formatting toggled')} className="p-1.5 hover:bg-[#353534] rounded cursor-pointer">
                        <span className="material-symbols-outlined text-[18px]">format_bold</span>
                      </button>
                      <button type="button" onClick={() => showToast('Italic text formatting toggled')} className="p-1.5 hover:bg-[#353534] rounded cursor-pointer">
                        <span className="material-symbols-outlined text-[18px]">format_italic</span>
                      </button>
                      <button type="button" onClick={() => showToast('Link inserted')} className="p-1.5 hover:bg-[#353534] rounded cursor-pointer">
                        <span className="material-symbols-outlined text-[18px]">link</span>
                      </button>
                      <button type="button" onClick={() => showToast('Image attachment inserted')} className="p-1.5 hover:bg-[#353534] rounded cursor-pointer">
                        <span className="material-symbols-outlined text-[18px]">image</span>
                      </button>
                      <div className="h-4 w-px bg-[#3b494c]/30 mx-1"></div>
                      <button type="button" onClick={() => showToast('Emoji picker opened')} className="p-1.5 hover:bg-[#353534] rounded cursor-pointer">
                        <span className="material-symbols-outlined text-[18px]">emoji_emotions</span>
                      </button>
                    </div>
                    <textarea
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Describe the announcement here..."
                      className="w-full bg-transparent border-none p-4 text-sm text-[#e5e2e1] focus:ring-0 outline-none resize-none font-sans"
                    ></textarea>
                  </div>
                </div>
              </div>

              {/* Action Bar */}
              <div className="flex items-center justify-between pt-4 border-t border-[#3b494c]/20">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => showToast('Broadcast scheduled for Oct 25, 10:00 AM')}
                    className="flex items-center gap-2 text-[#bac9cd] hover:text-[#e5e2e1] bg-[#2a2a2a] px-4 py-2 rounded-xl transition-all font-mono text-xs cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">schedule</span>
                    <span>Schedule for later</span>
                  </button>
                  <div className="hidden sm:flex items-center gap-1.5 text-[#bac9cd] text-xs font-mono italic">
                    <span className="material-symbols-outlined text-[14px]">info</span>
                    <span>Estimated audience: 4.2M Users</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleBroadcastNow}
                  className="bg-[#00daf6] text-[#00363e] px-8 py-3 rounded-full font-mono text-xs font-bold uppercase tracking-wider shadow-lg shadow-[#00daf6]/20 hover:scale-105 transition-all active:scale-95 cursor-pointer"
                >
                  Broadcast Now
                </button>
              </div>
            </div>
          </div>

          {/* Preview & History (Col 4) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Live Preview Card */}
            <div className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 overflow-hidden">
              <div className="p-4 border-b border-[#3b494c]/20 bg-[#1c1b1b]/50">
                <h4 className="font-mono text-xs text-[#bac9cd] uppercase tracking-widest font-bold">
                  Mobile Live Preview
                </h4>
              </div>
              <div className="p-6 flex justify-center bg-[#0e0e0e]/50 relative overflow-hidden h-[340px]">
                {/* Phone Mockup Frame */}
                <div className="w-[200px] h-[380px] border-4 border-[#3b494c]/40 rounded-[32px] bg-[#131313] relative z-10 p-2 shadow-2xl">
                  <div className="w-20 h-3 bg-[#3b494c]/40 rounded-full mx-auto mb-2"></div>
                  <div className="w-full h-full bg-gradient-to-b from-[#353534] to-[#131313] rounded-[24px] p-2 overflow-hidden flex flex-col">
                    {/* Preview Banner */}
                    <div className="bg-[#00daf6]/90 p-2.5 rounded-xl animate-bounce mt-2 shadow-lg">
                      <div className="flex items-start gap-1.5">
                        <span className="material-symbols-outlined text-[16px] text-[#00363e]">info</span>
                        <p className="text-[10px] text-[#00363e] font-bold leading-tight font-sans">
                          {headline ? headline : 'Zema Studio is live! Record your Tizita soul...'}
                        </p>
                      </div>
                    </div>

                    {/* Dummy Content Lines */}
                    <div className="mt-4 space-y-2">
                      <div className="w-full h-20 bg-[#201f1f] rounded-xl"></div>
                      <div className="w-2/3 h-3 bg-[#2a2a2a] rounded-full"></div>
                      <div className="w-1/2 h-3 bg-[#2a2a2a] rounded-full"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent History List */}
            <div className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 overflow-hidden">
              <div className="p-4 border-b border-[#3b494c]/20 bg-[#1c1b1b]/50 flex justify-between items-center font-mono">
                <h4 className="text-xs text-[#bac9cd] uppercase font-bold">Recent History</h4>
                <button
                  type="button"
                  onClick={() => showToast('Opening complete broadcast archive...')}
                  className="text-[#00daf6] text-xs font-bold cursor-pointer hover:underline"
                >
                  View All
                </button>
              </div>

              <div className="divide-y divide-[#3b494c]/10">
                {/* Entry 1 */}
                <div className="p-4 hover:bg-[#2a2a2a] transition-colors cursor-pointer group">
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-[10px] font-mono font-bold text-[#00daf6] uppercase bg-[#00daf6]/10 px-2 py-0.5 rounded">
                      Sent 2h ago
                    </span>
                    <span className="material-symbols-outlined text-[#bac9cd] text-[18px] group-hover:text-[#00daf6] transition-colors">
                      open_in_new
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#e5e2e1] truncate">Server Maintenance Notice</p>
                  <div className="flex items-center gap-3 mt-2 text-[10px] font-mono text-[#bac9cd]">
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[12px]">visibility</span> 12.4k
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[12px]">ads_click</span> 3.1k
                    </span>
                  </div>
                </div>

                {/* Entry 2 */}
                <div className="p-4 hover:bg-[#2a2a2a] transition-colors cursor-pointer group">
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-[10px] font-mono font-bold text-[#FFD700] uppercase bg-[#FFD700]/10 px-2 py-0.5 rounded">
                      Scheduled
                    </span>
                    <span className="material-symbols-outlined text-[#bac9cd] text-[18px] group-hover:text-[#00daf6] transition-colors">
                      edit
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#e5e2e1] truncate">Weekend Vibes Playlist Launch</p>
                  <div className="flex items-center gap-2 mt-2 text-[10px] font-mono text-[#bac9cd]">
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[12px]">schedule</span> Oct 25, 10:00 AM
                    </span>
                  </div>
                </div>

                {/* Entry 3 */}
                <div className="p-4 hover:bg-[#2a2a2a] transition-colors cursor-pointer group">
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-[10px] font-mono font-bold text-[#bac9cd] uppercase bg-[#353534] px-2 py-0.5 rounded">
                      Archived
                    </span>
                    <span className="material-symbols-outlined text-[#bac9cd] text-[18px] group-hover:text-[#00daf6] transition-colors">
                      history
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#e5e2e1] truncate">New Artist Verification Rules</p>
                  <div className="flex items-center gap-2 mt-2 text-[10px] font-mono text-[#bac9cd]">
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[12px]">visibility</span> 2.1M
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Connectivity Status */}
        <footer className="pt-4 border-t border-[#3b494c]/20 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-mono text-[#bac9cd]">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#00daf6] animate-pulse"></span>
              <span>CDN CLUSTER: BALTIC-1</span>
            </div>
            <div className="h-3 w-px bg-[#3b494c]/30"></div>
            <div>LAST BACKUP: 12:44 PM</div>
          </div>
          <div className="text-[10px] italic opacity-50">
            © 2026 Zema Music Hub • Internal Admin Utility 4.9.0-prod
          </div>
        </footer>
      </div>
    </div>
  );
};
