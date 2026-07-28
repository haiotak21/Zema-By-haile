import React, { useState } from 'react';

interface ModerationOpsViewProps {
  onBack?: () => void;
}

export const ModerationOpsView: React.FC<ModerationOpsViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string>('item-1');
  const [queueFilter, setQueueFilter] = useState<'all' | 'lyrics' | 'profiles'>('all');
  const [adminNoteText, setAdminNoteText] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const queueItems = [
    {
      id: 'item-1',
      title: 'Tizita Modern Mix',
      sub: 'Flagged: Explicit Lyrics (Automated AI)',
      time: '2m ago',
      risk: 'HIGH_RISK',
      riskClass: 'text-[#ffb4ab] border-[#ffb4ab]/30 bg-[#93000a]/20',
      type: 'lyrics',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuAuxg6FCHL9w8BBaSfE7bhZ5ZaPD0VVYWxr0ss4nd8lKri8m2ciSZsr0Ph-6FOZ6y3OgDMI3ZMURx2x93f0y8-Nux0E55C2Xln1elLJiufW9CgkzBlDxYcm3vdO7DUujSD5H5wWyuMmnxf0FAJmdJTgJGETcastCMtASw3oHpb5vpnXFYvZfH93R5DogqSnMaWHai7dgZhppVYX5UOyPNN9J6FMnJQv6oDKwOPQjaje6rNGFF94OsjaUkD22uYFoG8oHdryslB9J54',
    },
    {
      id: 'item-2',
      title: 'Abebe_G25',
      sub: 'Flagged: Impersonation Profile',
      time: '14m ago',
      risk: 'MEDIUM_RISK',
      riskClass: 'text-[#ffe16d] border-[#ffe16d]/30 bg-[#725f00]/20',
      type: 'profiles',
      image: '',
    },
    {
      id: 'item-3',
      title: 'Artist Bio: Selam S.',
      sub: 'Flagged: External Links in Bio',
      time: '45m ago',
      risk: 'LOW_RISK',
      riskClass: 'text-[#00daf6] border-[#00daf6]/30 bg-[#006876]/20',
      type: 'profiles',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDprMvfz_6qN3--uz2en-YyEFwzsRTW7PtfgGdRr95dZ1vvjleKjOoDpXwve6znsmpsizvHDEICeymq0kTgGcx44kowaoYUYi6YhZxI6c17Yb0XOsMegcs7LVBQBshrOUIojT_ovUdPoxjkN4LERVAX9OtxE5nFOT0D-VnsjHwUBxTFgyVbDqwsb5X09nJT3cLcg7hOk0lfDAhoWiSn9ZSKuIQTlPsB4eGSw7Ztlo0Qi3WI5DJ1jhku7DLJC5hm7szEMyK-BWywfpk',
    },
  ];

  const filteredQueue = queueItems.filter((item) => {
    if (queueFilter === 'all') return true;
    return item.type === queueFilter;
  });

  const selectedItem = queueItems.find((i) => i.id === selectedItemId) || queueItems[0];

  return (
    <div className="font-sans min-h-screen flex flex-col bg-[#0b0b0b] text-[#e5e2e1] overflow-hidden selection:bg-[#00daf6] selection:text-[#00363e] relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-24 z-[100] bg-[#201f1f] border border-[#00daf6]/40 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm text-[#e5e2e1]">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Top Stats Bar */}
      <header className="h-16 flex items-center justify-between px-6 border-b border-[#3b494c]/30 bg-[#0e0e0e] z-10 shrink-0">
        <div className="flex items-center gap-4">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/30 text-xs font-bold hover:bg-[#00daf6]/20 transition-all cursor-pointer font-mono uppercase mr-2"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              <span>Back to Dashboard</span>
            </button>
          )}

          <span className="font-mono text-base font-bold text-[#00daf6] tracking-tighter">
            ZEMA MODERATION
          </span>
          <div className="h-6 w-px bg-[#3b494c]/40 mx-2"></div>
          <div className="flex gap-8 font-mono">
            <div className="flex flex-col">
              <span className="text-[10px] text-[#bac9cd] uppercase font-bold">Total Pending</span>
              <span className="text-sm font-bold text-[#e5e2e1]">1,284</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-[#bac9cd] uppercase font-bold">Resolved Today</span>
              <span className="text-sm font-bold text-[#00daf6]">412</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-[#bac9cd] uppercase font-bold">Avg Decision Time</span>
              <span className="text-sm font-bold text-[#e5e2e1]">4m 12s</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 font-mono">
          <button
            type="button"
            onClick={() => showToast('Moderation queue refreshed')}
            className="bg-[#2a2a2a] p-2 rounded-lg hover:bg-[#353534] transition-colors cursor-pointer text-[#e5e2e1]"
            title="Refresh Queue"
          >
            <span className="material-symbols-outlined text-xl">refresh</span>
          </button>
          <div className="flex items-center gap-2 px-4 py-2 bg-[#00daf6] rounded-full text-[#00363e] font-bold transition-transform active:scale-95 cursor-pointer text-xs">
            <span className="material-symbols-outlined text-[20px]">person_check</span>
            <span>MODERATOR_09</span>
          </div>
        </div>
      </header>

      {/* Main Moderation Canvas */}
      <main className="flex-1 flex overflow-hidden">
        {/* Left Sidebar: Flagged Items List */}
        <aside className="w-[450px] flex flex-col border-r border-[#3b494c]/30 bg-[#1c1b1b] shrink-0">
          {/* Filter Actions */}
          <div className="p-6 border-b border-[#3b494c]/30 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-[#e5e2e1]">Queue</h2>
              <span className="font-mono text-[10px] font-bold text-[#00daf6] bg-[#00daf6]/10 px-2 py-1 rounded">
                PRIORITY_SORT
              </span>
            </div>
            <div className="flex gap-2 font-mono text-xs">
              <button
                type="button"
                onClick={() => setQueueFilter('all')}
                className={`flex-1 py-2 rounded-lg transition-all cursor-pointer font-bold ${
                  queueFilter === 'all'
                    ? 'bg-[#353534] text-[#e5e2e1] border border-[#3b494c]/40'
                    : 'bg-[#201f1f] text-[#bac9cd] hover:border-[#3b494c]/40 border border-transparent'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setQueueFilter('lyrics')}
                className={`flex-1 py-2 rounded-lg transition-all cursor-pointer font-bold ${
                  queueFilter === 'lyrics'
                    ? 'bg-[#353534] text-[#e5e2e1] border border-[#3b494c]/40'
                    : 'bg-[#201f1f] text-[#bac9cd] hover:border-[#3b494c]/40 border border-transparent'
                }`}
              >
                Lyrics
              </button>
              <button
                type="button"
                onClick={() => setQueueFilter('profiles')}
                className={`flex-1 py-2 rounded-lg transition-all cursor-pointer font-bold ${
                  queueFilter === 'profiles'
                    ? 'bg-[#353534] text-[#e5e2e1] border border-[#3b494c]/40'
                    : 'bg-[#201f1f] text-[#bac9cd] hover:border-[#3b494c]/40 border border-transparent'
                }`}
              >
                Profiles
              </button>
            </div>
          </div>

          {/* List of Items */}
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {filteredQueue.map((item) => {
              const isSelected = item.id === selectedItemId;
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedItemId(item.id)}
                  className={`p-4 border-b border-[#3b494c]/30 cursor-pointer transition-all group ${
                    isSelected
                      ? 'border-l-4 border-l-[#00daf6] bg-[#00daf6]/[0.05]'
                      : 'hover:bg-[#2a2a2a]'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2 font-mono">
                    <span className={`text-[10px] font-bold border px-2 py-0.5 rounded ${item.riskClass}`}>
                      {item.risk}
                    </span>
                    <span className="text-[10px] text-[#bac9cd]">{item.time}</span>
                  </div>
                  <div className="flex gap-4 items-center">
                    <div className="w-12 h-12 rounded bg-[#353534] shrink-0 overflow-hidden flex items-center justify-center border border-[#3b494c]/30">
                      {item.image ? (
                        <img className="w-full h-full object-cover" src={item.image} alt={item.title} />
                      ) : (
                        <span className="material-symbols-outlined text-[#bac9cd]">person</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-[#e5e2e1] truncate">{item.title}</p>
                      <p className="text-xs text-[#bac9cd] truncate mt-0.5">{item.sub}</p>
                    </div>
                    <span className="material-symbols-outlined text-[#bac9cd] group-hover:text-[#00daf6] transition-colors">
                      chevron_right
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bulk Actions Footer */}
          <div className="p-6 bg-[#131313] border-t border-[#3b494c]/30">
            <div className="flex flex-col gap-3 font-mono text-xs font-bold">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => showToast(`Approved content for ${selectedItem.title}`)}
                  className="flex-1 py-3 px-4 bg-[#a2efff] text-[#00363e] rounded-lg flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">done_all</span>
                  APPROVE (1)
                </button>
                <button
                  type="button"
                  onClick={() => showToast(`Rejected content for ${selectedItem.title}`)}
                  className="flex-1 py-3 px-4 bg-[#93000a] text-[#ffdad6] rounded-lg flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">block</span>
                  REJECT
                </button>
              </div>
              <button
                type="button"
                onClick={() => showToast(`Escalated ${selectedItem.title} to Tier 2 Moderator Queue`)}
                className="w-full py-3 px-4 bg-[#353534] text-[#e5e2e1] border border-[#3b494c]/40 rounded-lg flex items-center justify-center gap-2 hover:bg-[#2a2a2a] transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">security</span>
                ESCALATE TO TIER 2
              </button>
            </div>
          </div>
        </aside>

        {/* Right Side: Content Preview */}
        <section className="flex-1 relative bg-[#131313] overflow-y-auto custom-scrollbar p-8">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Preview Header */}
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#2a2a2a]">
              <div>
                <h1 className="text-3xl font-extrabold text-[#e5e2e1]">{selectedItem.title}</h1>
                <p className="text-xs text-[#bac9cd] font-mono mt-1">
                  Flagged Content Preview • ID: 8829-QX
                </p>
              </div>
              <div className="flex flex-col items-end font-mono">
                <span className="text-xs font-bold text-[#ffb4ab]">AI CONFIDENCE: 98%</span>
                <span className="text-[10px] text-[#bac9cd] mt-0.5">Check performed by ZemaSentinel V2</span>
              </div>
            </div>

            {/* Bento Content Grid */}
            <div className="grid grid-cols-12 gap-6">
              {/* Lyrics Card */}
              <div className="col-span-12 lg:col-span-8 glass-card p-6 rounded-xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col h-[480px]">
                <div className="flex items-center gap-2 mb-4">
                  <span className="material-symbols-outlined text-[#00daf6]">description</span>
                  <span className="font-mono text-xs font-bold text-[#00daf6] uppercase">Lyrics Review</span>
                </div>
                <div className="flex-1 overflow-y-auto font-sans text-sm text-[#e5e2e1] space-y-3 leading-relaxed bg-[#0e0e0e] p-4 rounded-xl border border-[#2a2a2a] custom-scrollbar">
                  <p className="font-mono text-xs text-[#bac9cd]">[Verse 1]</p>
                  <p>Walking through the streets of Addis under neon lights.</p>
                  <p>Looking for a soul that matches my rhythm tonight.</p>
                  <p className="bg-[#93000a]/20 text-[#ffb4ab] border-l-2 border-l-[#ffb4ab] px-3 py-1.5 rounded-r font-mono text-xs">
                    Inappropriate slang term used here [Redacted Language Check]
                  </p>
                  <p>The coffee smells like memories and lost gold...</p>
                  <p className="font-mono text-xs text-[#bac9cd] pt-2">[Chorus]</p>
                  <p>Oh Tizita, don't leave me in the cold.</p>
                  <p>Wait for the day the secrets are told.</p>
                  <p className="bg-[#93000a]/20 text-[#ffb4ab] border-l-2 border-l-[#ffb4ab] px-3 py-1.5 rounded-r font-mono text-xs">
                    Explicit reference to illegal substance [Flagged by AI]
                  </p>
                  <p>Under the moon, the story starts to unfold.</p>
                </div>
              </div>

              {/* Meta & Risk Gauge Panel */}
              <div className="col-span-12 lg:col-span-4 space-y-4">
                {/* Risk Score Widget */}
                <div className="glass-card p-6 rounded-xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
                  <div className="flex items-center gap-2 mb-4 font-mono text-xs font-bold text-[#FFD700]">
                    <span className="material-symbols-outlined">analytics</span>
                    <span className="uppercase">Risk Score</span>
                  </div>
                  <div className="text-center">
                    <div className="relative inline-flex items-center justify-center">
                      <svg className="w-32 h-32 transform -rotate-90">
                        <circle
                          className="text-[#353534]"
                          cx="64"
                          cy="64"
                          fill="transparent"
                          r="56"
                          stroke="currentColor"
                          strokeWidth="8"
                        ></circle>
                        <circle
                          className="text-[#ffb4ab]"
                          cx="64"
                          cy="64"
                          fill="transparent"
                          r="56"
                          stroke="currentColor"
                          strokeDasharray="351.85"
                          strokeDashoffset="70.37"
                          strokeWidth="8"
                        ></circle>
                      </svg>
                      <span className="absolute text-3xl font-extrabold font-mono text-[#e5e2e1]">82%</span>
                    </div>
                    <p className="mt-3 text-xs text-[#bac9cd] leading-tight font-mono">
                      This item exceeds the auto-approval threshold of 15%.
                    </p>
                  </div>
                </div>

                {/* Artist History */}
                <div className="glass-card p-6 rounded-xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 font-mono text-xs">
                  <div className="flex items-center gap-2 mb-4 font-bold text-[#bac9cd]">
                    <span className="material-symbols-outlined">history</span>
                    <span className="uppercase">Artist History</span>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-[#bac9cd]">Past Violations:</span>
                      <span className="text-[#e5e2e1] font-bold">2</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#bac9cd]">Trust Level:</span>
                      <span className="text-[#FFD700] font-bold">Low (Tier 3)</span>
                    </div>
                    <div className="h-1.5 w-full bg-[#353534] rounded-full overflow-hidden">
                      <div className="bg-[#FFD700] h-full w-1/4"></div>
                    </div>
                  </div>
                </div>

                {/* Admin Notes */}
                <div className="glass-card p-4 rounded-xl bg-[#201f1f]/60 backdrop-blur-xl border border-dashed border-[#00daf6]/30">
                  <div className="flex items-center gap-2 mb-2 font-mono text-xs font-bold text-[#00daf6]">
                    <span className="material-symbols-outlined text-base">chat</span>
                    <span className="uppercase">Admin Notes</span>
                  </div>
                  <textarea
                    value={adminNoteText}
                    onChange={(e) => setAdminNoteText(e.target.value)}
                    className="w-full bg-transparent border-none focus:outline-none text-xs text-[#e5e2e1] placeholder:text-[#bac9cd]/50 h-20 resize-none"
                    placeholder="Add internal reasoning..."
                  ></textarea>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Global Floating Action (Add Ticket) */}
      <button
        type="button"
        onClick={() => showToast('Opening Support Ticket creation modal')}
        className="fixed bottom-6 right-6 w-14 h-14 bg-[#FFD700] rounded-full flex items-center justify-center shadow-2xl hover:scale-110 active:scale-95 transition-all z-50 cursor-pointer text-[#3a3000]"
        title="Create Support Ticket"
      >
        <span className="material-symbols-outlined font-bold text-2xl">add</span>
      </button>
    </div>
  );
};
