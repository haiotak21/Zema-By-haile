# Zema Music Platform — Production Launch Hard Blockers

The following items are mandatory technical prerequisites that must be completed and tested before deploying `NODE_ENV=production`.

---

## 🚨 Hard Security & Session Blockers (Must Complete Before Launch)

### 1. [CRITICAL] Refresh Token Architecture & Silent Renewal (`/api/auth/refresh`)
- **Status**: 🔴 BLOCKER FOR PROD LAUNCH
- **Issue**: Short-lived access tokens (15–30 minutes) in production without a refresh token endpoint will cause user sessions to die mid-listening every 15 minutes.
- **Required Implementation**:
  - Implement `POST /api/auth/refresh` endpoint.
  - Issue a cryptographically signed, HTTP-Only `zema_refresh_token` cookie (7–30 day expiration).
  - Add client-side silent refresh interceptor in `AuthContext` to seamlessly fetch a new access token before expiration without interrupting audio playback.
  - **Graceful Session Expiration UX**: When silent refresh fails due to refresh token expiry (e.g. after 7–30 days of inactivity), clear auth state, redirect to login cleanly, and display a user-friendly banner: *"Your session has expired. Please sign in to continue."* rather than failing silently with unhandled errors.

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
