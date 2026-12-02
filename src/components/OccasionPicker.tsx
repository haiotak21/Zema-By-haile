import React from 'react';
import { OCCASIONS } from '../lib/collections';

export const OccasionPicker: React.FC<{ value: string[]; onChange: (v: string[]) => void }> = ({ value, onChange }) => (
  <div className="flex flex-wrap gap-2">
    {OCCASIONS.map((o) => {
      const on = value.includes(o.slug);
      return (
        <button key={o.slug} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== o.slug) : [...value, o.slug])} className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${on ? 'border-[#00daf6] text-[#00daf6] bg-[#00daf6]/10' : 'border-[#3b494c] text-[#bac9cd]'}`}>
          {o.name}
        </button>
      );
    })}
  </div>
);
