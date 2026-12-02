# Zema — Ethiopian Music Platform

Streaming, lyrics, artist uploads with moderation, Zema Pro (Chapa payments) and AI features (Gemini).

- **Frontend:** React 19 + Vite + Tailwind (`src/`)
- **Backend:** Express (`server/`), entry point `server.ts`
- **Database:** PostgreSQL via Prisma (`prisma/schema.prisma`) — the only data store
- **Media:** Cloudflare R2 (optional in development; falls back to synthesized preview audio)

## Local setup

```bash
npm install                 # also runs `prisma generate`
cp .env.example .env        # fill in DATABASE_URL, JWT_SECRET, BOOTSTRAP_SUPERADMIN_* …
npm run db:migrate          # apply migrations
npm run db:seed             # optional: demo catalog (development only)
npm run dev                 # http://localhost:3000
```

Sign in with the `BOOTSTRAP_SUPERADMIN_EMAIL` / `BOOTSTRAP_SUPERADMIN_PASSWORD` you set. Create other
admins from the admin panel (or `PATCH /api/admin/users/role`).

## Tests

Tests **wipe** the database they use, so they need a separate, disposable one whose name contains `test`:

```bash
createdb zema_test
TEST_DATABASE_URL=postgresql://localhost:5432/zema_test npm test
```

They never call real R2, Gemini or Chapa (a fake Chapa server is started).

## Database changes

```bash
# edit prisma/schema.prisma, then:
npm run db:migrate:dev -- --name describe_the_change
```

Never use `prisma db push` against production.

**Naming:** Prisma applies migrations in alphabetical order, so new migrations are named `m0012_…`,
`m0013_…` (zero-padded, after `m0011_english_default`). Plain numbers would sort wrongly ("10" before "8").

### One-time step for the existing Neon database

The Neon database was created before migrations existed. `0_init` is exactly that original schema, so
mark it as already applied, then apply the rest (migration 1 also repairs old rows so the new foreign
keys can be added):

```bash
npx prisma migrate resolve --applied 0_init
npx prisma migrate deploy
```

Take a Neon branch/backup first. If `migrate deploy` reports a mismatch, the live schema differs from the
original `schema.prisma`; run `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script`
to see how.

## Email (Resend)

Sign-up confirmation and password-reset emails are sent through [Resend](https://resend.com).

- **Development:** leave `RESEND_API_KEY` empty — emails (with their links) are printed in the server log.
- **Production:** create a Resend account, verify your domain, then set `RESEND_API_KEY`,
  `EMAIL_FROM="Zema <no-reply@your-domain.com>"` and `APP_URL=https://your-domain.com`.

Unconfirmed accounts can listen normally, but can't be approved as artists or buy Pro until they confirm.

## Artist Studio statistics

Artists see real plays, unique listeners, top songs, followers, likes and listening hours (Addis Ababa
time), computed from the `PlayEvent`, `Like` and `Follow` tables. Listener **countries** appear only when
the site runs behind Cloudflare (or another CDN that reports the visitor's country): set
`GEO_COUNTRY_HEADER=cf-ipcountry`. Song lengths are read from the uploaded file.

## Artist verification

Applying to become an artist requires a proof-of-identity document (PDF, JPG, PNG or WebP, max 8 MB; the
file type is checked from its contents). It is stored in the database (`ArtistIdDocument`), only staff
can open it (each view is written to the audit log), and it is deleted as soon as the application is
approved or rejected. Approval also requires a confirmed email.

## Payments (Chapa)

Set `CHAPA_SECRET_KEY` to the private key (test keys start with `CHAPA_TEST_`, or `CHASECK_TEST-` on older accounts; the API version follows the key). Optionally `CHAPA_WEBHOOK_SECRET`, and
point the Chapa dashboard webhook at `https://<your-domain>/api/payments/chapa/webhook`. Pro is only
granted after the server verifies the transaction with Chapa's API and the amount matches the plan.
Prices: `PRO_MONTHLY_ETB` (default 450) and `PRO_YEARLY_ETB` (default 4050).

## Deploying

The app ships as one Docker image (`Dockerfile`): it builds the site, applies database migrations on
start-up, and serves everything on one port. It refuses to start in production if essential settings
are missing (it prints exactly which), and finishes in-flight requests before a redeploy.

**Recommended: Render** (supports WebSockets, region Ohio = next to the Neon database):

1. Push the code to GitHub (`main` branch).
2. Render → **New → Blueprint** → choose the repo. It reads `render.yaml` and asks for the secret values:
   `DATABASE_URL` (Neon), `APP_URL` (e.g. `https://zema.et`), `RESEND_API_KEY`, `EMAIL_FROM`,
   `BOOTSTRAP_SUPERADMIN_*`, `CHAPA_*`, `S3_*` (Cloudflare R2), `GEMINI_API_KEY`, `ARTIST_REVENUE_SHARE_PERCENT`.
   `JWT_SECRET` is generated for you.
3. When it's live, add your domain in Render → **Settings → Custom domains** and create the DNS records it shows.
4. Point the Chapa webhook at `https://<your-domain>/api/payments/chapa/webhook`, and add your domain to
   Firebase → Authentication → **Authorized domains** (for Google sign-in).

Any other Docker host works the same way: build the image, set the same variables, expose port 3000.
If you put Cloudflare's proxy in front, set `TRUST_PROXY=2` and `GEO_COUNTRY_HEADER=cf-ipcountry`.

Health checks: `/api/health` (process up) and `/api/ready` (database reachable).

See `PRODUCTION_LAUNCH_CHECKLIST.md` for what must be done before launch.
