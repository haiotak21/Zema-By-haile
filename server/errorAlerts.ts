// Error alerts: groups server and app errors, and tells the superadmins (bell + email) about new ones.
// Never throws and never stores request bodies, cookies or query strings.
import nodeCrypto from 'node:crypto';
import { prisma } from './db';
import { sendEmail, errorAlertEmail } from './email';

const ALERT_AGAIN_MS = 24 * 3600_000; // the same error is announced at most once a day
const MAX_EMAILS_PER_HOUR = 5;
const MAX_ROWS = 500;
let emailTimes: number[] = [];

/** Removes things that differ each time or may be personal: ids, numbers, emails, query strings. */
export const scrub = (s: string) =>
  s
    .replace(/[^\s@"'<>]+@[^\s@"'<>]+\.[A-Za-z]{2,}/g, '<email>')
    .replace(/postgres(ql)?:\/\/\S+/gi, '<database>')
    .replace(/\?[^\s)"']*/g, '')
    .replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, '<id>')
    .replace(/\+?\d{9,}/g, '<number>');

export async function reportError(source: 'server' | 'app', where: string, err: unknown): Promise<void> {
  try {
    const e = err instanceof Error ? err : new Error(String(err));
    const message = scrub(`${where}: ${e.message}`).replace(/\s+/g, ' ').slice(0, 300);
    const detail = scrub(e.stack || '').slice(0, 2000);
    const fingerprint = nodeCrypto.createHash('sha256').update(`${source}|${message.replace(/\d+/g, '#')}`).digest('hex').slice(0, 40);
    const now = new Date();

    const known = await prisma.errorEvent.findUnique({ where: { fingerprint }, select: { id: true } });
    // Anyone can send app errors, so the table has a size limit.
    if (!known && source === 'app' && (await prisma.errorEvent.count({ where: { source: 'app' } })) >= MAX_ROWS) return;
    const row = await prisma.errorEvent.upsert({
      where: { fingerprint },
      create: { fingerprint, source, message, detail },
      update: { count: { increment: 1 }, lastSeen: now, detail, resolvedAt: null },
    });
    // App errors can come from one broken browser extension: wait until it has happened a few times.
    if (source === 'app' && row.count < 3) return;

    const claimed = await prisma.errorEvent.updateMany({
      where: { id: row.id, OR: [{ alertedAt: null }, { alertedAt: { lt: new Date(now.getTime() - ALERT_AGAIN_MS) } }] },
      data: { alertedAt: now },
    });
    if (claimed.count === 0) return;

    const admins = await prisma.user.findMany({ where: { role: 'superadmin', status: 'active' }, select: { id: true, email: true, name: true } });
    await prisma.notification.createMany({
      data: admins.map((a) => ({ userId: a.id, type: 'error_alert', title: source === 'server' ? 'Server error on Zema' : 'App error on Zema', body: message, link: '/admin', refId: row.id })),
    });
    emailTimes = emailTimes.filter((t) => t > Date.now() - 3600_000);
    for (const a of admins) {
      if (emailTimes.length >= MAX_EMAILS_PER_HOUR) break;
      emailTimes.push(Date.now());
      await sendEmail(errorAlertEmail(a.email, a.name, source, message, `${(process.env.APP_URL || '').replace(/\/$/, '')}/admin`));
    }
  } catch (e) {
    console.error('⚠️ [ALERTS] could not record an error:', (e as Error).message);
  }
}
