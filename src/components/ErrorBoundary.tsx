// If a screen crashes: show a way back instead of a blank page, and report it.
import React from 'react';
import { tr } from '../utils/tr';

let sent = 0;
export function reportAppError(message: string, stack?: string) {
  if (!import.meta.env.PROD || sent >= 5 || !navigator.onLine) return;
  sent += 1;
  fetch('/api/client-errors', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // The path's first part only ("/song"), never ids or query strings.
    body: JSON.stringify({ message: message.slice(0, 300), stack: stack?.slice(0, 2000), page: `/${window.location.pathname.split('/')[1]}` }),
  }).catch(() => {});
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  declare props: { children: React.ReactNode };
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(e: Error) {
    reportAppError(e.message, e.stack);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="min-h-screen bg-[#131315] text-[#e5e1e4] flex flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-bold">{tr('Something went wrong')}</h1>
        <p className="text-[#bac9cd]">{tr('The Zema team has been told. Please load the page again.')}</p>
        <button type="button" onClick={() => (window.location.href = '/home')} className="px-5 py-2.5 rounded-full bg-[#00ddfa] text-[#001f25] font-bold cursor-pointer">{tr('Reload Zema')}</button>
      </div>
    );
  }
}
