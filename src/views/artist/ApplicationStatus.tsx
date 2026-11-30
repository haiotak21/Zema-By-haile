// Status of the signed-in user's artist application, with ID-document upload/replace while it's pending.
import React, { useRef, useState } from 'react';

export interface MyApplication {
  id: string;
  stageName: string;
  status: 'pending' | 'approved' | 'rejected' | string;
  reviewNotes: string | null;
  createdAt: string;
  reviewedAt: string | null;
  idDocument: { fileName: string; size: number; createdAt: string } | null;
  idDocumentDeletedAt: string | null;
}

export const ApplicationStatus: React.FC<{
  application: MyApplication;
  onBack?: () => void;
  onReapply: () => void;
  onChanged: (a: MyApplication) => void;
}> = ({ application: a, onBack, onReapply, onChanged }) => {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) return setMsg({ tone: 'error', text: 'The file is too large (max 8 MB).' });
    setBusy(true);
    setMsg(null);
    try {
      const form = new FormData();
      form.append('idDocument', file, file.name);
      const res = await fetch('/api/artist/application/id-document', { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`);
      onChanged({ ...a, idDocument: { fileName: data.fileName, size: file.size, createdAt: new Date().toISOString() } });
      setMsg({ tone: 'ok', text: 'Thanks — your ID document was uploaded.' });
    } catch (e) {
      setMsg({ tone: 'error', text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  const tone =
    a.status === 'approved' ? 'text-emerald-300' : a.status === 'rejected' ? 'text-red-300' : 'text-amber-300';

  return (
    <div className="min-h-screen bg-[#131315] text-[#e5e1e4] flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-lg bg-[#1c1b1d] border border-white/10 rounded-3xl p-8 space-y-6">
        <div>
          <p className="text-sm text-[#bac9cd]">Your artist application</p>
          <h1 className="text-2xl font-bold text-white mt-1">{a.stageName}</h1>
          <p className={`mt-2 font-semibold ${tone}`}>
            {a.status === 'pending' && 'Under review'}
            {a.status === 'approved' && 'Approved — welcome to Zema Artist Studio!'}
            {a.status === 'rejected' && 'Not approved'}
          </p>
          <p className="text-xs text-[#859397] mt-1">Sent {new Date(a.createdAt).toLocaleDateString()}</p>
        </div>

        {a.reviewNotes && (
          <div className="bg-[#131315] rounded-xl p-4 text-sm">
            <p className="text-xs text-[#859397] mb-1">Note from the Zema team</p>
            <p className="whitespace-pre-wrap">{a.reviewNotes}</p>
          </div>
        )}

        {a.status === 'pending' && (
          <div className="space-y-3">
            <p className="text-sm text-[#bac9cd]">
              Our team checks every application by hand. You'll get Artist Studio access as soon as it's approved — make sure you
              have confirmed your email address.
            </p>
            <div className="rounded-xl border border-[#3b494c] p-4 text-sm space-y-2">
              <p className="font-semibold text-white">Proof of identity</p>
              {a.idDocument ? (
                <p className="text-[#bac9cd]">
                  Received: {a.idDocument.fileName}. You can replace it if it's unclear.
                </p>
              ) : (
                <p className="text-amber-300">Missing — we can't approve your application until you upload it.</p>
              )}
              <input
                ref={input}
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                className="hidden"
                onChange={(e) => upload(e.target.files?.[0])}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => input.current?.click()}
                className="px-4 py-2 rounded-lg bg-[#00ddfa] text-[#001f25] font-bold text-sm hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Uploading…' : a.idDocument ? 'Replace document' : 'Upload document'}
              </button>
              <p className="text-xs text-[#859397]">
                PDF, JPG, PNG or WebP, max 8 MB. Only Zema staff can see it, and it's deleted as soon as your application is reviewed.
              </p>
            </div>
          </div>
        )}

        {msg && (
          <p role={msg.tone === 'error' ? 'alert' : 'status'} className={`text-sm ${msg.tone === 'error' ? 'text-red-300' : 'text-emerald-300'}`}>
            {msg.text}
          </p>
        )}

        <div className="flex gap-3 flex-wrap">
          {a.status === 'rejected' && (
            <button type="button" onClick={onReapply} className="px-4 py-2 rounded-lg bg-[#00ddfa] text-[#001f25] font-bold text-sm cursor-pointer">
              Apply again
            </button>
          )}
          {onBack && (
            <button type="button" onClick={onBack} className="px-4 py-2 rounded-lg bg-[#2a2a2c] text-sm font-bold cursor-pointer">
              Back to Zema
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
