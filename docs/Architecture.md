# Trim Website: Architecture

## Overview

A Next.js (App Router, TypeScript strict) site. Marketing pages and the four short Trim notices are statically generated. The owner portal and admin console are client components that talk to a same-origin **BFF** (Next route handlers), which holds tokens in httpOnly cookies and proxies to the Trim API (spec section 6).

```mermaid
flowchart LR
  subgraph Browser
    P[Static pages SSG<br/>home, for-salons, pricing, legal, download]
    F[Forms: register, login, contact]
    PO[/portal client/]
    AD[/admin client/]
    RZ[Razorpay Checkout<br/>checkout.razorpay.com]
  end
  subgraph "Next.js server (this repo)"
    AU["/api/auth/* <br/>login, register, logout, session"]
    PX["/api/proxy/[...path]<br/>allow-list, zod, refresh-on-401"]
    UP[upstream.ts]
    MK[mock/handler.ts<br/>NEXT_PUBLIC_USE_MOCK=1]
  end
  API[(Trim API /v1<br/>Trim-BE)]
  F --> AU
  F --> PX
  PO --> PX
  AD --> PX
  PO -. opens with subscription id + key id .-> RZ
  AU --> UP
  PX --> UP
  UP -->|real| API
  UP -->|mock| MK
  RZ -. webhook (server to server) .-> API
```

## Auth and session (BFF)

```mermaid
sequenceDiagram
  participant B as Browser
  participant N as Next BFF
  participant A as Trim API
  B->>N: POST /api/auth/login {identifier,password}
  N->>N: zod validate, same-origin check
  N->>A: POST /auth/login (client "website")
  A-->>N: accessToken, refreshToken, user, memberships
  N-->>B: Set-Cookie trim_at (15m), trim_rt (30d, path /api), trim_ctx (signed, no tokens)
  B->>N: GET /api/proxy/salons/:id/subscription (cookies)
  N->>A: Bearer access token
  A-->>N: 401 (expired)
  N->>A: POST /auth/refresh (single-flight)
  A-->>N: rotated tokens
  N->>A: retry request
  N-->>B: data + new cookies
```

Cookies:

| Cookie | Content | Flags |
|---|---|---|
| `trim_at` | access JWT | httpOnly, SameSite=Lax, Secure (prod), path `/`, 15 min |
| `trim_rt` | opaque refresh token | httpOnly, SameSite=Lax, Secure (prod), path `/api`, 30 days |
| `trim_ctx` | base64url JSON `{user, memberships}` + HMAC (`SESSION_SECRET`) | httpOnly, same flags; contains no tokens; lets the UI render without a round trip |

Pages never receive tokens. Browser code only calls `/api/auth/*` and `/api/proxy/*` on its own origin, so CSP `connect-src` stays `'self'` and no CORS is needed.

## Payments (Razorpay)

1. Portal calls `POST /salons/:id/subscription/checkout {planCode, interval}` through the proxy (with an `Idempotency-Key`).
2. The API returns `{razorpaySubscriptionId, keyId}`. The key id comes from the API, never from this repo's env.
3. The page loads `https://checkout.razorpay.com/v1/checkout.js` and opens Checkout with `subscription_id` + `key`.
4. The client `handler` callback is **not trusted**. It only starts polling `GET /salons/:id/subscription` (every 2.5 s, up to 90 s) until `status === "active"` on the chosen plan and interval (`isCheckoutConfirmed`). The webhook on the API is the source of truth.
5. On timeout the UI says confirmation is pending rather than claiming success or failure.

## Decisions

