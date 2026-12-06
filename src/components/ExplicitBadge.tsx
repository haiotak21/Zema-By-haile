// The small "E" shown next to songs the artist marked as explicit.
import React from 'react';
import { tr } from '../utils/tr';

export const ExplicitBadge: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    title={tr('Explicit')}
    aria-label={tr('Explicit')}
    className={`inline-flex items-center justify-center w-4 h-4 rounded-[3px] bg-[#bac9cd] text-[#131315] text-[10px] font-bold leading-none shrink-0 ${className}`}
  >
    E
  </span>
);
