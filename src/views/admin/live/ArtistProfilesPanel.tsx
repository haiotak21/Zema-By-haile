// Every artist profile: spot copies, give or take away the verified badge, remove test profiles.
import React from 'react';
import { api } from '../../../lib/api';
import { Panel, Card, Button, Alert, Loading, Empty, useApi, useAction } from './ui';

interface Profile {
  id: string;
  stageName: string;
  verified: boolean;
  hasAccount: boolean;
  email: string | null;
  songs: number;
  followers: number;
  createdAt: string;
  duplicateName: boolean;
}

export const ArtistProfilesPanel: React.FC<{ canRemove: boolean }> = ({ canRemove }) => {
  const list = useApi(() => api.get<Profile[]>('/api/admin/artist-profiles'));
  const act = useAction();
  const rows = list.data ?? [];
  const copies = rows.filter((r) => r.duplicateName).length;

  const setVerified = async (p: Profile, verified: boolean) => {
    if (await act.run(p.id, () => api.patch(`/api/admin/artist-profiles/${p.id}`, { verified }), verified ? `${p.stageName} is verified.` : `Badge removed from ${p.stageName}.`)) list.reload();
  };
  const remove = async (p: Profile) => {
    const msg = `Remove the profile "${p.stageName}"${p.songs ? ` and its ${p.songs} song${p.songs === 1 ? '' : 's'}` : ''}? This can't be undone.`;
    if (window.confirm(msg) && (await act.run(p.id, () => api.del(`/api/admin/artist-profiles/${p.id}`), `${p.stageName} was removed.`))) list.reload();
  };

  return (
    <Panel title="Artist profiles" subtitle="Every artist on Zema. Only verify someone after checking who they are. Profiles without an account are test or catalogue entries.">
      {act.error && <Alert tone="error">{act.error}</Alert>}
      {act.notice && <Alert tone="success">{act.notice}</Alert>}
      {copies > 0 && <Alert tone="info">{copies} profiles share a name with another profile. Keep the real one and remove the copies.</Alert>}
      {list.loading && !list.data ? (
        <Loading />
      ) : rows.length === 0 ? (
        <Empty>No artist profiles yet.</Empty>
      ) : (
        <Card className="divide-y divide-[#3b494c]/30">
          {rows.map((p) => (
            <div key={p.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-4">
              <div className="flex-1 min-w-0">
                <p className="font-bold text-[#e5e2e1] truncate">
                  {p.stageName}
                  {p.verified && <span className="ml-2 text-[10px] font-bold uppercase text-[#00daf6]">Verified</span>}
                  {p.duplicateName && <span className="ml-2 text-[10px] font-bold uppercase text-amber-300">Same name as another</span>}
                </p>
                <p className="text-xs text-[#859397] truncate">
                  {p.hasAccount ? p.email : 'No account'} · {p.songs} song{p.songs === 1 ? '' : 's'} · {p.followers} follower{p.followers === 1 ? '' : 's'} · added {new Date(p.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <Button loading={act.busy === p.id} onClick={() => setVerified(p, !p.verified)}>
                  {p.verified ? 'Remove badge' : 'Verify'}
                </Button>
                {canRemove && !p.hasAccount && (
                  <Button variant="danger" disabled={act.busy === p.id} onClick={() => remove(p)}>
                    Remove
                  </Button>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}
    </Panel>
  );
};
