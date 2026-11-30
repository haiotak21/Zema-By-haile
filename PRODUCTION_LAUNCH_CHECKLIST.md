# Zema Music Platform — Production Launch Hard Blockers

The following items are mandatory technical prerequisites that must be completed and tested before deploying `NODE_ENV=production`.

---

## 🚨 Hard Security & Session Blockers (Must Complete Before Launch)

### 0. [COMPLETED] Real Authentication & Authorization (security pass, Nov 2026)
- **Status**: ✅ COMPLETED — verified by `DATABASE_URL= npx tsx server/test-e2e-flow.ts` (47 checks)
- Passwords required and hashed with scrypt; no more hard-coded admin emails or "log in as anyone" fallback.
- Sign-up ignores `role`; artists are created only by admin approval; admins only by a superadmin (`PATCH /api/admin/users/role`).
- First superadmin comes from `BOOTSTRAP_SUPERADMIN_EMAIL` / `BOOTSTRAP_SUPERADMIN_PASSWORD` (see `.env.example`).
- Google sign-in is verified on the server (`POST /api/auth/google`, Firebase ID token).
- Every write endpoint and every paid AI endpoint (including the `/live` WebSocket) requires a session; AI music & Live Voice also require Pro, checked on the server.
- **Still open**: email verification + password reset; token revocation on logout/password change (needs a `tokenVersion` column); real Pro subscriptions (payments).

### 1. [COMPLETED] Refresh Token Architecture & Silent Renewal (`/api/auth/refresh`)
- **Status**: ✅ COMPLETED
- Typed tokens: a refresh token can't be used as an access token or vice versa. Tokens live only in HttpOnly cookies (never in JSON or `localStorage`).
- Refresh re-reads the user, so role changes and suspensions apply within 15 minutes.
- `AuthContext` refreshes on page load and every 14 minutes; on a 401 it shows *"Your session has expired. Please sign in to continue."*; when offline it keeps the cached user so offline listening keeps working.

---

### 2. [COMPLETED] Cryptographic JWT Verification & Startup Guard
- **Status**: ✅ COMPLETED
- **Implementation**:
  - Server refuses to boot (`process.exit(1)`) if `JWT_SECRET` environment variable is missing or empty.
  - Secret key configured as 256-bit cryptographically random string in `.env`.
  - Signature verification uses HMAC SHA256 (`node:crypto`) with `timingSafeEqual`.

---

### 3. [COMPLETED] 100% HttpOnly Cookie Authentication (XSS Defense)
- **Status**: ✅ COMPLETED
- **Implementation**:
  - All token delivery uses `Set-Cookie: zema_token=...; Path=/; HttpOnly; SameSite=Lax`.
  - JavaScript cannot access tokens, insulating the app against XSS token theft.
  - `SameSite=Lax` and conditional `Secure` flag enabled for production HTTPS.

---

### 4. [COMPLETED] Database & Middleware Role Enum Alignment
- **Status**: ✅ COMPLETED
- **Implementation**:
  - `prisma/schema.prisma` defines the `Role` enum with lowercase values (`listener`, `artist`, `admin`, `superadmin`, `guest`).
  - `requireRole` middleware checks `req.user.role` extracted directly from verified JWT payload.

---

## Status after the persistence & admin pass (Nov 2026)

### ✅ Done
- PostgreSQL is the only data store; migrations in `prisma/migrations` (see README for the one-time Neon baseline step).
- Sessions can be revoked: sign out everywhere, password change, suspension (`tokenVersion`); admin routes check role/status in the DB on every request.
- Admin panel shows real data for overview, users, artist applications, moderation (songs, lyrics, user reports), support tickets, announcements, staff, audit log, revenue and system health. Screens without a backend are labelled "Preview — sample data".
- Zema Pro payments via Chapa with server-side verification; tested against a fake Chapa server.
- URLs for every screen (`/home`, `/library`, `/admin`, …) with working back/forward.
- Email confirmation and password reset (Resend).
- Artist Studio dashboard and analytics on real play data; real song durations.
- Terms of Service, Privacy Policy and Copyright pages; copyright takedown form with admin review, takedown and emails.
- Artist applications require a proof-of-identity document (staff-only, every view audited, deleted after review).
- Artist royalties: monthly pro-rata share of Pro revenue, closed by a superadmin into payouts; artists see estimates and statements.
- Users can permanently delete their account (payment records are kept, detached, for accounting).
- Production-ready container (`Dockerfile`, `render.yaml`): settings check at start-up, migrations on deploy, graceful shutdown, HTTPS-only (HSTS), long-lived caching for built files.
- 205-check end-to-end test suite: `TEST_DATABASE_URL=… npm test`.

### 🔴 Still required before launch
- **Revoke the Gemini API key** that was committed in `.env.example` history.
- **Run the Neon migration** (README → "One-time step for the existing Neon database"), after taking a Neon backup/branch.
- **Real Chapa keys** (`CHAPA_SECRET_KEY`, `CHAPA_WEBHOOK_SECRET`) and a live test payment; set the webhook URL in the Chapa dashboard.
- **Verify your domain in Resend** and set `EMAIL_FROM`; until then emails only reach the Resend account owner.
- **Remove the demo seed** from any production database (real artist names with invented stats).
- **Hosting**: create the Render service from `render.yaml` (README → Deploying), connect your domain.
- **Decide the artist revenue share** and set `ARTIST_REVENUE_SHARE_PERCENT`.
- **Legal review**: fill in `src/config/legal.ts` (company name, address, contact emails) and have an Ethiopian lawyer review the Terms, Privacy and Copyright pages. Set up the `privacy@` / `copyright@` / `support@` inboxes they mention.

### 🟡 Not connected yet (shown as previews)
Artist studio promotion/messages, admin ads, CDN sync, notifications, live chat, IP lists, report generator.
