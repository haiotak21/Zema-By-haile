// Banners and ads from the admin's Promotions section. Several banners in one place slide by
// themselves; people can also swipe or tap the dots. Paid ads carry a small "Ad" label.
import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { openLink, type Promo } from '../lib/content';
import { tr } from '../utils/tr';

// Each banner counts as seen once per visit, not on every slide or re-render.
const seenThisVisit = new Set<string>();

/** `fill`: fills its box (a card on Home) instead of keeping the banner's own shape. `onEmpty` is told when there is nothing to show. */
export const PromoBanner: React.FC<{ placement: 'home_top' | 'home_middle' | 'search'; className?: string; fill?: boolean; onLoaded?: (count: number) => void }> = ({ placement, className = '', fill = false, onLoaded }) => {
  const { user } = useAuth();
  const [promos, setPromos] = useState<Promo[]>([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get<Promo[]>(`/api/promotions?placement=${placement}`)
      .then((list) => !cancelled && (setPromos(list), setIndex(0), onLoaded?.(list.length)))
      .catch(() => onLoaded?.(0));
    return () => {
      cancelled = true;
    };
    // Pro status can change who sees ads.
  }, [placement, user?.id, (user as { proExpiresAt?: string | null } | null)?.proExpiresAt]);

  const current = promos[index];
  useEffect(() => {
    if (!current || seenThisVisit.has(current.id)) return;
    seenThisVisit.add(current.id);
    api.post('/api/promotions/seen', { ids: [current.id] }).catch(() => {});
  }, [current?.id]);

  useEffect(() => {
    if (promos.length < 2 || paused) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % promos.length), 6000);
    return () => clearInterval(t);
  }, [promos.length, paused]);

  if (!current) return null;
  const go = (by: number) => setIndex((i) => (i + by + promos.length) % promos.length);
  const click = () => {
    if (!current.link) return;
    api.post(`/api/promotions/${current.id}/click`).catch(() => {});
    openLink(current.link);
  };
  const tall = placement === 'home_top';

  return (
    <section
      aria-roledescription="carousel"
      aria-label={tr('Featured')}
      className={`relative rounded-2xl overflow-hidden border border-white/10 shadow-xl group ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      }}
    >
      <button
        type="button"
        onClick={click}
        disabled={!current.link}
        className={`block w-full text-left relative ${fill ? 'h-full' : ''} ${current.link ? 'cursor-pointer' : 'cursor-default'}`}
        aria-label={current.title}
      >
        <picture className={fill ? 'block h-full' : ''}>
          {current.mobileImageUrl && <source media="(max-width: 640px)" srcSet={current.mobileImageUrl} />}
          <img
            key={current.id}
            src={current.imageUrl}
            alt=""
            className={`w-full object-cover animate-fadeIn ${fill ? 'h-full min-h-[220px] aspect-[2/1] md:aspect-auto' : tall ? 'aspect-[2/1] sm:aspect-[3/1]' : 'aspect-[2/1] sm:aspect-[4/1]'}`}
          />
        </picture>
        <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
        <span className="absolute bottom-0 left-0 right-0 p-4 md:p-6">
          <span className="block text-lg md:text-2xl font-extrabold text-white drop-shadow line-clamp-1">{current.title}</span>
          {current.subtitle && <span className="block text-xs md:text-sm text-white/85 mt-1 line-clamp-2 max-w-2xl">{current.subtitle}</span>}
        </span>
        {current.isAd && (
          <span className="absolute top-3 left-3 text-[10px] font-bold uppercase tracking-wider bg-black/60 text-white/90 px-2 py-0.5 rounded">{tr('Ad')}</span>
        )}
      </button>
      {promos.length > 1 && (
        <>
          <button type="button" onClick={() => go(-1)} aria-label={tr('Previous')} className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/50 text-white items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button type="button" onClick={() => go(1)} aria-label={tr('Next')} className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/50 text-white items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="absolute top-3 right-3 flex gap-1.5">
            {promos.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`${i + 1} / ${promos.length}`}
                aria-current={i === index}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${i === index ? 'w-5 bg-white' : 'w-1.5 bg-white/50'}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
};
