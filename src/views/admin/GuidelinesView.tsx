import React, { useState } from 'react';

interface GuidelinesViewProps {
  onBack?: () => void;
}

export const GuidelinesView: React.FC<GuidelinesViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSection, setActiveSection] = useState('copyright');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const navLinks = [
    { id: 'copyright', label: 'Copyright Policy', icon: 'copyright' },
    { id: 'community', label: 'Community Standards', icon: 'group' },
    { id: 'verification', label: 'Artist Verification', icon: 'verified' },
    { id: 'takedown', label: 'Takedown Procedures', icon: 'gavel' },
    { id: 'metadata', label: 'Metadata Tagging', icon: 'database' },
  ];

  const filteredLinks = navLinks.filter((link) =>
    link.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-[#e5e2e1] font-sans selection:bg-[#00daf6] selection:text-[#00363e] relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/40 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm text-[#e5e2e1]">
          <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
          <span className="font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Ambient Background Shader */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#00daf6]/5 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#FFD700]/5 blur-[120px] rounded-full"></div>
      </div>

      <main className="relative z-10 flex min-h-screen">
        {/* Searchable Table of Contents Sidebar */}
        <aside className="w-80 h-screen sticky top-0 bg-[#0e0e0e] border-r border-[#2a2a2a] p-6 flex flex-col hidden lg:flex shrink-0">
          <div className="mb-6">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/30 text-xs font-bold hover:bg-[#00daf6]/20 transition-all cursor-pointer mb-4 font-mono uppercase"
              >
                <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                <span>Back to Dashboard</span>
              </button>
            )}
            <h1 className="text-xl font-black text-[#00daf6] mb-1">ZEMA ADMIN</h1>
            <p className="font-mono text-[10px] text-[#bac9cd] uppercase font-bold tracking-widest">
              Moderation Protocols
            </p>
          </div>

          <div className="relative mb-6">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#bac9cd] text-[20px]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search guidelines..."
              className="w-full bg-[#1c1b1b] border border-[#3b494c]/40 rounded-full py-2 pl-10 pr-4 text-xs text-[#e5e2e1] focus:outline-none focus:border-[#00daf6] transition-colors"
            />
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto pr-2 custom-scrollbar">
            {filteredLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollToSection(link.id)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all cursor-pointer group text-left text-xs ${
                  activeSection === link.id
                    ? 'text-[#00daf6] bg-[#2a2a2a] font-bold border-r-2 border-[#00daf6]'
                    : 'text-[#bac9cd] hover:bg-[#2a2a2a] hover:text-[#00daf6]'
                }`}
              >
                <span className="material-symbols-outlined group-hover:scale-110 transition-transform">
                  {link.icon}
                </span>
                <span>{link.label}</span>
              </button>
            ))}
          </nav>

          <div className="mt-auto pt-6 border-t border-[#2a2a2a]">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-[10px] text-[#bac9cd] uppercase font-bold">LAST UPDATED</p>
                <p className="text-xs text-[#e5e2e1] font-mono">Oct 24, 2024</p>
              </div>
              <button
                type="button"
                onClick={() => showToast('Downloading Moderation_Guidelines_v4.2.pdf...')}
                className="p-2 rounded-full bg-[#00daf6]/10 text-[#00daf6] hover:bg-[#00daf6] hover:text-[#00363e] transition-colors cursor-pointer"
                title="Download Guidelines PDF"
              >
                <span className="material-symbols-outlined">download</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Article Content Area */}
        <article className="flex-1 max-w-4xl mx-auto px-6 py-12">
          {onBack && (
            <div className="lg:hidden mb-6">
              <button
                type="button"
                onClick={onBack}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/30 text-xs font-bold hover:bg-[#00daf6]/20 transition-all cursor-pointer font-mono uppercase"
              >
                <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                <span>Back to Dashboard</span>
              </button>
            </div>
          )}

          <header className="mb-12 border-b border-[#2a2a2a] pb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2 py-0.5 rounded border border-[#00daf6]/30 bg-[#00daf6]/10 text-[#00daf6] font-mono text-[10px] font-bold">
                  INTERNAL USE ONLY
                </span>
                <span className="px-2 py-0.5 rounded border border-[#FFD700]/30 bg-[#FFD700]/10 text-[#FFD700] font-mono text-[10px] font-bold">
                  TIER 3
                </span>
              </div>
              <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-[#e5e2e1] leading-tight">
                Admin Moderation <br />
                <span className="text-[#00daf6]">Guidelines v4.2</span>
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                showToast('Generating PDF document export...');
                window.print();
              }}
              className="hidden md:flex items-center gap-2 px-4 py-2 rounded-full border border-[#3b494c]/40 hover:bg-[#2a2a2a] transition-all cursor-pointer font-mono text-xs font-bold"
            >
              <span className="material-symbols-outlined text-[20px]">picture_as_pdf</span>
              <span>EXPORT AS PDF</span>
            </button>
          </header>

          <div className="space-y-16">
            {/* Section: Copyright */}
            <section id="copyright" className="scroll-mt-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-10 h-10 rounded-xl bg-[#00daf6]/10 flex items-center justify-center text-[#00daf6]">
                  <span className="material-symbols-outlined">copyright</span>
                </div>
                <h3 className="text-2xl font-bold text-[#e5e2e1]">Copyright &amp; Intellectual Property</h3>
              </div>
              <div className="text-[#bac9cd] leading-relaxed text-sm space-y-4">
                <p>
                  All uploaded audio assets must undergo a rigorous signature matching process against the Global Music Fingerprint Database. Any match exceeding 80% similarity with a registered commercial release without proper licensing headers must be flagged for manual review.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-8">
                  <div className="glass-card p-6 rounded-2xl border-l-4 border-l-emerald-500 bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
                    <p className="font-mono text-xs font-bold text-emerald-400 mb-2">APPROVED CONTENT</p>
                    <ul className="space-y-2 text-xs text-[#e5e2e1]">
                      <li className="flex items-start gap-2">
                        <span className="material-symbols-outlined text-[18px] text-emerald-400">
                          check_circle
                        </span>
                        Original Tizita recordings with metadata.
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="material-symbols-outlined text-[18px] text-emerald-400">
                          check_circle
                        </span>
                        Licensed distributor uploads (Tunecore, DistroKid).
                      </li>
                    </ul>
                  </div>

                  <div className="glass-card p-6 rounded-2xl border-l-4 border-l-[#ffb4ab] bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
                    <p className="font-mono text-xs font-bold text-[#ffb4ab] mb-2">REJECTED CONTENT</p>
                    <ul className="space-y-2 text-xs text-[#e5e2e1]">
                      <li className="flex items-start gap-2">
                        <span className="material-symbols-outlined text-[18px] text-[#ffb4ab]">
                          cancel
                        </span>
                        Bootleg live recordings from unauthorized venues.
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="material-symbols-outlined text-[18px] text-[#ffb4ab]">
                          cancel
                        </span>
                        Tracks containing uncleared vocal samples from major artists.
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>

            {/* Section: Community Standards */}
            <section id="community" className="scroll-mt-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-10 h-10 rounded-xl bg-[#FFD700]/10 flex items-center justify-center text-[#FFD700]">
                  <span className="material-symbols-outlined">group</span>
                </div>
                <h3 className="text-2xl font-bold text-[#e5e2e1]">Community Standards</h3>
              </div>
              <p className="text-[#bac9cd] text-sm mb-6 leading-relaxed">
                Zema maintains a neutral, inclusive environment. Content that promotes ethnic tension, hate speech, or explicit violence is strictly prohibited. Admins must use the following moderation tags when flagging content:
              </p>
              <div className="bg-[#1c1b1b] rounded-xl p-4 font-mono text-xs border border-[#2a2a2a] overflow-x-auto text-[#00daf6]">
                <code className="block whitespace-pre">
                  [MOD_FLAG_HS] // Hate Speech Detection{'\n'}
                  [MOD_FLAG_NSFW] // Explicit Content / Graphic Art{'\n'}
                  [MOD_FLAG_SPAM] // Repeated Uploads / Junk Metadata{'\n'}
                  [MOD_FLAG_LOC] // Regional Restriction Required
                </code>
              </div>
            </section>

            {/* Section: Artist Verification */}
            <section id="verification" className="scroll-mt-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-10 h-10 rounded-xl bg-[#00daf6]/10 flex items-center justify-center text-[#00daf6]">
                  <span className="material-symbols-outlined">verified</span>
                </div>
                <h3 className="text-2xl font-bold text-[#e5e2e1]">Artist Verification Workflow</h3>
              </div>
              <div className="glass-card rounded-2xl overflow-hidden mb-6 bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
                <div className="h-48 relative overflow-hidden bg-[#1c1b1b]">
                  <img
                    className="w-full h-full object-cover opacity-80"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuBl1zn68wslbugvlFoCAeqP4Q22lHM0_YOGGhUkgFqg35Kssjt2mj0A1KWsOXSnS124sz1T-5zNf5SDOq78X-G6Jn6uo7JtfzAW5kMr1v0RjZPLPScfOzzjr7cjWvcrt6HDFUFld9rjNIvT3wFc3jnADjFNXp2s1pVmrqoiKQKx9UYN5AITp4BT2F4smE554tDArEWFySkSRqHGK0NOZNYW_MLrwmYyYeuTDfciPncXsxQM2AVDHpjwi5qpqLR0tTAj__TNqrvUwBc"
                    alt="Verification Badge"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0b] to-transparent"></div>
                </div>
                <div className="p-6">
                  <h4 className="text-base font-bold text-[#e5e2e1] mb-2">Step 1: ID Cross-Reference</h4>
                  <p className="text-xs text-[#bac9cd] leading-relaxed">
                    Admins must verify that the Government ID provided matches the legal name on the distribution contract. For independent artists, cross-reference social media handle ownership.
                  </p>
                </div>
              </div>
            </section>

            {/* Section: Takedown Procedures */}
            <section id="takedown" className="scroll-mt-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-10 h-10 rounded-xl bg-[#93000a]/20 flex items-center justify-center text-[#ffb4ab]">
                  <span className="material-symbols-outlined">gavel</span>
                </div>
                <h3 className="text-2xl font-bold text-[#e5e2e1]">Takedown Procedures</h3>
              </div>
              <div className="space-y-4">
                <div className="flex gap-4 p-4 rounded-xl border border-[#2a2a2a] hover:border-[#ffb4ab]/50 transition-colors bg-[#1c1b1b]">
                  <div className="mt-1 flex-shrink-0 w-8 h-8 rounded-full bg-[#93000a]/30 text-[#ffb4ab] flex items-center justify-center font-mono font-bold text-xs">
                    01
                  </div>
                  <div>
                    <p className="font-bold text-sm text-[#e5e2e1]">Issue Formal Notice</p>
                    <p className="text-xs text-[#bac9cd] mt-0.5">
                      Send the pre-generated 'Notice of Violation' email to the registered account holder.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 p-4 rounded-xl border border-[#2a2a2a] hover:border-[#ffb4ab]/50 transition-colors bg-[#1c1b1b]">
                  <div className="mt-1 flex-shrink-0 w-8 h-8 rounded-full bg-[#93000a]/30 text-[#ffb4ab] flex items-center justify-center font-mono font-bold text-xs">
                    02
                  </div>
                  <div>
                    <p className="font-bold text-sm text-[#e5e2e1]">Asset Quarantine</p>
                    <p className="text-xs text-[#bac9cd] mt-0.5">
                      Move all linked .flac and .mp3 files to the 'Vault' bucket (restricted access) and disable public streaming URLs.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 p-4 rounded-xl border border-[#2a2a2a] hover:border-[#ffb4ab]/50 transition-colors bg-[#1c1b1b]">
                  <div className="mt-1 flex-shrink-0 w-8 h-8 rounded-full bg-[#93000a]/30 text-[#ffb4ab] flex items-center justify-center font-mono font-bold text-xs">
                    03
                  </div>
                  <div>
                    <p className="font-bold text-sm text-[#e5e2e1]">Log Case Resolution</p>
                    <p className="text-xs text-[#bac9cd] mt-0.5">
                      Update the Support Ticket with the 'Closed-Enforced' status and link the IP Match ID.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Quick Help / Footer */}
            <div className="flex justify-center pt-8 border-t border-[#2a2a2a]">
              <p className="text-xs text-[#bac9cd] italic text-center leading-relaxed">
                Questions regarding these guidelines should be directed to the Legal Operations channel on Slack. <br />
                Unauthorized distribution of this document is a Tier 1 violation.
              </p>
            </div>
          </div>
        </article>

        {/* Right Side Quick Actions / Stats */}
        <aside className="w-64 h-screen sticky top-0 p-6 hidden xl:block border-l border-[#2a2a2a] shrink-0">
          <div className="space-y-6">
            <div>
              <h4 className="font-mono text-[10px] font-bold text-[#00daf6] mb-4 uppercase tracking-widest">
                COMPLIANCE STATS
              </h4>
              <div className="space-y-3">
                <div className="bg-[#1c1b1b] p-3 rounded-xl border border-[#2a2a2a]">
                  <p className="font-mono text-[10px] text-[#bac9cd] uppercase">Average Takedown Time</p>
                  <p className="text-lg font-bold text-[#e5e2e1]">4.2 Hours</p>
                </div>
                <div className="bg-[#1c1b1b] p-3 rounded-xl border border-[#2a2a2a]">
                  <p className="font-mono text-[10px] text-[#bac9cd] uppercase">Weekly Verification Queue</p>
                  <p className="text-lg font-bold text-[#e5e2e1]">184 Requests</p>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-mono text-[10px] font-bold text-[#bac9cd] mb-4 uppercase tracking-widest">
                QUICK LINKS
              </h4>
              <ul className="space-y-2 text-xs font-mono">
                <li>
                  <button
                    type="button"
                    onClick={() => showToast('Opening Legal Wiki...')}
                    className="text-[#bac9cd] hover:text-[#00daf6] flex items-center justify-between w-full cursor-pointer"
                  >
                    <span>Legal Wiki</span>
                    <span className="material-symbols-outlined text-xs">open_in_new</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => showToast('Opening Staff Directory...')}
                    className="text-[#bac9cd] hover:text-[#00daf6] flex items-center justify-between w-full cursor-pointer"
                  >
                    <span>Staff Directory</span>
                    <span className="material-symbols-outlined text-xs">open_in_new</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => showToast('Opening Emergency Protocol...')}
                    className="text-[#bac9cd] hover:text-[#ffb4ab] flex items-center justify-between w-full cursor-pointer"
                  >
                    <span>Emergency Protocol</span>
                    <span className="material-symbols-outlined text-xs text-[#ffb4ab]">open_in_new</span>
                  </button>
                </li>
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-[#00daf6]/5 border border-[#00daf6]/20">
              <p className="font-mono text-[10px] text-[#00daf6] font-bold mb-2 uppercase">NEED ASSISTANCE?</p>
              <button
                type="button"
                onClick={() => showToast('Connecting to Legal Operations Desk...')}
                className="w-full py-2 bg-[#00daf6] text-[#00363e] font-mono text-xs font-bold rounded-lg hover:scale-105 transition-transform cursor-pointer"
              >
                CONTACT LEGAL
              </button>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
};
