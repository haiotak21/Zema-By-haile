import React, { useState } from 'react';

interface AdDashboardViewProps {
  onBack?: () => void;
}

export const AdDashboardView: React.FC<AdDashboardViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'published'>('all');
  const [ad1Active, setAd1Active] = useState(true);
  const [ad2Active, setAd2Active] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const podcastData = [
    {
      id: 'ep-1',
      title: 'Habesha Tech Talks E42',
      creator: 'Yared Solomon',
      status: 'REVIEWING',
      duration: '48:12',
      engagement: '8.4k',
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD4q-Pm6VwpwBpZSGN_QYepN85bsql69SZTHxzHitsIO3hgVzp18z0FHNiUhwaoQ0k_gWflh9n1cM2Ja5PTecW_O_EkCBh4vR8KMhJCODmC3ONMKkda9wS0hMNOHhPqwefU_0D8pMcNAJNl468zaKWywJ5YMis5Yi3RXQbfTdPLbofqkLzvfAT2-CCueEUh6_DVckG9SniDSz8bWGgLPVsGAQJ-un22ax_-38bAjaRSTznfVypp5JqLCPa58Xzg64hYIWm0XzZN_AE',
    },
    {
      id: 'ep-2',
      title: 'The History of Tizita',
      creator: 'Melat Bekele',
      status: 'LIVE',
      duration: '1:04:10',
      engagement: '12.1k',
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD8sFJOMLx7u-Yp43OKLHQ-mUWt5bsib8A-EEzewHHIPd6bSxE3M_re5R5QFJi-LzeiTI4rPWVv61szljQ7BU3kiHmgf2rnwtMLqER7wKDnfNEKlLvjGN8W4M49JvdtvxobwE6GQv80zJD067SzDRFAlg58vKsYSqbYVCb-owaSJLnqHzQaHlil3dduc6cbrVGKEQG0m104oh-DqPlI6_dw06IPlB-dKmX8pxFGLNoLnKxWT9UqcRm_58IV_xWsUgOvIi_aIK9Ji4s',
    },
    {
      id: 'ep-3',
      title: 'Walia Sport Weekly',
      creator: 'Samson Tesfaye',
      status: 'REVIEWING',
      duration: '32:05',
      engagement: '4.2k',
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAj1EyYWMKOXPpGchogg8suWX3ev8_ZWkOrXUjAqAihGZlpLIxBZMCY6FJvPxl44AyRrK32FusveKJmdMgXrbDhseYk7e6RApiBD3xSElw9824v_zeR5WYPFWdAnAWpHn8U38GaCFMfaOSyJUKJBthmAC0hr_UGoufMa3f3FlKPR50dZRnM44KKj-liTk4mIamwhHu0b6BpftzEWeklW54uvd1tKQRJfb7o1qzaa9FgxWSWgECGu-wqw6PIFszFcr4JcMKV4I1FL6Q',
    },
  ];

  const filteredPodcasts = podcastData.filter((item) => {
    if (statusFilter === 'pending') return item.status === 'REVIEWING';
    if (statusFilter === 'published') return item.status === 'LIVE';
    return true;
  });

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
            Podcast & Ad Management
          </h1>
          <p className="text-[#bac9cd] text-sm max-w-2xl mt-1">
            Monitor real-time podcast engagement across the Ethiopian network and manage internal banner ad placements for the Zema ecosystem.
          </p>
        </div>

        <div className="flex gap-4 font-mono text-xs uppercase">
          <button
            type="button"
            onClick={() => showToast('Generating Podcast & Ad Analytics Report (PDF)...')}
            className="px-6 py-2.5 rounded-full border border-[#3b494c]/30 text-[#e5e2e1] hover:bg-[#2a2a2a] transition-all cursor-pointer font-bold"
          >
            GENERATE REPORT
          </button>
          <button
            type="button"
            onClick={() => showToast('Opening New Ad Campaign Modal...')}
            className="px-6 py-2.5 rounded-full bg-[#00daf6] text-[#00363e] font-bold hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-[0_0_15px_rgba(0,218,246,0.3)]"
          >
            CREATE NEW AD
          </button>
        </div>
      </div>

      {/* Dashboard Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2.5 bg-[#00daf6]/10 rounded-xl text-[#00daf6]">
              <span className="material-symbols-outlined text-2xl">podcasts</span>
            </div>
            <span className="text-emerald-400 text-xs font-mono font-bold">+12.5%</span>
          </div>
          <p className="font-mono text-[10px] text-[#bac9cd] uppercase tracking-widest font-bold">Total Episodes</p>
          <h3 className="text-3xl font-bold mt-1 text-[#e5e2e1]">1,284</h3>
        </div>

        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2.5 bg-[#FFD700]/10 rounded-xl text-[#FFD700]">
              <span className="material-symbols-outlined text-2xl">ads_click</span>
            </div>
            <span className="text-emerald-400 text-xs font-mono font-bold">+4.2%</span>
          </div>
          <p className="font-mono text-[10px] text-[#bac9cd] uppercase tracking-widest font-bold">Ad Impressions</p>
          <h3 className="text-3xl font-bold mt-1 text-[#e5e2e1]">2.4M</h3>
        </div>

        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2.5 bg-[#a2efff]/10 rounded-xl text-[#a2efff]">
              <span className="material-symbols-outlined text-2xl">groups</span>
            </div>
            <span className="text-[#bac9cd] text-xs font-mono font-bold">STABLE</span>
          </div>
          <p className="font-mono text-[10px] text-[#bac9cd] uppercase tracking-widest font-bold">Unique Listeners</p>
          <h3 className="text-3xl font-bold mt-1 text-[#e5e2e1]">142K</h3>
        </div>

        <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:-translate-y-1 transition-all">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2.5 bg-[#ffb4ab]/10 rounded-xl text-[#ffb4ab]">
              <span className="material-symbols-outlined text-2xl">pending_actions</span>
            </div>
            <span className="text-[#ffb4ab] text-xs font-mono font-bold">ACTION REQ</span>
          </div>
          <p className="font-mono text-[10px] text-[#bac9cd] uppercase tracking-widest font-bold">Pending Approval</p>
          <h3 className="text-3xl font-bold mt-1 text-[#ffb4ab]">18</h3>
        </div>
      </div>

      {/* Main Management Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Podcast Queue (2/3 width) */}
        <div className="xl:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-[#e5e2e1]">Upload Monitoring</h2>
            <div className="flex gap-2 font-mono text-[10px]">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1 rounded-full font-bold transition-all cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/30'
                    : 'bg-[#2a2a2a] text-[#bac9cd] border border-[#3b494c]/30 hover:text-white'
                }`}
              >
                ALL
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('pending')}
                className={`px-3 py-1 rounded-full font-bold transition-all cursor-pointer ${
                  statusFilter === 'pending'
                    ? 'bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/30'
                    : 'bg-[#2a2a2a] text-[#bac9cd] border border-[#3b494c]/30 hover:text-white'
                }`}
              >
                PENDING
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('published')}
                className={`px-3 py-1 rounded-full font-bold transition-all cursor-pointer ${
                  statusFilter === 'published'
                    ? 'bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/30'
                    : 'bg-[#2a2a2a] text-[#bac9cd] border border-[#3b494c]/30 hover:text-white'
                }`}
              >
                PUBLISHED
              </button>
            </div>
          </div>

          {/* Podcast Table */}
          <div className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 overflow-hidden">
            <table className="w-full text-left border-collapse font-sans">
              <thead>
                <tr className="bg-[#1c1b1b]/50 font-mono text-[10px] text-[#bac9cd] uppercase tracking-widest border-b border-[#3b494c]/20">
                  <th className="px-6 py-4 font-bold">Episode / Creator</th>
                  <th className="px-6 py-4 font-bold">Status</th>
                  <th className="px-6 py-4 font-bold">Duration</th>
                  <th className="px-6 py-4 font-bold">Engagement</th>
                  <th className="px-6 py-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3b494c]/10 text-sm">
                {filteredPodcasts.map((ep) => (
                  <tr key={ep.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-[#2a2a2a] overflow-hidden shrink-0 border border-[#3b494c]/20">
                          <img className="w-full h-full object-cover" src={ep.img} alt={ep.title} />
                        </div>
                        <div>
                          <p className="font-bold text-[#e5e2e1]">{ep.title}</p>
                          <p className="text-xs text-[#bac9cd]">{ep.creator}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {ep.status === 'REVIEWING' ? (
                        <span className="px-2.5 py-1 rounded text-[10px] font-bold font-mono bg-[#FFD700]/10 text-[#FFD700] border border-[#FFD700]/20">
                          REVIEWING
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded text-[10px] font-bold font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          LIVE
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-[#bac9cd]">{ep.duration}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-[#00daf6] font-mono text-xs">
                        <span className="material-symbols-outlined text-[16px]">equalizer</span>
                        <span>{ep.engagement}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-1">
                        {ep.status === 'REVIEWING' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => showToast(`Approved "${ep.title}" for streaming`)}
                              className="p-2 rounded-full hover:bg-emerald-500/20 text-emerald-400 transition-colors cursor-pointer"
                              title="Approve"
                            >
                              <span className="material-symbols-outlined text-[20px]">check_circle</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => showToast(`Rejected "${ep.title}"`)}
                              className="p-2 rounded-full hover:bg-[#93000a]/20 text-[#ffb4ab] transition-colors cursor-pointer"
                              title="Reject"
                            >
                              <span className="material-symbols-outlined text-[20px]">cancel</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => showToast(`Unpublished "${ep.title}"`)}
                            className="p-2 rounded-full hover:bg-[#2a2a2a] text-[#bac9cd] transition-colors cursor-pointer"
                            title="Unpublish"
                          >
                            <span className="material-symbols-outlined text-[20px]">unpublished</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => showToast(`Opening analytics details for "${ep.title}"...`)}
                          className="p-2 rounded-full hover:bg-[#00daf6]/20 text-[#00daf6] transition-colors cursor-pointer"
                          title="View Details"
                        >
                          <span className="material-symbols-outlined text-[20px]">visibility</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="p-4 bg-[#1c1b1b]/50 flex justify-between items-center font-mono text-xs text-[#bac9cd]">
              <p className="text-[10px] uppercase font-bold tracking-wider">
                Showing {filteredPodcasts.length} of 1,284 entries
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => showToast('Previous page')}
                  className="p-1.5 rounded-lg bg-[#2a2a2a] hover:bg-[#353534] transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                </button>
                <button
                  type="button"
                  onClick={() => showToast('Next page')}
                  className="p-1.5 rounded-lg bg-[#2a2a2a] hover:bg-[#353534] transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Ad Banner Management (1/3 width) */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-[#e5e2e1]">Active Banner Ads</h2>

          {/* Ad Control Card 1 */}
          <div
            className={`glass-card rounded-2xl p-6 bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 space-y-4 transition-opacity ${
              ad1Active ? 'opacity-100' : 'opacity-60'
            }`}
          >
            <div className="relative w-full aspect-[21/9] rounded-xl overflow-hidden border border-[#3b494c]/30">
              <img
                className={`w-full h-full object-cover transition-all ${!ad1Active && 'grayscale'}`}
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuA-xvu2lIw6LXIUkvrNnCHDJT-121WB_qFH-Gh-eXDj-30CWoJcgyyDaZx7dSD7VGb7FGPz5mXA75JVK-N6lt9562_6Gcvb7X14uxTvF_VE-NRvxxtAvqfkIICy2WJS2DpWGpzGygzv5pJnWZOyU3_GfQqlZxfnxVvpmyG8iMtLRUpeD2A6UTVZGtM5wblc935dGrbq3OWFEARYhp0_bIgPo2NkDx8TrUERiNRGhOrxXs2jGVCY5nB1YQ9NPzUU96pjaT_5r4ajiWI"
                alt="EthioTel Promo Banner"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
              <div className="absolute bottom-2 left-2 right-2 flex justify-between items-center px-1 font-mono">
                <span className="bg-[#00daf6] text-[#00363e] text-[9px] font-extrabold px-2 py-0.5 rounded uppercase">
                  Main Header
                </span>
                <span className="text-white text-[10px]">Exp: 14 Days</span>
              </div>
            </div>

            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-bold text-[#e5e2e1]">EthioTel Prime Promo</h4>
                <p className="text-xs text-[#bac9cd]">CTR: 3.8% • Impressions: 840k</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setAd1Active(!ad1Active);
                  showToast(`EthioTel Prime Promo ${!ad1Active ? 'Activated' : 'Paused'}`);
                }}
                className={`w-10 h-5 rounded-full relative transition-colors cursor-pointer border ${
                  ad1Active ? 'bg-[#00daf6]/20 border-[#00daf6]/30' : 'bg-[#2a2a2a] border-[#3b494c]/30'
                }`}
              >
                <div
                  className={`w-3 h-3 rounded-full absolute top-1/2 -translate-y-1/2 transition-all ${
                    ad1Active ? 'right-1 bg-[#00daf6]' : 'left-1 bg-[#bac9cd]'
                  }`}
                ></div>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 font-mono text-[10px] font-bold">
              <button
                type="button"
                onClick={() => showToast('Editing EthioTel banner placement asset...')}
                className="py-2 border border-[#3b494c]/30 rounded-xl text-[#e5e2e1] hover:bg-[#2a2a2a] transition-all cursor-pointer"
              >
                EDIT ASSET
              </button>
              <button
                type="button"
                onClick={() => showToast('Opening EthioTel CTR analytics dashboard...')}
                className="py-2 border border-[#3b494c]/30 rounded-xl text-[#e5e2e1] hover:bg-[#2a2a2a] transition-all cursor-pointer"
              >
                VIEW STATS
              </button>
            </div>
          </div>

          {/* Ad Control Card 2 */}
          <div
            className={`glass-card rounded-2xl p-6 bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 space-y-4 transition-opacity ${
              ad2Active ? 'opacity-100' : 'opacity-75'
            }`}
          >
            <div className="relative w-full aspect-[21/9] rounded-xl overflow-hidden border border-[#3b494c]/30">
              <img
                className={`w-full h-full object-cover transition-all ${!ad2Active && 'grayscale'}`}
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuB27FCYELvSlCm39sKNifRBhl0fE2TATlzzojb-wdLqahH-C0ezPjWxYGf7bHyDeVgSOn9f8ji1pVdFTWECgXVstogieNHDqIi75CrMSt7DXCXGE5qeypPkLzXxnOU7Qs7j8or_Yy64kaDOy3IyQ7hY21CDGifChyynyYAQJXxGzZJZswlEhYJGHqwsaGHWVaQnlg7zJXArYnX-0UuzG4Dy1JOieFxnOmC72At8b5GGmQCCFYFnONWVhYCJVeJip3zKq5hOgk7aYEA"
                alt="St George Premium Banner"
              />
              {!ad2Active && (
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                  <span className="bg-[#353534] text-white text-[10px] font-mono font-bold px-3 py-1 rounded-full border border-[#3b494c]/30">
                    INACTIVE / PAUSED
                  </span>
                </div>
              )}
            </div>

            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-bold text-[#bac9cd]">St. George Premium</h4>
                <p className="text-xs text-[#bac9cd]/60">Paused by Admin (System Audit)</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setAd2Active(!ad2Active);
                  showToast(`St. George Premium ${!ad2Active ? 'Activated' : 'Paused'}`);
                }}
                className={`w-10 h-5 rounded-full relative transition-colors cursor-pointer border ${
                  ad2Active ? 'bg-[#00daf6]/20 border-[#00daf6]/30' : 'bg-[#2a2a2a] border-[#3b494c]/30'
                }`}
              >
                <div
                  className={`w-3 h-3 rounded-full absolute top-1/2 -translate-y-1/2 transition-all ${
                    ad2Active ? 'right-1 bg-[#00daf6]' : 'left-1 bg-[#bac9cd]'
                  }`}
                ></div>
              </button>
            </div>
          </div>

          {/* Data Saver Contextual Tip */}
          <div className="bg-[#00daf6]/5 border border-[#00daf6]/20 p-4 rounded-2xl flex gap-3">
            <span className="material-symbols-outlined text-[#00daf6] shrink-0">lightbulb</span>
            <div>
              <p className="font-bold text-[#00daf6] text-sm">Data Saver Optimization</p>
              <p className="text-xs text-[#bac9cd] leading-relaxed mt-1">
                Users on "Lite" mode are currently seeing 40% fewer ads. Consider lower-bitrate assets for these regions.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Network Engagement Trends Chart */}
      <div className="glass-card rounded-2xl p-6 bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-xl font-bold text-[#e5e2e1]">Network Engagement Trends</h2>
            <p className="text-xs text-[#bac9cd] font-mono uppercase tracking-widest">
              Real-time throughput: Addis Ababa • Dire Dawa • Bahir Dar
            </p>
          </div>
          <div className="flex gap-4 font-mono text-xs">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-[#00daf6]"></div>
              <span className="text-[#bac9cd]">PODCASTS</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-[#FFD700]"></div>
              <span className="text-[#bac9cd]">ADS</span>
            </div>
          </div>
        </div>

        <div className="h-56 w-full relative flex items-end gap-2 px-2">
          <div className="flex-1 bg-[#353534] rounded-t hover:bg-[#00daf6]/30 transition-all cursor-help group relative" style={{ height: '60%' }}>
            <div className="absolute -top-6 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-mono font-bold text-[#00daf6]">
              84k
            </div>
          </div>
          <div className="flex-1 bg-[#353534] rounded-t hover:bg-[#00daf6]/30 transition-all cursor-help" style={{ height: '75%' }}></div>
          <div className="flex-1 bg-[#353534] rounded-t hover:bg-[#00daf6]/30 transition-all cursor-help" style={{ height: '45%' }}></div>
          <div className="flex-1 bg-[#00daf6]/40 rounded-t hover:bg-[#00daf6]/60 transition-all cursor-help relative" style={{ height: '90%' }}>
            <div className="absolute -top-6 left-1/2 -translate-x-1/2 font-mono text-[10px] font-bold text-[#00daf6]">PEAK</div>
          </div>
          <div className="flex-1 bg-[#353534] rounded-t hover:bg-[#00daf6]/30 transition-all cursor-help" style={{ height: '65%' }}></div>
          <div className="flex-1 bg-[#353534] rounded-t hover:bg-[#00daf6]/30 transition-all cursor-help" style={{ height: '55%' }}></div>
          <div className="flex-1 bg-[#353534] rounded-t hover:bg-[#00daf6]/30 transition-all cursor-help" style={{ height: '80%' }}></div>
          <div className="flex-1 bg-[#353534] rounded-t hover:bg-[#00daf6]/30 transition-all cursor-help" style={{ height: '40%' }}></div>
          <div className="flex-1 bg-[#353534] rounded-t hover:bg-[#00daf6]/30 transition-all cursor-help" style={{ height: '60%' }}></div>
          <div className="flex-1 bg-[#353534] rounded-t hover:bg-[#00daf6]/30 transition-all cursor-help" style={{ height: '70%' }}></div>
          <div className="flex-1 bg-[#353534] rounded-t hover:bg-[#00daf6]/30 transition-all cursor-help" style={{ height: '85%' }}></div>
          <div className="flex-1 bg-[#353534] rounded-t hover:bg-[#00daf6]/30 transition-all cursor-help" style={{ height: '30%' }}></div>
        </div>

        <div className="flex justify-between mt-4 px-2 text-[10px] font-mono text-[#bac9cd] uppercase tracking-widest">
          <span>00:00</span>
          <span>04:00</span>
          <span>08:00</span>
          <span>12:00</span>
          <span>16:00</span>
          <span>20:00</span>
          <span>23:59</span>
        </div>
      </div>
    </div>
  );
};
