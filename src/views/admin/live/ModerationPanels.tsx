// Live admin panels: artist applications and content moderation (songs, lyrics, user reports).
import React, { useRef, useState } from 'react';
import { api } from '../../../lib/api';
import type { Song, Lyrics } from '../../../types';
import { formatIsrc } from '../../../lib/songRights';
import { Panel, Card, Badge, Button, Alert, Loading, Empty, Input, Select, TextArea, useApi, useAction, date } from './ui';

interface Application {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userEmailVerified: boolean;
  userAvatarUrl: string | null;
  stageName: string;
  bio: string | null;
  genres: string[];
  socialLinks: Record<string, string> | null;
  portfolioLink: string | null;
  idDocument: { fileName: string; mimeType: string; size: number; createdAt: string } | null;
  idDocumentDeletedAt: string | null;
  status: string;
  reviewNotes: string | null;
  createdAt: string;
  submitted: string;
}

export const ApplicationsPanel: React.FC = () => {
  const [status, setStatus] = useState('pending');
  const list = useApi(() => api.get<Application[]>(`/api/admin/artist-applications${status ? `?status=${status}` : ''}`), [status]);
  const act = useAction();
  const [notes, setNotes] = useState<Record<string, string>>({});

  const review = async (a: Application, decision: 'approved' | 'rejected') => {
    if (decision === 'rejected' && !notes[a.id]?.trim() && !window.confirm('Reject without a note to the applicant?')) return;
    const ok = await act.run(
      a.id,
      () => api.patch(`/api/admin/artist-applications/${a.id}`, { status: decision, notes: notes[a.id] || '' }),
      decision === 'approved' ? `${a.stageName} is now a verified artist.` : `Application from ${a.stageName} rejected.`
    );
    if (ok) list.reload();
  };

  const confirmEmail = async (a: Application) => {
    if (
      !window.confirm(
        `Mark ${a.userEmail} as confirmed without the email link?\n\nOnly do this if you're sure this person owns the address (for example after checking their ID document). This is recorded in the audit log.`
      )
    )
      return;
    const ok = await act.run(`email-${a.id}`, () => api.post(`/api/admin/users/${a.userId}/confirm-email`), `${a.userEmail} marked as confirmed.`);
    if (ok) list.reload();
  };

  return (
    <Panel
      title="Artist Applications"
      subtitle="Approving gives the account Artist Studio access and creates its public artist profile."
      actions={
        <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status filter">
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="">All</option>
        </Select>
      }
    >
      {act.error && <Alert>{act.error}</Alert>}
      {act.notice && <Alert tone="success">{act.notice}</Alert>}
      {list.error && <Alert>{list.error}</Alert>}
      {list.loading && !list.data ? (
        <Loading />
      ) : list.data?.length ? (
        <div className="grid lg:grid-cols-2 gap-4">
          {list.data.map((a) => (
            <Card key={a.id}>
              <div className="flex items-start gap-3">
                {a.userAvatarUrl ? (
                  <img src={a.userAvatarUrl} alt="" className="w-12 h-12 rounded-full object-cover" />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-[#2a2a2a] flex items-center justify-center text-[#bac9cd]">
                    <span className="material-symbols-outlined">person</span>
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-[#e5e2e1] text-lg">{a.stageName}</h3>
                    <Badge value={a.status} />
                    {!a.userEmailVerified && <Badge value="Email not confirmed" />}
                    {!a.userEmailVerified && a.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => confirmEmail(a)}
                        disabled={act.busy === `email-${a.id}`}
                        className="text-[11px] font-semibold text-[#00daf6] hover:underline cursor-pointer disabled:opacity-50"
                      >
                        {act.busy === `email-${a.id}` ? 'Confirming…' : 'Mark email as confirmed'}
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-[#bac9cd]">
                    {a.userName} · {a.userEmail} · {a.submitted}
                  </p>
                </div>
              </div>
              {a.bio && <p className="text-sm text-[#bac9cd] mt-3 whitespace-pre-wrap">{a.bio}</p>}
              <div className="flex flex-wrap gap-1.5 mt-3">
                {a.genres.map((g) => (
                  <span key={g} className="text-[11px] px-2 py-0.5 rounded bg-[#2a2a2a] text-[#bac9cd]">
                    {g}
                  </span>
                ))}
              </div>
              {(a.portfolioLink || a.socialLinks) && (
                <div className="mt-3 text-xs text-[#859397] space-y-0.5 break-all">
                  {a.portfolioLink && <p>Portfolio: {a.portfolioLink}</p>}
                  {a.socialLinks &&
                    Object.entries(a.socialLinks)
                      .filter(([, v]) => v)
                      .map(([k, v]) => (
                        <p key={k}>
                          {k}: {v}
                        </p>
                      ))}
                </div>
              )}
              <div className="mt-3 flex items-center gap-2 text-xs">
                <span className="material-symbols-outlined text-base text-[#bac9cd]" aria-hidden>
                  badge
                </span>
                {a.idDocument ? (
                  <>
                    <a
                      href={`/api/admin/artist-applications/${a.id}/id-document`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#00daf6] hover:underline font-semibold"
                    >
                      {a.idDocument.mimeType === 'application/pdf' ? 'Download' : 'View'} ID document
                    </a>
                    <span className="text-[#859397]">
                      {a.idDocument.fileName} · {Math.max(1, Math.round(a.idDocument.size / 1024))} KB · viewing is logged
                    </span>
                  </>
                ) : a.idDocumentDeletedAt ? (
                  <span className="text-[#859397]">ID checked; copy deleted {date(a.idDocumentDeletedAt)}</span>
                ) : (
                  <Badge value="No ID document" />
                )}
              </div>
              {a.status === 'pending' ? (
                <div className="mt-4 space-y-2">
                  <Input
                    className="w-full"
                    placeholder="Note to the applicant (optional, required context for rejections)"
                    value={notes[a.id] || ''}
                    onChange={(e) => setNotes({ ...notes, [a.id]: e.target.value })}
                  />
                  <div className="flex gap-2">
                    <Button
                      variant="primary"
                      loading={act.busy === a.id}
                      disabled={!a.userEmailVerified || !a.idDocument}
                      title={
                        !a.userEmailVerified
                          ? 'The applicant must confirm their email before approval'
                          : !a.idDocument
                            ? 'The applicant must upload proof of identity before approval'
                            : undefined
                      }
                      onClick={() => review(a, 'approved')}
                    >
                      Approve artist
                    </Button>
                    <Button variant="danger" disabled={act.busy === a.id} onClick={() => review(a, 'rejected')}>
                      Reject
                    </Button>
                  </div>
                </div>
              ) : (
                a.reviewNotes && <p className="mt-3 text-xs text-[#859397]">Review note: {a.reviewNotes}</p>
              )}
            </Card>
          ))}
        </div>
      ) : (
        <Empty>No {status || ''} applications.</Empty>
      )}
    </Panel>
  );
};

type PendingLyrics = Lyrics & { songTitle: string; artistName: string };

/** Plays a pending track through the authenticated stream endpoint (staff may preview unapproved songs). */
const PreviewButton: React.FC<{ songId: string }> = ({ songId }) => {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const toggle = async () => {
    if (playing) {
      audio.current?.pause();
      setPlaying(false);
      return;
    }
    try {
      setErr(null);
      if (!audio.current) {
        const data = await api.get<{ streamUrl: string }>(`/api/songs/${songId}/stream?quality=128k`);
        audio.current = new Audio(data.streamUrl);
        audio.current.onended = () => setPlaying(false);
      }
      await audio.current.play();
      setPlaying(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not play');
    }
  };
  return (
    <>
      <Button onClick={toggle} aria-label={playing ? 'Pause preview' : 'Play preview'}>
        <span className="material-symbols-outlined text-sm align-middle">{playing ? 'pause' : 'play_arrow'}</span> {playing ? 'Pause' : 'Preview'}
      </Button>
      {err && <span className="text-xs text-red-300">{err}</span>}
    </>
  );
};

interface QueueItem {
  id: string;
  type: string;
  targetId: string;
  title: string;
  reason: string | null;
  sub: string;
  risk: string;
  riskScore: number;
  aiConfidence: number;
  flags: string[];
  status: string;
  adminNotes: string | null;
  time: string;
}

export const ModerationPanel: React.FC<{ initialTab?: 'songs' | 'lyrics' | 'reports' | 'copyright' }> = ({ initialTab = 'songs' }) => {
  const [tab, setTab] = useState<'songs' | 'lyrics' | 'reports' | 'copyright'>(initialTab);
  const pending = useApi(() => api.get<{ pendingSongs: Song[]; pendingLyrics: PendingLyrics[] }>('/api/admin/pending-approvals'));
  const [queueStatus, setQueueStatus] = useState('open');
  const queue = useApi(() => api.get<QueueItem[]>(`/api/admin/moderation-queue?status=${queueStatus}`), [queueStatus]);
  const act = useAction();
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [openLyrics, setOpenLyrics] = useState<string | null>(null);

  const decideSong = async (s: Song, approve: boolean) => {
    if (!approve && !reasons[s.id]?.trim()) return act.run(s.id, async () => Promise.reject(new Error('Please give the artist a reason for the rejection.')));
    const ok = await act.run(
      s.id,
      () => api.post('/api/admin/moderate-song', { songId: s.id, approve, reason: reasons[s.id] || '' }),
      approve ? `"${s.title}" is now live.` : `"${s.title}" rejected.`
    );
    if (ok) pending.reload();
  };

  const decideLyrics = async (l: PendingLyrics, approve: boolean) => {
    const ok = await act.run(
      l.id,
      () => api.post('/api/admin/moderate-lyrics', { lyricsId: l.id, approve, rejectionReason: reasons[l.id] || '' }),
      approve ? `Lyrics for "${l.songTitle}" approved.` : `Lyrics for "${l.songTitle}" rejected.`
    );
    if (ok) pending.reload();
  };

  const decideReport = async (i: QueueItem, action: 'approve' | 'reject' | 'escalate') => {
    if (action === 'reject' && !window.confirm(`Uphold this report and take down "${i.title}"?`)) return;
    const ok = await act.run(i.id, () => api.post(`/api/admin/moderation-queue/${i.id}/action`, { action, notes: reasons[i.id] || '' }), 'Report updated.');
    if (ok) {
      queue.reload();
      pending.reload();
    }
  };

  const aiScore = async (i: QueueItem) => {
    await act.run(
      i.id,
      async () => {
        const r = await api.post<{ riskLevel: string; riskScore: number; aiConfidence: number; flags: string[] }>('/api/admin/ai/analyze-moderation-item', {
          title: i.title,
          textContent: i.reason || '',
          type: i.type,
        });
        await api.patch(`/api/admin/moderation-queue/${i.id}/score`, r);
      },
      'AI risk score saved.'
    );
    queue.reload();
  };

  const counts = {
    songs: pending.data?.pendingSongs.length ?? 0,
    lyrics: pending.data?.pendingLyrics.length ?? 0,
    reports: queueStatus === 'open' ? queue.data?.length ?? 0 : undefined,
  };

  const TabBtn: React.FC<{ id: typeof tab; label: string; n?: number }> = ({ id, label, n }) => (
    <button
      type="button"
      onClick={() => setTab(id)}
      className={`px-4 py-2 rounded-lg text-sm font-bold cursor-pointer ${tab === id ? 'bg-[#00daf6] text-[#131313]' : 'bg-[#2a2a2a] text-[#bac9cd] hover:text-white'}`}
    >
      {label}
      {n !== undefined && <span className="ml-2 text-xs opacity-80">{n}</span>}
    </button>
  );

  return (
    <Panel title="Content Moderation" subtitle="Nothing artists upload is public until it is approved here.">
      <div className="flex gap-2 flex-wrap">
        <TabBtn id="songs" label="Songs" n={counts.songs} />
        <TabBtn id="lyrics" label="Lyrics" n={counts.lyrics} />
        <TabBtn id="reports" label="User reports" n={counts.reports} />
        <TabBtn id="copyright" label="Copyright claims" />
      </div>
      {tab === 'copyright' && <CopyrightClaimsPanel onTakedown={() => pending.reload()} />}
      {act.error && <Alert>{act.error}</Alert>}
      {act.notice && <Alert tone="success">{act.notice}</Alert>}
      {(pending.error || queue.error) && <Alert>{pending.error || queue.error}</Alert>}

      {tab === 'songs' &&
        (pending.loading && !pending.data ? (
          <Loading />
        ) : pending.data?.pendingSongs.length ? (
          <div className="space-y-3">
            {pending.data.pendingSongs.map((s) => (
              <Card key={s.id}>
                <div className="flex flex-col md:flex-row md:items-center gap-4">
                  <img src={s.coverUrl} alt="" className="w-16 h-16 rounded-lg object-cover" />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-[#e5e2e1]">
                      {s.title} {s.amharicTitle && <span className="text-[#bac9cd] font-normal">· {s.amharicTitle}</span>}
                    </p>
                    <p className="text-xs text-[#bac9cd]">
                      {s.artistName} · {s.genre} · {s.albumTitle} · released {s.releaseDate}
                      {s.explicit && <span className="ml-2 font-bold text-amber-300">EXPLICIT</span>}
                    </p>
                    {(s.isrc || s.upc || s.recordLabel || s.copyrightOwner || (s.credits && s.credits.length > 0)) && (
                      <p className="text-xs text-[#859397] font-mono break-words">
                        {[
                          s.isrc && `ISRC ${formatIsrc(s.isrc)}`,
                          s.upc && `UPC ${s.upc}`,
                          s.recordLabel && `Label ${s.recordLabel}`,
                          s.copyrightOwner && `© ${s.copyrightYear ?? ''} ${s.copyrightOwner}`.replace('  ', ' '),
                          s.credits && s.credits.length > 0 && `Credits: ${s.credits.map((c) => `${c.name} (${c.role})`).join(', ')}`,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <PreviewButton songId={s.id} />
                    <Input
                      placeholder="Reason (required to reject)"
                      value={reasons[s.id] || ''}
                      onChange={(e) => setReasons({ ...reasons, [s.id]: e.target.value })}
                    />
                    <Button variant="primary" loading={act.busy === s.id} onClick={() => decideSong(s, true)}>
                      Approve
                    </Button>
                    <Button variant="danger" disabled={act.busy === s.id} onClick={() => decideSong(s, false)}>
                      Reject
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Empty>No songs waiting for review.</Empty>
        ))}

      {tab === 'lyrics' &&
        (pending.loading && !pending.data ? (
          <Loading />
        ) : pending.data?.pendingLyrics.length ? (
          <div className="space-y-3">
            {pending.data.pendingLyrics.map((l) => (
              <Card key={l.id}>
                <div className="flex flex-col md:flex-row md:items-center gap-3">
                  <div className="flex-1">
                    <p className="font-bold text-[#e5e2e1]">{l.songTitle}</p>
                    <p className="text-xs text-[#bac9cd]">
                      {l.artistName} · {l.lrcLines.length ? `${l.lrcLines.length} synced lines` : 'plain text'} · updated {date(l.updatedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button onClick={() => setOpenLyrics(openLyrics === l.id ? null : l.id)}>{openLyrics === l.id ? 'Hide' : 'Read lyrics'}</Button>
                    <Input placeholder="Reason (if rejecting)" value={reasons[l.id] || ''} onChange={(e) => setReasons({ ...reasons, [l.id]: e.target.value })} />
                    <Button variant="primary" loading={act.busy === l.id} onClick={() => decideLyrics(l, true)}>
                      Approve
                    </Button>
                    <Button variant="danger" disabled={act.busy === l.id} onClick={() => decideLyrics(l, false)}>
                      Reject
                    </Button>
                  </div>
                </div>
                {openLyrics === l.id && (
                  <pre className="mt-4 p-4 rounded-xl bg-[#131313] text-sm text-[#e5e2e1] whitespace-pre-wrap font-sans max-h-80 overflow-y-auto">
                    {l.lrcLines.length ? l.lrcLines.map((x) => `[${x.time.toFixed(1)}s] ${x.text}`).join('\n') : l.plainText}
                  </pre>
                )}
              </Card>
            ))}
          </div>
        ) : (
          <Empty>No lyrics waiting for review.</Empty>
        ))}

      {tab === 'reports' && (
        <>
          <div className="flex justify-end">
            <Select value={queueStatus} onChange={(e) => setQueueStatus(e.target.value)} aria-label="Report status">
              <option value="open">Open</option>
              <option value="approved">Dismissed</option>
              <option value="rejected">Upheld</option>
              <option value="all">All</option>
            </Select>
          </div>
          {queue.loading && !queue.data ? (
            <Loading />
          ) : queue.data?.length ? (
            <div className="space-y-3">
              {queue.data.map((i) => (
                <Card key={i.id}>
                  <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-[#e5e2e1]">{i.title}</p>
                        <Badge value={i.type} />
                        <Badge value={i.risk} />
                        <Badge value={i.status} />
                      </div>
                      <p className="text-xs text-[#bac9cd] mt-1">
                        {i.sub} · {i.time}
                        {i.aiConfidence > 0 && ` · AI risk ${i.riskScore}/100 (${i.aiConfidence}% confidence)`}
                      </p>
                      {i.adminNotes && <p className="text-[11px] text-[#859397] mt-1 whitespace-pre-wrap">{i.adminNotes}</p>}
                    </div>
                    {(i.status === 'pending' || i.status === 'escalated') && (
                      <div className="flex items-center gap-2 flex-wrap">
                        <Button onClick={() => aiScore(i)} disabled={act.busy === i.id}>
                          AI score
                        </Button>
                        <Input placeholder="Note" value={reasons[i.id] || ''} onChange={(e) => setReasons({ ...reasons, [i.id]: e.target.value })} />
                        <Button onClick={() => decideReport(i, 'approve')} disabled={act.busy === i.id}>
                          Dismiss
                        </Button>
                        {i.status !== 'escalated' && (
                          <Button onClick={() => decideReport(i, 'escalate')} disabled={act.busy === i.id}>
                            Escalate
                          </Button>
                        )}
                        <Button variant="danger" onClick={() => decideReport(i, 'reject')} disabled={act.busy === i.id}>
                          Uphold &amp; take down
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Empty>No reports here.</Empty>
          )}
        </>
      )}
    </Panel>
  );
};

/** Report button for listeners (song / lyrics / artist profile). */
export const ReportForm: React.FC<{ type: 'song' | 'lyrics' | 'profile'; targetId: string; onDone?: () => void }> = ({ type, targetId, onDone }) => {
  const [reason, setReason] = useState('');
  const act = useAction();
  return (
    <div className="space-y-2">
      <TextArea className="w-full" rows={3} placeholder="What's wrong with this content?" value={reason} onChange={(e) => setReason(e.target.value)} />
      {act.error && <Alert>{act.error}</Alert>}
      {act.notice ? (
        <Alert tone="success">{act.notice}</Alert>
      ) : (
        <Button
          variant="primary"
          loading={!!act.busy}
          disabled={!reason.trim()}
          onClick={async () => {
            if (await act.run('r', () => api.post('/api/reports', { type, targetId, reason }), 'Thanks — our moderators will review it.')) onDone?.();
          }}
        >
          Send report
        </Button>
      )}
    </div>
  );
};

// ---------------------------------------------------------------- Copyright claims

interface CopyrightClaim {
  id: string;
  reference: string;
  claimantName: string;
  claimantEmail: string;
  claimantPhone: string | null;
  organization: string | null;
  relationship: 'owner' | 'agent';
  songId: string | null;
  song: { id: string; title: string; artistName: string; moderationStatus: string } | null;
  contentUrl: string;
  originalWork: string;
  details: string;
  signature: string;
  status: 'pending' | 'upheld' | 'rejected';
  resolution: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

const CopyrightClaimsPanel: React.FC<{ onTakedown: () => void }> = ({ onTakedown }) => {
  const [status, setStatus] = useState('pending');
  const claims = useApi(() => api.get<CopyrightClaim[]>(`/api/admin/copyright-claims?status=${status}`), [status]);
  const act = useAction();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [songIds, setSongIds] = useState<Record<string, string>>({});

  const decide = async (c: CopyrightClaim, decision: 'upheld' | 'rejected') => {
    const songId = songIds[c.id]?.trim() || undefined;
    if (decision === 'upheld') {
      const title = c.song?.title || songId || 'this song';
      if (!window.confirm(`Uphold claim ${c.reference} and take down "${title}"? The claimant and the artist will be emailed.`)) return;
    }
    const ok = await act.run(
      c.id,
      () => api.post(`/api/admin/copyright-claims/${c.id}/decision`, { decision, note: notes[c.id] || '', songId }),
      decision === 'upheld' ? `${c.reference}: song taken down, claimant and artist emailed.` : `${c.reference}: rejected, claimant emailed.`
    );
    if (ok) {
      claims.reload();
      if (decision === 'upheld') onTakedown();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Claim status">
          <option value="pending">Waiting for review</option>
          <option value="upheld">Upheld (taken down)</option>
          <option value="rejected">Rejected</option>
          <option value="all">All</option>
        </Select>
        <Button onClick={() => claims.reload()}>Refresh</Button>
      </div>
      {act.error && <Alert>{act.error}</Alert>}
      {act.notice && <Alert tone="success">{act.notice}</Alert>}
      {claims.error && <Alert>{claims.error}</Alert>}
      {claims.loading && !claims.data ? (
        <Loading />
      ) : !claims.data?.length ? (
        <Empty>No copyright claims here.</Empty>
      ) : (
        claims.data.map((c) => (
          <Card key={c.id}>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="font-mono text-xs text-[#00daf6]">{c.reference}</span>
              <Badge value={c.status === 'upheld' ? 'approved' : c.status} />
              <span className="text-xs text-[#859397]">filed {date(c.createdAt)}</span>
            </div>
            <div className="grid md:grid-cols-2 gap-4 text-sm">
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-wider text-[#859397] font-semibold">Claimant</p>
                <p className="text-[#e5e2e1] font-semibold">
                  {c.claimantName} <span className="text-[#bac9cd] font-normal">({c.relationship === 'owner' ? 'owner' : 'agent for owner'})</span>
                </p>
                <p className="text-[#bac9cd]">
                  <a className="text-[#00daf6] hover:underline" href={`mailto:${c.claimantEmail}`}>{c.claimantEmail}</a>
                  {c.claimantPhone && ` · ${c.claimantPhone}`}
                  {c.organization && ` · ${c.organization}`}
                </p>
                <p className="text-xs text-[#859397]">Signed: “{c.signature}” · both statements confirmed</p>
              </div>
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-wider text-[#859397] font-semibold">Content on Zema</p>
                {c.song ? (
                  <p className="text-[#e5e2e1]">
                    <strong>{c.song.title}</strong> by {c.song.artistName} <Badge value={c.song.moderationStatus} />
                  </p>
                ) : (
                  <p className="text-amber-300 text-xs">Not linked to a song yet — paste the song id below to uphold.</p>
                )}
                <p className="text-[#bac9cd] break-words">{c.contentUrl}</p>
              </div>
              <div className="md:col-span-2 space-y-1">
                <p className="text-[11px] uppercase tracking-wider text-[#859397] font-semibold">Original work</p>
                <p className="text-[#e5e2e1] whitespace-pre-wrap break-words">{c.originalWork}</p>
                <p className="text-[11px] uppercase tracking-wider text-[#859397] font-semibold pt-2">Why it infringes</p>
                <p className="text-[#e5e2e1] whitespace-pre-wrap break-words">{c.details}</p>
              </div>
            </div>
            {c.status === 'pending' ? (
              <div className="mt-4 pt-4 border-t border-[#3b494c]/40 flex flex-col md:flex-row gap-2 md:items-center">
                {!c.song && (
                  <Input
                    placeholder="Song id to link"
                    value={songIds[c.id] || ''}
                    onChange={(e) => setSongIds({ ...songIds, [c.id]: e.target.value })}
                    className="md:w-48"
                  />
                )}
                <Input
                  placeholder="Note to claimant (required to reject)"
                  value={notes[c.id] || ''}
                  onChange={(e) => setNotes({ ...notes, [c.id]: e.target.value })}
                  className="flex-1"
                />
                <Button variant="danger" loading={act.busy === c.id} onClick={() => decide(c, 'upheld')}>
                  Uphold &amp; take down
                </Button>
                <Button disabled={act.busy === c.id} onClick={() => decide(c, 'rejected')}>
                  Reject claim
                </Button>
              </div>
            ) : (
              <p className="mt-4 pt-4 border-t border-[#3b494c]/40 text-xs text-[#bac9cd]">
                Decided {date(c.resolvedAt)}{c.resolution ? ` — “${c.resolution}”` : ''}
              </p>
            )}
          </Card>
        ))
      )}
    </div>
  );
};
