# Legal and compliance TODO (owner to confirm with a lawyer / CA)

Nothing here is legal advice. The four short notices in `src/content/policies.ts` (refund and cancellation, payments, AI suggestions, review guidelines) are **drafts pending legal review**; the published text does not say "draft", this file is where that status lives.

## How legal pages work now
- Terms of use, Privacy policy and Cookies notice are the **TokenBurners** pages, linked from one constant (`src/lib/legal.ts`):
  - https://tokenburners.co.in/legal/terms-of-use
  - https://tokenburners.co.in/legal/privacy-policy
  - https://tokenburners.co.in/legal/cookies-notice
- Trim hosts only the four short notices. `/legal/terms`, `/legal/privacy` and `/legal/cookies` permanently redirect to the TokenBurners pages.
- Trim is presented only as "Trim by TokenBurners" / "a TokenBurners product". No individual is named, and no registered company is claimed.

## Gaps in the TokenBurners policies (must be fixed before launch)
- [ ] They do not mention **Trim** at all: the product, who is who (salon owners, customers, Trim), or that Trim is a separate offering under TokenBurners.
- [ ] They do not cover **subscriptions**: recurring Razorpay billing, trial, cancellation, read-only state after a lapse, receipts.
- [ ] They do not cover **face photos**. The site and apps say face photos are processed on the device and never uploaded; the privacy policy must say the same, and what is and is not collected (name, phone, email, bookings, reviews, location if allowed, device tokens, salon data, contact messages, lead data).
- [ ] DPDP Act 2023: itemised notice, purposes, consent and withdrawal, rights, grievance contact, retention, breach process, children (accounts are 18+; parents book for kids), cross-border hosting.
- [ ] The cookies notice should list what Trim sets: httpOnly sign-in cookies and a theme preference in local storage, plus Razorpay Checkout's own storage.
- [ ] Confirm the three TokenBurners URLs above are live and stable (the redirects and consent text depend on them).

## Refund policy (Razorpay activation needs one)
- [ ] The TokenBurners site has no refund policy, and Razorpay activation expects a refund and cancellation page. The short notice at `/legal/refund-cancellation` exists for that reason; have it reviewed, or publish an equivalent on tokenburners.co.in and point to it.
- [ ] Review the "no refund for a started period" position, the 7-day window for duplicate or post-cancellation charges and the discretionary credit for outages against Razorpay's expectations and consumer-protection rules.
- [ ] Decide whether annual plans need a pro-rata rule, and how a founding-salon offer (extended trial or complimentary period) is documented.

## Razorpay-required pages and disclosures
- [ ] Confirm Razorpay's list of pages needed before live mode: terms, privacy, refund and cancellation, contact details (address, phone, email) and a clear description of the product and pricing. The contact page currently has an email address only.
- [ ] Recurring payments: confirm the subscription disclosures at checkout (amount, frequency, how to cancel) are enough. Cancellation takes effect at the end of the period.
- [ ] The Razorpay account is shared with another product: check that names and descriptors on checkout and statements are not confusing.

## GST (CA)
- [ ] Confirm the turnover threshold and when registration becomes mandatory. Until then the site says "Receipts issued; not GST-registered at this time" and calls the documents receipts, never tax invoices.
- [ ] Confirm what changes (price display, receipts, invoices) once registered.

## Cold email, WhatsApp and SMS (sales)
- [ ] The admin console can create lead invite links. Before any outreach, confirm consent rules: TRAI/DLT for SMS and calls, WhatsApp Business opt-in and template approval, email identification and opt-out.
- [ ] Add lead and prospect data (names, phones, notes, source) to the privacy policy, with a deletion process on request.

## Notices hosted here
- [ ] Payments notice: confirm wording that Trim does not handle customer-to-salon payments.
- [ ] AI suggestion notice: keep marketing from implying accuracy.
- [ ] Review guidelines: check against guidance on fake reviews and moderation duties.
- [ ] Registration records only a checkbox for accepting the terms. Decide whether a timestamped, versioned acceptance record is required.
