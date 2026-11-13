# Trim Website: KT Guide

## Run it

```bash
npm install
cp .env.example .env.local        # mock mode is on by default in the example
npm run dev                       # http://localhost:3000
```

Mock logins (password `Trim1234`): `owner@trim.test` (portal), `pending@trim.test` (pending salon), `admin@trim.test` (all admin tabs), `agent@trim.test` (leads only).

Against the real API: set `NEXT_PUBLIC_USE_MOCK=0` and `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/v1` (include `/v1`), start `Trim-BE`, restart the dev server (public env values are inlined at build/start).

Checks before committing: `npm run lint && npm run typecheck && npm test && npm run build`.

## Where things are

| Need | Look at |
|---|---|
| Colours, fonts, spacing | `src/app/tokens.css` (from brand kit), `src/app/globals.css` |
| Header/footer/nav links | `src/components/Header.tsx`, `Footer.tsx`, `src/lib/site.ts` (`NAV`, `POLICY_LINKS`) |
| Pricing logic | `src/lib/pricing.ts` (pure, tested), `src/components/PricingView.tsx` |
| Validation | `src/lib/validators.ts` (shared by forms and route handlers) |
| BFF | `src/app/api/auth/*`, `src/app/api/proxy/[...path]/route.ts`, `src/lib/server/*` |
| Mock API | `src/lib/mock/handler.ts` |
| Razorpay | `src/lib/razorpay.ts`, `src/components/Portal.tsx` |
| Downloads | `public/downloads.json`, `src/components/DownloadCards.tsx` |
| Policies | `src/content/policies.ts`, `src/app/legal/[slug]/page.tsx` |

## How to add a page

1. Create `src/app/<route>/page.tsx` exporting `metadata` (`title`, `description`, `alternates.canonical`). Use `<PageHero>` and `.section`/`.container` classes.
2. Add it to `NAV` in `src/lib/site.ts` if it belongs in the header, and to `pages` in `src/app/sitemap.ts`.
3. Keep it static (no `cookies()`/`headers()`) so it stays SSG.

## How to add or edit a notice, and the legal links

Terms of use, Privacy policy and Cookies notice are NOT hosted here. Their URLs live in one constant, `src/lib/legal.ts` (`LEGAL_LINKS`); the footer, register and checkout consent text and notice pages read from it. To change a URL, edit that file only. `/legal/terms|privacy|cookies` are permanent redirects generated from it in `next.config.ts`.

Short Trim notices live in `src/content/policies.ts`: add `{slug, title, description, updated, intro, sections:[{h, p?, ul?, after?}]}` and add the slug to `POLICY_LINKS` in `src/lib/site.ts`. Voice: plain, direct, sentence case, no emoji. Never name an individual, never use proprietorship or trading-name wording, never claim a registered company; Trim is "Trim by TokenBurners". A test enforces this. Update `docs/LEGAL_TODO.md` when wording changes.

## Publishing download links

Edit `public/downloads.json`: set `url` (https) plus optional `version`, `sha256`, `sizeMb`. `null` shows "Coming soon". Do not commit binaries; host them elsewhere (GitHub Releases, object storage).

## Adding an API call

Browser code: `api<T>("path")` from `src/lib/api-client.ts` (goes to `/api/proxy/path`). If the path is a new area, add its pattern to `ALLOWED` in the proxy handler. For write bodies, add a zod schema to `BODY_SCHEMAS` there.

## Founding-salon waitlist

- Wording: edit `src/content/founding-terms.ts` only (offer, card note, consent line, success text, the trial terms list).
- Try errors in mock mode with emails containing `closed` (409), `ratelimit` (429), `servererror` (500), `invalid` (422).
- Launch day: set `NEXT_PUBLIC_WAITLIST_MODE=0` in Vercel and redeploy (build-time value). That restores `/register`, the "Register your salon" CTAs and the 14-day-trial copy; the waitlist page stays reachable but the API answers 409 `WAITLIST_CLOSED` once it is closed there.
- Screenshots for review: `node ../qa/waitlist-shots.cjs http://localhost:3100` (writes to `qa/reports/waitlist-review/`).

