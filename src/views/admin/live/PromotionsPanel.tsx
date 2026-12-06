// Superadmin → Promotions: banners and paid ads, where they show, when they run, and how they did.
import React, { useState } from 'react';
import { api } from '../../../lib/api';
import { Panel, Card, Stat, Badge, Button, Input, TextArea, Select, Alert, Loading, Empty, useApi, useAction, fmt, date } from './ui';
import { sendForm, toLocalInput, fromLocalInput } from './formHelpers';

interface Promotion {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  mobileImageUrl: string | null;
  link: string;
  isAd: boolean;
  placement: string;
  advertiser: string | null;
  priceEtb: number;
  startsAt: string;
  endsAt: string | null;
  active: boolean;
  sortOrder: number;
  impressions: number;
  clicks: number;
  clickRate: number;
  status: 'running' | 'scheduled' | 'ended' | 'paused';
}
interface PromotionList {
  promotions: Promotion[];
  totals: { running: number; impressions: number; clicks: number; adRevenueEtb: number };
}

const PLACEMENT_LABELS: Record<string, string> = {
  home_top: 'Home — top (large)',
  home_middle: 'Home — between rows',
  search: 'Search page',
};

const PromotionForm: React.FC<{ existing?: Promotion; onDone: () => void; onCancel?: () => void }> = ({ existing, onDone, onCancel }) => {
  const act = useAction();
  const [title, setTitle] = useState(existing?.title ?? '');
  const [subtitle, setSubtitle] = useState(existing?.subtitle ?? '');
  const [link, setLink] = useState(existing?.link ?? '');
  const [placement, setPlacement] = useState(existing?.placement ?? 'home_top');
  const [isAd, setIsAd] = useState(existing?.isAd ?? false);
  const [advertiser, setAdvertiser] = useState(existing?.advertiser ?? '');
  const [price, setPrice] = useState(String(existing?.priceEtb ?? ''));
  const [startsAt, setStartsAt] = useState(toLocalInput(existing?.startsAt));
  const [endsAt, setEndsAt] = useState(toLocalInput(existing?.endsAt));
  const [order, setOrder] = useState(String(existing?.sortOrder ?? 0));
  const [image, setImage] = useState<File | null>(null);
  const [mobileImage, setMobileImage] = useState<File | null>(null);

  const save = async () => {
    const form = new FormData();
    form.append('title', title);
    form.append('subtitle', subtitle);
    form.append('link', link);
    form.append('placement', placement);
    form.append('isAd', String(isAd));
    form.append('advertiser', isAd ? advertiser : '');
    form.append('priceEtb', isAd ? price || '0' : '0');
    if (startsAt) form.append('startsAt', fromLocalInput(startsAt));
    form.append('endsAt', fromLocalInput(endsAt));
    form.append('sortOrder', order || '0');
    if (image) form.append('image', image);
    if (mobileImage) form.append('mobileImage', mobileImage);
    const ok = await act.run(
      'save',
      () => (existing ? sendForm('PATCH', `/api/admin/promotions/${existing.id}`, form) : sendForm('POST', '/api/admin/promotions', form)),
      existing ? 'Banner saved.' : 'Banner created.'
    );
    if (ok) onDone();
  };

  return (
    <Card className="space-y-3">
      <h3 className="font-bold text-[#e5e2e1]">{existing ? `Edit “${existing.title}”` : 'New banner or ad'}</h3>
      {act.error && <Alert>{act.error}</Alert>}
      <div className="grid md:grid-cols-2 gap-3">
        <label className="space-y-1 text-xs text-[#bac9cd]">
          Title (shown on the banner)
          <Input className="w-full" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="New album from …, out now" />
        </label>
        <label className="space-y-1 text-xs text-[#bac9cd]">
          Short line (optional)
          <Input className="w-full" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} maxLength={200} />
        </label>
        <label className="space-y-1 text-xs text-[#bac9cd]">
          Opens when tapped (optional)
          <Input className="w-full" value={link} onChange={(e) => setLink(e.target.value)} placeholder="/song/…, /artist/…, /podcast/… or https://…" />
        </label>
        <label className="space-y-1 text-xs text-[#bac9cd]">
          Where it shows
          <Select className="w-full" value={placement} onChange={(e) => setPlacement(e.target.value)}>
            {Object.entries(PLACEMENT_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </label>
        <label className="space-y-1 text-xs text-[#bac9cd]">
          Starts (empty = now)
          <Input type="datetime-local" className="w-full" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        </label>
        <label className="space-y-1 text-xs text-[#bac9cd]">
          Ends (empty = keeps running)
          <Input type="datetime-local" className="w-full" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
        </label>
        <label className="space-y-1 text-xs text-[#bac9cd]">
          Wide picture for computers {existing ? '(leave empty to keep)' : ''} — best 1500×500
          <Input type="file" accept="image/jpeg,image/png,image/webp" className="w-full" onChange={(e) => setImage(e.target.files?.[0] ?? null)} />
        </label>
        <label className="space-y-1 text-xs text-[#bac9cd]">
          Picture for phones (optional) — best 1000×500
          <Input type="file" accept="image/jpeg,image/png,image/webp" className="w-full" onChange={(e) => setMobileImage(e.target.files?.[0] ?? null)} />
        </label>
        <label className="space-y-1 text-xs text-[#bac9cd]">
          Order (lower shows first)
          <Input type="number" className="w-full" value={order} onChange={(e) => setOrder(e.target.value)} />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm text-[#e5e2e1] cursor-pointer">
        <input type="checkbox" checked={isAd} onChange={(e) => setIsAd(e.target.checked)} />
        This is a paid ad (marked “Ad”, and not shown to Pro members)
      </label>
      {isAd && (
        <div className="grid md:grid-cols-2 gap-3">
          <label className="space-y-1 text-xs text-[#bac9cd]">
            Advertiser
            <Input className="w-full" value={advertiser} onChange={(e) => setAdvertiser(e.target.value)} maxLength={120} />
          </label>
          <label className="space-y-1 text-xs text-[#bac9cd]">
            Price paid (ETB, for your records)
            <Input type="number" min={0} className="w-full" value={price} onChange={(e) => setPrice(e.target.value)} />
          </label>
        </div>
      )}
      <div className="flex gap-2">
        <Button variant="primary" loading={act.busy === 'save'} disabled={!title.trim() || (!existing && !image)} onClick={save}>
          {existing ? 'Save' : 'Create banner'}
        </Button>
        {onCancel && <Button onClick={onCancel}>Cancel</Button>}
      </div>
      {!existing && !image && <p className="text-xs text-[#859397]">Choose a wide picture to create the banner.</p>}
    </Card>
  );
};

export const PromotionsPanel: React.FC = () => {
  const list = useApi(() => api.get<PromotionList>('/api/admin/promotions'));
  const act = useAction();
  const [editing, setEditing] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const t = list.data?.totals;

  return (
    <Panel
      title="Promotions & ads"
      subtitle="Banners on Home and Search. Your own promotions show to everyone; paid ads are marked “Ad” and hidden from Pro members."
      actions={!creating && <Button variant="primary" onClick={() => setCreating(true)}>New banner</Button>}
    >
      {act.error && <Alert>{act.error}</Alert>}
      {act.notice && <Alert tone="success">{act.notice}</Alert>}
      {t && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Stat label="Running now" value={fmt(t.running)} />
          <Stat label="Times seen" value={fmt(t.impressions)} />
          <Stat label="Taps" value={fmt(t.clicks)} hint={t.impressions ? `${((t.clicks / t.impressions) * 100).toFixed(1)}% of views` : undefined} />
          <Stat label="Ad income recorded" value={`${fmt(t.adRevenueEtb)} ETB`} tone="good" />
        </div>
      )}
      {creating && (
        <PromotionForm
          onCancel={() => setCreating(false)}
          onDone={() => {
            setCreating(false);
            list.reload();
          }}
        />
      )}
      {list.error && <Alert>{list.error}</Alert>}
      {list.loading && !list.data ? (
        <Loading />
      ) : list.data?.promotions.length ? (
        <div className="space-y-3">
          {list.data.promotions.map((p) =>
            editing === p.id ? (
              <PromotionForm
                key={p.id}
                existing={p}
                onCancel={() => setEditing(null)}
                onDone={() => {
                  setEditing(null);
                  list.reload();
                }}
              />
            ) : (
              <Card key={p.id}>
                <div className="flex flex-col md:flex-row gap-4">
                  <img src={p.imageUrl} alt="" className="w-full md:w-64 aspect-[3/1] object-cover rounded-lg border border-[#2a2a2a]" />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-[#e5e2e1]">{p.title}</h4>
                      <Badge value={p.status} />
                      {p.isAd && <Badge value="paid ad" />}
                    </div>
                    {p.subtitle && <p className="text-sm text-[#bac9cd]">{p.subtitle}</p>}
                    <p className="text-xs text-[#859397]">
                      {PLACEMENT_LABELS[p.placement] || p.placement} · from {date(p.startsAt)}
                      {p.endsAt ? ` until ${date(p.endsAt)}` : ' · no end date'}
                    </p>
                    {p.link && <p className="text-xs text-[#00daf6] truncate">Opens: {p.link}</p>}
                    {p.isAd && (
                      <p className="text-xs text-[#bac9cd]">
                        {p.advertiser || 'No advertiser named'} · {fmt(p.priceEtb)} ETB
                      </p>
                    )}
                    <p className="text-xs text-[#e5e2e1]">
                      Seen {fmt(p.impressions)} times · {fmt(p.clicks)} taps · {p.clickRate}% tap rate
                    </p>
                  </div>
                  <div className="flex md:flex-col gap-2 shrink-0">
                    <Button onClick={() => setEditing(p.id)}>Edit</Button>
                    <Button
                      disabled={act.busy === p.id}
                      onClick={async () => {
                        if (await act.run(p.id, () => api.patch(`/api/admin/promotions/${p.id}`, { active: !p.active }), p.active ? 'Paused.' : 'Running again.')) list.reload();
                      }}
                    >
                      {p.active ? 'Pause' : 'Resume'}
                    </Button>
                    <Button
                      variant="danger"
                      disabled={act.busy === p.id}
                      onClick={async () => {
                        if (window.confirm(`Delete “${p.title}”? Its numbers are deleted too.`) && (await act.run(p.id, () => api.del(`/api/admin/promotions/${p.id}`), 'Deleted.'))) list.reload();
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </Card>
            )
          )}
        </div>
      ) : (
        <Empty>No banners yet. Create one to show it on Home or Search.</Empty>
      )}
    </Panel>
  );
};
