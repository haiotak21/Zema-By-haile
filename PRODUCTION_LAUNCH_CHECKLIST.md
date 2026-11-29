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
