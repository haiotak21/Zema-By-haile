// Every artist profile: spot copies, give or take away the verified badge, remove artists from Zema,
// remove test profiles.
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
  removed: boolean;
}

export const ArtistProfilesPanel: React.FC = () => {
  const list = useApi(() => api.get<Profile[]>('/api/admin/artist-profiles'));
  const act = useAction();
  const all = list.data ?? [];
  const rows = all.filter((r) => !r.removed);
  const removedCount = all.length - rows.length;
  const copies = rows.filter((r) => r.duplicateName).length;

  const setVerified = async (p: Profile, verified: boolean) => {
    if (await act.run(p.id, () => api.patch(`/api/admin/artist-profiles/${p.id}`, { verified }), verified ? `${p.stageName} is verified.` : `Badge removed from ${p.stageName}.`)) list.reload();
  };

  const removeArtist = async (p: Profile) => {
    const what = p.hasAccount
      ? `Remove ${p.stageName} from Zema?\n\nTheir account (${p.email}) becomes a listener account and their ${p.songs} song${p.songs === 1 ? '' : 's'} come off the site. They are told in their notifications.`
      : `Remove ${p.stageName} from Zema?\n\nThe profile and its ${p.songs} song${p.songs === 1 ? '' : 's'} come off the site.`;
    if (!window.confirm(`${what}\n\nIf the artist has tips or royalty records, the profile is kept hidden for the accounts; otherwise it is deleted.`)) return;
    const reason = window.prompt('Reason (optional, shown to the artist):', '');
    if (reason === null) return;
    const ok = await act.run(
      p.id,
      () => api.post<{ songs: number; keptForRecords: boolean }>(`/api/admin/artist-profiles/${p.id}/remove`, { reason }),
      `${p.stageName} was removed from Zema.`
    );
    if (ok) list.reload();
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
                <Button variant="danger" disabled={act.busy === p.id} onClick={() => removeArtist(p)}>
                  Remove from artists
                </Button>
              </div>
            </div>
          ))}
        </Card>
      )}
      {removedCount > 0 && (
        <p className="text-xs text-[#859397] mt-3">
          {removedCount} removed artist{removedCount === 1 ? ' is' : 's are'} kept hidden because of tips or royalty records.
        </p>
      )}
    </Panel>
  );
};
