import React, { useState } from 'react';

interface ArtistRequestsViewProps {
  onBack?: () => void;
}

export const ArtistRequestsView: React.FC<ArtistRequestsViewProps> = ({ onBack }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-[70] bg-[#0b0b0b] overflow-y-auto text-[#e5e2e1] font-sans antialiased selection:bg-[#00daf6]/30 p-6 md:p-8 animate-fadeIn">
      <div className="max-w-[1440px] mx-auto space-y-8">
        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-8 right-8 z-[100] bg-[#201f1f] border border-[#00daf6]/30 px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce text-sm">
            <span className="material-symbols-outlined text-[#00daf6]">check_circle</span>
            <span className="font-medium text-[#e5e2e1]">{toastMessage}</span>
          </div>
        )}

        {/* Header Section */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 text-[#00daf6] font-mono text-xs uppercase tracking-widest mb-2 hover:-translate-x-1 transition-transform cursor-pointer group"
            >
              <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-1 transition-transform">
                arrow_back
              </span>
              <span>Back to Notifications</span>
            </button>
            <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-[#e5e2e1]">
              Artist Requests <span className="text-[#00daf6]">.</span>
            </h1>
            <p className="text-[#bac9cd] text-sm max-w-xl mt-1">
              Review pending artist verification applications for the Zema ecosystem. Ensure high-quality metadata and authentic profiles.
            </p>
          </div>

          <div className="flex items-center gap-4 bg-[#1c1b1b] p-3 rounded-xl border border-[#3b494c]/20">
            <div className="flex flex-col items-end">
              <span className="font-mono text-xs text-[#00daf6] font-bold">VERIFICATION QUEUE</span>
              <span className="text-xl font-bold leading-none text-[#e5e2e1]">12 Pending</span>
            </div>
            <div className="h-10 w-[1px] bg-[#3b494c]/30"></div>
            <div className="flex -space-x-2">
              <div className="w-8 h-8 rounded-full border-2 border-[#131313] overflow-hidden">
                <img
                  className="w-full h-full object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuCgVlI6o5QGifD3mY4s0XWa1rGsgMikJPFn1nmTKA6e3duV4YoYDarMxvhvzpnXXg3_7du803bj8r1CcpuN5i6xEfytNPtMZl23qmslv6BGiDGlOHZUw71ivFIVvxeu3bDkEiQHDTPIi6AHLeWYsYiz3EwwBPk8PZenm6waWcqsfquLdaMuQYMh64V6fDHSX5CkbwotEwLczvT6bRdxKCQ0nTT3uK7b9-9FmYWyUu8oNqDMvH8rbE6vmDw7ZMEpnH0pg5YDDTIHUNw"
                  alt="Artist Candidate"
                />
              </div>
              <div className="w-8 h-8 rounded-full border-2 border-[#131313] overflow-hidden">
                <img
                  className="w-full h-full object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBlwpVyqWEoLafSpSYe5TFWCBSX9KtIudLgCkPutfN8jCEEm8nUyJfPNZI0vutS5OimDLnPOEk1IE1kn7ylQ5pJaWIYkO571qBBBoXquHLGyYg04vZdKFHd_3filFEFuw37aNqtWxVOnwRYSLYVR3JAdp3waePOw02qp5QT_-TAivyzWmndGjLTk9kOmBu8QsPgItd0dJCdikbga2S6TVb6k4fHFBsdyH0007Y-3eeYXpfON-9Qh5gpKtW3Js8CXJ-sFej3IQHYIzM"
                  alt="Artist Candidate"
                />
              </div>
              <div className="w-8 h-8 rounded-full border-2 border-[#131313] bg-[#2a2a2a] flex items-center justify-center font-mono text-[10px] font-bold text-[#e5e2e1]">
                +10
              </div>
            </div>
          </div>
        </header>

        {/* Stats Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="glass-card p-4 rounded-xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col">
            <span className="font-mono text-xs text-[#bac9cd] opacity-60 uppercase font-bold">AVG RESPONSE</span>
            <span className="text-2xl font-bold text-[#e5e2e1]">4.2 Hours</span>
          </div>
          <div className="glass-card p-4 rounded-xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col">
            <span className="font-mono text-xs text-[#bac9cd] opacity-60 uppercase font-bold">APPROVAL RATE</span>
            <span className="text-2xl font-bold text-[#FFD700]">68%</span>
          </div>
          <div className="glass-card p-4 rounded-xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col">
            <span className="font-mono text-xs text-[#bac9cd] opacity-60 uppercase font-bold">FLAGGED ITEMS</span>
            <span className="text-2xl font-bold text-[#ffb4ab]">2 Alerts</span>
          </div>
          <div className="glass-card p-4 rounded-xl bg-[#00daf6]/5 border border-[#00daf6]/20 flex flex-col">
            <span className="font-mono text-xs text-[#00daf6] uppercase font-bold">PRIORITY LEVEL</span>
            <span className="text-2xl font-bold text-[#e5e2e1]">Critical</span>
          </div>
        </div>

        {/* Grid of Artist Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="glass-card rounded-2xl overflow-hidden bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col transition-all duration-300 group hover:-translate-y-1 hover:border-[#00daf6]/30">
            <div className="h-48 relative overflow-hidden">
              <img
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDzV0knNPNpjNxMTvZuzaADQcSYN6BqvbaVbB--tIE4Wk_llGVvv6BPfxqIGDBqlU7ZKXwYag_j9GlpymbdJdcOrSN1WUTiQebbimBW8dL020f1pDhGgzMhLMEML4qrnHlFivRJkQ5SoTnW0NMnnxsGpr5r50qKSt5RE-qoar6Kn1pb8BDetua2z2lyLVB3UMvjT3ag8rtuOmvGfKVQYhhnHR--18mFPfLp91DB9bF4J7VVkBJWxpXZKkZP1QukQAtkJMDtl3uqoxU"
                alt="Artist Performance"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#201f1f] via-transparent to-transparent"></div>
              <div className="absolute top-4 right-4 bg-[#00daf6]/20 backdrop-blur-md border border-[#00daf6]/30 text-[#00daf6] px-3 py-1 rounded-full font-mono text-[10px] uppercase font-bold">
                ETHIO-JAZZ
              </div>
            </div>

            <div className="p-5 flex-1 flex flex-col">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 rounded-full border border-[#3b494c]/30 overflow-hidden shrink-0">
                  <img
                    className="w-full h-full object-cover"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuAB-mRHvSUQTX_KV-wnQoK5qu0CI9k_ut2M3CuB6_M4sM7k_r2JzKWthr2y87r86shAsygysv9oEeL70gWx4NABTqjQkGs89Eb2PIcJKVGu03u61hmr-9_9-7ulUyA2SNELwKink5hWKo1KbzGynN2Zz17QhoyqaNfVbWhVhW9LAnjQ2QGz4lZKLlc4tegEqOVtUl0lJR44BzV2AMKevpkInCkHFMl5n_1pU2qihVUu5nTvMvD4eWFantWC-cPx8k8ePopRftIbfkg"
                    alt="Dawit G. Mariam"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg font-bold truncate text-[#e5e2e1]">Dawit G. Mariam</h3>
                  <div className="flex gap-2 mt-1 text-[#bac9cd]">
                    <button type="button" className="hover:text-[#00daf6] transition-colors cursor-pointer">
                      <span className="material-symbols-outlined text-[18px]">share</span>
                    </button>
                    <button type="button" className="hover:text-[#00daf6] transition-colors cursor-pointer">
                      <span className="material-symbols-outlined text-[18px]">public</span>
                    </button>
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#bac9cd] line-clamp-2 mb-6">
                Multi-instrumentalist exploring the intersection of traditional Tizita scales and modular synthesis. Seeking official badge for 'Ancestral Echoes' tour.
              </p>

              <div className="mt-auto pt-4 border-t border-[#3b494c]/10 flex flex-wrap gap-2 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => showToast('Application Approved for Dawit G. Mariam')}
                  className="flex-1 min-w-[100px] bg-[#00daf6] text-[#00363e] py-2.5 rounded-lg font-bold hover:scale-105 transition-all cursor-pointer"
                >
                  APPROVE
                </button>
                <button
                  type="button"
                  onClick={() => showToast('Application Rejected')}
                  className="flex-1 min-w-[100px] bg-[#2a2a2a] text-[#e5e2e1] py-2.5 rounded-lg font-bold border border-[#3b494c]/20 hover:scale-105 transition-all cursor-pointer"
                >
                  REJECT
                </button>
                <button
                  type="button"
                  onClick={() => showToast('Information request email sent')}
                  className="w-full bg-transparent text-[#bac9cd] py-2 rounded-lg font-mono text-[10px] border border-dashed border-[#3b494c] hover:border-[#00daf6] hover:text-[#00daf6] transition-all cursor-pointer"
                >
                  REQUEST MORE INFO
                </button>
              </div>
            </div>
          </div>

          {/* Card 2 */}
          <div className="glass-card rounded-2xl overflow-hidden bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col transition-all duration-300 group hover:-translate-y-1 hover:border-[#00daf6]/30">
            <div className="h-48 relative overflow-hidden">
              <img
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuAzuR5Ii3bzXgF5PPlp4J8Kf0w658-OhtD94BfuI6DPXEXsw0aYxOqCXXEjtE5Sks8DlhymVvniInV7fzqb3JJ0UGEyGUbg5243uWTldKHLoufh6EM7J_dQJ94of5H2Y2zFjTLIuh5JAlkgdJu-4lH8nlVmeTkMdUAm7-Sw70sE4K0CLE0U4L23B_O7V473DCFmfED_xlMerUqKPbRlpZC2ba3C6mbiY8TBD9-HhRtyshRDL7-PXHU8_6hFYiCEzG9w2e3tO1LEoRc"
                alt="Eden Tesfaye Performance"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#201f1f] via-transparent to-transparent"></div>
              <div className="absolute top-4 right-4 bg-[#FFD700]/20 backdrop-blur-md border border-[#FFD700]/30 text-[#FFD700] px-3 py-1 rounded-full font-mono text-[10px] uppercase font-bold">
                POP / R&B
              </div>
            </div>

            <div className="p-5 flex-1 flex flex-col">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 rounded-full border border-[#3b494c]/30 overflow-hidden shrink-0">
                  <img
                    className="w-full h-full object-cover"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuC6vpXcJ2PcywPJ875KLOUwXT1PJFF1wdPNEBomG22C0GgeKHBFExNgttLffHZPPLVSr1zqYB0RFTB99H9VDLxxOxzHPyvi3pSwok-mKnB1oKTpGy5N2VkzqzLY8T-Dw0AHZRJzRCwkPbwCAaJAGq8iJACwge4_zhTZXgh8kUBi6-rcGTQ_d-GU6JaMoP30omg1a2rm4znzPZS-pY1ENnSf0lBJPWzBtrLA7Sl-izk9P4Gr-9yFbmv8Nx1vxhHkaNJiUodlpbm2DlU"
                    alt="Eden Tesfaye"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg font-bold truncate text-[#e5e2e1]">Eden Tesfaye</h3>
                  <div className="flex gap-2 mt-1 text-[#bac9cd]">
                    <button type="button" className="hover:text-[#00daf6] transition-colors cursor-pointer">
                      <span className="material-symbols-outlined text-[18px]">share</span>
                    </button>
                    <button type="button" className="hover:text-[#00daf6] transition-colors cursor-pointer">
                      <span className="material-symbols-outlined text-[18px]">music_note</span>
                    </button>
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#bac9cd] line-clamp-2 mb-6">
                Emerging vocal talent from Addis. Recently featured on 'African Vibes' editorial playlist. Metadata verification for upcoming EP 'Morning Gold'.
              </p>

              <div className="mt-auto pt-4 border-t border-[#3b494c]/10 flex flex-wrap gap-2 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => showToast('Application Approved for Eden Tesfaye')}
                  className="flex-1 min-w-[100px] bg-[#00daf6] text-[#00363e] py-2.5 rounded-lg font-bold hover:scale-105 transition-all cursor-pointer"
                >
                  APPROVE
                </button>
                <button
                  type="button"
                  onClick={() => showToast('Application Rejected')}
                  className="flex-1 min-w-[100px] bg-[#2a2a2a] text-[#e5e2e1] py-2.5 rounded-lg font-bold border border-[#3b494c]/20 hover:scale-105 transition-all cursor-pointer"
                >
                  REJECT
                </button>
                <button
                  type="button"
                  onClick={() => showToast('Information request email sent')}
                  className="w-full bg-transparent text-[#bac9cd] py-2 rounded-lg font-mono text-[10px] border border-dashed border-[#3b494c] hover:border-[#00daf6] hover:text-[#00daf6] transition-all cursor-pointer"
                >
                  REQUEST MORE INFO
                </button>
              </div>
            </div>
          </div>

          {/* Card 3 */}
          <div className="glass-card rounded-2xl overflow-hidden bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col transition-all duration-300 group hover:-translate-y-1 hover:border-[#00daf6]/30">
            <div className="h-48 relative overflow-hidden">
              <img
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuD93F9OLOPZ47RzKSBoIfNbIC1GalLm3lCzQ4JOt-IpERe7sV5M-tLGJqI47eg08bMb5Hw_Ic1l6qrC1SiVhFd_snaeAFR6brTx1RIPAwANpi_ByER1z_vbJ0pX7k-sc5bWrpReZyg8zZ1lgQokx73S_GVFBw3obFwi7cSad7dL5XuYxDHm-iqW-VDQi0g-hd8Ho_FlvtrQ7UlA9ETBp2RQxkb-fjMRtpFLVtWTgf1LqX4vEtUNPrA-JbXoOSjU8ozP-Yf1y-jxQX0"
                alt="Kaleb Flow Performance"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#201f1f] via-transparent to-transparent"></div>
              <div className="absolute top-4 right-4 bg-[#c9c6ca]/20 backdrop-blur-md border border-[#c9c6ca]/30 text-[#c9c6ca] px-3 py-1 rounded-full font-mono text-[10px] uppercase font-bold">
                HIP-HOP
              </div>
            </div>

            <div className="p-5 flex-1 flex flex-col">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 rounded-full border border-[#3b494c]/30 overflow-hidden shrink-0">
                  <img
                    className="w-full h-full object-cover"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuCC42CxZCAPCY2ajsd2HbtuzdqoktjcigH5nxyE-d4r7hsH_bq_yop7iR9ekdb_aootSz5VfhQG-qQlK3y3qxia90kXe1mQpm-7DadzYKvR-3SyXs9DUo87bwLA30tCiPEmgklOx2YcDu_IL6GDRgJ2F6MvT6HlRs7xP3GSLStFSfZZH1JcNmcNvE8-8hy_wLoXrwq82bWqza32_FTOTYadkEunJJfofdZAI0iRgEcV9KZ4vSLPQy9FCA_pXqXEFr6mf0JwW1qZ5hM"
                    alt="Kaleb Flow"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg font-bold truncate text-[#e5e2e1]">Kaleb 'Flow'</h3>
                  <div className="flex gap-2 mt-1 text-[#bac9cd]">
                    <button type="button" className="hover:text-[#00daf6] transition-colors cursor-pointer">
                      <span className="material-symbols-outlined text-[18px]">share</span>
                    </button>
                    <button type="button" className="hover:text-[#00daf6] transition-colors cursor-pointer">
                      <span className="material-symbols-outlined text-[18px]">movie</span>
                    </button>
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#bac9cd] line-clamp-2 mb-6">
                Lyricist with a massive local following. Flagged for potential duplicate profile – needs manual cross-verification of ID documents.
              </p>

              <div className="mt-auto pt-4 border-t border-[#3b494c]/10 flex flex-wrap gap-2 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => showToast("Application Approved for Kaleb 'Flow'")}
                  className="flex-1 min-w-[100px] bg-[#00daf6] text-[#00363e] py-2.5 rounded-lg font-bold hover:scale-105 transition-all cursor-pointer"
                >
                  APPROVE
                </button>
                <button
                  type="button"
                  onClick={() => showToast('Application Rejected')}
                  className="flex-1 min-w-[100px] bg-[#2a2a2a] text-[#e5e2e1] py-2.5 rounded-lg font-bold border border-[#3b494c]/20 hover:scale-105 transition-all cursor-pointer"
                >
                  REJECT
                </button>
                <button
                  type="button"
                  onClick={() => showToast('Information request email sent')}
                  className="w-full bg-transparent text-[#bac9cd] py-2 rounded-lg font-mono text-[10px] border border-dashed border-[#3b494c] hover:border-[#00daf6] hover:text-[#00daf6] transition-all cursor-pointer"
                >
                  REQUEST MORE INFO
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Load More Footer */}
        <div className="flex justify-center py-8">
          <button
            type="button"
            onClick={() => showToast('Loading more pending artist applications...')}
            className="flex items-center gap-2 text-[#bac9cd] hover:text-[#00daf6] transition-all font-mono text-xs uppercase tracking-widest font-bold group cursor-pointer"
          >
            <span className="material-symbols-outlined animate-bounce">expand_more</span>
            <span>LOAD MORE PENDING APPLICATIONS</span>
          </button>
        </div>
      </div>
    </div>
  );
};
