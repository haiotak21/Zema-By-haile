import React, { useState } from 'react';

interface NormalAdminContentDashboardViewProps {
  onBack?: () => void;
}

interface LyricItem {
  id: string;
  title: string;
  artist: string;
  cover: string;
  type: 'LRC SYNCHRONIZED' | 'PLAIN TEXT ONLY';
  lyrics: string;
  currentTime: string;
  totalTime: string;
  progressPercent: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  isPlaying?: boolean;
}

export const NormalAdminContentDashboardView: React.FC<NormalAdminContentDashboardViewProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<LyricItem | null>(null);
  const [editedLyrics, setEditedLyrics] = useState<string>('');

  const [items, setItems] = useState<LyricItem[]>([
    {
      id: '1',
      title: 'Tezeta Forever',
      artist: 'Aster Aweke',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCn-szVwa35ItnaVJ_cY0p-dA2kEk-C4ribxFVW-nu60oXUnqbGlO0bDIC4O8do9NSHbp-6vlg5vUjH5_6kVDPeEGmmNVfeacnr21jMbrxrnDGTCr0LiKs20d_WL5EokJ2dMpMSdZV1j0rTtUULCVAVo69CdGMzxDt3x4Nn9Edn7D7oRFUwFT89nmkyrP7hf0OKiuM9uG4LEIFdUnMgGdfIyXS4j9luVtf6WDCx8Pj6_NigN48gMIiT7OkyX_zyHXW6r-8CNs47I6A',
      type: 'LRC SYNCHRONIZED',
      lyrics: `[00:12.40] ናፍቆትሽ በረታብኝ 
[00:15.20] ልቤን አቆሰለው 
[00:18.50] አንቺን ብቻ እያለ 
[00:21.00] ሌላን ዘነጋው`,
      currentTime: '00:14',
      totalTime: '04:22',
      progressPercent: 33,
      status: 'PENDING',
    },
    {
      id: '2',
      title: 'Midnight Addis',
      artist: 'Rophnan',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBGPcQqYNZm9-DoGRLWnj9HiDNJEV6JLhdQlT6go8WWQ66UgactKj4UaJHwy2Pe0qtlfXYnOgl9z-_18xKEbmx4aZ2yCwG3afGeZsXQOqeD-I45bcsuelTcBnmV7aJqeGz9LoFcnRdhT3vfLNWQhxRYyDCImUi0v6DrkLUifPmmh2GUi1ev_SbAJKBUt3Py5-Gq8DQe1zFshx_ENDF4_mfU7-XKtCyhdLy1pnscVs3F2QfzLgDMjsPs64Tc9gTVvKEp4SaSNBqWBLI',
      type: 'PLAIN TEXT ONLY',
      lyrics: `የከተማው መብራት በሩቅ ይታያል
ለእኔ ግን ጨለማው ብርሃን ሆኖልኛል
በዚህ ምሽት ብቻዬን ስራመድ
ትዝታሽ ብቻ ነው አብሮኝ የሚሄድ`,
      currentTime: '00:00',
      totalTime: '03:45',
      progressPercent: 0,
      status: 'PENDING',
    },
    {
      id: '3',
      title: 'Gonderine Way',
      artist: 'Kassa Tessema',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBqYByAClhOF66YVPzqFsQ3eBHAF_Rz-cUmYVxwxBFBcIK0TCCjb4x60GflFWZYTbXj9ovLhwYJiR9tD4YLv6VkPwUGMLz6ZgqM5eJQhL0qK6kcdVEAn3ZAfJcWwLLDVXrXeh-i0jOHCtmJe4T2-RUj9tkTVoVsSyfCMDE-MqyydON_3F2u14sMyMWYqYwnREIIEmnMyRCv9IyOBmH8piaz73dF7YaSnbfWCQPAgCwtjuhQmQdWYL5qCXXOCOtMz3BeOu5tRMLlgFM',
      type: 'LRC SYNCHRONIZED',
      lyrics: `[00:05.10] ሸጋ ነሽ የወንዙ 
[00:08.45] ውበት የታደልሽ 
[00:12.30] ጎንደር በአንቺ ይኮራል 
[00:15.60] ተወልደሽ ላደግሽ`,
      currentTime: '01:10',
      totalTime: '02:50',
      progressPercent: 66,
      status: 'PENDING',
    },
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleApprove = (id: string, title: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'APPROVED' } : item))
    );
    showToast(`Approved lyrics for "${title}"`);
  };

  const handleReject = (id: string, title: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'REJECTED' } : item))
    );
    showToast(`Rejected lyrics request for "${title}"`);
  };

  const togglePlay = (id: string, title: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const nextPlaying = !item.isPlaying;
          if (nextPlaying) {
            showToast(`Playing preview for "${title}"`);
          } else {
            showToast(`Paused preview for "${title}"`);
          }
          return { ...item, isPlaying: nextPlaying };
        }
        return { ...item, isPlaying: false };
      })
    );
  };

  const openEditor = (item: LyricItem) => {
    setEditingItem(item);
    setEditedLyrics(item.lyrics);
  };

  const handleSaveChanges = () => {
    if (!editingItem) return;
    setItems((prev) =>
      prev.map((item) =>
        item.id === editingItem.id ? { ...item, lyrics: editedLyrics } : item
      )
    );
    showToast(`Saved changes for "${editingItem.title}"`);
    setEditingItem(null);
  };

  const filteredItems = items.filter((item) => item.status === activeTab);
  const pendingCount = items.filter((item) => item.status === 'PENDING').length;
  const approvedCount = items.filter((item) => item.status === 'APPROVED').length;
  const rejectedCount = items.filter((item) => item.status === 'REJECTED').length;

  return (
    <main className="min-h-screen text-[#e5e2e1] font-sans pb-12 animate-fadeIn">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/40 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl text-sm text-[#e5e2e1]">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium">{toastMessage}</span>
        </div>
      )}

      {onBack && (
        <div className="mb-4">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 text-[#00daf6] font-mono text-xs uppercase tracking-widest hover:-translate-x-1 transition-transform cursor-pointer group font-bold"
          >
            <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-1 transition-transform">
              arrow_back
            </span>
            <span>Back to Dashboard</span>
          </button>
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold text-[#e5e2e1]">Lyrics Moderation</h2>
            <p className="text-[#bac9cd] mt-1 text-sm">
              Review and synchronize lyrics for the latest Ethiopian hits.
            </p>
          </div>
          {/* Tab Switching */}
          <div className="flex gap-1 bg-[#1c1b1b] p-1 rounded-lg border border-[#3b494c]/40">
            <button
              type="button"
              onClick={() => setActiveTab('PENDING')}
              className={`px-6 py-2 rounded-md font-mono text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'PENDING'
                  ? 'text-[#00daf6] bg-[#00daf6]/10 border border-[#00daf6]/20'
                  : 'text-[#bac9cd] hover:text-[#e5e2e1]'
              }`}
            >
              PENDING ({pendingCount > 0 ? pendingCount : 24})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('APPROVED')}
              className={`px-6 py-2 rounded-md font-mono text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'APPROVED'
                  ? 'text-[#00daf6] bg-[#00daf6]/10 border border-[#00daf6]/20'
                  : 'text-[#bac9cd] hover:text-[#e5e2e1]'
              }`}
            >
              APPROVED ({approvedCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('REJECTED')}
              className={`px-6 py-2 rounded-md font-mono text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'REJECTED'
                  ? 'text-[#00daf6] bg-[#00daf6]/10 border border-[#00daf6]/20'
                  : 'text-[#bac9cd] hover:text-[#e5e2e1]'
              }`}
            >
              REJECTED ({rejectedCount})
            </button>
          </div>
        </div>

        {/* Moderation Queue */}
        <div className="space-y-4">
          {filteredItems.length === 0 ? (
            <div className="glass-card rounded-xl p-12 text-center bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
              <span className="material-symbols-outlined text-4xl text-[#bac9cd] mb-2">
                check_circle
              </span>
              <p className="text-[#bac9cd] font-mono text-sm">No requests found in {activeTab} queue.</p>
            </div>
          ) : (
            filteredItems.map((item) => (
              <div
                key={item.id}
                className="glass-card rounded-xl p-4 flex flex-col lg:flex-row gap-6 items-start hover:border-[#00daf6]/30 transition-all duration-300 bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30"
              >
                {/* Album Art & Song Info */}
                <div className="flex gap-4 w-full lg:w-1/4">
                  <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-[#2a2a2a]">
                    <img
                      className="w-full h-full object-cover"
                      alt={item.title}
                      src={item.cover}
                    />
                  </div>
                  <div className="overflow-hidden">
                    <h3 className="font-bold text-base text-[#e5e2e1] truncate">{item.title}</h3>
                    <p className="text-[#00daf6] text-sm">{item.artist}</p>
                    {item.type === 'LRC SYNCHRONIZED' ? (
                      <span className="inline-block mt-2 font-mono text-[10px] font-bold px-2 py-0.5 rounded border border-[#FFD700]/40 text-[#FFD700] bg-[#FFD700]/10">
                        LRC SYNCHRONIZED
                      </span>
                    ) : (
                      <span className="inline-block mt-2 font-mono text-[10px] font-bold px-2 py-0.5 rounded border border-[#859397]/40 text-[#bac9cd] bg-[#353534]">
                        PLAIN TEXT ONLY
                      </span>
                    )}
                  </div>
                </div>

                {/* Lyrics Preview */}
                <div className="flex-1 w-full lg:w-2/5">
                  <div className="bg-black/40 rounded-lg p-3 h-32 overflow-y-auto border border-[#3b494c]/30 group relative">
                    <button
                      type="button"
                      onClick={() => openEditor(item)}
                      title="Edit Lyrics"
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-[#353534] hover:bg-[#00daf6] hover:text-black transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm">edit</span>
                    </button>
                    <pre className="font-mono text-xs text-[#bac9cd] leading-relaxed whitespace-pre-wrap">
                      {item.lyrics}
                    </pre>
                  </div>
                </div>

                {/* Player & Controls */}
                <div className="w-full lg:w-1/3 flex flex-col justify-between self-stretch gap-4">
                  <div className="flex items-center gap-4 bg-[#2a2a2a]/50 rounded-full px-4 py-2 border border-[#3b494c]/30">
                    <button
                      type="button"
                      onClick={() => togglePlay(item.id, item.title)}
                      className="w-8 h-8 flex items-center justify-center rounded-full bg-[#00daf6] text-black hover:scale-110 active:scale-95 transition-all cursor-pointer shrink-0"
                    >
                      <span className="material-symbols-outlined">
                        {item.isPlaying ? 'pause' : 'play_arrow'}
                      </span>
                    </button>
                    <div className="flex-1">
                      <div className="h-1 bg-[#3b494c]/40 rounded-full relative">
                        <div
                          className="absolute inset-y-0 left-0 bg-[#00daf6] rounded-full shadow-[0_0_8px_rgba(0,218,246,0.6)]"
                          style={{ width: `${item.isPlaying ? 50 : item.progressPercent}%` }}
                        ></div>
                      </div>
                      <div className="flex justify-between text-[10px] mt-1 text-[#bac9cd] font-mono font-bold">
                        <span>{item.currentTime}</span>
                        <span>{item.totalTime}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleApprove(item.id, item.title)}
                      className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-[#00daf6] text-[#00363e] font-bold hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm">check_circle</span>
                      <span className="text-sm">Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReject(item.id, item.title)}
                      className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border border-[#ffb4ab]/50 text-[#ffb4ab] hover:bg-[#93000a]/20 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm">cancel</span>
                      <span className="text-sm">Reject</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Pagination/Footer Actions */}
        <div className="mt-8 flex items-center justify-between">
          <p className="font-mono text-xs font-bold text-[#bac9cd]">
            SHOWING {filteredItems.length} OF {activeTab === 'PENDING' ? 24 : filteredItems.length} REQUESTS
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => showToast('Previous page')}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-[#201f1f] border border-[#3b494c]/30 hover:border-[#00daf6] transition-all cursor-pointer text-[#e5e2e1]"
            >
              <span className="material-symbols-outlined">chevron_left</span>
            </button>
            <button
              type="button"
              onClick={() => showToast('Next page')}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-[#201f1f] border border-[#3b494c]/30 hover:border-[#00daf6] transition-all cursor-pointer text-[#e5e2e1]"
            >
              <span className="material-symbols-outlined">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {/* Inline Editor Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setEditingItem(null)}
          ></div>
          <div className="glass-card w-full max-w-2xl rounded-2xl p-8 relative z-10 bg-[#201f1f]/90 backdrop-blur-xl border border-[#3b494c]/30">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-xl font-bold text-[#e5e2e1]">Edit Lyrics &amp; Timestamps</h2>
                <p className="text-[#bac9cd] text-sm mt-1">
                  {editingItem.title} - {editingItem.artist}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-2 rounded-full hover:bg-[#353534] transition-colors cursor-pointer text-[#bac9cd] hover:text-[#e5e2e1]"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <textarea
              value={editedLyrics}
              onChange={(e) => setEditedLyrics(e.target.value)}
              className="w-full h-64 bg-black/40 border border-[#3b494c]/30 rounded-xl p-4 font-mono text-xs font-bold text-[#e5e2e1] leading-loose focus:border-[#00daf6] focus:outline-none transition-all resize-none mb-6"
            />
            <div className="flex justify-end gap-4">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-6 py-2 rounded-full font-mono text-xs font-bold text-[#bac9cd] hover:text-[#e5e2e1] transition-all cursor-pointer"
              >
                DISCARD
              </button>
              <button
                type="button"
                onClick={handleSaveChanges}
                className="bg-[#00daf6] text-[#00363e] px-8 py-2 rounded-full font-bold hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                SAVE CHANGES
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
