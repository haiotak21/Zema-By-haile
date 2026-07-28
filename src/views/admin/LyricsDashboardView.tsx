import React, { useState } from 'react';

interface LyricsDashboardViewProps {
  onBack?: () => void;
}

export const LyricsDashboardView: React.FC<LyricsDashboardViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [selectedQueueId, setSelectedQueueId] = useState('lrc-1');
  const [rejectReason, setRejectReason] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [lyricText, setLyricText] = useState(
    `[00:12.45] Selam le hulechinum yehun\n[00:16.20] Fikir ena andinet labatachin\n[00:20.10] Egnama lijocha setenat neber\n[00:24.50] Ke teweledenibet ke enat hagera\n[00:28.15] (Instrumental Break)\n[00:32.40] Selam... selam...\n[00:36.12] Ye ityoppiya lijoch\n[00:40.05] Melkamu hule kifu ayinkachihu\n[00:44.20] Selam le hulechinum yehun...`
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const queueItems = [
    {
      id: 'lrc-1',
      title: 'Selam',
      artist: 'Aster Aweke',
      album: 'The Best of Aster',
      tag: 'LRC SYNCED',
      tagColor: 'bg-[#00daf6]/10 text-[#00daf6] border-[#00daf6]/20',
      time: '2m ago',
      lang: 'Amharic',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuATSbe8-3zrNJLO2oiIe5WmG8sZov43IybRO5znGvoVB4Y1so1ei5jRk6rTx0EEq-qMMNy4VYnwWXANSOlGVkpYVoWWwysep5Kj5dRnHoPF8j3CkUwXTnGss-dCATHSIeG9zGOz_kPrxK4kQsEaBpbiXY-Vu2eGL0oOsJ4hFyqNILCOrK-qkVsIZ0QihP93m3xFGrexJ3xJhTN8g0exLAkbfRTRNc8VaRWO8XWRMygtQ-OXOD-PUKBHim47LPZCICr5QFGAMeEpBAI',
      detailCover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuB3fr7U0KGLvMSVgPMKPuCKgK0kx--hAPVRSqZWyQbVu5YDggviGD98wxMDWUfslWP2KWAwdDU-SAydo1WAKOwMJAwi_bIvTZvwvEhBReBIM5h_zUjWbFBHmrj4iEgZFQSykEi6ArILt6U-k7Axztr68xsmJ0XoMHF80m4sNaAHQjlRiQ-pNkTaYLsG_X9yAA3PsNJ9ZNTrKTDP25DTHcv5cUqnlO3v8-K0fHWCO_BnGYmXEiEDZC5LKwPjq5oojooK_0lHfC03_TQ',
    },
    {
      id: 'lrc-2',
      title: 'Tizita',
      artist: 'Mulatu Astatke',
      album: 'Ethio Jazz Classics',
      tag: 'TEXT ONLY',
      tagColor: 'bg-[#353534] text-[#bac9cd] border-[#3b494c]/30',
      time: '15m ago',
      lang: 'Amharic',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDifBa92pj_4D0QAA1ay66ioqXN7vjHvOioNpmnWYaDY4CXV_66hi03skm6DpRsaKxJz06XCnpaEfW0DlbtdhHF30fGolCuN2RPUm4yJPygRgv1e8A8vM-hzu-tyxbmFiuJMrQHSrhKYWjIvWESM5Oisd68Yd6_8vCrHRoHi3BC9wfFkOuOn2rLUMd-6SLthe4aeqAwDxd9_E-symymdpL8vCT2QltTnjto3oAZzKfUUiV1ZIg-g_PkPykTML6XV_VVsxRaUctozMo',
      detailCover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDifBa92pj_4D0QAA1ay66ioqXN7vjHvOioNpmnWYaDY4CXV_66hi03skm6DpRsaKxJz06XCnpaEfW0DlbtdhHF30fGolCuN2RPUm4yJPygRgv1e8A8vM-hzu-tyxbmFiuJMrQHSrhKYWjIvWESM5Oisd68Yd6_8vCrHRoHi3BC9wfFkOuOn2rLUMd-6SLthe4aeqAwDxd9_E-symymdpL8vCT2QltTnjto3oAZzKfUUiV1ZIg-g_PkPykTML6XV_VVsxRaUctozMo',
    },
    {
      id: 'lrc-3',
      title: 'Digital Mesenqo',
      artist: 'Rophnan',
      album: 'Sidi Afro-Tech',
      tag: 'FLAGGED',
      tagColor: 'bg-[#FFD700]/10 text-[#FFD700] border-[#FFD700]/20',
      time: '1h ago',
      lang: 'Amharic / English',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuAseb8WEsajKnfQdzsLG4CrHqt56vJ6bOc3SHhJ7rMAdHxSZOsgPXHNPO3y1k6MqU5Xab01T1vEyy9AK0ZRF3NYubrPkHCYB9BFU5fyRPaTyz6LFqSNkHdVsLyuNuKj8ANWYJuXQd5V1YKdSNS5roFlphbq6_YS56FtpAMjUhDOmCFu-SLZfNkSlrpCgluO6JPN0b9zTQDh-NsckdKklwlRRjCw1PX-pDP-7c8_dS5f0GmlTDfSPo69Ei5psrhRqlFRQ4POK4mxNag',
      detailCover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuAseb8WEsajKnfQdzsLG4CrHqt56vJ6bOc3SHhJ7rMAdHxSZOsgPXHNPO3y1k6MqU5Xab01T1vEyy9AK0ZRF3NYubrPkHCYB9BFU5fyRPaTyz6LFqSNkHdVsLyuNuKj8ANWYJuXQd5V1YKdSNS5roFlphbq6_YS56FtpAMjUhDOmCFu-SLZfNkSlrpCgluO6JPN0b9zTQDh-NsckdKklwlRRjCw1PX-pDP-7c8_dS5f0GmlTDfSPo69Ei5psrhRqlFRQ4POK4mxNag',
    },
  ];

  const selectedItem = queueItems.find((q) => q.id === selectedQueueId) || queueItems[0];

  return (
    <div className="space-y-6 animate-fadeIn text-[#e5e2e1] font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/30 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium text-[#e5e2e1]">{toastMessage}</span>
        </div>
      )}

      {/* Page Header & Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#2a2a2a]">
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
          <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-[#e5e2e1]">
            Lyrics Moderation
          </h1>
          <p className="text-[#bac9cd] text-sm mt-1">
            Review and synchronize submitted lyrics for the Ethiopian market.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex bg-[#201f1f] rounded-xl p-1 gap-1 border border-[#3b494c]/30 font-mono text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('pending')}
            className={`px-6 py-2 rounded-lg transition-all cursor-pointer ${activeTab === 'pending'
                ? 'bg-[#353534] text-[#00daf6]'
                : 'text-[#bac9cd] hover:bg-[#1c1b1b]'
              }`}
          >
            Pending (12)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('approved')}
            className={`px-6 py-2 rounded-lg transition-all cursor-pointer ${activeTab === 'approved'
                ? 'bg-[#353534] text-[#00daf6]'
                : 'text-[#bac9cd] hover:bg-[#1c1b1b]'
              }`}
          >
            Approved
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rejected')}
            className={`px-6 py-2 rounded-lg transition-all cursor-pointer ${activeTab === 'rejected'
                ? 'bg-[#353534] text-[#00daf6]'
                : 'text-[#bac9cd] hover:bg-[#1c1b1b]'
              }`}
          >
            Rejected
          </button>
        </div>
      </div>

      {/* Content Grid: Split Screen */}
      <div className="grid grid-cols-12 gap-6 overflow-hidden min-h-[580px]">
        {/* Pending List */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-4 overflow-y-auto pr-1">
          {queueItems.map((item) => {
            const isSelected = item.id === selectedQueueId;
            return (
              <div
                key={item.id}
                onClick={() => setSelectedQueueId(item.id)}
                className={`glass-card p-4 rounded-xl cursor-pointer hover:-translate-y-1 transition-all border-l-4 group ${isSelected
                    ? 'bg-[#201f1f]/80 border-l-[#00daf6] shadow-[0_0_15px_rgba(0,218,246,0.15)]'
                    : 'bg-[#201f1f]/60 border-l-transparent hover:border-l-[#00daf6]'
                  }`}
              >
                <div className="flex gap-4">
                  <img
                    className="w-16 h-16 rounded-lg object-cover grayscale group-hover:grayscale-0 transition-all border border-[#3b494c]/20 shrink-0"
                    src={item.cover}
                    alt={item.title}
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-[#e5e2e1] truncate">{item.title}</h4>
                    <p className="text-sm text-[#bac9cd] truncate">{item.artist}</p>
                    <div className="flex items-center gap-2 mt-2 font-mono">
                      <span className={`text-[10px] px-2 py-0.5 rounded border font-bold ${item.tagColor}`}>
                        {item.tag}
                      </span>
                      <span className="text-[10px] text-[#bac9cd]">{item.time}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Detailed Moderation View */}
        <div className="col-span-12 lg:col-span-8 glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col overflow-hidden relative">
          {/* Header of Detail */}
          <div className="p-6 border-b border-[#3b494c]/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-[#1c1b1b]/50">
            <div className="flex gap-6 items-center">
              <img
                className="w-20 h-20 rounded-xl object-cover shadow-2xl border border-[#3b494c]/30 shrink-0"
                src={selectedItem.detailCover}
                alt={selectedItem.title}
              />
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-2xl font-black text-[#e5e2e1]">{selectedItem.title}</h3>
                  <span className="material-symbols-outlined text-[#00daf6] text-xl">verified</span>
                </div>
                <p className="text-[#bac9cd] text-sm">
                  {selectedItem.artist} — <span className="italic">{selectedItem.album}</span>
                </p>
                <div className="flex gap-2 mt-3 font-mono text-[10px]">
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2a2a2a] text-[#bac9cd] font-bold">
                    <span className="material-symbols-outlined text-[14px]">translate</span>
                    <span>{selectedItem.lang}</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2a2a2a] text-[#bac9cd] font-bold">
                    <span className="material-symbols-outlined text-[14px]">timer</span>
                    <span>{selectedItem.tag}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-end gap-2 font-mono">
              <span className="text-[10px] text-[#859397] uppercase font-bold tracking-widest">
                Actions
              </span>
              <div className="flex gap-2">
                <select
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="bg-[#1c1b1b] border border-[#3b494c]/40 text-xs text-[#e5e2e1] rounded-lg px-3 py-2 focus:outline-none focus:border-[#00daf6]"
                >
                  <option value="">Reject Reason...</option>
                  <option value="typo">Spelling/Typo</option>
                  <option value="sync">Poor Sync</option>
                  <option value="wrong">Wrong Song</option>
                  <option value="offensive">Inappropriate</option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    showToast(`Rejected lyrics for "${selectedItem.title}"${rejectReason ? ` (${rejectReason})` : ''}`)
                  }
                  className="px-5 py-2 rounded-lg bg-[#93000a] text-[#ffb4ab] font-bold hover:brightness-110 transition-all cursor-pointer text-xs"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => showToast(`Approved & published lyrics sync for "${selectedItem.title}"`)}
                  className="px-5 py-2 rounded-lg bg-[#00daf6] text-[#00363e] font-bold hover:scale-105 active:scale-95 transition-all shadow-lg shadow-[#00daf6]/20 cursor-pointer text-xs"
                >
                  Approve
                </button>
              </div>
            </div>
          </div>

          {/* Lyric Editor and Sync Preview Split */}
          <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
            {/* Lyric Editor */}
            <div className="md:col-span-7 flex flex-col border-r border-[#3b494c]/20 p-6">
              <div className="flex justify-between items-center mb-4">
                <h5 className="font-mono text-xs font-bold text-[#00daf6] uppercase tracking-wider">
                  Inline Lyric Editor
                </h5>
                <button
                  type="button"
                  onClick={() => showToast('Opening revision history log...')}
                  className="flex items-center gap-1 text-[#bac9cd] hover:text-[#e5e2e1] transition-colors font-mono text-[10px] uppercase font-bold cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">history</span>
                  <span>History</span>
                </button>
              </div>
              <div className="flex-1 bg-[#0e0e0e] rounded-xl p-4 font-mono text-xs text-[#e5e2e1]/90 leading-relaxed overflow-y-auto border border-[#3b494c]/30 focus-within:border-[#00daf6] transition-all">
                <textarea
                  value={lyricText}
                  onChange={(e) => setLyricText(e.target.value)}
                  className="w-full h-full bg-transparent border-none focus:outline-none resize-none font-mono text-xs text-[#e5e2e1]/90"
                  spellCheck={false}
                  rows={10}
                ></textarea>
              </div>
            </div>

            {/* Sync Preview Placeholder */}
            <div className="md:col-span-5 bg-[#1c1b1b]/50 p-6 flex flex-col justify-between">
              <div>
                <h5 className="font-mono text-xs font-bold text-[#00daf6] uppercase tracking-wider mb-4">
                  Sync Preview
                </h5>

                {/* Mini Player */}
                <div className="glass-card rounded-xl p-4 mb-6 bg-[#201f1f]/80 border border-[#3b494c]/30">
                  <div className="flex items-center justify-center gap-4 mb-4">
                    <button
                      type="button"
                      onClick={() => showToast('Skipped to previous verse')}
                      className="text-[#bac9cd] hover:text-[#00daf6] transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-xl">skip_previous</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlaying(!isPlaying);
                        showToast(isPlaying ? 'Playback paused' : 'Playing synced preview...');
                      }}
                      className="w-10 h-10 rounded-full bg-[#00daf6] flex items-center justify-center text-[#00363e] cursor-pointer hover:scale-105 transition-all shadow-[0_0_10px_rgba(0,218,246,0.5)]"
                    >
                      <span className="material-symbols-outlined text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                        {isPlaying ? 'pause' : 'play_arrow'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => showToast('Skipped to next verse')}
                      className="text-[#bac9cd] hover:text-[#00daf6] transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-xl">skip_next</span>
                    </button>
                  </div>

                  <div className="relative h-1 bg-[#353534] rounded-full overflow-hidden">
                    <div className="absolute left-0 top-0 h-full bg-[#00daf6] w-1/3 shadow-[0_0_8px_#00daf6]"></div>
                  </div>
                  <div className="flex justify-between mt-2 font-mono text-[10px] text-[#bac9cd]">
                    <span>00:18</span>
                    <span>03:45</span>
                  </div>
                </div>
              </div>

              {/* Lyrics Karaoke Visualization */}
              <div className="flex flex-col gap-4 items-center justify-center text-center px-2 py-4">
                <p className="text-[#bac9cd] opacity-40 font-bold text-xs transition-all">
                  Fikir ena andinet labatachin
                </p>
                <p className="text-[#00daf6] text-base font-bold transition-all scale-105 drop-shadow-md">
                  Egnama lijocha setenat neber
                </p>
                <p className="text-[#bac9cd] opacity-40 font-bold text-xs transition-all">
                  Ke teweledenibet ke enat hagera
                </p>

                <div className="mt-4 flex flex-col items-center gap-1 opacity-40 font-mono text-[10px]">
                  <span className="material-symbols-outlined text-3xl text-[#00daf6] animate-pulse">
                    graphic_eq
                  </span>
                  <p className="uppercase tracking-widest font-bold text-[#bac9cd]">Audio Spectrum Active</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
