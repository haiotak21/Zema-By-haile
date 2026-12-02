// Tips: a listener sends money to an artist through Chapa. Kept apart from Pro payments, so tips never
// enter the royalty pool. The same rule applies: money counts only after we verify it with Chapa.
import { prisma } from './db';
import { audit } from './audit';
import { notifyArtist } from './notifications';
import { verifyChapaPayment } from './payments/chapa';

export const TIP_PREFIX = 'zematip-';
export const TIP_MIN = 10;
export const TIP_MAX = 10_000;

/** Idempotent: webhook, callback and the returning browser can all call it. */
export async function settleTip(txRef: string): Promise<{ status: string; reason?: string }> {
  const tip = await prisma.tip.findUnique({ where: { txRef } });
  if (!tip) return { status: 'not_found' };
  if (tip.status === 'success') return { status: 'success' };

  const v = await verifyChapaPayment(txRef);
  if (!v.paid) return { status: 'pending', reason: 'Payment not completed yet' };
  if (v.currency !== tip.currency || !(v.amount >= tip.amount)) {
    await prisma.tip.updateMany({ where: { id: tip.id, status: { not: 'success' } }, data: { status: 'failed', providerRef: v.reference } });
    await audit(tip.userId ?? 'deleted-user', 'TIP_AMOUNT_MISMATCH', tip.id, { expected: tip.amount, got: v.amount, currency: v.currency });
    return { status: 'failed', reason: 'Amount or currency mismatch' };
  }
  const claimed = await prisma.tip.updateMany({
    where: { id: tip.id, status: { not: 'success' } },
    data: { status: 'success', verifiedAt: new Date(), providerRef: v.reference },
  });
  if (claimed.count === 1) {
    await audit(tip.userId ?? 'deleted-user', 'TIP_PAID', tip.id, { artistId: tip.artistId, amount: tip.amount });
    await notifyArtist(tip.artistId, {
      type: 'tip_received',
      title: `You received a ${tip.amount} ETB tip`,
      body: tip.message || 'A listener sent you a tip.',
      link: '/studio',
      refId: tip.id,
    });
  }
  return { status: 'success' };
}
