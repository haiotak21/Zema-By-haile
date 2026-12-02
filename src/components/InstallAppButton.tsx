// "Install Zema" — adds the app to the home screen. Chrome/Android/desktop show the browser's install
// prompt; iPhone/iPad (Safari has no prompt) get short instructions instead.
import { tr } from '../utils/tr';
import React, { useEffect, useState } from 'react';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// Captured at load time: the browser fires this once, possibly before the button is on screen.
let deferredPrompt: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as InstallPromptEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    listeners.forEach((l) => l());
  });
}

const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const InstallAppButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [, force] = useState(0);
  const [showIosHelp, setShowIosHelp] = useState(false);

  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);

  if (isStandalone()) return null;
  const canPrompt = Boolean(deferredPrompt);
  const ios = isIOS();
  if (!canPrompt && !ios) return null;

  const install = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice.catch(() => undefined);
      deferredPrompt = null;
      force((n) => n + 1);
    } else {
      setShowIosHelp((v) => !v);
    }
  };

  return (
    <span className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={install}
        className="flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#00ddfa]/50 text-[#00ddfa] text-sm font-bold hover:bg-[#00ddfa]/10 cursor-pointer"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden>install_mobile</span>
        {tr('Install app')}
      </button>
      {showIosHelp && (
        <span role="status" className="absolute right-0 mt-2 w-64 z-50 bg-[#1c1b1d] border border-white/10 rounded-xl p-3 text-xs text-[#bac9cd] shadow-2xl">
          In Safari, tap the <strong className="text-white">{tr('Share')}</strong> button, then <strong className="text-white">Add to Home Screen</strong>.
        </span>
      )}
    </span>
  );
};
