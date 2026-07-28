import React, { useState } from 'react';

interface ArtistsDashboardViewProps {
  onBack?: () => void;
}

export const ArtistsDashboardView: React.FC<ArtistsDashboardViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [selectedArtistId, setSelectedArtistId] = useState('art-1');
  const [idBlurred, setIdBlurred] = useState(true);
  const [reviewNote, setReviewNote] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const applications = [
    {
      id: 'art-1',
      name: 'Elias Melaku',
      email: 'elias.m@zema.et',
      stageName: 'ETHIO-KING',
      submitted: 'Oct 24, 2023',
      submittedAgo: '2 hours ago',
      status: 'Reviewing',
      statusColor: 'bg-[#00daf6] shadow-[0_0_8px_rgba(0,218,246,0.5)]',
      statusText: 'text-[#00daf6]',
      avatar:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuC-037jQlIUJZguoeaXuDwvzJsKLtujVS3ewrruy2QBSK4Qy8wnKQKwd3f1AlDfCY1TsNG7eJlUSAa3pqhcUaVNgw8P-a7XlWrwOcDtEXpW0_M_3gJUPyfWH7ktNy-1rW82LubttUDufTwE84J0S3H9_UK7qyQWt4KGCYFbCoxPGUZUQ7xy5JVYbjdORnibqe2qjaKuZhSyz5iocdYAVEsOQCsRDaGpZAWyAZD-ZOfB_216Q_k094tvtaECP-SrhKTeoK9lmcsX5zk',
      bio: '"Bringing a new wave of electronic-infused Tizita from the heart of Addis Ababa. My music bridges generational gaps by mixing the soul of traditional Ethiopian instruments with modern synth-wave rhythms."',
      idDocImg:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDGSNPafixfRc-d7i74GMcjAbFFZz3cTsDrgGV1DAnHoQ-WtSBL0mehQixriAwXMV8pEZd3e-hHCL8fwC9l610nra_mw54sCpLdffvYavngVV06FjKswNz16pBk63cNZt2US_F0da0Ys1mVk970iScF-p3KX1LTdzzZID-SLQxehDJIzVR90k8XX96aT8zkcWTAI3f3LA20P9LIrDfq9dHd6mE0TCUbOekCuCUCc8rOoML_FY9kNpfgPQzJzXMt5HuTbO6PML9-Cmo',
      faceMatch: '92%',
    },
    {
      id: 'art-2',
      name: 'Sara Tekle',
      email: 'sara.t@mail.com',
      stageName: 'SARA-T',
      submitted: 'Oct 23, 2023',
      submittedAgo: 'Yesterday',
      status: 'Queued',
      statusColor: 'bg-[#bac9cd]/30',
      statusText: 'text-[#bac9cd]',
      avatar:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDbanCJqzwxg_VUzMwu0BYS6m-Yrjsk8WOTvhwZnYZa-9B5FlrliZxPVUTBLcqnPW2_XfgIvApbE1tfQyfmlHypDwEfV9AvrYSNPqs4XU3NQD5-NzX2cqrpvARTmIjq6R2c5kGzJ-BeHdQT1yed2jeESNehPFA_AVc7287nsmPfh-UCdC0NFiYGkRAcUlQQtX2yO-6Z8d_ribH85uJ99FhBKRDJwQX1hEeeHPvpcL014PPZqOdBI6GlHr4vjG9UMwnt-1PIGFF3LKg',
      bio: '"Soulful vocalist specializing in traditional Amharic ballads and modern acoustic compositions. Dedicated to preserving authentic cultural melodies."',
      idDocImg:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDGSNPafixfRc-d7i74GMcjAbFFZz3cTsDrgGV1DAnHoQ-WtSBL0mehQixriAwXMV8pEZd3e-hHCL8fwC9l610nra_mw54sCpLdffvYavngVV06FjKswNz16pBk63cNZt2US_F0da0Ys1mVk970iScF-p3KX1LTdzzZID-SLQxehDJIzVR90k8XX96aT8zkcWTAI3f3LA20P9LIrDfq9dHd6mE0TCUbOekCuCUCc8rOoML_FY9kNpfgPQzJzXMt5HuTbO6PML9-Cmo',
      faceMatch: '96%',
    },
    {
      id: 'art-3',
      name: 'Dawit Yosef',
      email: 'dawit.y@zema.et',
      stageName: 'DAW-IT',
      submitted: 'Oct 23, 2023',
      submittedAgo: 'Yesterday',
      status: 'Queued',
      statusColor: 'bg-[#bac9cd]/30',
      statusText: 'text-[#bac9cd]',
      avatar:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBsC-OOWwvpLRLsLEtuOq1lIVp7Jv0Y7t1ImoS8-8OXbbIgL0Np1XOGFLE3l9p9GoiwW7IS64Lu7Q1XxfToBeoqQSxdqNQ_PBFdFqOjBhzw-d40o64sllyhA1nrSyTLpkvaOi2pJPhpP8hsf1QKIyrBQIX-drA7XlCXTgVQfHA9F1JUsPR7LKRdMh9uJ487aWb0_w9HP8LoLU_A4jWQBDDP_LuNEF-WA-et7tANHgigq8tRl9Zky8gLtH-TD8q-eNhD22uBWPQXic8',
      bio: '"Urban hip-hop producer and performer based in Dire Dawa, blending heavy Afrobeat rhythms with traditional Ethio-groove beats."',
      idDocImg:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDGSNPafixfRc-d7i74GMcjAbFFZz3cTsDrgGV1DAnHoQ-WtSBL0mehQixriAwXMV8pEZd3e-hHCL8fwC9l610nra_mw54sCpLdffvYavngVV06FjKswNz16pBk63cNZt2US_F0da0Ys1mVk970iScF-p3KX1LTdzzZID-SLQxehDJIzVR90k8XX96aT8zkcWTAI3f3LA20P9LIrDfq9dHd6mE0TCUbOekCuCUCc8rOoML_FY9kNpfgPQzJzXMt5HuTbO6PML9-Cmo',
      faceMatch: '89%',
    },
  ];

  const selectedArtist = applications.find((a) => a.id === selectedArtistId) || applications[0];

  return (
    <div className="space-y-8 animate-fadeIn text-[#e5e2e1] font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/30 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium text-[#e5e2e1]">{toastMessage}</span>
        </div>
      )}

      {/* Breadcrumbs & Title */}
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
          <nav className="flex items-center gap-2 font-mono text-[10px] text-[#bac9cd] uppercase mb-1 font-bold">
            <span>Console</span>
            <span className="material-symbols-outlined text-[10px]">chevron_right</span>
            <span>Artist Management</span>
            <span className="material-symbols-outlined text-[10px]">chevron_right</span>
            <span className="text-[#00daf6]">Applications Queue</span>
          </nav>
          <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-[#e5e2e1]">
            Artist Applications
          </h1>
        </div>

        <div className="flex gap-3 font-mono text-xs font-bold uppercase">
          <button
            type="button"
            onClick={() => showToast('Opening Artist Application Filter Drawer...')}
            className="px-4 py-2.5 rounded-full border border-[#3b494c]/40 hover:bg-[#2a2a2a] transition-all flex items-center gap-2 text-[#e5e2e1] cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">filter_list</span>
            <span>Filter</span>
          </button>
          <button
            type="button"
            onClick={() => showToast('Opening Invite Artist Email Modal...')}
            className="px-6 py-2.5 rounded-full bg-[#00daf6] text-[#00363e] flex items-center gap-2 hover:scale-105 active:scale-95 transition-transform cursor-pointer shadow-[0_0_15px_rgba(0,218,246,0.3)]"
          >
            <span className="material-symbols-outlined text-sm">add</span>
            <span>Invite Artist</span>
          </button>
        </div>
      </div>

      {/* Dashboard Layout (Split View) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Application List (8 cols) */}
        <div className="xl:col-span-8 flex flex-col gap-4">
          {/* Tabs */}
          <div className="flex gap-1 p-1 bg-[#201f1f] rounded-xl w-fit font-mono text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('pending')}
              className={`px-5 py-2 rounded-lg flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === 'pending'
                  ? 'bg-[#2a2a2a] text-[#00daf6]'
                  : 'text-[#bac9cd] hover:text-[#e5e2e1]'
              }`}
            >
              <span>Pending</span>
              <span className="bg-[#00daf6] text-[#00363e] text-[10px] px-2 py-0.5 rounded-full">12</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('approved')}
              className={`px-5 py-2 rounded-lg transition-all cursor-pointer ${
                activeTab === 'approved'
                  ? 'bg-[#2a2a2a] text-[#00daf6]'
                  : 'text-[#bac9cd] hover:text-[#e5e2e1]'
              }`}
            >
              Approved
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('rejected')}
              className={`px-5 py-2 rounded-lg transition-all cursor-pointer ${
                activeTab === 'rejected'
                  ? 'bg-[#2a2a2a] text-[#00daf6]'
                  : 'text-[#bac9cd] hover:text-[#e5e2e1]'
              }`}
            >
              Rejected
            </button>
          </div>

          {/* Table Container */}
          <div className="glass-card rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 overflow-hidden flex flex-col min-h-[460px]">
            <table className="w-full text-left border-collapse font-sans">
              <thead>
                <tr className="bg-[#1c1b1b]/60 text-[#bac9cd] font-mono text-[10px] uppercase tracking-widest border-b border-[#3b494c]/20">
                  <th className="px-6 py-4 font-bold">Artist Details</th>
                  <th className="px-6 py-4 font-bold">Stage Name</th>
                  <th className="px-6 py-4 font-bold">Submitted</th>
                  <th className="px-6 py-4 font-bold">Status</th>
                  <th className="px-6 py-4 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3b494c]/10 text-sm">
                {applications.map((app) => {
                  const isSelected = app.id === selectedArtistId;
                  return (
                    <tr
                      key={app.id}
                      onClick={() => setSelectedArtistId(app.id)}
                      className={`transition-colors cursor-pointer border-l-4 ${
                        isSelected
                          ? 'bg-[#00daf6]/5 border-[#00daf6]'
                          : 'hover:bg-white/5 border-transparent'
                      }`}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-[#353534] shrink-0 overflow-hidden border border-[#3b494c]/20">
                            <img className="w-full h-full object-cover" src={app.avatar} alt={app.name} />
                          </div>
                          <div>
                            <p className="font-bold text-[#e5e2e1]">{app.name}</p>
                            <p className="text-xs font-mono text-[#bac9cd]">{app.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-mono font-bold text-[#FFD700]">{app.stageName}</td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-medium text-[#e5e2e1]">{app.submitted}</p>
                        <p className="text-[10px] font-mono text-[#bac9cd] uppercase">{app.submittedAgo}</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className={`w-1.5 h-1.5 rounded-full ${app.statusColor}`}></span>
                          <span className={`text-xs font-mono font-bold uppercase ${app.statusText}`}>
                            {app.status}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedArtistId(app.id);
                            showToast(`Opened review inspection for ${app.name}`);
                          }}
                          className={`px-4 py-1.5 rounded-full text-xs font-mono font-bold transition-all border cursor-pointer ${
                            isSelected
                              ? 'bg-[#00daf6]/10 text-[#00daf6] border-[#00daf6]/30 hover:bg-[#00daf6] hover:text-[#00363e]'
                              : 'border-[#3b494c]/40 text-[#bac9cd] hover:bg-[#00daf6] hover:text-[#00363e]'
                          }`}
                        >
                          Open Review
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Pagination */}
            <div className="mt-auto p-4 flex justify-between items-center bg-[#1c1b1b]/50 border-t border-[#3b494c]/20 font-mono text-xs text-[#bac9cd]">
              <span>Showing 1 to 3 of 124 applications</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => showToast('Previous page')}
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-[#3b494c]/40 hover:bg-[#2a2a2a] transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">chevron_left</span>
                </button>
                <button type="button" className="w-8 h-8 flex items-center justify-center rounded-lg border border-[#00daf6] bg-[#00daf6]/10 text-[#00daf6] font-bold">
                  1
                </button>
                <button
                  type="button"
                  onClick={() => showToast('Page 2')}
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-[#3b494c]/40 hover:bg-[#2a2a2a] transition-colors cursor-pointer"
                >
                  2
                </button>
                <button
                  type="button"
                  onClick={() => showToast('Next page')}
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-[#3b494c]/40 hover:bg-[#2a2a2a] transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">chevron_right</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Review Pane (4 cols) */}
        <div className="xl:col-span-4 glass-card rounded-2xl p-6 bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 border-l-2 border-l-[#00daf6] flex flex-col justify-between space-y-6 shadow-[0_0_50px_-12px_rgba(0,218,246,0.2)]">
          <div>
            <div className="flex justify-between items-start mb-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full border-2 border-[#00daf6] p-0.5 shrink-0">
                  <img
                    className="w-full h-full rounded-full object-cover"
                    src={selectedArtist.avatar}
                    alt={selectedArtist.name}
                  />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-[#e5e2e1]">{selectedArtist.name}</h3>
                  <p className="text-[#FFD700] text-xs font-mono font-bold uppercase tracking-wider">
                    {selectedArtist.stageName}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => showToast('Closed review inspector')}
                className="text-[#bac9cd] hover:text-[#e5e2e1] transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            <div className="space-y-6 max-h-[500px] overflow-y-auto pr-1">
              {/* Artist Bio */}
              <div>
                <label className="text-[10px] font-mono font-bold text-[#00daf6] uppercase tracking-widest block mb-2">
                  Artist Biography
                </label>
                <p className="text-xs leading-relaxed text-[#bac9cd] bg-[#1c1b1b] p-4 rounded-xl border border-[#3b494c]/20">
                  {selectedArtist.bio}
                </p>
              </div>

              {/* ID Verification */}
              <div>
                <label className="text-[10px] font-mono font-bold text-[#00daf6] uppercase tracking-widest block mb-2">
                  Identification Document
                </label>
                <div
                  onClick={() => setIdBlurred(!idBlurred)}
                  className="relative group rounded-xl overflow-hidden border border-[#3b494c]/30 cursor-pointer"
                >
                  <img
                    className={`w-full h-40 object-cover transition-all ${idBlurred ? 'blur-[2px]' : 'blur-0'}`}
                    src={selectedArtist.idDocImg}
                    alt="Government ID Document"
                  />
                  {idBlurred && (
                    <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center">
                      <span className="material-symbols-outlined text-white text-3xl mb-1">
                        visibility_off
                      </span>
                      <span className="text-[10px] font-mono text-white uppercase font-bold">
                        Click to Unblur ID
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2 mt-2 font-mono text-xs">
                  <div className="flex-1 px-3 py-2 bg-[#0e0e0e] border border-[#3b494c]/20 rounded-lg flex items-center justify-between">
                    <span className="text-[10px] text-[#bac9cd]">Document Match</span>
                    <span className="material-symbols-outlined text-[#00daf6] text-sm">check_circle</span>
                  </div>
                  <div className="flex-1 px-3 py-2 bg-[#0e0e0e] border border-[#3b494c]/20 rounded-lg flex items-center justify-between">
                    <span className="text-[10px] text-[#bac9cd]">Face Match</span>
                    <span className="text-[#FFD700] text-[10px] font-bold">{selectedArtist.faceMatch}</span>
                  </div>
                </div>
              </div>

              {/* Decision Logic */}
              <div className="pt-2 border-t border-[#3b494c]/20">
                <label className="text-[10px] font-mono text-[#bac9cd] uppercase font-bold block mb-2">
                  Add Review Notes (Internal Only)
                </label>
                <textarea
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  className="w-full bg-[#0e0e0e] border border-[#3b494c]/30 rounded-xl p-3 text-xs text-[#e5e2e1] focus:border-[#00daf6] focus:outline-none transition-all placeholder:text-[#bac9cd]/30 resize-none"
                  placeholder="e.g. Stage name verified, ID matches photo. Needs better album art before release."
                  rows={3}
                ></textarea>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 flex gap-3 font-mono text-xs font-bold">
            <button
              type="button"
              onClick={() => showToast(`Rejected artist application for ${selectedArtist.name}`)}
              className="flex-1 py-3 px-4 rounded-xl border border-[#ffb4ab]/50 text-[#ffb4ab] hover:bg-[#93000a]/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">block</span>
              <span>Reject</span>
            </button>
            <button
              type="button"
              onClick={() => showToast(`Approved artist application for ${selectedArtist.name}!`)}
              className="flex-[2] py-3 px-4 rounded-xl bg-[#00daf6] text-[#00363e] font-bold hover:scale-[1.02] active:scale-[0.98] transition-transform flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(0,218,246,0.3)] cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">verified</span>
              <span>Approve Artist</span>
            </button>
          </div>
        </div>
      </div>

      {/* Connectivity Badge */}
      <div className="flex justify-end pt-2">
        <div className="flex items-center gap-3 px-4 py-2 bg-[#201f1f]/80 backdrop-blur-md border border-[#3b494c]/30 rounded-full font-mono text-[10px]">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#00daf6] text-sm">cloud_done</span>
            <span className="text-[#e5e2e1] uppercase font-bold">Region: East-AF-1</span>
          </div>
          <div className="w-px h-3 bg-[#3b494c]"></div>
          <div className="flex items-center gap-2">
            <span className="text-[#bac9cd] uppercase font-bold">
              Latency: <span className="text-[#00daf6]">24ms</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