1. **Next.js 16.4 (latest stable)**, not 15.x: the instructions allowed "15.x or newer". Consequences: Turbopack builds, `eslint` run directly (no `next lint`), async `params` in route handlers and pages.
2. **Styling: plain CSS + CSS variables, no Tailwind.** The brand kit already ships tokens as CSS variables with light/dark; a single `globals.css` driven by them keeps the bundle small, themes trivial and avoids a utility-class layer for a ~15 page site. Trade-off: component classes are hand-written (`.btn`, `.card`, ...).
3. **BFF with httpOnly cookies** (preferred in the brief) over localStorage tokens: XSS cannot read tokens. A generic proxy with an allow-list (`plans`, `contact`, `me`, `salons/:id/*`, `admin/*`, `sales/*`) keeps the surface small; `auth/*` is only reachable via the dedicated handlers.
4. **CSRF**: SameSite=Lax cookies plus a strict `Origin` host check on every mutating BFF request.
5. **Refresh single-flight**: concurrent proxy calls share one refresh per refresh token, because the API rotates tokens with reuse detection (reuse revokes the family). This is per server instance; on serverless a cross-instance race remains possible and would force a re-login.
6. **Mock mode** lives in the server (`lib/mock/handler.ts`), behind the same `callUpstream` choke point, so pages, cookies and the proxy are exercised exactly as in production. State is in `globalThis` and resets on restart.
7. **Registration** re-validates server-side and calls `POST /auth/register-owner`, which returns an `AuthResult` (tokens, user, memberships, salon), so the owner is signed in without a second login. `inviteCode` from `/register?invite=...` is sent when present (the API validates it: single use, 30 days).
8. **Sales/admin permissions** are enforced by the API; the UI additionally hides tabs (sales agents see only Leads).
9. **Downloads** come from `public/downloads.json` fetched at runtime (no rebuild required to edit after deploy); only `https:` or same-site paths render as links.
10. **Plans on the pricing page** are SSG with the spec's seed prices and replaced by live `GET /plans` data when it loads; if the API is down the standard prices remain and a note says so.
11. **CSP** keeps `'unsafe-inline'` for scripts (Next bootstrap scripts and the pre-paint theme script; static pages cannot carry per-request nonces). Everything else is locked to self + Razorpay. A nonce-based CSP would need dynamic rendering of every page.
12. **Rate limiting** is the API's responsibility (login 10 per 15 min per IP+identifier, 300 req/min/IP); the BFF forwards the client IP via `X-Forwarded-For`. Add Vercel Firewall rate rules on `/api/*` before launch.
13. **Env**: zod-validated at server start (`instrumentation.ts`); production requires `SESSION_SECRET` (>= 32 chars).

## Brand sync and divergence

Tokens, logos, favicons and OG image were copied from `../brand-kit` (`npm run brand:sync`); `docs/design-tokens.json` is the brand kit's file, unchanged. Divergences:

- Fonts: `--font-heading` / `--font-body` are overridden in `globals.css` to point at the `next/font` variables (`--font-jakarta`, `--font-inter`) so fonts are self-hosted by Next. Values and names are otherwise the kit's.
- Added a site-local `--radius-lg: 16px` (the kit's JSON also has `lg`; its CSS did not) and `--ease`/`--dur` (matching the kit's motion values).
- The kit's OG image text is set in Segoe UI (the kit README notes this); it was used as-is.
- The wordmark in the header comes from the kit's `lockup-light.png` / `lockup-dark.png`, switched by theme.

## Contract reconciliation (against Trim-BE/openapi.yaml and the API source)

Where openapi.yaml has loose `additionalProperties: true` schemas (SubscriptionView, AdminSalon, AdminStats, Lead, Invite, Pipeline, MeResult) the shapes were taken from the API source in `Trim-BE/src/modules` and are typed in `src/lib/types.ts`. The mock mirrors them.

| Area | Shape used |
|---|---|
| User | `role` (not `platformRole`), `avatarMediaId`, `mustChangePassword` |
| Membership | `salonId, salonName, salonStatus, roleName, permissions, planCode, subscriptionStatus, readOnly, desktopAccess` |
| Login / register-owner | `AuthResult` (+ `salon` on register) |
| GET /me | `{user, memberships}` (used to rebuild the session cookie when it is missing) |
| Plan | adds `trialDays`; admin editor reads `GET /admin/plans` (includes inactive) |
| Subscription | `planCode, interval, status, trialEndsAt, currentPeriodEnd, compUntil, cancelAtPeriodEnd, razorpaySubscriptionId, entitlements, limits, usage{activeStaff,customRoles}, recentReceipts`; cancel returns the same view |
| Checkout | `{razorpaySubscriptionId, keyId}`; 409 `ALREADY_SUBSCRIBED` when active and not cancelling, 409 `PLAN_NOT_CONFIGURED` |
| AdminSalon | salon fields + `subscription{status,planCode,trialEndsAt,compUntil}` + `owner{name,email,phone}` |
| AdminStats | optional `activeUsers{asOf,dau,wau,mau,byRole{customer,salon_user},series[{day,dau}]}` (last 30 IST days, gaps = 0; section hidden if absent), `customers, salons{total,pending,approved}, subscriptions{active,trialing,troubled}, bookingsLast30Days, newContactMessages, subscriptionReceiptsLast30DaysPaise, leads` |
| Leads | `ownerName` nullable, `ownerAgentId`; sales agents only see their own, admins all |
| Invite | `{code, url, expiresAt}`; creating one moves a `new` lead to `contacted` |
| Pipeline | `{stages:[{stage,count}], total}` |
| Errors | adds `OUT_OF_WINDOW`, `INTERNAL`; `reason` sub-code; `details` is an array (VALIDATION_FAILED) or an object (PLAN_LIMIT, RATE_LIMITED `lockedUntil`) |

