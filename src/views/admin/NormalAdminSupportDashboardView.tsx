import React, { useState, useEffect, useRef } from 'react';
import { SupportTicketsView } from './SupportTicketsView';
import { GuidelinesView } from './GuidelinesView';
import { SystemStatusDashboardView } from './SystemStatusDashboardView';
import { ModerationOpsView } from './ModerationOpsView';

interface NormalAdminSupportDashboardViewProps {
  onBack?: () => void;
}

export const NormalAdminSupportDashboardView: React.FC<NormalAdminSupportDashboardViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState('System Health');
  const [ticketPriority, setTicketPriority] = useState('Normal');
  const [ticketDescription, setTicketDescription] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [activeCategory, setActiveCategory] = useState('all');

  const [tickets, setTickets] = useState([
    {
      id: 'TK-8842',
      title: 'CDN Latency in Addis Hub',
      category: 'System Health',
      priority: 'Critical',
      opened: '2h ago',
      assigned: true,
      urgent: true,
      avatars: [
        'https://lh3.googleusercontent.com/aida-public/AB6AXuAoBKpOt4-QF2a6fTgGLkN4-JkkLSjl82Ad3o4vorjMdz19E4b57zMzsb9-LCm7Gtxc-h8GnHR0268GwXi2B39FuE3TLsA2-HU6rWzQeXd4ESdp9Qazcsxx0PT7_lljfiqLo65pCbhPk-M4kMjaMBnyB0IYhx2OG44AqJOyV7yY7VbhL9E-oEIfLgudlHIu6wkh2vtX5tt4kZi6t0zr3qFyUbUPBvmpHeqFgmjKLo3P0c6aSAy7lSk_Ssewuzfnr4aVxuSZHN6ThmE',
        'https://lh3.googleusercontent.com/aida-public/AB6AXuC4eOaj3tB4IBaclosy8CfjYpxfkhJpM8dMylMswgO6hf7dEiUK3W83EP8WGTzR1TBas5iNrJowPbg92GLOGUPg8KPWIMvQgTLko7u997o3dAr0Qi87Dy-PSVG-m83zS6ETwv8KhikHQTlwAhr9KOMyAbuoAtdYsOiF5M2VNL-pLFL-8lzWWJkkqXa0Z_6h_BqV1VeXEk2uHO3gxdnSWI2KF0RzbpOkDVoZBcSNQmcEkt4ezRGxtsQqaBs1he-iYnOQMhRlG_kajkI',
      ],
    },
    {
      id: 'TK-8839',
      title: 'Artist Profile Verification Error',
      category: 'Moderation',
      priority: 'Normal',
      opened: '5h ago',
      assigned: true,
      urgent: false,
      avatars: [
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCvlv6jadXVj2xsAWzc5rHBQAPnh7TyLCifmlpG1kcD5afhIrMPiAMps_cBsM1DDgZFjsGUjbquZVcPP2r_gAoXdMlBvU071yrRd58XE57XZOPl5ajJIa3_DYCdvsce20TdJOBv_UjZ4lmwn97Zjre36b6vkXPyVzI_KFoTYhwKqqn0d4YxnpJSdYb6lUtDcNVxTvaFfjgxAUpW5gv05Q38T3aPnjsCKF3Cq9r3nJx_4XAmoOJiaEPtiaPrp9Xh25enErG20USxtiM',
      ],
    },
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim()) {
      showToast('Please enter a ticket subject');
      return;
    }
    const newId = `TK-${Math.floor(8000 + Math.random() * 1000)}`;
    const newTicket = {
      id: newId,
      title: ticketSubject,
      category: ticketCategory,
      priority: ticketPriority,
      opened: 'Just now',
      assigned: false,
      urgent: ticketPriority === 'Critical',
      avatars: [
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBLSUXm4_ALMJRF6unEeGWRZ2QkQhRPC1V82OgUMsM785nkYXGfc_kIfBcQVeDj9_MTn05hBEwbe12n30U8Yfvu5GScgGMJsrhlVvHoD00coXKvPzR0nayTPsCC_n2-axd4b_eq3BL-bWuWfId0F42wRYSFmU-eOJMfntb7GRQQhx6pnPKayBRxiSZ2VkqB8KVBNJvLh3uHkxN-xGahg6NXMJvH4sNXzc4q6FnPXKGblA7b4PB8L46ufk97MwX37A3iaohZu2V7g-8',
      ],
    };
    setTickets([newTicket, ...tickets]);
    showToast(`Support ticket #${newId} submitted successfully!`);
    setTicketSubject('');
    setTicketDescription('');
    setIsTicketModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[60] bg-[#0b0b0b] text-[#e5e2e1] font-sans overflow-y-auto selection:bg-[#00daf6] selection:text-[#00363e]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/40 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm text-[#e5e2e1]">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Top Header Bar */}
      <header className="sticky top-0 z-50 flex justify-between items-center px-6 h-16 bg-[#201f1f]/80 backdrop-blur-xl border-b border-[#3b494c]/30">
        <div className="flex items-center gap-6">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/30 text-xs font-bold hover:bg-[#00daf6]/20 transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              <span>Back to Dashboard</span>
            </button>
          )}
          <span className="text-xl font-black text-[#00daf6] tracking-tighter">ZEMA ADMIN</span>
          <div className="hidden md:flex gap-4 text-sm font-medium">
            <button
              type="button"
              onClick={() => showToast('Navigating to Support Dashboard Overview...')}
              aria-label="Dashboard navigation link"
              className="text-[#bac9cd] hover:text-[#00daf6] transition-colors cursor-pointer"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => showToast('Checking Platform Live Operational Status...')}
              aria-label="Status navigation link"
              className="text-[#bac9cd] hover:text-[#00daf6] transition-colors cursor-pointer"
            >
              Status
            </button>
            <button
              type="button"
              onClick={() => showToast('Viewing Admin Operational Guidelines...')}
              aria-label="Guidelines navigation link"
              className="text-[#00daf6] font-bold border-b-2 border-[#00daf6] pb-1 cursor-pointer"
            >
              Guidelines
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div
            onClick={() => showToast('No unread notifications')}
            className="relative cursor-pointer group"
          >
            <span className="material-symbols-outlined text-[#bac9cd] group-hover:text-[#00daf6] transition-colors">
              notifications
            </span>
            <span className="absolute top-0 right-0 w-2 h-2 bg-[#FFD700] rounded-full border-2 border-[#131313]"></span>
          </div>
          <span
            onClick={() => showToast('Opening Support Preferences...')}
            className="material-symbols-outlined text-[#bac9cd] hover:text-[#00daf6] cursor-pointer transition-colors"
          >
            settings
          </span>
          <div className="w-8 h-8 rounded-full overflow-hidden border border-[#3b494c]/30 cursor-pointer active:scale-95 transition-transform">
            <img
              className="w-full h-full object-cover"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuBLSUXm4_ALMJRF6unEeGWRZ2QkQhRPC1V82OgUMsM785nkYXGfc_kIfBcQVeDj9_MTn05hBEwbe12n30U8Yfvu5GScgGMJsrhlVvHoD00coXKvPzR0nayTPsCC_n2-axd4b_eq3BL-bWuWfId0F42wRYSFmU-eOJMfntb7GRQQhx6pnPKayBRxiSZ2VkqB8KVBNJvLh3uHkxN-xGahg6NXMJvH4sNXzc4q6FnPXKGblA7b4PB8L46ufk97MwX37A3iaohZu2V7g-8"
              alt="Admin Profile"
            />
          </div>
        </div>
      </header>

      {/* Main Container Layout */}
      <div className="flex min-h-[calc(100vh-4rem)]">
        {/* Left Side Navigation */}
        <nav className="hidden md:flex flex-col w-64 bg-[#0e0e0e] border-r border-[#3b494c]/30 p-4 shrink-0 justify-between">
          <div className="space-y-4">
            <div className="px-2 mb-6">
              <p className="font-mono text-[10px] text-[#00daf6] uppercase tracking-widest opacity-70 font-bold">
                Admin Ops
              </p>
              <p className="font-bold text-base text-[#e5e2e1]">Tier 3 Support</p>
            </div>

            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('all');
                  showToast('Viewing Knowledge Base');
                }}
                className={`w-full flex items-center gap-3 p-3 rounded-lg font-mono text-xs uppercase font-bold transition-all cursor-pointer text-left ${activeCategory === 'all'
                  ? 'text-[#00daf6] border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                  : 'text-[#bac9cd] hover:text-[#e5e2e1] hover:bg-[#2a2a2a]'
                  }`}
              >
                <span className="material-symbols-outlined">menu_book</span>
                <span>Knowledge Base</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveCategory('tickets')}
                className={`w-full flex items-center gap-3 p-3 rounded-lg font-mono text-xs uppercase font-bold transition-all cursor-pointer text-left ${activeCategory === 'tickets'
                    ? 'text-[#00daf6] border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                    : 'text-[#bac9cd] hover:text-[#e5e2e1] hover:bg-[#2a2a2a]'
                  }`}
              >
                <span className="material-symbols-outlined">confirmation_number</span>
                <span>Support Tickets</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveCategory('moderation')}
                className={`w-full flex items-center gap-3 p-3 rounded-lg font-mono text-xs uppercase font-bold transition-all cursor-pointer text-left ${activeCategory === 'moderation'
                    ? 'text-[#00daf6] border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                    : 'text-[#bac9cd] hover:text-[#e5e2e1] hover:bg-[#2a2a2a]'
                  }`}
              >
                <span className="material-symbols-outlined">gavel</span>
                <span>Moderation</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveCategory('health')}
                className={`w-full flex items-center gap-3 p-3 rounded-lg font-mono text-xs uppercase font-bold transition-all cursor-pointer text-left ${activeCategory === 'health'
                    ? 'text-[#00daf6] border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                    : 'text-[#bac9cd] hover:text-[#e5e2e1] hover:bg-[#2a2a2a]'
                  }`}
              >
                <span className="material-symbols-outlined">analytics</span>
                <span>System Health</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveCategory('guidelines')}
                className={`w-full flex items-center gap-3 p-3 rounded-lg font-mono text-xs uppercase font-bold transition-all cursor-pointer text-left ${activeCategory === 'guidelines'
                    ? 'text-[#00daf6] border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                    : 'text-[#bac9cd] hover:text-[#e5e2e1] hover:bg-[#2a2a2a]'
                  }`}
              >
                <span className="material-symbols-outlined">policy</span>
                <span>Guidelines</span>
              </button>
            </div>
          </div>

          <div className="pt-6 border-t border-[#3b494c]/30 space-y-3">
            <button
              type="button"
              onClick={() => setIsTicketModalOpen(true)}
              className="w-full py-3 px-4 bg-[#00daf6] text-[#00363e] font-bold rounded-lg mb-2 flex items-center justify-center gap-2 hover:scale-105 transition-transform active:scale-95 cursor-pointer font-mono text-xs uppercase shadow-[0_0_15px_rgba(0,218,246,0.3)]"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              <span>Create Ticket</span>
            </button>

            <button
              type="button"
              onClick={() => showToast('Opening Internal Staff Documentation...')}
              className="w-full flex items-center gap-3 p-2 text-[#bac9cd] hover:text-[#00daf6] transition-colors font-mono text-xs text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">description</span>
              <span>Documentation</span>
            </button>

            <button
              type="button"
              onClick={() => showToast('Opening Legal & Compliance Center...')}
              className="w-full flex items-center gap-3 p-2 text-[#bac9cd] hover:text-[#00daf6] transition-colors font-mono text-xs text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">balance</span>
              <span>Legal</span>
            </button>
          </div>
        </nav>

        {/* Main Content Area */}
        {activeCategory === 'tickets' ? (
          <div className="flex-1">
            <SupportTicketsView onBack={() => setActiveCategory('all')} />
          </div>
        ) : activeCategory === 'guidelines' ? (
          <div className="flex-1">
            <GuidelinesView onBack={() => setActiveCategory('all')} />
          </div>
        ) : activeCategory === 'health' ? (
          <div className="flex-1">
            <SystemStatusDashboardView onBack={() => setActiveCategory('all')} />
          </div>
        ) : activeCategory === 'moderation' ? (
          <div className="flex-1">
            <ModerationOpsView onBack={() => setActiveCategory('all')} />
          </div>
        ) : (
          <main className="flex-1 p-6 md:p-8 bg-[#131313] min-h-screen">
            <div className="max-w-7xl mx-auto space-y-8">
              {/* Hero Search Section */}
              <section>
                <div className="relative overflow-hidden rounded-2xl p-6 md:p-8 bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
                  <div className="relative z-10 max-w-2xl">
                    <h1 className="text-3xl md:text-5xl font-black text-[#e5e2e1] mb-2 tracking-tight">
                      How can we help, Admin?
                    </h1>
                    <p className="text-[#bac9cd] text-sm md:text-base mb-6">
                      Search the knowledge base for moderation protocols, technical troubleshooting, or system status.
                    </p>
                    <div className="relative group">
                      <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[#00daf6]">
                        search
                      </span>
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search keywords (e.g. 'Copyright', 'API Timeout')..."
                        className="w-full bg-[#2a2a2a] border border-[#3b494c]/40 rounded-full py-4 pl-12 pr-24 text-[#e5e2e1] focus:outline-none focus:border-[#00daf6] focus:ring-1 focus:ring-[#00daf6] transition-all placeholder:text-[#bac9cd] text-sm"
                      />
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 flex gap-1 pointer-events-none">
                        <kbd className="px-2 py-1 bg-[#353534] rounded text-[10px] text-[#bac9cd] font-mono font-bold">
                          CTRL
                        </kbd>
                        <kbd className="px-2 py-1 bg-[#353534] rounded text-[10px] text-[#bac9cd] font-mono font-bold">
                          K
                        </kbd>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Bento Grid Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Knowledge Base Categories (8 cols) */}
                <div className="lg:col-span-8 flex flex-col gap-6">
                  <div className="flex justify-between items-end px-1">
                    <h2 className="text-2xl font-bold text-[#e5e2e1]">Knowledge Base</h2>
                    <button
                      type="button"
                      onClick={() => showToast('Opening all 142 documentation articles...')}
                      className="font-mono text-xs text-[#00daf6] hover:underline uppercase tracking-widest font-bold cursor-pointer"
                    >
                      Browse All Docs
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Card 1 */}
                    <div
                      onClick={() => setActiveCategory('guidelines')}
                      className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:border-[#00daf6]/30 hover:-translate-y-1 transition-all cursor-pointer group"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="p-3 rounded-xl bg-[#00daf6]/10 text-[#00daf6]">
                          <span className="material-symbols-outlined text-2xl">gavel</span>
                        </div>
                        <span className="material-symbols-outlined text-[#bac9cd] group-hover:text-[#00daf6] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all">
                          north_east
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-[#e5e2e1] mb-2">Moderation Guidelines</h3>
                      <p className="text-xs text-[#bac9cd] mb-4 leading-relaxed">
                        Official protocols for content take-downs, user strikes, and community safety standard enforcement.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <span className="px-2.5 py-1 bg-[#353534] rounded-full font-mono text-[10px] font-bold text-[#00daf6]">
                          #STRIKES
                        </span>
                        <span className="px-2.5 py-1 bg-[#353534] rounded-full font-mono text-[10px] font-bold text-[#00daf6]">
                          #SAFETY
                        </span>
                      </div>
                    </div>

                    {/* Card 2 */}
                    <div
                      onClick={() => showToast('Viewing Technical Troubleshooting article')}
                      className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:border-[#00daf6]/30 hover:-translate-y-1 transition-all cursor-pointer group"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="p-3 rounded-xl bg-[#00daf6]/10 text-[#00daf6]">
                          <span className="material-symbols-outlined text-2xl">terminal</span>
                        </div>
                        <span className="material-symbols-outlined text-[#bac9cd] group-hover:text-[#00daf6] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all">
                          north_east
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-[#e5e2e1] mb-2">Technical Troubleshooting</h3>
                      <p className="text-xs text-[#bac9cd] mb-4 leading-relaxed">
                        Diagnostic steps for CDN latency issues, caching errors, and localized database sync failures.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <span className="px-2.5 py-1 bg-[#353534] rounded-full font-mono text-[10px] font-bold text-[#00daf6]">
                          #CDN
                        </span>
                        <span className="px-2.5 py-1 bg-[#353534] rounded-full font-mono text-[10px] font-bold text-[#00daf6]">
                          #DB_SYNC
                        </span>
                      </div>
                    </div>

                    {/* Card 3 */}
                    <div
                      onClick={() => showToast('Viewing Copyright Protocols article')}
                      className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:border-[#00daf6]/30 hover:-translate-y-1 transition-all cursor-pointer group"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="p-3 rounded-xl bg-[#00daf6]/10 text-[#00daf6]">
                          <span className="material-symbols-outlined text-2xl">copyright</span>
                        </div>
                        <span className="material-symbols-outlined text-[#bac9cd] group-hover:text-[#00daf6] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all">
                          north_east
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-[#e5e2e1] mb-2">Copyright Protocols</h3>
                      <p className="text-xs text-[#bac9cd] mb-4 leading-relaxed">
                        Legal workflows for processing licensing disputes and artist verification in the Zema ecosystem.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <span className="px-2.5 py-1 bg-[#353534] rounded-full font-mono text-[10px] font-bold text-[#00daf6]">
                          #LEGAL
                        </span>
                        <span className="px-2.5 py-1 bg-[#353534] rounded-full font-mono text-[10px] font-bold text-[#00daf6]">
                          #DMCA
                        </span>
                      </div>
                    </div>

                    {/* Card 4 */}
                    <div
                      onClick={() => showToast('Viewing Security & Access article')}
                      className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:border-[#00daf6]/30 hover:-translate-y-1 transition-all cursor-pointer group"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="p-3 rounded-xl bg-[#00daf6]/10 text-[#00daf6]">
                          <span className="material-symbols-outlined text-2xl">security</span>
                        </div>
                        <span className="material-symbols-outlined text-[#bac9cd] group-hover:text-[#00daf6] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all">
                          north_east
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-[#e5e2e1] mb-2">Security &amp; Access</h3>
                      <p className="text-xs text-[#bac9cd] mb-4 leading-relaxed">
                        Internal security best practices, MFA management, and role-based access control (RBAC) audits.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <span className="px-2.5 py-1 bg-[#353534] rounded-full font-mono text-[10px] font-bold text-[#00daf6]">
                          #AUTH
                        </span>
                        <span className="px-2.5 py-1 bg-[#353534] rounded-full font-mono text-[10px] font-bold text-[#00daf6]">
                          #RBAC
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Support Tickets Module */}
                  <div className="glass-card rounded-2xl overflow-hidden bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 mt-2">
                    <div className="p-4 border-b border-[#3b494c]/30 flex justify-between items-center bg-[#1c1b1b]/50">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[#00daf6]">confirmation_number</span>
                        <h2 className="text-base font-bold text-[#e5e2e1]">Active Support Tickets</h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => showToast('Fetching all active support ticket queues...')}
                        className="px-3 py-1 bg-[#353534] border border-[#3b494c]/40 rounded font-mono text-[10px] font-bold hover:bg-[#2a2a2a] transition-colors text-[#e5e2e1] cursor-pointer"
                      >
                        View All
                      </button>
                    </div>
                    <div className="divide-y divide-[#3b494c]/20">
                      {tickets.map((t) => (
                        <div
                          key={t.id}
                          onClick={() => showToast(`Opening ticket #${t.id}: ${t.title}`)}
                          className="p-4 hover:bg-[#2a2a2a]/60 transition-colors flex items-center justify-between group cursor-pointer"
                        >
                          <div className="flex items-center gap-4">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center ${t.urgent ? 'bg-[#93000a]/20 text-[#ffb4ab]' : 'bg-[#00daf6]/10 text-[#00daf6]'
                                }`}
                            >
                              <span
                                className="material-symbols-outlined text-xl"
                                style={{ fontVariationSettings: "'FILL' 1" }}
                              >
                                {t.urgent ? 'priority_high' : 'info'}
                              </span>
                            </div>
                            <div>
                              <p className="font-bold text-sm text-[#e5e2e1] group-hover:text-[#00daf6] transition-colors">
                                #{t.id}: {t.title}
                              </p>
                              <p className="font-mono text-[10px] text-[#bac9cd] uppercase mt-0.5">
                                {t.category} • {t.priority} • Opened {t.opened}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="hidden md:flex -space-x-2">
                              {t.avatars.map((img, idx) => (
                                <img
                                  key={idx}
                                  className="w-6 h-6 rounded-full border-2 border-[#131313] object-cover"
                                  src={img}
                                  alt="Assignee avatar"
                                />
                              ))}
                            </div>
                            {t.urgent ? (
                              <span className="px-2 py-0.5 bg-[#93000a] text-[#ffb4ab] rounded font-mono text-[9px] font-bold uppercase">
                                Urgent
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 bg-[#353534] text-[#bac9cd] rounded font-mono text-[9px] font-bold uppercase">
                                Assigned
                              </span>
                            )}
                            <span className="material-symbols-outlined text-[#bac9cd]">chevron_right</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Sidebar Widgets (4 cols) */}
                <div className="lg:col-span-4 flex flex-col gap-6">
                  {/* System Health Widget */}
                  <div
                    onClick={() => setActiveCategory('health')}
                    className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 hover:border-[#00daf6]/40 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-base font-bold text-[#e5e2e1] flex items-center gap-2">
                        <span className="material-symbols-outlined text-[#00daf6]">analytics</span>
                        System Health
                      </h2>
                      <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 rounded-full font-mono text-[10px] font-bold flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                        OPERATIONAL
                      </span>
                    </div>
                    <div className="space-y-3">
                      <div className="p-3 bg-[#2a2a2a] rounded-xl border border-[#3b494c]/30 flex items-center justify-between">
                        <div>
                          <p className="font-mono text-xs font-bold text-[#e5e2e1]">CDN Node 01</p>
                          <p className="text-[10px] text-[#bac9cd]">Addis Ababa Cluster</p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-xs font-bold text-[#00daf6]">24ms</p>
                          <p className="text-[10px] text-emerald-400 font-bold">99.9%</p>
                        </div>
                      </div>

                      <div className="p-3 bg-[#2a2a2a] rounded-xl border border-[#3b494c]/30 flex items-center justify-between">
                        <div>
                          <p className="font-mono text-xs font-bold text-[#e5e2e1]">Master DB</p>
                          <p className="text-[10px] text-[#bac9cd]">Syncing: Primary</p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-xs font-bold text-[#00daf6]">3ms</p>
                          <p className="text-[10px] text-emerald-400 font-bold">Stable</p>
                        </div>
                      </div>

                      <div className="p-3 bg-[#2a2a2a] rounded-xl border border-[#3b494c]/30 flex items-center justify-between">
                        <div>
                          <p className="font-mono text-xs font-bold text-[#e5e2e1]">API Gateway</p>
                          <p className="text-[10px] text-[#bac9cd]">Global Ingress</p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-xs font-bold text-[#FFD700]">410ms</p>
                          <p className="text-[10px] text-[#FFD700] font-bold">Degraded</p>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => showToast('Opening Detailed Infrastructure Telemetry Page...')}
                      className="w-full mt-4 py-2.5 border border-[#3b494c]/40 rounded-xl font-mono text-xs font-bold text-[#bac9cd] hover:border-[#00daf6] hover:text-[#00daf6] transition-all uppercase cursor-pointer"
                    >
                      Detailed Status Page
                    </button>
                  </div>

                  {/* Quick Links Widget */}
                  <div className="glass-card p-6 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
                    <h2 className="text-base font-bold text-[#e5e2e1] mb-4 flex items-center gap-2">
                      <span className="material-symbols-outlined text-[#00daf6]">link</span>
                      Quick Links
                    </h2>
                    <ul className="space-y-2 font-mono text-xs">
                      <li>
                        <button
                          type="button"
                          onClick={() => showToast('Opening Internal Staff Wiki...')}
                          className="w-full flex items-center justify-between p-2 hover:bg-[#2a2a2a] rounded-lg transition-colors group cursor-pointer text-left"
                        >
                          <span className="text-[#bac9cd] group-hover:text-[#e5e2e1]">Internal Staff Wiki</span>
                          <span className="material-symbols-outlined text-xs text-[#bac9cd] group-hover:text-[#00daf6]">
                            open_in_new
                          </span>
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => showToast('Opening Staff Directory...')}
                          className="w-full flex items-center justify-between p-2 hover:bg-[#2a2a2a] rounded-lg transition-colors group cursor-pointer text-left"
                        >
                          <span className="text-[#bac9cd] group-hover:text-[#e5e2e1]">Staff Directory</span>
                          <span className="material-symbols-outlined text-xs text-[#bac9cd] group-hover:text-[#00daf6]">
                            open_in_new
                          </span>
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => showToast('ALERT: Emergency Protocols Initiated!')}
                          className="w-full flex items-center justify-between p-2 hover:bg-[#2a2a2a] rounded-lg transition-colors group cursor-pointer text-left"
                        >
                          <span className="text-[#bac9cd] group-hover:text-[#ffb4ab]">Emergency Protocol</span>
                          <span className="material-symbols-outlined text-xs text-[#ffb4ab]">warning</span>
                        </button>
                      </li>
                    </ul>
                  </div>

                  {/* Help Banner */}
                  <div
                    onClick={() => showToast('Connecting to Tier-3 Live On-Call Engineer...')}
                    className="relative group h-48 rounded-2xl overflow-hidden cursor-pointer border border-[#3b494c]/30"
                  >
                    <div
                      className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
                      style={{
                        backgroundImage:
                          "url('https://lh3.googleusercontent.com/aida-public/AB6AXuCqOwP4ZkzMvJjcG_d6tLViYPl2M8kh69bSiz9YpY4w_P6RAV4_u9d65S1qt6LupHcj8EANEuVRQvfsDrxgG_Ngmb5bAzALsN-XQuM87_V5wQojIjkU162gAfQ99efGt6jSiDszcSSDW_Q5ZJJwFMq5rH11gCzMZZiPdK_5Nj36tlxlgfd2A03I3HghrJJJCf-JAWvvQ9Kh5teGs-Wsr_VcT1YAuaSI4NJLwsU_XuxfVSVrTInY44ow2lxiCc7Y9CR3786JrkFgwPA')",
                      }}
                    ></div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent"></div>
                    <div className="absolute bottom-4 left-4 right-4">
                      <p className="font-mono text-[10px] text-[#00daf6] uppercase tracking-widest mb-1 font-bold">
                        Live Chat
                      </p>
                      <h3 className="text-base font-bold text-white">Speak with an Engineer</h3>
                      <p className="text-xs text-white/70">Current wait time: ~2 mins</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </main>
        )}
      </div>

      {/* Create Ticket Modal */}
      {isTicketModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setIsTicketModalOpen(false)}
          ></div>
          <div className="glass-card w-full max-w-lg rounded-2xl p-6 relative z-10 bg-[#201f1f]/95 border border-[#3b494c]/30 shadow-2xl">
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-[#3b494c]/30">
              <h2 className="text-lg font-bold text-[#e5e2e1]">Create Support Ticket</h2>
              <button
                type="button"
                onClick={() => setIsTicketModalOpen(false)}
                className="p-1 rounded-full hover:bg-[#353534] text-[#bac9cd] hover:text-[#e5e2e1]"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>
            <form onSubmit={handleCreateTicket} className="space-y-4 font-mono text-xs">
              <div>
                <label className="block text-[#bac9cd] uppercase font-bold mb-1">Subject</label>
                <input
                  type="text"
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  placeholder="E.g. CDN Node Outage in Regional Hub"
                  className="w-full bg-[#1c1b1b] border border-[#3b494c]/40 rounded-xl p-3 text-[#e5e2e1] focus:border-[#00daf6] focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[#bac9cd] uppercase font-bold mb-1">Category</label>
                  <select
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value)}
                    className="w-full bg-[#1c1b1b] border border-[#3b494c]/40 rounded-xl p-3 text-[#e5e2e1] focus:border-[#00daf6] focus:outline-none"
                  >
                    <option value="System Health">System Health</option>
                    <option value="Moderation">Moderation</option>
                    <option value="Copyright">Copyright</option>
                    <option value="Security">Security</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#bac9cd] uppercase font-bold mb-1">Priority</label>
                  <select
                    value={ticketPriority}
                    onChange={(e) => setTicketPriority(e.target.value)}
                    className="w-full bg-[#1c1b1b] border border-[#3b494c]/40 rounded-xl p-3 text-[#e5e2e1] focus:border-[#00daf6] focus:outline-none"
                  >
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[#bac9cd] uppercase font-bold mb-1">Description</label>
                <textarea
                  value={ticketDescription}
                  onChange={(e) => setTicketDescription(e.target.value)}
                  rows={4}
                  placeholder="Detail the technical or administrative issue..."
                  className="w-full bg-[#1c1b1b] border border-[#3b494c]/40 rounded-xl p-3 text-[#e5e2e1] focus:border-[#00daf6] focus:outline-none resize-none"
                ></textarea>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTicketModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-[#3b494c]/40 text-[#bac9cd] hover:text-[#e5e2e1] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#00daf6] text-[#00363e] font-bold hover:scale-105 transition-transform"
                >
                  Submit Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Footer Shell */}
      <footer className="w-full py-4 px-6 flex flex-col md:flex-row justify-between items-center bg-[#0b0b0b] border-t border-[#3b494c]/30 text-xs text-[#bac9cd]">
        <p>© 2024 Zema Admin Support. All Rights Reserved.</p>
        <div className="flex gap-6 font-mono font-bold">
          <button
            type="button"
            onClick={() => showToast('Opening Internal Wiki...')}
            className="hover:text-[#00daf6] uppercase tracking-widest cursor-pointer"
          >
            Internal Wiki
          </button>
          <button
            type="button"
            onClick={() => showToast('Opening Staff Directory...')}
            className="hover:text-[#00daf6] uppercase tracking-widest cursor-pointer"
          >
            Staff Directory
          </button>
          <button
            type="button"
            onClick={() => showToast('Opening Emergency Protocol...')}
            className="text-[#ffb4ab] hover:underline uppercase tracking-widest cursor-pointer"
          >
            Emergency Protocol
          </button>
        </div>
      </footer>
    </div>
  );
};
