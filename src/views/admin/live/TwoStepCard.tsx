// Two-step login for staff: set up an authenticator app, save recovery codes, turn it off.
import React, { useState } from 'react';
import { api } from '../../../lib/api';
import { Alert, Button, Card, Input, useAction, useApi } from './ui';

interface Status {
  enabled: boolean;
  recoveryCodesLeft: number;
  needsPassword: boolean;
}

export const TwoStepCard: React.FC = () => {
  const q = useApi(() => api.get<Status>('/api/auth/two-step'));
  const act = useAction();
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const s = q.data;

  const start = () =>
    act.run('start', async () => {
      const r = await api.post<{ secret: string; otpauthUrl: string }>('/api/auth/two-step/setup', { password });
      const { toDataURL } = await import('qrcode'); // only loaded when someone sets it up
      setSetup({ secret: r.secret, qr: await toDataURL(r.otpauthUrl, { width: 200, margin: 2 }) });
      setPassword('');
    });
  const enable = () =>
    act.run('enable', async () => {
      const r = await api.post<{ recoveryCodes: string[] }>('/api/auth/two-step/enable', { code });
      setCodes(r.recoveryCodes);
      setSetup(null);
      setCode('');
      await q.reload();
    });
  const disable = () =>
    act.run('off', async () => {
      await api.post('/api/auth/two-step/disable', { password, code });
      setPassword('');
      setCode('');
      setCodes(null);
      await q.reload();
    }, 'Two-step login is off.');

  return (
    <Card className="space-y-3 lg:col-span-2">
      <h3 className="font-bold text-[#e5e2e1]">Two-step login {s && <span className={s.enabled ? 'text-emerald-300' : 'text-amber-300'}>· {s.enabled ? 'On' : 'Off'}</span>}</h3>
      <p className="text-sm text-[#bac9cd]">Signing in also asks for a 6-digit code from an app on your phone, such as Google Authenticator. Someone who steals your password still can't get in.</p>
      {q.error && <Alert>{q.error}</Alert>}
      {act.error && <Alert>{act.error}</Alert>}
      {act.notice && <Alert tone="success">{act.notice}</Alert>}

      {codes && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
          <p className="text-sm text-amber-200"><strong>Save these recovery codes now.</strong> They are shown only once. Each one signs you in once if you lose your phone. Keep them on paper or in a password manager.</p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono text-sm text-white select-text">{codes.map((c) => <span key={c}>{c}</span>)}</div>
          <div className="flex gap-2">
            <Button onClick={() => act.run('copy', () => navigator.clipboard.writeText(codes.join('\n')), 'Copied.')}>Copy</Button>
            <Button variant="primary" onClick={() => setCodes(null)}>I saved them</Button>
          </div>
        </div>
      )}

      {s && !s.enabled && !setup && (
        <div className="flex flex-wrap gap-2">
          {s.needsPassword && <Input type="password" autoComplete="current-password" placeholder="Your password" value={password} onChange={(e) => setPassword(e.target.value)} />}
          <Button variant="primary" loading={act.busy === 'start'} disabled={s.needsPassword && !password} onClick={start}>Set up</Button>
        </div>
      )}
      {setup && (
        <div className="flex flex-col sm:flex-row gap-5">
          <img src={setup.qr} alt="QR code for your authenticator app" className="w-[200px] h-[200px] rounded-lg" />
          <div className="space-y-3 text-sm text-[#bac9cd]">
            <p>1. Open your authenticator app and scan this picture.</p>
            <p>Can't scan? Type this key: <span className="font-mono text-white break-all select-text">{setup.secret}</span></p>
            <p>2. Enter the 6-digit code it shows.</p>
            <div className="flex gap-2">
              <Input inputMode="numeric" autoComplete="one-time-code" maxLength={7} placeholder="123456" className="w-32" value={code} onChange={(e) => setCode(e.target.value)} />
              <Button variant="primary" loading={act.busy === 'enable'} disabled={code.replace(/\s/g, '').length !== 6} onClick={enable}>Turn on</Button>
              <Button onClick={() => setSetup(null)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}
      {s?.enabled && (
        <div className="space-y-2">
          <p className="text-xs text-[#859397]">{s.recoveryCodesLeft} recovery codes left.{s.recoveryCodesLeft < 3 ? ' Turn it off and on again to get new ones.' : ''}</p>
          <div className="flex flex-wrap gap-2">
            {s.needsPassword && <Input type="password" autoComplete="current-password" placeholder="Your password" value={password} onChange={(e) => setPassword(e.target.value)} />}
            <Input autoComplete="one-time-code" placeholder="Code or recovery code" value={code} onChange={(e) => setCode(e.target.value)} />
            <Button variant="danger" loading={act.busy === 'off'} disabled={!code} onClick={disable}>Turn off</Button>
          </div>
        </div>
      )}
    </Card>
  );
};
