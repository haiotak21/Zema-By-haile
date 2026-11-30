// Imported FIRST by test scripts (ES module imports are hoisted, so env set in a test file's body
// would run after '../server' was already evaluated).
//
// Tests need a DISPOSABLE PostgreSQL database. They never use DATABASE_URL from .env, because the
// test runner wipes the database it uses. Set TEST_DATABASE_URL, e.g.:
//   TEST_DATABASE_URL=postgresql://localhost:5432/zema_test npm test
process.env.TEST_MODE = 'true';
process.env.NODE_ENV = process.env.NODE_ENV || 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'zema-test-secret-key-2026';

const url = process.env.TEST_DATABASE_URL;
if (!url) {
  console.error('❌ Set TEST_DATABASE_URL to a disposable PostgreSQL database (its name must contain "test").');
  process.exit(1);
}
let dbName = '';
try {
  dbName = new URL(url).pathname.replace(/^\//, '');
} catch {
  // invalid URL
}
if (!/test/i.test(dbName)) {
  console.error(`❌ Refusing to run: TEST_DATABASE_URL database "${dbName}" doesn't contain "test" (tests delete data).`);
  process.exit(1);
}
process.env.DATABASE_URL = url;

// Never touch real external services from tests, even though the server loads .env:
// dotenv does not override variables that already exist, so blanking them here wins.
for (const key of ['S3_ENDPOINT', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY', 'GEMINI_API_KEY', 'CHAPA_SECRET_KEY', 'CHAPA_WEBHOOK_SECRET', 'RESEND_API_KEY', 'GEO_COUNTRY_HEADER', 'ARTIST_REVENUE_SHARE_PERCENT']) {
  process.env[key] = '';
}
export {};