## Environment

See the table in `README.md`. Only `NEXT_PUBLIC_*` are browser-visible. `SESSION_SECRET` is required in production (>= 32 random characters). Never commit `.env*` (only `.env.example`). The Razorpay key id comes from the API.

## Accessibility checks

- Unit-level: `npm test` includes axe over key components (jsdom, contrast rule off).
- Real browser: with the production server running on 3100 in mock mode,
  `npx playwright-core install chromium` (once), then
  `node scripts/a11y-audit.mjs http://localhost:3100 ./shots` (axe WCAG 2.2 AA in light and dark at 360 and 1280 px, plus horizontal-overflow check and screenshots). Exit code 1 means violations.

## Deploy to Vercel (when you decide to; nothing is deployed by this repo)

1. Push the repo (the owner does this) and import it in Vercel; framework preset Next.js (see `vercel.json`).
2. Environment variables (Production): `NEXT_PUBLIC_SITE_URL=https://trim.tokenburners.co.in`, `NEXT_PUBLIC_API_BASE_URL=<https API url>/v1`, `NEXT_PUBLIC_USE_MOCK=0`, `SESSION_SECRET=<openssl rand -base64 48>`, `BFF_SHARED_SECRET=<openssl rand -hex 24>` (same value as on the API), `COOKIE_SECURE=1`. They are needed at build time too, because start-up validation also runs during the build.
3. Add a Vercel Firewall rate-limit rule for `/api/*`.
4. Make sure the API's CORS is not needed (the BFF calls it server-to-server) and that the API allows the Vercel egress.

## DNS for `trim.tokenburners.co.in` (later)

1. In the Vercel project: Settings, Domains, add `trim.tokenburners.co.in`.
2. In the DNS zone for `tokenburners.co.in` add a `CNAME` record: name `trim`, value `cname.vercel-dns.com` (use the exact target Vercel displays).
3. Wait for verification and the automatic TLS certificate, then set `NEXT_PUBLIC_SITE_URL` to the final URL and redeploy so canonical URLs, sitemap and OG tags use it.
4. In the Razorpay dashboard use the same domain for any website verification.

## Razorpay plan changes

Editing prices in `/admin` calls `PATCH /admin/plans/:code`. Existing Razorpay plans are immutable; the API's `scripts/create-razorpay-plans.ts` must be re-run to create plans at the new price.

## Visitor IP, BFF key and rate limits

`BFF_SHARED_SECRET` (>= 24 random chars, e.g. `openssl rand -hex 24`) must be set to the same value on the API and in Vercel (Production and Preview). The BFF sends it as `X-Trim-BFF-Key`, with the visitor IP as `X-Trim-Client-IP`; the API then rate-limits per visitor. Rotate it by changing both sides together. If you see all visitors getting 429 together, check that the key matches on both sides and that `x-forwarded-for` reaches the function. Tests: `tests/bff-headers.test.ts`, `tests/bundle-secrets.test.ts`.

## Gotchas

- Public env vars are inlined at build time; changing them needs a rebuild or restart.
- Before a production build make sure `NEXT_PUBLIC_USE_MOCK=0` (a local `.env.local` with `1` bakes mock mode into the build).
- Mock state is in memory and resets when the server restarts; it is shared by all browsers.
- Cookies are `Secure` unless `COOKIE_SECURE=0`; over plain `http://localhost` with the default they will not stick (the example sets 0).
- The refresh single-flight is per-instance (see Architecture).
- `npm run build` fails without a valid `SESSION_SECRET` when `NODE_ENV=production` and the variable is unset; this is intentional.
- Tokens of the brand kit: change them in `../brand-kit` and run `npm run brand:sync`; do not edit `tokens.css` by hand.
