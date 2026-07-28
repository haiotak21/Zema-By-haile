import React, { useState } from 'react';

interface ContentDashboardViewProps {
  onBack?: () => void;
}

export const ContentDashboardView: React.FC<ContentDashboardViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [selectedReportId, setSelectedReportId] = useState('rep-1');
  const [internalNote, setInternalNote] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const reportRows = [
    {
      id: 'rep-1',
      title: 'Yene Alem',
      type: 'Song Flag',
      typeColor: 'text-[#00daf6]',
      reasonTag: 'Copyright',
      reasonColor: 'bg-[#93000a]/20 text-[#ffb4ab] border-[#ffb4ab]/30',
      reasonDesc: 'Matches external fingerprint ID: 8829-X',
      reporter: 'amara_m',
      reporterImg:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBhSmjz2NGE2-nQdM-wlKW_IAbO8C6j-a8PVwn7IOV2SAXO-e_Or9wLRGNhajSf6DvC6kxtlQBZ6zJXuzOU33quKjgMTCYIuDhevcZ0PkJJR7OTrwTG_ZsZGNZCElRBByxzItMe-brXTzgAYzZwTvgwIN02iWoQoqYuUX07oFy1gJJnXrakSIPOJDtj4DUAnI-UTVu_QNONog_HtFtw3gFsDkMYaBqNvT2NPRUzphdltsfCPUJwcn7mQubNbDX3sGdI2n1QU8Juo0w',
      time: '12 mins ago',
      priority: 'High',
      priorityColor: 'text-[#ffb4ab]',
      coverImg:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuAVm0e-fyZUubIs8A4WpbKJF6p0zl2aE5KLY4GyDAjdXoT5_xpL7UNpa8qCT8QCIjeg-s9K1NLzt02I-D3H8pANGKiyO2TV0F-bO5KvuO9AylA3iSx7KYy1BZfs2PSVUxYK0mq-xO3mt9emvOdMYluJEu6vUMp5Dl5A-JET_ir_AhHe0Mwvup-ng5WrQKpBlZ6hVpSuaP4dq1YM5YWhKLyIveb3NDVcUw7shWl7AD0tI06ULixBJDIyFFlpYY4AhTMlcirreO8B_2s',
      itemId: '1029-XJ-992',
    },
    {
      id: 'rep-2',
      title: 'Teddy Afro (Legacy)',
      type: 'Artist Flag',
      typeColor: 'text-[#FFD700]',
      reasonTag: 'Inappropriate',
      reasonColor: 'bg-[#353534] text-[#bac9cd] border-[#3b494c]/30',
      reasonDesc: 'Profile image violates guidelines',
      reporter: 'berouk_99',
      reporterImg:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBjYdLShwYIp0CZoLfLCeIlQ3_cFxdTazwnt4QDlum9ohMb49ZWVIJ70dRqvi6c_LhshgEwyyi_P-lQ9gbZfv4RzX017LRqsyaPzKmiujL4O4RS-YIqHwGRHcYTgu4ZT_qdd-BPkxnuDiBgGAUJYIPqYqMTL8HhoD_ihCYpxewpl-wBrslqIO3N-nbEfDqXAy_MqVcIx-2G2BPx65yDdS1unlhZ5P2ieHZNRxM9VLZmhgWkj1wk1fd0z9LcF2npZcLwi28Jvw7pveA',
      time: '45 mins ago',
      priority: 'Low',
      priorityColor: 'text-[#bac9cd]',
      coverImg:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBm1rcSGh0p5yW5J1uxRJzRFNyuxAI6UjQFdNvemgyYFt-h4Jcp-myarTHtbq2SjHQGXqZm7DLZoKm7v-A0fvadc6XMJUU1EnhQUE6JkbMC1BdM40Q6ObM5eddJre97C5f4uL4gRYXa4qnqPLe2t7BvK7NrppaMxosuIQ9JpXuZ1wZRyLSM1EhZaGjw7THNacK22coxCPI_xNGXhRCYix-nm2mNL4Io-aruQs5f5xhe6ghkc2VTMYELcDXWeGABUmuaV6hKyax5c4s',
      itemId: '8821-TA-044',
    },
    {
      id: 'rep-3',
      title: 'Selam Selam (Lyrics)',
      type: 'Lyrics Flag',
      typeColor: 'text-[#a2efff]',
      reasonTag: 'Spam',
      reasonColor: 'bg-[#93000a]/20 text-[#ffb4ab] border-[#ffb4ab]/30',
      reasonDesc: 'Text contains irrelevant promo links',
      reporter: 'automated_node',
      reporterImg:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCGMXjB3fFY83TuekJlpGsdW8H5ASvauUro4xCOwwvOMDYcz_6VsxxzPjTo_YqFBdLe3sDfNLogWffh8bpI327pvx9KEI2AwLXl-kCt1DkyICVFgY1YApAMB_veK4YBqre343stwj6DMmfZuZk7gRNAIUC9L1GLgvbRyXWRet2TM70BXvE2ftns1ksaYAg_xgO7jybKuyAHKUPtZr3JsstQnA9X7y35zzfJLP6vSRuFlc74nGG3zhmA37kGFBM2bsr78AnvSvRkvzA',
      time: '2 hours ago',
      priority: 'Med',
      priorityColor: 'text-[#FFD700]',
      coverImg: '',
      itemId: '9928-[#SS-11]',
    },
  ];

  const selectedReport = reportRows.find((r) => r.id === selectedReportId) || reportRows[0];

  return (
    <div className="space-y-8 animate-fadeIn text-[#e5e2e1] font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/30 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium text-[#e5e2e1]">{toastMessage}</span>
        </div>
      )}

      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pb-4 border-b border-[#2a2a2a]">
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
            Content Moderation
          </h1>
          <p className="text-[#bac9cd] text-sm max-w-xl mt-1">
            Manage user flags and maintain the integrity of the Zema community.
          </p>
        </div>

        <div className="flex gap-4 font-mono text-xs uppercase font-bold">
          <button
            type="button"
            onClick={() => showToast('Filtering content moderation queue...')}
            className="px-6 py-2.5 bg-[#2a2a2a] border border-[#3b494c]/30 rounded-full flex items-center gap-2 hover:bg-[#353534] transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[#00daf6] text-[18px]">filter_list</span>
            <span>Filter</span>
          </button>
          <button
            type="button"
            onClick={() => showToast('Clearing resolved moderation reports queue...')}
            className="px-6 py-2.5 bg-[#00daf6] text-[#00363e] rounded-full hover:scale-105 transition-transform active:scale-95 cursor-pointer shadow-[0_0_15px_rgba(0,218,246,0.3)]"
          >
            Clear Resolve Queue
          </button>
        </div>
      </div>

      {/* Dashboard Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex items-center justify-between hover:-translate-y-1 transition-all">
          <div>
            <p className="text-[#bac9cd] font-mono text-[10px] uppercase tracking-widest mb-1 font-bold">
              Open Reports
            </p>
            <h3 className="text-3xl font-black text-[#e5e2e1]">1,284</h3>
          </div>
          <div className="w-12 h-12 bg-[#00daf6]/10 rounded-xl flex items-center justify-center text-[#00daf6]">
            <span className="material-symbols-outlined text-2xl">flag</span>
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex items-center justify-between border-l-4 border-[#ffb4ab] hover:-translate-y-1 transition-all">
          <div>
            <p className="text-[#bac9cd] font-mono text-[10px] uppercase tracking-widest mb-1 font-bold">
              Critical Issues
            </p>
            <h3 className="text-3xl font-black text-[#ffb4ab]">42</h3>
          </div>
          <div className="w-12 h-12 bg-[#93000a]/20 rounded-xl flex items-center justify-center text-[#ffb4ab]">
            <span className="material-symbols-outlined text-2xl">warning</span>
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex items-center justify-between hover:-translate-y-1 transition-all">
          <div>
            <p className="text-[#bac9cd] font-mono text-[10px] uppercase tracking-widest mb-1 font-bold">
              Resolved (24h)
            </p>
            <h3 className="text-3xl font-black text-[#FFD700]">456</h3>
          </div>
          <div className="w-12 h-12 bg-[#FFD700]/10 rounded-xl flex items-center justify-center text-[#FFD700]">
            <span className="material-symbols-outlined text-2xl">check_circle</span>
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex items-center justify-between hover:-translate-y-1 transition-all">
          <div>
            <p className="text-[#bac9cd] font-mono text-[10px] uppercase tracking-widest mb-1 font-bold">
              Avg. TAT
            </p>
            <h3 className="text-3xl font-black text-[#e5e2e1]">
              1.2<span className="text-lg font-normal ml-1">hrs</span>
            </h3>
          </div>
          <div className="w-12 h-12 bg-[#a2efff]/10 rounded-xl flex items-center justify-center text-[#a2efff]">
            <span className="material-symbols-outlined text-2xl">timer</span>
          </div>
        </div>
      </div>

      {/* Main Layout: Reports Table + Quick Resolve Panel */}
      <div className="flex flex-col xl:flex-row gap-8 items-start">
        {/* Table Section */}
        <div className="flex-1 w-full min-w-0">
          <div className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse font-sans">
                <thead>
                  <tr className="bg-[#1c1b1b]/60 border-b border-[#3b494c]/20 font-mono text-xs text-[#bac9cd] uppercase">
                    <th className="px-6 py-4 font-bold">Content / Target</th>
                    <th className="px-6 py-4 font-bold">Reason</th>
                    <th className="px-6 py-4 font-bold">Reporter</th>
                    <th className="px-6 py-4 font-bold">Time</th>
                    <th className="px-6 py-4 font-bold">Priority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3b494c]/10 text-sm">
                  {reportRows.map((row) => {
                    const isSelected = row.id === selectedReportId;
                    return (
                      <tr
                        key={row.id}
                        onClick={() => setSelectedReportId(row.id)}
                        className={`transition-colors cursor-pointer border-l-4 ${
                          isSelected
                            ? 'bg-[#2a2a2a] border-[#00daf6]'
                            : 'hover:bg-white/5 border-transparent'
                        }`}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            {row.coverImg ? (
                              <div className="w-10 h-10 bg-[#2a2a2a] rounded-lg overflow-hidden shrink-0 border border-[#3b494c]/20">
                                <img className="w-full h-full object-cover" src={row.coverImg} alt={row.title} />
                              </div>
                            ) : (
                              <div className="w-10 h-10 bg-[#2a2a2a] rounded-lg overflow-hidden shrink-0 flex items-center justify-center text-[#bac9cd] border border-[#3b494c]/20">
                                <span className="material-symbols-outlined text-lg">notes</span>
                              </div>
                            )}
                            <div>
                              <p className="font-bold text-[#e5e2e1]">{row.title}</p>
                              <p className={`text-[10px] font-mono uppercase mt-0.5 tracking-wider font-bold ${row.typeColor}`}>
                                {row.type}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className={`px-2 py-0.5 font-mono text-[10px] font-bold uppercase border rounded w-fit ${row.reasonColor}`}>
                              {row.reasonTag}
                            </span>
                            <p className="text-xs text-[#bac9cd] mt-1 truncate max-w-[200px]">
                              {row.reasonDesc}
                            </p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-[#353534] overflow-hidden border border-[#3b494c]/20">
                              <img className="w-full h-full object-cover" src={row.reporterImg} alt={row.reporter} />
                            </div>
                            <span className="text-sm font-medium text-[#e5e2e1]">{row.reporter}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-xs font-mono text-[#bac9cd]">{row.time}</td>
                        <td className="px-6 py-4">
                          <div className={`flex items-center gap-1 font-mono text-xs font-bold ${row.priorityColor}`}>
                            <span className="material-symbols-outlined text-[16px]">stat_3</span>
                            <span className="uppercase">{row.priority}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-[#3b494c]/20 flex justify-between items-center bg-[#1c1b1b]/40 font-mono text-xs text-[#bac9cd]">
              <span>Showing 1-3 of 1,284 reports</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => showToast('Previous page')}
                  className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#2a2a2a] border border-[#3b494c]/30 hover:text-[#00daf6] transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">chevron_left</span>
                </button>
                <button type="button" className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#00daf6] text-[#00363e] font-bold">
                  1
                </button>
                <button
                  type="button"
                  onClick={() => showToast('Page 2')}
                  className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#2a2a2a] border border-[#3b494c]/30 hover:text-[#00daf6] transition-colors cursor-pointer"
                >
                  2
                </button>
                <button
                  type="button"
                  onClick={() => showToast('Next page')}
                  className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#2a2a2a] border border-[#3b494c]/30 hover:text-[#00daf6] transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">chevron_right</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Resolve Panel */}
        <aside className="w-full xl:w-80 shrink-0">
          <div className="glass-card rounded-2xl p-6 bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 border-l-4 border-l-[#00daf6] space-y-6">
            <h4 className="font-mono text-xs font-bold text-[#00daf6] uppercase tracking-[0.2em]">
              Quick Resolve
            </h4>

            {/* Content Preview */}
            <div className="p-4 bg-[#1c1b1b]/60 rounded-xl border border-[#3b494c]/20">
              <p className="font-mono text-[10px] text-[#bac9cd] uppercase mb-2 font-bold tracking-widest">
                Selected Item
              </p>
              <div className="flex items-center gap-3">
                {selectedReport.coverImg ? (
                  <div className="w-12 h-12 bg-[#2a2a2a] rounded-lg overflow-hidden shrink-0 border border-[#3b494c]/20">
                    <img className="w-full h-full object-cover" src={selectedReport.coverImg} alt={selectedReport.title} />
                  </div>
                ) : (
                  <div className="w-12 h-12 bg-[#2a2a2a] rounded-lg overflow-hidden shrink-0 flex items-center justify-center text-[#bac9cd] border border-[#3b494c]/20">
                    <span className="material-symbols-outlined text-xl">notes</span>
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-bold text-[#e5e2e1] truncate">{selectedReport.title}</p>
                  <p className="text-xs font-mono text-[#bac9cd] truncate">ID: {selectedReport.itemId}</p>
                </div>
              </div>
            </div>

            {/* Action Controls */}
            <div className="space-y-3 font-mono text-xs font-bold">
              <button
                type="button"
                onClick={() => showToast(`Dismissed report for "${selectedReport.title}"`)}
                className="w-full py-3 bg-[#2a2a2a] border border-[#3b494c]/30 rounded-xl flex items-center justify-center gap-2 hover:bg-[#353534] transition-all group cursor-pointer"
              >
                <span className="material-symbols-outlined text-[#bac9cd] group-hover:text-[#FFD700] transition-colors text-lg">
                  visibility_off
                </span>
                <span className="uppercase text-[#e5e2e1]">Dismiss Report</span>
              </button>

              <button
                type="button"
                onClick={() => showToast(`Sent official warning email regarding "${selectedReport.title}"`)}
                className="w-full py-3 bg-[#2a2a2a] border border-[#3b494c]/30 rounded-xl flex items-center justify-center gap-2 hover:bg-[#353534] transition-all group cursor-pointer"
              >
                <span className="material-symbols-outlined text-[#bac9cd] group-hover:text-[#00daf6] transition-colors text-lg">
                  mail
                </span>
                <span className="uppercase text-[#e5e2e1]">Warn Artist</span>
              </button>

              <button
                type="button"
                onClick={() => showToast(`Permanently removed "${selectedReport.title}" from streaming catalog`)}
                className="w-full py-3 bg-[#93000a] text-[#ffb4ab] font-bold uppercase rounded-xl flex items-center justify-center gap-2 hover:opacity-90 active:scale-95 transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>
                  delete_forever
                </span>
                <span>Remove Content</span>
              </button>
            </div>

            <div className="h-px bg-[#3b494c]/20"></div>

            {/* Notes Area */}
            <div className="space-y-2">
              <label className="font-mono text-xs font-bold uppercase text-[#bac9cd] block">
                Internal Note
              </label>
              <textarea
                value={internalNote}
                onChange={(e) => setInternalNote(e.target.value)}
                className="w-full bg-[#1c1b1b] border border-[#3b494c]/30 rounded-xl p-3 text-xs text-[#e5e2e1] focus:border-[#00daf6] focus:outline-none resize-none"
                placeholder="Briefly describe your action decision..."
                rows={4}
              ></textarea>
            </div>

            <div className="flex items-center gap-2 text-[10px] text-[#bac9cd] italic">
              <span className="material-symbols-outlined text-[14px]">info</span>
              <span>Actions will be logged to Super Admin audit trail.</span>
            </div>
          </div>
        </aside>
      </div>

      {/* System Logs & Node Status Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 relative overflow-hidden">
          <div className="flex justify-between items-center mb-6">
            <h4 className="text-xl font-bold text-[#e5e2e1]">Recent Mod History</h4>
            <button
              type="button"
              onClick={() => showToast('Opening complete moderation history log...')}
              className="font-mono text-xs font-bold text-[#00daf6] hover:underline cursor-pointer"
            >
              View Full Log
            </button>
          </div>

          <div className="space-y-4">
            <div className="flex items-start gap-4 p-3 hover:bg-white/5 rounded-xl transition-colors">
              <div className="w-8 h-8 rounded-full bg-[#FFD700]/20 flex items-center justify-center text-[#FFD700] shrink-0">
                <span className="material-symbols-outlined text-lg">history</span>
              </div>
              <div className="flex-1">
                <p className="text-sm text-[#e5e2e1]">
                  <span className="font-bold">Zema Admin</span> dismissed report{' '}
                  <span className="font-mono text-xs text-[#00daf6]">#992-8</span> for "Selam" (Spam)
                </p>
                <p className="text-[10px] font-mono text-[#bac9cd] mt-1">4 minutes ago</p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-3 hover:bg-white/5 rounded-xl transition-colors">
              <div className="w-8 h-8 rounded-full bg-[#93000a]/30 flex items-center justify-center text-[#ffb4ab] shrink-0">
                <span className="material-symbols-outlined text-lg">block</span>
              </div>
              <div className="flex-1">
                <p className="text-sm text-[#e5e2e1]">
                  <span className="font-bold">System</span> automatically removed Content{' '}
                  <span className="font-mono text-xs text-[#ffb4ab]">#551-A</span> (3+ Copyright Strikes)
                </p>
                <p className="text-[10px] font-mono text-[#bac9cd] mt-1">1 hour ago</p>
              </div>
            </div>
          </div>

          <div className="absolute -bottom-8 -right-8 opacity-5 pointer-events-none">
            <span className="material-symbols-outlined text-[160px] text-[#00daf6]">security</span>
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col justify-between">
          <div>
            <h4 className="text-xl font-bold text-[#e5e2e1] mb-1">Node Status</h4>
            <p className="text-xs text-[#bac9cd] mb-6">Real-time health of moderation processing engines.</p>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between font-mono text-[10px] mb-1 uppercase tracking-widest font-bold">
                  <span className="text-[#e5e2e1]">NLP Engine (Lyrics)</span>
                  <span className="text-[#00daf6]">Operational</span>
                </div>
                <div className="h-1.5 bg-[#353534] rounded-full overflow-hidden">
                  <div className="h-full bg-[#00daf6] w-[92%]"></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between font-mono text-[10px] mb-1 uppercase tracking-widest font-bold">
                  <span className="text-[#e5e2e1]">Image Scanner (Art)</span>
                  <span className="text-[#FFD700]">Scanning</span>
                </div>
                <div className="h-1.5 bg-[#353534] rounded-full overflow-hidden">
                  <div className="h-full bg-[#FFD700] w-[65%] animate-pulse"></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between font-mono text-[10px] mb-1 uppercase tracking-widest font-bold">
                  <span className="text-[#e5e2e1]">Copyright DB</span>
                  <span className="text-[#00daf6]">Synced</span>
                </div>
                <div className="h-1.5 bg-[#353534] rounded-full overflow-hidden">
                  <div className="h-full bg-[#00daf6] w-[100%]"></div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 p-3 bg-[#1c1b1b] rounded-xl flex items-center gap-3 border border-[#3b494c]/20 font-mono text-xs">
            <div className="w-2.5 h-2.5 rounded-full bg-[#00daf6] animate-ping"></div>
            <span className="uppercase text-[#00daf6] font-bold">Live Sync Active</span>
          </div>
        </div>
      </div>
    </div>
  );
};
