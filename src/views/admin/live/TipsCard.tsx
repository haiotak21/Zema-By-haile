// Tips collected for artists and not sent on yet (superadmin, on the Revenue page).
import React, { useState } from 'react';
import { api } from '../../../lib/api';
import { Alert, Button, Card, Input, useAction, useApi } from './ui';

interface Group {
  artistId: string;
  stageName: string;
  totalEtb: number;
  tipIds: string[];
  payoutMethod: { method: string; accountHolderName: string; bankName: string | null; accountNumber: string | null; phone: string | null; changedRecently: boolean } | null;
}

export const TipsCard: React.FC = () => {
  const q = useApi(() => api.get<Group[]>('/api/admin/tips'));
  const act = useAction();
  const [refs, setRefs] = useState<Record<string, string>>({});
  return (
    <Card className="space-y-3">
      <h3 className="font-bold text-[#e5e2e1]">Tips to send to artists</h3>
      <p className="text-xs text-[#859397]">Listeners paid these through Chapa. Send the money to the artist, then enter the transfer reference. Tips are not Pro revenue.</p>
      {q.error && <Alert>{q.error}</Alert>}
      {act.error && <Alert>{act.error}</Alert>}
      {act.notice && <Alert tone="success">{act.notice}</Alert>}
      {q.data?.length === 0 && <p className="text-sm text-[#859397]">No tips are waiting.</p>}
      {q.data?.map((g) => {
        const m = g.payoutMethod;
        return (
          <div key={g.artistId} className="border-t border-[#2a2a2a] pt-3 flex flex-wrap items-center gap-3 justify-between">
            <div className="text-sm">
              <p className="font-semibold text-[#e5e2e1]">{g.stageName} · {g.totalEtb.toLocaleString()} ETB <span className="text-[#859397] font-normal">({g.tipIds.length} tips)</span></p>
              <p className="text-xs text-[#bac9cd] select-text">{m ? `${m.accountHolderName} · ${m.method === 'telebirr' ? `telebirr ${m.phone}` : `${m.bankName} ${m.accountNumber}`}` : 'No payout details yet. Ask the artist to add them.'}</p>
              {m?.changedRecently && <p className="text-xs text-amber-300">Payout details changed in the last 7 days: check with the artist first.</p>}
            </div>
            <div className="flex gap-2">
              <Input placeholder="Transfer reference" value={refs[g.artistId] || ''} onChange={(e) => setRefs({ ...refs, [g.artistId]: e.target.value })} />
              <Button
                variant="primary"
                loading={act.busy === g.artistId}
                disabled={!m || !refs[g.artistId]?.trim()}
                onClick={async () => {
                  await act.run(g.artistId, () => api.post(`/api/admin/tips/${g.artistId}/paid`, { reference: refs[g.artistId], tipIds: g.tipIds }), 'Marked as sent.');
                  q.reload();
                }}
              >
                Mark as sent
              </Button>
            </div>
          </div>
        );
      })}
    </Card>
  );
};
