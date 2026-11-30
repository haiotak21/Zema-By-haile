// Permanently deletes the signed-in account (POST /api/auth/delete-account), after password + typed confirmation.
import React, { useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export const DeleteAccountDialog: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { user, logout } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!open || !user) return null;

  const isArtist = user.role === 'artist';
  const isStaff = user.role === 'admin' || user.role === 'superadmin';
  // Google-only accounts have no password; the server tells us if one is needed.
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post('/api/auth/delete-account', { password, confirm });
      await logout();
      window.location.assign('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/70 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="delete-title">
      <form onSubmit={submit} className="w-full max-w-md bg-[#1c1b1d] border border-red-500/30 rounded-2xl p-5 sm:p-6 space-y-4 text-[#e5e1e4] max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <h2 id="delete-title" className="text-xl font-bold text-red-300">
          Delete your account permanently?
        </h2>
        {isStaff ? (
          <p className="text-sm text-[#bac9cd]">Staff accounts can't be deleted here. Ask a superadmin to change your role to listener first.</p>
        ) : (
          <>
            <ul className="text-sm text-[#bac9cd] list-disc pl-5 space-y-1">
              <li>Your profile, playlists, likes and follows are deleted.</li>
              {isArtist && <li>Your songs are taken off Zema and your artist profile is unlinked from you.</li>}
              <li>Payment records are kept without your name, because the law requires them for accounting.</li>
              <li>This can't be undone. Any remaining Pro time is lost.</li>
            </ul>
            <label className="block text-sm">
              <span className="text-[#bac9cd]">Your password (leave empty if you only sign in with Google)</span>
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full bg-[#131315] border border-[#3b494c] rounded-lg px-3 py-2 outline-none focus:border-red-400"
              />
            </label>
            <label className="block text-sm">
              <span className="text-[#bac9cd]">
                Type <strong className="text-white">DELETE</strong> to confirm
              </span>
              <input
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="mt-1 w-full bg-[#131315] border border-[#3b494c] rounded-lg px-3 py-2 outline-none focus:border-red-400"
              />
            </label>
          </>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-bold bg-[#2a2a2c] hover:bg-[#353437] cursor-pointer">
            Cancel
          </button>
          {!isStaff && (
            <button
              type="submit"
              disabled={busy || confirm !== 'DELETE'}
              className="px-4 py-2 rounded-lg text-sm font-bold bg-red-500 text-white hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {busy ? 'Deleting…' : 'Delete my account'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
