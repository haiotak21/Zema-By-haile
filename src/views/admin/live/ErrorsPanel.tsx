// Problems recorded on the server and in people's apps. Superadmins also get a notification and an email.
import React from 'react';
import { api } from '../../../lib/api';
import { Alert, Button, Card, Empty, Loading, Panel, date, useAction, useApi } from './ui';

interface Row {
  id: string;
  source: 'server' | 'app';
  message: string;
  detail: string;
  count: number;
  firstSeen: string;
  lastSeen: string;
}

export const ErrorsPanel: React.FC = () => {
  const q = useApi(() => api.get<Row[]>('/api/admin/errors'));
  const act = useAction();
  return (
    <Panel title="Errors" subtitle="Problems recorded on the server and in the app. Close one when it's fixed; it comes back if it happens again." actions={<Button onClick={q.reload}>Refresh</Button>}>
      {q.error && <Alert>{q.error}</Alert>}
      {act.error && <Alert>{act.error}</Alert>}
      {q.loading && !q.data ? <Loading /> : !q.data?.length ? <Empty>No open errors.</Empty> : q.data.map((e) => (
        <Card key={e.id} className="space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-[#e5e2e1] break-words">{e.message}</p>
              <p className="text-xs text-[#859397]">{e.source === 'server' ? 'Server' : 'App'} · {e.count}× · last {date(e.lastSeen)} · first {date(e.firstSeen)}</p>
            </div>
            <Button loading={act.busy === e.id} onClick={async () => (await act.run(e.id, () => api.post(`/api/admin/errors/${e.id}/resolve`))) && q.reload()}>Close</Button>
          </div>
          {e.detail && <details className="text-xs text-[#bac9cd]"><summary className="cursor-pointer">Technical details</summary><pre className="mt-2 whitespace-pre-wrap break-words select-text">{e.detail}</pre></details>}
        </Card>
      ))}
    </Panel>
  );
};
