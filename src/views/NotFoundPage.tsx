// Shown for an address that isn't a page of Zema (the server also answers 404 for it).
import React, { useEffect } from 'react';
import { tr } from '../utils/tr';

export const NotFoundPage: React.FC<{ onHome: () => void }> = ({ onHome }) => {
  useEffect(() => {
    const before = document.title;
    document.title = `${tr('Page not found')} · Zema`;
    return () => {
      document.title = before;
    };
  }, []);
  return (
    <main className="min-h-[100dvh] bg-[#131315] text-[#e5e1e4] flex flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-6xl font-bold text-[#00ddfa]">404</p>
      <h1 className="text-2xl font-bold text-white">{tr('Page not found')}</h1>
      <p className="text-[#bac9cd] max-w-sm">{tr("This address isn't a page on Zema. Check the link, or go back to the music.")}</p>
      <button type="button" onClick={onHome} className="mt-2 bg-[#00ddfa] text-[#001f25] px-6 py-2.5 rounded-full font-bold text-sm cursor-pointer">
        {tr('Go to Zema')}
      </button>
    </main>
  );
};
