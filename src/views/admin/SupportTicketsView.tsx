import React, { useState } from 'react';

interface SupportTicketsViewProps {
  onBack?: () => void;
}

export const SupportTicketsView: React.FC<SupportTicketsViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [selectedTicketId, setSelectedTicketId] = useState('TK-8819');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [replyText, setReplyText] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const tickets = [
    {
      id: 'TK-8821',
      user: 'Abebe Bikila',
      avatar:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuB3Xso3NRN7z4t8ZxaNwZaeG1Yuh-tU4IrlxU5hrihY3T5D3ApSID2Evyt-QTCZr8FhXcxcF4tVfwIKsdcY4gikRrkDI6RmFu7JJVmZppDp8AwSXa0vvqEyiBhKTdUFqzqBJlr85OBwRY8SZk7ldjqpza-RAsGRWHlS7eR_m6wtQm0jaKivweeaIM1EvzNy8xrlqpWhjqzb9e0oWFqlC0sh2TFapxApTXMlGs9dr06P2-5DLgdle-f5q6e-ZagaOG9TXoA0h5mI_uM',
      category: 'CDN',
      categoryClass: 'bg-[#00daf6]/20 border border-[#00daf6] text-[#00daf6]',
      priority: 'Urgent',
      priorityColor: 'text-[#ffb4ab]',
      status: 'In Progress',
      statusColor: 'text-[#FFD700]',
      title: 'Addis Edge Node Sync Latency',
      opened: '1h ago',
    },
    {
      id: 'TK-8819',
      user: 'Lwam Tadesse',
      avatar:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCT8SOqE6pvHq-QGitivFxslDxdMHDpzgf2DZ4C_YoFUEsfKsc-FvuTBDFHCxx1CPLJm4nbrFe6aiwWw2iJEalwP5qPXc-Yq8ddw-K5lcu5yo72aLXXOIbrzIlMNOfIchct30YXaQIsCPYeG2ECPvSesQvO0_-DsIESTfGGftrCFcCxu7DrulzPvW8DFqPaR4dggh8TV1hritUD3Dp-UfgYSxSiTBwePzDHRtruQLYT-kx2ibzuuOwH54tqLPi4ELqosXvkfdCG2Eg',
      category: 'ARTIST',
      categoryClass: 'bg-[#FFD700]/20 border border-[#FFD700] text-[#FFD700]',
      priority: 'Normal',
      priorityColor: 'text-[#bac9cd]',
      status: 'Assigned',
      statusColor: 'text-[#bac9cd]',
      title: 'Verification Failed',
      opened: '2h ago',
    },
    {
      id: 'TK-8814',
      user: 'Sami Kebede',
      avatar:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDjiuOFeyPH25mgHCv03BpnyWj4LU0GPqIBa1lf6gF1iQD-_zflsmvb6ZaWSrP5P2uHQuZwBCvHDrZp86Z1uJV73LxlXEOVc8izP2B6MG-rXEVvs3m0hOV3at3g7eMhwicYf2IgaCazT4Y0avLj22Oa73dM6ct-PZStPQGz3EdbDmkqU48ZMpm08wek7BYjBIPzcrkYR2oAaka99UjDs_1pp9XfgaPT02Ua6tCRD-KSapbKdHlKfjlDqQ-DJVQdHqp1yI1NSj-7zzY',
      category: 'BILLING',
      categoryClass: 'bg-[#353534] border border-[#3b494c]/40 text-[#bac9cd]',
      priority: 'Low',
      priorityColor: 'text-[#bac9cd]/50',
      status: 'Resolved',
      statusColor: 'text-[#00daf6]',
      title: 'Subscription Auto-Renewal Inquiry',
      opened: '5h ago',
    },
    {
      id: 'TK-8805',
      user: 'Dawit Mengistu',
      avatar: '',
      category: 'CDN',
      categoryClass: 'bg-[#00daf6]/20 border border-[#00daf6] text-[#00daf6]',
      priority: 'Normal',
      priorityColor: 'text-[#bac9cd]',
      status: 'Assigned',
      statusColor: 'text-[#bac9cd]',
      title: 'FLAC Audio Buffering Issue',
      opened: '1d ago',
    },
    {
      id: 'TK-8801',
      user: 'Tigist G. Studio',
      avatar: '',
      category: 'ARTIST',
      categoryClass: 'bg-[#FFD700]/20 border border-[#FFD700] text-[#FFD700]',
      priority: 'Urgent',
      priorityColor: 'text-[#ffb4ab]',
      status: 'In Progress',
      statusColor: 'text-[#FFD700]',
      title: 'Royalty Payout Receipt Discrepancy',
      opened: '1d ago',
    },
  ];

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) || tickets[1];

  const filteredTickets = tickets.filter((t) => {
    const matchesSearch =
      t.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.title.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
    return true;
  });

  const handleSendReply = () => {
    if (!replyText.trim()) {
      showToast('Please type a response before sending.');
      return;
    }
    showToast(`Response transmitted for ticket #${selectedTicket.id}`);
    setReplyText('');
  };

  return (
    <div className="h-screen w-full flex flex-col p-6 overflow-hidden bg-[#0b0b0b] text-[#e5e2e1] font-sans antialiased selection:bg-[#00daf6] selection:text-[#00363e]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/40 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm text-[#e5e2e1]">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Header Section */}
      <header className="flex justify-between items-center mb-6 shrink-0">
        <div className="flex items-center gap-4">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/30 text-xs font-bold hover:bg-[#00daf6]/20 transition-all cursor-pointer mr-2"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              <span>Back to Dashboard</span>
            </button>
          )}

          <div className="w-10 h-10 rounded-lg bg-[#00daf6] flex items-center justify-center">
            <span className="material-symbols-outlined text-[#00363e] font-bold">confirmation_number</span>
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#e5e2e1]">Support Tickets</h1>
            <p className="text-xs text-[#bac9cd] opacity-70 font-mono">Zema Internal Ops &amp; Maintenance</p>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="flex gap-6 items-center">
          <div className="flex flex-col items-end font-mono">
            <span className="text-[10px] text-[#00daf6] uppercase font-bold">AVG RESPONSE</span>
            <span className="text-xl font-bold text-[#e5e2e1]">14m</span>
          </div>
          <div className="h-8 w-[1px] bg-[#3b494c]/40"></div>
          <div className="flex flex-col items-end font-mono">
            <span className="text-[10px] text-[#FFD700] uppercase font-bold">UNASSIGNED</span>
            <span className="text-xl font-bold text-[#e5e2e1]">08</span>
          </div>
        </div>
      </header>

      <main className="flex-1 flex gap-6 overflow-hidden">
        {/* Left: Ticket List (The Grid) */}
        <section className="flex-[1.5] flex flex-col gap-4 overflow-hidden">
          {/* Controls */}
          <div className="flex gap-3 items-center">
            {/* Search Bar */}
            <div className="flex-1 relative">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[#bac9cd]">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Ticket ID, User, or Artist..."
                className="w-full bg-[#0e0e0e] border border-[#3b494c]/40 rounded-full py-2.5 pl-12 pr-6 focus:outline-none focus:border-[#00daf6] text-xs text-[#e5e2e1] placeholder:text-[#bac9cd]"
              />
            </div>

            {/* Filter Category */}
            <div className="flex gap-1 p-1 bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 rounded-full font-mono text-[10px] font-bold">
              {['ALL', 'CDN', 'ARTIST', 'BILLING'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-full transition-all cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-[#00daf6] text-[#00363e]'
                      : 'text-[#bac9cd] hover:bg-[#353534]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Filter Priority */}
            <button
              type="button"
              onClick={() => showToast('Filtered by Urgent priority')}
              className="p-2.5 bg-[#201f1f]/60 border border-[#3b494c]/30 rounded-lg hover:border-[#00daf6] transition-colors cursor-pointer text-[#ffb4ab]"
              title="Urgent Priority Filter"
            >
              <span className="material-symbols-outlined text-[18px]">priority_high</span>
            </button>
          </div>

          {/* High-Density Table Container */}
          <div className="flex-1 glass-card rounded-xl overflow-hidden flex flex-col bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
            <div className="overflow-y-auto custom-scrollbar flex-1">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-[#1c1b1b] z-10 border-b border-[#3b494c]/40 font-mono text-[10px] uppercase text-[#bac9cd]">
                  <tr>
                    <th className="px-6 py-3 font-bold">Ticket ID</th>
                    <th className="px-6 py-3 font-bold">User</th>
                    <th className="px-6 py-3 font-bold">Category</th>
                    <th className="px-6 py-3 font-bold">Priority</th>
                    <th className="px-6 py-3 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3b494c]/20 text-xs">
                  {filteredTickets.map((row) => {
                    const isSelected = row.id === selectedTicketId;
                    return (
                      <tr
                        key={row.id}
                        onClick={() => setSelectedTicketId(row.id)}
                        className={`cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-[#00daf6]/10 border-l-4 border-l-[#00daf6]'
                            : 'hover:bg-[#00daf6]/[0.05]'
                        }`}
                      >
                        <td className="px-6 py-4 font-mono font-bold text-[#00daf6]">{row.id}</td>
                        <td className="px-6 py-4 flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#353534] border border-[#3b494c]/30 overflow-hidden flex items-center justify-center text-[#00daf6] shrink-0 font-bold">
                            {row.avatar ? (
                              <img className="w-full h-full object-cover" src={row.avatar} alt={row.user} />
                            ) : (
                              <span className="material-symbols-outlined text-[18px]">account_circle</span>
                            )}
                          </div>
                          <span className="font-medium text-[#e5e2e1]">{row.user}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 font-mono text-[10px] font-bold rounded uppercase ${row.categoryClass}`}>
                            {row.category}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`flex items-center gap-1 font-mono text-[10px] font-bold uppercase ${row.priorityColor}`}>
                            {row.priority === 'Urgent' && (
                              <span className="material-symbols-outlined text-[14px]">error</span>
                            )}
                            {row.priority}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`font-mono text-[10px] font-bold uppercase ${row.statusColor}`}>
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Right: Detail Panel */}
        <aside className="flex-1 flex flex-col glass-card rounded-xl overflow-hidden bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
          <div className="p-6 border-b border-[#3b494c]/30 bg-[#0e0e0e]/80">
            <div className="flex justify-between items-start mb-4">
              <div>
                <span className="font-mono text-xs font-bold text-[#00daf6] mb-1 block">
                  #{selectedTicket.id}
                </span>
                <h2 className="text-xl font-bold text-[#e5e2e1]">{selectedTicket.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => showToast('Opening ticket action menu')}
                className="p-2 rounded-lg bg-[#2a2a2a] hover:text-[#00daf6] transition-colors text-[#bac9cd] cursor-pointer"
              >
                <span className="material-symbols-outlined">more_vert</span>
              </button>
            </div>
            <div className="flex gap-4 font-mono text-xs text-[#bac9cd]">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px]">person</span>
                <span>{selectedTicket.user}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px]">schedule</span>
                <span>Opened {selectedTicket.opened}</span>
              </div>
            </div>
          </div>

          {/* Chat History */}
          <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 custom-scrollbar bg-[#131313]/60">
            {/* User Message */}
            <div className="flex gap-4 items-start max-w-[90%]">
              <div className="w-8 h-8 rounded-full bg-[#353534] border border-[#3b494c]/30 shrink-0 overflow-hidden">
                <img
                  className="w-full h-full object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuCBSNdcKa-DsWD5FT-_o3y-zpeu2u6WQJfa0iBtePiWjA39sfk79SlR7Oj04fiQPGDMnx3DBg33yn2G_RbBKDE5FvxzCAas4e_LmKJBEaDhTWEzdEoGsGH0JdJi6dVfUlua0fBIoJBhfRqSdHfLkiHwQ-GCDWA2qR30oAKFPSv9z-ELUTU0SmY3om7W9PtlmvmxnVf6JwgEwfPqlAsaas8Fc7vUYlHxTC3oRkkrtyez68Xghll_rzObDw2NsmQOnp0-PV5_qEy0gMg"
                  alt="Lwam Tadesse"
                />
              </div>
              <div className="p-4 rounded-2xl bg-[#2a2a2a] rounded-tl-none border border-[#3b494c]/30 text-sm text-[#e5e2e1] leading-relaxed">
                <p>
                  Hello, I'm trying to upload my new single "Adwa Soul" but the verification system keeps rejecting my ID photo. I've tried 3 times now with clear lighting. Can you assist?
                </p>
                <span className="text-[10px] font-mono text-[#bac9cd] mt-2 block uppercase">10:45 AM</span>
              </div>
            </div>

            {/* Internal Note */}
            <div className="p-4 rounded-xl border border-[#FFD700]/20 bg-[#FFD700]/5 flex gap-3">
              <span className="material-symbols-outlined text-[#FFD700]">description</span>
              <div>
                <p className="font-mono text-xs font-bold text-[#FFD700] uppercase mb-1">Internal Note</p>
                <p className="text-xs text-[#bac9cd] leading-relaxed">
                  ID scan quality is high, but the facial recognition matching score is only 64% due to the heavy shadows in the profile photo. Recommending manual override.
                </p>
                <span className="text-[10px] font-mono text-[#bac9cd]/60 mt-1 block">
                  By Admin: Yohannes M. • 11:15 AM
                </span>
              </div>
            </div>

            {/* Admin Response */}
            <div className="flex gap-4 items-start self-end max-w-[90%] text-right flex-row-reverse">
              <div className="w-8 h-8 rounded-full bg-[#00daf6] text-[#00363e] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px]">support_agent</span>
              </div>
              <div className="p-4 rounded-2xl bg-[#00daf6]/20 border border-[#00daf6]/40 text-[#a2efff] rounded-tr-none text-sm leading-relaxed text-left">
                <p>
                  Hi Lwam, I've reviewed your scans. I'll pass this to our Tier 3 security team for a manual override. You should be cleared in about 15 minutes.
                </p>
                <span className="text-[10px] font-mono text-[#00daf6] mt-2 block uppercase text-right">
                  11:30 AM
                </span>
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="p-6 border-t border-[#3b494c]/30 bg-[#0e0e0e]/80">
            <div className="flex gap-2 mb-4 font-mono text-xs font-bold">
              <button
                type="button"
                onClick={() => showToast('Internal note saved to case history')}
                className="flex-1 py-3 bg-[#2a2a2a] rounded-lg hover:bg-[#353534] transition-all flex items-center justify-center gap-2 text-[#e5e2e1] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">sticky_note_2</span> Internal Note
              </button>
              <button
                type="button"
                onClick={() => showToast('Reassigned ticket to Senior Moderator queue')}
                className="flex-1 py-3 bg-[#2a2a2a] rounded-lg hover:bg-[#353534] transition-all flex items-center justify-center gap-2 text-[#e5e2e1] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">assignment_ind</span> Reassign
              </button>
            </div>
            <div className="relative">
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="w-full bg-[#1c1b1b] border border-[#3b494c]/40 rounded-xl p-4 focus:outline-none focus:border-[#00daf6] text-xs text-[#e5e2e1] placeholder:text-[#bac9cd] resize-none pr-12"
                placeholder="Type your response to the user..."
                rows={3}
              ></textarea>
              <button
                type="button"
                onClick={handleSendReply}
                className="absolute bottom-4 right-4 bg-[#00daf6] text-[#00363e] p-2 rounded-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined">send</span>
              </button>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
};
