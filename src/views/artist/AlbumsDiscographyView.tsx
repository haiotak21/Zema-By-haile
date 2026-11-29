import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Song, LRCLine } from '../../types';
import { parseLRC } from '../../utils/lrcParser';
import { ArtistUploadView } from '../ArtistUploadView';

interface AlbumsDiscographyViewProps {
  onCreateAlbumClick: () => void;
}

export const AlbumsDiscographyView: React.FC<AlbumsDiscographyViewProps> = ({
  onCreateAlbumClick
}) => {
  const [filter, setFilter] = React.useState<'All' | 'Albums' | 'EPs' | 'Singles'>('All');
  const [toastVisible, setToastVisible] = React.useState(false);

  const handleCreateClick = () => {
    onCreateAlbumClick();
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 4000);
  };

  const albums = [
    {
      title: 'Neon Protocol',
      details: 'Released Dec 12, 2023 • Album',
      status: 'LIVE',
      statusClass: 'text-primary border-primary/20',
      streams: '2.8M',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBxI8UUMFPOgpIfSKpYglJtZTqnS7nBfYOIDDeqranEY00FxKjRtr1Apk3YrOPsfZqspfo56ksGXfEoRzkmiS393-nTheJzyaNw34C2Bur_CEgR22wz1eztYZGnLWtpVRUiB1DOZyf0wIH1V9_b_FC_Xnl3Uo47dhM7HAdU7iMTJfnpuHgooJhB6K1AXrvtuzh4Tkh2893rHbrOUVuN-r4VzJHEJM8Bd1mBALjqISRsTGQRLEeA7Y1g2WQBGT5ukjj4sDMQPYPldrk'
    },
    {
      title: 'Synthetica',
      details: 'Draft • EP',
      status: 'REVIEW',
      statusClass: 'text-tertiary border-tertiary/20',
      streams: '--',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDfoeNsT6p6hz_jKbJ7ULZvp2hjiyTQJk2RrAYTHjuTENsMIoFtAzHJx7xVlAuoTyu8jf2eZRqS8bOQL_azBe7lmPKwGiIA8-Qvh50e7-pH1f1VEUIfPwmrXBKtaTckIGKDMYQKA3CWZ92H2K827SMkCeRHkYIxL-YH2iGtcR97TcWiBr_QyYgMwpCHNJV26tLyQG35nL-fA8YBgJq7XSqQ8I96PHOvtl3h69rlwyCOrtwlHstuN8bdK3NEbM0koe__3HQJuCJpmps'
    },
    {
      title: 'Midnight Transit',
      details: 'Released Aug 22, 2023 • Album',
      status: 'LIVE',
      statusClass: 'text-primary border-primary/20',
      streams: '5.2M',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDYGF-MUTPzhrxbrnb4uHmTUoxMDvt_NcVwXlJ42NzdHCOxr5mviDj0bfh8LjRo43Bzm9rOVittPztCu3uGFsM8H8LqHXy8941nGyyzxOMlctro2Rjb4DvKACmk4Jd8y04zW1AfRl482rasKzDbXFtNfqea6z3bs6XZ2ePUE8UtKGucwKjbAcs6Q-PjXHXrqQVjq0Y2ZsifR8j_F6g42-YhE7QuaWpkIzrtckuFaIyQjuX5cEd9UmYdjMQkfP7m_MUqdOfMJPnsTXg'
    },
    {
      title: 'Architecture',
      details: 'Released Jun 01, 2023 • Single',
      status: 'LIVE',
      statusClass: 'text-primary border-primary/20',
      streams: '940K',
      cover:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuD7HfKpzYQIhwU69XuwpJ6zuZ3gZbkFF629jQBOtBCyGZeG7l5u17jH31P7YKa1DCn37dRUfoNKrUAP5BKVCmWEYhPigD1fM_pWKGf1-fgFTi_PK1jG9zNhNrO1MInPV0mw1X3jf4OIcCVHYrnydBp743ciqN9O2IwPS5dQsyfuvP-bcDstZsG0Z5NPgyRjp80V3ikTLiNlLegmwFRU6MymajojkELgNyzg-RycyVd8KGsUdOLA5zotx5wIfmqR7nl094OZwGorVw8'
    }
  ];

  return (
    <div className="space-y-8 animate-fadeIn font-body-md relative">
      {/* Header Section */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-lg mb-12">
        <div className="space-y-2">
          <div className="flex items-center gap-xs text-primary mb-1">
            <span className="material-symbols-outlined text-[18px]">album</span>
            <span className="font-label-sm text-label-sm uppercase tracking-widest">Artist Catalog</span>
          </div>
          <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg tracking-tight">Discography</h1>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-xl">
            Manage your albums, EPs, and singles. Monitor performance metrics and prepare upcoming releases for the Zema network.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCreateClick}
          className="group flex items-center gap-md bg-primary-fixed-dim text-on-primary-fixed px-8 py-4 rounded-lg font-bold transition-all hover:scale-105 hover:bg-primary-container active:scale-95 cyan-glow cursor-pointer"
        >
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>add_circle</span>
          <span className="font-headline-md text-[18px]">Create New Album</span>
        </button>
      </header>

      {/* Stats Overview */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-gap-md mb-16">
        <div className="md:col-span-2 glass-card p-8 rounded-xl flex flex-col justify-between min-h-[160px]">
          <span className="font-label-sm text-label-sm text-on-surface-variant">TOTAL CATALOG STREAMS</span>
          <div className="flex items-baseline gap-md mt-4">
            <span className="font-display-lg text-display-lg text-primary">12.4M</span>
            <span className="text-primary-fixed-dim font-label-sm flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">trending_up</span> +8.2%
            </span>
          </div>
        </div>
        <div className="glass-card p-8 rounded-xl flex flex-col justify-between">
          <span className="font-label-sm text-label-sm text-on-surface-variant">ACTIVE RELEASES</span>
          <span className="font-display-lg text-display-lg mt-4">14</span>
        </div>
        <div className="glass-card p-8 rounded-xl flex flex-col justify-between border-primary/20">
          <span className="font-label-sm text-label-sm text-on-surface-variant">PENDING REVIEW</span>
          <span className="font-display-lg text-display-lg mt-4 text-tertiary-fixed-dim">02</span>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row items-center gap-md mb-8">
        <div className="relative flex-grow w-full">
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
          <input
            type="text"
            className="w-full bg-surface-variant/30 border border-outline-variant/30 rounded-lg pl-12 py-3 focus:border-primary focus:ring-0 transition-colors font-body-md outline-none"
            placeholder="Search by title, year, or UPC..."
          />
        </div>
        <div className="flex items-center gap-xs w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
          {(['All', 'Albums', 'EPs', 'Singles'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full font-label-sm text-label-sm transition-all cursor-pointer ${
                filter === f
                  ? 'bg-primary text-on-primary font-bold'
                  : 'bg-surface-variant/50 text-on-surface-variant border border-outline-variant hover:border-primary/50'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Albums Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-gap-lg">
        {albums.map((album, i) => (
          <div key={i} className="album-hover group flex flex-col glass-card rounded-xl overflow-hidden transition-all hover:-translate-y-2">
            <div className="relative aspect-square overflow-hidden bg-surface-container-highest">
              <img className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" src={album.cover} alt={album.title} />
              <div className="hover-overlay absolute inset-0 bg-background/60 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-md">
                <button type="button" className="w-12 h-12 rounded-full bg-primary text-on-primary flex items-center justify-center hover:scale-110 transition-transform cursor-pointer">
                  <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>play_arrow</span>
                </button>
                <button type="button" className="w-12 h-12 rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:scale-110 transition-transform cursor-pointer">
                  <span className="material-symbols-outlined">edit</span>
                </button>
              </div>
              <div className={`absolute top-4 right-4 bg-background/80 backdrop-blur-md px-3 py-1 rounded text-[10px] font-label-sm border ${album.statusClass}`}>
                {album.status}
              </div>
            </div>
            <div className="p-6">
              <h3 className="font-headline-md text-headline-md mb-1 truncate">{album.title}</h3>
              <p className="font-label-sm text-label-sm text-on-surface-variant mb-4">{album.details}</p>
              <div className="flex items-center justify-between pt-4 border-t border-outline-variant/30">
                <div className="flex flex-col">
                  <span className="text-[10px] font-label-sm text-on-surface-variant uppercase">Streams</span>
                  <span className="font-label-sm text-primary">{album.streams}</span>
                </div>
                <span className="material-symbols-outlined text-on-surface-variant hover:text-primary cursor-pointer">more_vert</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination / Load More */}
      <div className="mt-16 flex flex-col items-center gap-md">
        <button type="button" className="bg-surface-variant/30 border border-outline-variant text-on-surface px-12 py-3 rounded-lg font-bold transition-all hover:bg-surface-variant hover:border-primary active:scale-95 cursor-pointer">
          Load More Albums
        </button>
        <p className="font-label-sm text-label-sm text-on-surface-variant">Showing 4 of 16 releases</p>
      </div>

      {/* Footer Toast */}
      {toastVisible && (
        <div className="fixed bottom-8 right-8 glass-card py-4 px-6 rounded-xl flex items-center gap-md shadow-2xl border-primary/30 z-50 animate-fadeIn">
          <span className="material-symbols-outlined text-primary">check_circle</span>
          <span className="font-body-md text-body-md">New release draft initialized.</span>
          <button type="button" onClick={() => setToastVisible(false)} className="material-symbols-outlined text-on-surface-variant hover:text-primary ml-4 cursor-pointer">
            close
          </button>
        </div>
      )}
    </div>
  );
};