## Visitor IP and the BFF key (rate-limit contract)

Behind Vercel and Render the API only sees the website server's address, so without help every visitor would share one rate-limit bucket. Contract with the API: every upstream request from the BFF carries

| Header | Value | Notes |
|---|---|---|
| `X-Trim-BFF-Key` | `BFF_SHARED_SECRET` | server-only env var (min 24 chars), same value configured on the API; proves the call comes from this server |
| `X-Trim-Client-IP` | visitor IP | omitted when no valid IP is available |

Implementation (`src/lib/upstream-headers.ts`, `src/lib/server/upstream.ts`): the visitor IP is the first `x-forwarded-for` entry (else `x-real-ip`) written by the platform (on Vercel it overwrites client-supplied values), validated with `net.isIP` (no ports, brackets or lists). Upstream headers are built from scratch, never copied from the incoming request, and `X-Trim-*` headers on the incoming request are stripped, so a visitor cannot inject either header. `X-Forwarded-For` is no longer forwarded. Mock mode never calls the API and is unaffected. The secret is never logged or returned to the browser (tests scan the source and, when present, `.next/static`).

## Rate limits and retries (spec 11.11)

- The BFF passes `Retry-After` and `RateLimit-*` headers from the API through to the browser.
- The browser client retries **GET** requests on 429 and 503 up to 2 times, waiting at least `Retry-After` and otherwise 0.5 s, 1 s... capped at 8 s, each with +/-25% jitter (`backoffDelayMs`). Writes are never auto-retried; the user sees "wait N seconds".
- Account locks (429 with `details.lockedUntil`) show the unlock time. Generic codes (`FORBIDDEN`, `PLAN_LIMIT`, `SUBSCRIPTION_INACTIVE`, `INTERNAL`, 5xx, conflict reasons) map to plain messages in `errorMessage()`.
- List calls ask for `limit=100`; if `meta.nextCursor` is present the UI says it is showing the first 100 (no pager yet).

## Founding-salon waitlist (pre-launch flag)

`src/lib/launch.ts` (`isWaitlistMode()`, env `NEXT_PUBLIC_WAITLIST_MODE`, default `1`) gates the salon CTAs. `WaitlistCta` renders "Join the waitlist" plus "Get notified when Trim is ready." in waitlist mode, and the original register link otherwise; Header, Footer, home, for-salons, pricing, login and portal use it or the flag. Registration is closed three ways in waitlist mode: a 307 `/register` to `/waitlist` redirect in `next.config.ts`, a `redirect()` in the register page, and a 409 `WAITLIST_MODE` from `/api/auth/register` (the API remains the real authority).

`/waitlist` = `TrialTerms` (native `<details id="terms">`, opened by a client effect when the hash is `#terms`) + `WaitlistForm` (client zod validation with `waitlistSchema`, aria-live result region, focus moves to the success heading, Retry-After disables submit) + a pricing summary. The browser posts to `/api/waitlist` (dedicated route handler, not the generic proxy): same-origin check, 8 KB body cap, `waitlistSchema` re-validation (422 with `details`), honeypot hits answered with a fake 201 without calling the API, then `callUpstream` (BFF key + client IP). `GET /api/waitlist` maps to `GET /v1/waitlist/status`. Copy lives in `src/content/founding-terms.ts`.

## Legal links

`src/lib/legal.ts` is the single source for the TokenBurners terms, privacy and cookies URLs. The footer, register consent, checkout consent, notice pages and contact page all read from it. `next.config.ts` turns `/legal/terms|privacy|cookies` into permanent (308) redirects. The sitemap lists only pages hosted here.

## Known mismatches and gaps

- **Trial payment confirmation.** Checkout during a trial schedules the first charge for the end of the trial (`startAt`). The webhook handler only sets `active` on `subscription.activated|charged`, and `subscription.authenticated` does not change the stored status. So a salon that pays during its trial stays `trialing` and the portal cannot confirm the mandate; it says so after the polling timeout. Request to the API: expose the authenticated state (for example `razorpayStatus`) in the subscription view.
- **Plan change while active** is blocked by the API (409 `ALREADY_SUBSCRIBED`); the portal tells the owner to cancel at period end and re-subscribe.
- `If-None-Match` / ETag on GETs is not implemented in the BFF.
- Pagination is capped at the first 100 rows per admin list.
