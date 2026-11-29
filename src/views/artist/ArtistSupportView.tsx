import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Song, LRCLine } from '../../types';
import { parseLRC } from '../../utils/lrcParser';
import { ArtistUploadView } from '../ArtistUploadView';

interface ArtistSupportViewProps {
  onBackToDashboard: () => void;
}

export const ArtistSupportView: React.FC<ArtistSupportViewProps> = ({ onBackToDashboard }) => {
  const [chatOpen, setChatOpen] = React.useState(false);

  return (
    <div className="fixed inset-0 z-[100] bg-[#131315] overflow-y-auto p-6 md:p-12 animate-fadeIn font-body-md">
      <div className="max-w-7xl mx-auto space-y-12">
        <button
          type="button"
          onClick={onBackToDashboard}
          className="inline-flex items-center gap-2 text-primary-container hover:text-primary-fixed-dim transition-colors mb-4 group cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px] group-hover:-translate-x-1 transition-transform">arrow_back</span>
          <span className="font-label-sm text-label-sm uppercase tracking-wider">Back to Dashboard</span>
        </button>

        {/* Header Section */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 bg-primary-container rounded flex items-center justify-center">
                <span className="material-symbols-outlined text-on-primary-container text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                  auto_awesome
                </span>
              </span>
              <h1 className="font-headline-md text-headline-md text-on-surface tracking-tight">Zema Artist Support</h1>
            </div>
            <h2 className="font-display-lg text-display-lg-mobile md:text-display-lg max-w-2xl text-on-surface">
              How can we help you scale your career?
            </h2>
          </div>
          {/* Status Indicator */}
          <div className="flex items-center gap-4 bg-surface-container-high px-4 py-2.5 rounded-xl border border-outline-variant/30">
            <div className="relative flex items-center justify-center">
              <div className="w-2.5 h-2.5 bg-primary-container rounded-full cyan-glow"></div>
              <div className="absolute inset-0 bg-primary-container rounded-full animate-ping opacity-20"></div>
            </div>
            <span className="font-label-sm text-label-sm text-on-surface-variant uppercase">All systems operational</span>
          </div>
        </header>

        {/* Search Bar */}
        <section className="relative mb-16 max-w-3xl">
          <div className="relative group">
            <div className="absolute inset-y-0 left-6 flex items-center pointer-events-none">
              <span className="material-symbols-outlined text-outline group-focus-within:text-primary-container transition-colors">search</span>
            </div>
            <input
              className="w-full bg-surface-container-low border border-outline-variant text-body-md py-5 pl-16 pr-6 rounded-2xl focus:ring-1 focus:ring-primary-container focus:border-primary-container transition-all outline-none"
              placeholder="Search Knowledge Base articles..."
              type="text"
            />
            <div className="absolute inset-y-0 right-4 flex items-center gap-2 pointer-events-none">
              <kbd className="px-2 py-1 bg-surface-variant rounded text-[10px] font-label-sm text-on-surface-variant border border-outline-variant/40">CMD</kbd>
              <kbd className="px-2 py-1 bg-surface-variant rounded text-[10px] font-label-sm text-on-surface-variant border border-outline-variant/40">K</kbd>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            <span className="text-label-sm font-label-sm text-on-surface-variant mr-2">Popular tags:</span>
            <button type="button" className="px-3 py-1 bg-surface-container-highest rounded-full text-label-sm font-label-sm text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer">#RoyaltyReports</button>
            <button type="button" className="px-3 py-1 bg-surface-container-highest rounded-full text-label-sm font-label-sm text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer">#SmartUpload</button>
            <button type="button" className="px-3 py-1 bg-surface-container-highest rounded-full text-label-sm font-label-sm text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer">#ContractLaw</button>
          </div>
        </section>

        {/* Main Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-16">
          {/* Video Tutorials (Featured) */}
          <section className="md:col-span-8 glass-card rounded-2xl overflow-hidden p-8 flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-8">
                <h3 className="font-headline-md text-headline-md flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary-container">videocam</span>
                  Getting Started
                </h3>
                <a className="text-label-sm font-label-sm text-primary-container hover:underline" href="#">View all tutorials</a>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="relative group/vid cursor-pointer">
                  <div className="aspect-video rounded-xl bg-surface-container-highest overflow-hidden relative border border-outline-variant/30">
                    <div
                      className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover/vid:scale-105"
                      style={{
                        backgroundImage:
                          "url('https://lh3.googleusercontent.com/aida-public/AB6AXuAXSmVQv4Qk1_TnpC7jAcZLAQqAWWmQ1my6rxx_uItMolNEQc-seN_owGkM8KN49e3ETTy2BQac_tFWen-PHwm_La2ASk9-dDVioI1zGGBm07-ddaZ4ZF5nZfBlk8SKkOPW2A4XiL8kXpVWA46aVClExXCaTbDt6ZpHuP4E5-COqFbd85Ql-rS0B-xQ0ihEjrMfOuBUIL28fqEm3zlWtuJGXMpihhKY3aQSCQR5-aHEdLcnvlN95qd19xJfyUTHq09DsnrG5u8dO00')"
                      }}
                    ></div>
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-hover/vid:bg-black/20 transition-all">
                      <span className="material-symbols-outlined text-white text-5xl opacity-80 group-hover/vid:opacity-100 transition-opacity">play_circle</span>
                    </div>
                    <div className="absolute bottom-3 right-3 px-2 py-1 bg-black/60 backdrop-blur-md rounded text-[10px] font-label-sm text-white">04:20</div>
                  </div>
                  <p className="mt-3 font-body-md text-on-surface font-medium">Your First Release on Zema</p>
                </div>
                <div className="relative group/vid cursor-pointer">
                  <div className="aspect-video rounded-xl bg-surface-container-highest overflow-hidden relative border border-outline-variant/30">
                    <div
                      className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover/vid:scale-105"
                      style={{
                        backgroundImage:
                          "url('https://lh3.googleusercontent.com/aida-public/AB6AXuCUShIYOGp1lpjwA0zrPglXZzci2fCYj34CR87c723izgORo_iLG0RZxvJ4-52k9MVJT-SbEPD_U7I-csY7Pho5f5BlC4IQ1HjnV-AGDOyBKqEGvwj6W1eX3CuWbFLVxROQPNuH0DBUDl1DbbS9uCvSX1u-Z0lEBOHAItlvyR4EsIcVn56lc0PH8v9Y5bTUTxROoI_KpyfhI8e4WBkA_z2M4LjprR18G7SRJ2twTORFtlbw0N_ioLLwFqZgmVnE996onQvYf1sd-h0')"
                      }}
                    ></div>
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-hover/vid:bg-black/20 transition-all">
                      <span className="material-symbols-outlined text-white text-5xl opacity-80 group-hover/vid:opacity-100 transition-opacity">play_circle</span>
                    </div>
                    <div className="absolute bottom-3 right-3 px-2 py-1 bg-black/60 backdrop-blur-md rounded text-[10px] font-label-sm text-white">03:15</div>
                  </div>
                  <p className="mt-3 font-body-md text-on-surface font-medium">Mastering Revenue Streams</p>
                </div>
              </div>
            </div>
          </section>

          {/* Contact Support (Side Bento) */}
          <section className="md:col-span-4 space-y-6">
            <div className="glass-card rounded-2xl p-8 h-full flex flex-col justify-between">
              <div>
                <h3 className="font-headline-md text-headline-md mb-2">Need direct help?</h3>
                <p className="font-body-md text-on-surface-variant mb-8">Our expert managers are available 24/7 for premium tier artists.</p>
              </div>
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setChatOpen(!chatOpen)}
                  className="w-full py-4 px-6 bg-primary-container text-on-primary font-bold rounded-xl flex items-center justify-between hover:brightness-110 transition-all cyan-glow cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <span className="material-symbols-outlined">chat_bubble</span>
                    Live Chat Support
                  </span>
                  <span className="material-symbols-outlined text-sm">arrow_forward_ios</span>
                </button>
                <button
                  type="button"
                  onClick={() => alert('Support ticket form initiated. Check your registered email for details.')}
                  className="w-full py-4 px-6 bg-surface-container-high border border-outline-variant/30 text-on-surface font-bold rounded-xl flex items-center justify-between hover:bg-surface-variant transition-all cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <span className="material-symbols-outlined">mail</span>
                    Email Inquiry
                  </span>
                  <span className="material-symbols-outlined text-sm">arrow_forward_ios</span>
                </button>
              </div>
            </div>
          </section>

          {/* FAQ Section */}
          <section className="md:col-span-12 mt-4">
            <h3 className="font-headline-md text-headline-md mb-8 px-2">Frequently Asked Questions</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* FAQ Card 1 */}
              <div className="glass-card rounded-2xl p-6 group cursor-pointer hover:bg-surface-container-highest transition-all">
                <div className="w-12 h-12 rounded-lg bg-surface-container-highest flex items-center justify-center mb-6 group-hover:bg-primary-container/20 transition-colors">
                  <span className="material-symbols-outlined text-primary-container">cloud_upload</span>
                </div>
                <h4 className="font-headline-md text-[18px] mb-3">How to upload multi-format assets?</h4>
                <p className="font-body-md text-on-surface-variant mb-6 text-sm">Learn about our SmartUpload engine that handles Lossless, MP3, and Dolby Atmos files in one go.</p>
                <div className="flex items-center gap-2 text-primary-container font-label-sm text-label-sm group-hover:gap-4 transition-all">
                  READ ARTICLE <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </div>
              </div>
              {/* FAQ Card 2 */}
              <div className="glass-card rounded-2xl p-6 group cursor-pointer hover:bg-surface-container-highest transition-all">
                <div className="w-12 h-12 rounded-lg bg-surface-container-highest flex items-center justify-center mb-6 group-hover:bg-primary-container/20 transition-colors">
                  <span className="material-symbols-outlined text-primary-container">payments</span>
                </div>
                <h4 className="font-headline-md text-[18px] mb-3">Understanding your royalties</h4>
                <p className="font-body-md text-on-surface-variant mb-6 text-sm">Detailed breakdown of how streaming revenue, mechanicals, and performance rights are calculated.</p>
                <div className="flex items-center gap-2 text-primary-container font-label-sm text-label-sm group-hover:gap-4 transition-all">
                  READ ARTICLE <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </div>
              </div>
              {/* FAQ Card 3 */}
              <div className="glass-card rounded-2xl p-6 group cursor-pointer hover:bg-surface-container-highest transition-all">
                <div className="w-12 h-12 rounded-lg bg-surface-container-highest flex items-center justify-center mb-6 group-hover:bg-primary-container/20 transition-colors">
                  <span className="material-symbols-outlined text-primary-container">gavel</span>
                </div>
                <h4 className="font-headline-md text-[18px] mb-3">Copyright &amp; Legal Info</h4>
                <p className="font-body-md text-on-surface-variant mb-6 text-sm">Everything you need to know about sample clearances, ISRC codes, and your IP protection.</p>
                <div className="flex items-center gap-2 text-primary-container font-label-sm text-label-sm group-hover:gap-4 transition-all">
                  READ ARTICLE <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <footer className="border-t border-outline-variant/30 py-12 flex flex-col md:flex-row justify-between items-center gap-8 opacity-70">
          <div className="flex flex-col gap-2">
            <span className="font-headline-md text-xl text-on-surface">Zema Artist Management</span>
            <p className="font-label-sm text-label-sm text-on-surface-variant">© 2024 Zema Artist Management. High-Performance Dashboard.</p>
          </div>
          <div className="flex gap-8">
            <a className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary-container transition-colors" href="#">Documentation</a>
            <a className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary-container transition-colors" href="#">API Status</a>
            <a className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary-container transition-colors" href="#">Support</a>
          </div>
        </footer>
      </div>
    </div>
  );
};
