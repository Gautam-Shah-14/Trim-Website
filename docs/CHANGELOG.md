# Changelog

All notable changes to the Trim website are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versioning: [SemVer](https://semver.org/).

## [Unreleased]

### Added
- Founding-salon waitlist (pre-launch): `/waitlist` page ("Join the waitlist. Be a founding salon."), offer line, card note and a "Trial terms" disclosure that `/waitlist#terms` opens directly; form with salon name, owner name, email (required), optional Indian mobile, consent and a `website` honeypot; success, 422, 429 (Retry-After), 409 `WAITLIST_CLOSED`, 5xx and network states. Copy and terms in `src/content/founding-terms.ts`.
- Contract use: new BFF route `/api/waitlist` calls the new API endpoints `GET /v1/waitlist/status` and `POST /v1/waitlist` (`{salonName, ownerName, email, phone?, consent:true, website:"", source:"website"}`) with `X-Trim-BFF-Key` / `X-Trim-Client-IP`. Mock API supports both (emails with `closed`/`ratelimit`/`servererror`/`invalid` simulate errors).
- `NEXT_PUBLIC_WAITLIST_MODE` (default `1`): pre-launch switch. In waitlist mode `/register` redirects to `/waitlist` (307), `/api/auth/register` answers 409 `WAITLIST_MODE`, and every "Register your salon" CTA becomes "Join the waitlist" with "Get notified when Trim is ready." under it. `0` restores the registration flow for launch day.
- Tests: waitlist schema, form (validation, success, 409, 429, 422, closed status, axe), Trial terms auto-open on `#terms`, BFF route (headers, validation, honeypot, pass-through of 409/429/502), register closed in waitlist mode, `/register` redirect.

### Changed
- Trial copy: removed "14-day trial at Pro level when you register". Founding salons (joined the waitlist before launch) get 2 months of Starter free from first login after launch (card required to start, card only for now); salons that join after launch get the standard 14-day trial. Pricing shows "Prices apply from launch."; refund and cancellation notice updated to match.
- Refund and cancellation notice, "Changing plan": salons can switch to Pro or buy monthly/annual at any time (also during a trial), charged from the day they switch; paid periods are not refunded. Note: the owner portal and API still use cancel-then-resubscribe until the plan-change flow ships (Phase 2, before launch).
- Removed location wording ("Search nearby salons", "Indian salons" in metadata).
- `.form-row` aligns fields to the top (an input no longer stretches when its neighbour has a hint).

### Added
- Admin overview: active users (DAU, WAU, MAU with customer/salon split), stickiness (DAU/MAU, one decimal, em dash when MAU is 0) and a 30-day DAU bar chart in plain SVG with a screen-reader table. Reads the optional `activeUsers` field of `GET /admin/stats` and hides the section when an older API omits it; missing days are filled with 0. Mock fixture included.

### Security
- Per-visitor rate limiting behind Vercel/Render (QA D-01): every BFF call to the API now sends `X-Trim-BFF-Key` (new server-only `BFF_SHARED_SECRET`, min 24 chars, validated at start-up) and `X-Trim-Client-IP` (first valid `x-forwarded-for` / `x-real-ip` entry; omitted when not a real IP). Incoming `X-Trim-*` headers are stripped; `X-Forwarded-For` is no longer forwarded. Needs the matching API change.
- No secret literal in the repo: outside production the session and BFF secrets are random per process (QA D-11).

### Fixed
- Heading order on /download and /pricing (QA D-10): card titles are h2 (h3 in the portal's Downloads section).

### Added
- Tests: header injection/spoofing, IP validation, proxy end to end with mocked fetch, server-only secrets absent from client code and built bundles.
- Docs: `NEXT_PUBLIC_USE_MOCK=0` reminder for production builds (QA D-12).

### Changed
- Legal: removed Trim's own Terms, Privacy and Cookies pages. The footer, register and checkout consent text and notices link to the TokenBurners pages (terms-of-use, privacy-policy, cookies-notice) through one constant (`src/lib/legal.ts`); `/legal/terms|privacy|cookies` are permanent redirects. Only four short notices remain (refund and cancellation, payments, AI suggestions, review guidelines), rewritten in the TokenBurners voice.
- Wording: removed every individual's name, proprietorship and trading-name wording from the site, metadata, JSON-LD, docs and tests. Trim is presented as Trim by TokenBurners, a TokenBurners product.
- Contract: reconciled with Trim-BE/openapi.yaml and the API source (`user.role`, richer memberships, AuthResult from register-owner, SubscriptionView, AdminSalon, AdminStats, Lead, Invite `{code,url,expiresAt}`, Pipeline `{stages,total}`, plans with `trialDays`, `GET /admin/plans`, plan price limits). Registration no longer makes a second login call.
- Register sends `inviteCode` from the URL; `GET /me` rebuilds the session cookie when missing.

### Added
- 429 handling: `Retry-After` and `RateLimit-*` passed through the BFF; GET requests retry on 429/503 with jittered backoff; friendly messages for generic error codes, conflict reasons and account locks.
- Mock API: 429 on the contact form, invite codes, `ALREADY_SUBSCRIBED` conflict, agent-scoped leads.
- Tests for backoff, Retry-After parsing, error mapping, contract shapes and redirects.

### Known gaps
- A salon paying during its trial cannot be confirmed by the portal (see Architecture, Known mismatches).

## [0.1.0] - 2026-11-01

### Added
- Next.js 16 App Router site (TypeScript strict) with the Trim brand-kit design tokens, light and dark themes, Plus Jakarta Sans and Inter via `next/font`.
- Pages: Home, For salons, Pricing (monthly/annual toggle, live `GET /plans` with seed fallback, feature comparison table, founding-salon note), Register, Login, Contact (honeypot), Download, and policy pages (superseded in Unreleased: only four short notices remain).
- Owner portal `/portal`: salon status, subscription state, Razorpay Checkout start/upgrade with server-confirmed polling, cancel at period end, receipts, downloads.
- Admin and sales console `/admin`: salon approval queue, plans and pricing editor, contact inbox, leads pipeline with invite links, stats.
- Backend-for-frontend: httpOnly-cookie auth routes and an allow-listed proxy with refresh-on-401, zod validation and same-origin checks.
- Mock mode (`NEXT_PUBLIC_USE_MOCK=1`) with fixtures for plans, owners, salons, contact messages and leads.
- CSS/SVG product mockups (customer app, salon app QR scan, desktop dashboard).
- SEO: per-page metadata, canonical URLs, sitemap, robots, Open Graph/Twitter images, Organization and SoftwareApplication JSON-LD.
- Security headers and CSP in `next.config.ts`; env validation with zod; `.env.example`; `vercel.json`.
- Tests (Vitest): validators, API client, pricing and toggle logic, Razorpay polling, env, mock API, policy copy, axe smoke on key components.
- `scripts/a11y-audit.mjs` real-browser axe audit; `scripts/sync-brand.mjs`.
- Docs: README, Architecture, KT Guide, LEGAL_TODO, design tokens.

### Notes
- Notices are drafts pending legal review. Nothing is deployed.
