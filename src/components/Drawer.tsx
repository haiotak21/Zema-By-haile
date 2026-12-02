// Phones: the Studio and admin side menus slide in from the left; on larger screens they're always there.
import React, { useEffect, useState } from 'react';

export const MenuButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button type="button" onClick={onClick} aria-label="Open menu" className="md:hidden w-10 h-10 -ml-2 flex items-center justify-center text-[#bac9cd] cursor-pointer shrink-0">
    <span className="material-symbols-outlined">menu</span>
  </button>
);

/** Closes by itself when the chosen page (`page`) changes. `cls` goes on the side menu. */
export function useDrawer(page: string) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [page]);
  return {
    open: () => setOpen(true),
    cls: `transition-transform md:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full invisible md:visible'}`,
    backdrop: open ? <div className="md:hidden fixed inset-0 z-[49] bg-black/60" onClick={() => setOpen(false)} /> : null,
  };
}
