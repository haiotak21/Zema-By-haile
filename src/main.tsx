import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { ErrorBoundary, reportAppError } from './components/ErrorBoundary';

window.addEventListener('error', (e) => e.error && reportAppError(e.message, e.error.stack));
window.addEventListener('unhandledrejection', (e) => e.reason instanceof Error && e.reason.name !== 'AbortError' && reportAppError(e.reason.message, e.reason.stack));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);

// Offline support: the service worker lets the installed app open without internet (production only;
// in development it would fight with Vite's live reload).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => console.warn('Service worker not registered:', err));
  });
}
