# Trim-Website — Claude instructions
Workspace rules: `../CLAUDE.md`. Spec: `../Trim-BE/docs/superpowers/specs/2026-11-01-trim-platform-design.md` (§3 brand, §4 tiers, §6 API, §8 website duties, §9 legal, §11.11).

- Next.js 16 (App Router), React 19, strict TypeScript, plain CSS from brand-kit tokens (`npm run brand:sync`). Read `node_modules/next/dist/docs/` before relying on Next APIs from memory (see `AGENTS.md`).
- Commands: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` (needs `SESSION_SECRET` in a local `.env.local`), `npm run dev`; mock mode `NEXT_PUBLIC_USE_MOCK=1`; a11y audit `scripts/a11y-audit.mjs`.
- Auth runs through httpOnly cookies and Next route handlers (BFF). No Razorpay secret ever exists here; the Razorpay key id comes from the API. Payment is confirmed only by polling the subscription, never by the client callback.
- Copy rules: Trim is "a TokenBurners product"; never write an individual's name, "sole proprietor" or "trading as"; never claim a registered company; no GST tax invoice wording ("receipts"; "not GST-registered at this time"). Privacy Policy, Terms of Use and Cookies link directly to the tokenburners.co.in pages; only short Trim notices live here. See `docs/LEGAL_TODO.md`.
- Do not deploy and do not push without the owner's approval.
