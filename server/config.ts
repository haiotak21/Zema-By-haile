// Production settings check, run once at startup. Missing essentials stop the server with a clear
// message (better than a site that half-works); missing optional services are listed as warnings.
import { isR2Configured } from './r2';
import { isChapaConfigured } from './payments/chapa';
import { getSharePercent } from './royalties';

export function checkProductionConfig(): void {
  if (process.env.NODE_ENV !== 'production') return;
  const errors: string[] = [];
  const warnings: string[] = [];

  const jwt = process.env.JWT_SECRET || '';
  if (jwt.length < 32) errors.push('JWT_SECRET must be at least 32 random characters (generate one: openssl rand -hex 32).');

  const appUrl = process.env.APP_URL || '';
  if (!/^https:\/\/[^/]+/.test(appUrl)) {
    errors.push('APP_URL must be your public https address, e.g. https://zema.et (used in email links and payment callbacks).');
  }
  if (!process.env.RESEND_API_KEY) errors.push('RESEND_API_KEY is missing: confirmation and password-reset emails would not be sent.');
  else if (!process.env.EMAIL_FROM) errors.push('EMAIL_FROM is missing, e.g. "Zema <no-reply@zema.et>" (on a domain verified in Resend).');

  if (!isChapaConfigured()) warnings.push('CHAPA_SECRET_KEY is not set: Zema Pro cannot be bought.');
  else if (/^CHASECK_TEST-/.test(process.env.CHAPA_SECRET_KEY || '')) warnings.push('CHAPA_SECRET_KEY is a TEST key: payments are not real.');
  if (!isR2Configured) warnings.push('Cloudflare R2 (S3_*) is not set: uploaded songs cannot be stored or streamed.');
  if (!process.env.GEMINI_API_KEY) warnings.push('GEMINI_API_KEY is not set: AI features use simple fallbacks.');
  if (getSharePercent() === null) warnings.push('ARTIST_REVENUE_SHARE_PERCENT is not set: artist earnings stay at 0.');

  for (const w of warnings) console.warn(`⚠️  [CONFIG] ${w}`);
  if (errors.length) {
    for (const e of errors) console.error(`❌ [CONFIG] ${e}`);
    console.error('❌ FATAL: fix the settings above and restart. (See .env.example and README → Deploying.)');
    process.exit(1);
  }
  console.log('✅ [CONFIG]: production settings look good');
}
