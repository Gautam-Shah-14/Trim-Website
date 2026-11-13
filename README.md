# Trim Website

Marketing site, owner registration, pricing, downloads, short Trim notices, owner portal (`/portal`) and admin/sales console (`/admin`) for **Trim**, a salon booking and operations platform. Trim by TokenBurners. A TokenBurners product ([tokenburners.co.in](https://tokenburners.co.in)).

- Stack: Next.js 16 (App Router) + React 19 + TypeScript (strict). Styling: **plain CSS driven by CSS variables** (`src/app/tokens.css` from the Trim brand kit + `src/app/globals.css`); no Tailwind and no UI kit (see `docs/Architecture.md`, Decisions).
- API: the Trim REST API (`Trim-BE`, spec section 6). The browser never calls it directly; a thin server-side BFF does.
- No deployment is configured from this repo. `vercel.json` is provided for later.

## Quick start

```bash
npm install
cp .env.example .env.local     # then edit; the example already enables mock mode
npm run dev                    # http://localhost:3000
```

Without a backend, keep `NEXT_PUBLIC_USE_MOCK=1` in `.env.local`. Every page works against built-in fixtures.

Mock logins (password for all: `Trim1234`):

| Email | Role | Lands on |
|---|---|---|
| `owner@trim.test` | salon owner, approved salon, Pro trial | `/portal` |
| `pending@trim.test` | owner whose salon awaits approval | `/portal` |
| `admin@trim.test` | admin | `/admin` (all tabs) |
| `agent@trim.test` | sales agent | `/admin` (leads only) |

In mock mode "Subscribe with Razorpay" skips the real Checkout and the fake backend activates the subscription after two polls, so the polling path is exercised.

## Founding-salon waitlist (pre-launch)

While `NEXT_PUBLIC_WAITLIST_MODE=1` (default) every salon CTA reads "Join the waitlist" and goes to `/waitlist` (form + trial terms; `/waitlist#terms` opens the terms). The form posts to the BFF route `/api/waitlist`, which validates with zod, drops honeypot hits and calls `POST /v1/waitlist` (and `GET /v1/waitlist/status`) with `X-Trim-BFF-Key` and `X-Trim-Client-IP`.

- Mock mode (`npm run dev:mock`, or `NEXT_PUBLIC_USE_MOCK=1`): every join succeeds; an email containing `closed` gives 409 `WAITLIST_CLOSED`, `ratelimit` gives 429 (Retry-After 30), `servererror` gives 500, `invalid` gives a 422 on the email field.
- Real API: `NEXT_PUBLIC_USE_MOCK=0` and `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/v1` (or the deployed API) in `.env.local`; `BFF_SHARED_SECRET` must match the API.
- Launch day: set `NEXT_PUBLIC_WAITLIST_MODE=0` and rebuild.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` / `npm run dev:mock` | Dev server (`dev:mock` forces mock mode) |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint (flat config, `eslint-config-next`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest: validators, API client, pricing/toggle, Razorpay polling, env, mock API, policy copy, axe a11y smoke |
| `npm run brand:sync` | Re-copies tokens, logos, icons and OG image from `../brand-kit` |

## Environment variables

All configuration comes from environment variables, validated with zod at server start (`src/instrumentation.ts`, `src/lib/env.ts`); invalid config fails fast with a clear message. Secrets live only in a local, gitignored `.env.local`/`.env`. `.env.example` is the committed template. The Razorpay key id is returned by the API at checkout time; **no Razorpay secret exists in this repo**.

| Variable | Scope | Required | Meaning |
|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | public | no (default `http://localhost:3000`) | Canonical origin for metadata, sitemap, JSON-LD. Production: `https://trim.tokenburners.co.in` |
| `NEXT_PUBLIC_API_BASE_URL` | public | when not mocking | Trim API base URL including `/v1`. Only the server-side BFF calls it |
| `NEXT_PUBLIC_USE_MOCK` | public | no (default `0`) | `1` serves all API calls from fixtures |
| `NEXT_PUBLIC_WAITLIST_MODE` | public | no (default `1`) | `1` = pre-launch: founding-salon waitlist at `/waitlist`, `/register` redirects there (307), no "Register" CTAs, `/api/auth/register` answers 409. `0` = launch day: registration flow and CTAs come back. Build-time value: flipping it needs a rebuild |
| `SESSION_SECRET` | **server secret** | **yes in production** (min 32 chars) | HMAC key that signs the non-secret session-context cookie |
| `BFF_SHARED_SECRET` | **server secret** | **yes in production** (min 24 chars) | Shared with the API. Sent as `X-Trim-BFF-Key` on every upstream call so the API trusts `X-Trim-Client-IP` (per-visitor rate limiting). Never reaches the browser, never logged |
| `COOKIE_SECURE` | server | no (default `1`) | Set `0` only for plain-http local testing |

`NEXT_PUBLIC_*` values are inlined into the browser bundle: never put a secret in them. Outside production, missing `SESSION_SECRET` / `BFF_SHARED_SECRET` get a random per-process value (no secret literal lives in the repo). Note: a local `npm run build` bakes in whatever `NEXT_PUBLIC_USE_MOCK` is in `.env.local`; production builds must have `NEXT_PUBLIC_USE_MOCK=0`.

## Structure

```
src/
  app/                 routes: / , for-salons, pricing, register, login, contact, download,
                       legal/[slug], portal, admin, sitemap, robots, api/auth/*, api/proxy/[...path]
  components/          Header, Footer, Mockups (CSS/SVG phones + desktop), PricingView, forms, Portal, Admin
  content/founding-terms.ts  waitlist copy and the founding-salon trial terms (edit wording here only)
  content/policies.ts  the four short Trim notices (refund and cancellation, payments, AI suggestions, reviews)
  lib/legal.ts         the ONE constant holding the TokenBurners legal URLs (terms, privacy, cookies)
  lib/                 api-client (browser), validators (zod), pricing, razorpay, env, mock/ , server/ (BFF)
public/brand/          logos and icons from the brand kit
public/downloads.json  download links (edit to publish; null = "Coming soon")
docs/                  Architecture, KT_Guide, CHANGELOG, LEGAL_TODO, design-tokens.json
tests/                 vitest suites
```

## Testing and quality notes

- `npm test` runs unit tests and a jsdom axe smoke over Header, Footer, mockups, pricing view, contact form and a field with an error. jsdom cannot compute colours, so the `color-contrast` rule is off there; contrast is covered by the brand kit's computed token table (`docs/design-tokens.json`, `contrast`).
- A real-browser axe pass (Playwright + `@axe-core/playwright`) is described in `docs/KT_Guide.md`; results of the last run are recorded in `docs/CHANGELOG.md` notes.

## Legal

Terms of use, Privacy policy and Cookies notice are the TokenBurners pages (https://tokenburners.co.in/legal/...), linked from one constant in `src/lib/legal.ts`; the old `/legal/terms|privacy|cookies` routes permanently redirect there. Only four short Trim notices are hosted here, and they are drafts for lawyer review. See `docs/LEGAL_TODO.md` before launch.

Copy rules: Trim is presented only as a TokenBurners product / Trim by TokenBurners. No individual's name, no proprietorship wording, no registered-company claims; receipts are issued and Trim is not GST-registered at this time.
