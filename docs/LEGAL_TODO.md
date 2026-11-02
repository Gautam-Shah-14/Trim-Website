# Legal and compliance TODO (owner to confirm with a lawyer / CA)

Status: every policy page in `src/content/policies.ts` is a **DRAFT pending legal review**. The published text deliberately does not say "draft"; this file is where that status lives. Do not launch publicly until each item below is settled. Nothing here is legal advice.

## Operator identity and wording
- [ ] Confirm the exact trading wording: "Trim is operated by Gautam Shah (sole proprietor), trading as Trim by TokenBurners". The site must never imply a registered company, LLP or Pvt Ltd.
- [ ] Decide whether a registered business address / phone must be shown (Razorpay, consumer e-commerce rules, and Indian IT rules on intermediaries often expect a grievance officer name and contact). Currently only `connect@tokenburners.co.in` is shown.
- [ ] Confirm whether "TokenBurners" as a trade name needs any registration (trade name vs trademark) and whether the "Trim" name/logo is cleared for use.

## GST (CA)
- [ ] Confirm the aggregate-turnover threshold and when registration becomes mandatory (and whether the owner's other income streams count towards turnover). Until registered the site says: "Subscription receipts are issued. Trim is not GST-registered at this time." and calls documents receipts, never "tax invoice".
- [ ] Confirm that charging subscription fees to salons without GST is acceptable below the threshold and what changes (price display, receipts, invoices) once registered.
- [ ] Decide how to handle inter-state / export of services and any TDS/TCS questions from Razorpay settlements.

## Razorpay requirements
- [ ] Confirm which pages Razorpay needs live before activating live mode: usually Terms and Conditions, Privacy Policy, Refund/Cancellation policy, Contact Us (with address/phone/email) and a clear description of products and pricing. All exist on this site; the contact page currently has email only.
- [ ] Recurring payments: confirm the e-mandate / subscription disclosures (amount, frequency, how to cancel) shown at checkout and in the Terms are enough. Cancellation currently takes effect at period end.
- [ ] The Razorpay account is shared with another product: confirm that product names and descriptors on the checkout and bank statements are not confusing.

## Refund and cancellation wording
- [ ] Review the "no refund for a started period" position, the 7-day window for duplicate or post-cancellation charges, and the discretionary credit for outages against the Consumer Protection (E-Commerce) Rules and Razorpay's expectations.
- [ ] Decide whether annual plans need a pro-rata refund rule.
- [ ] Decide how the founding-salon offer (extended trial / `comp_until`) is documented, including any promises made verbally.

## DPDP Act 2023 (privacy)
- [ ] Review the Privacy Policy for the notice requirements (itemised notice, purposes, rights, grievance contact, how to withdraw consent), and whether the in-app consent screens (location, notifications, contact sharing with the salon) need dedicated consent wording and records.
- [ ] Confirm roles: Trim as data fiduciary for customers; whether salons are separate fiduciaries for their own customer relationships (they see customer name and phone).
- [ ] Verifiable parental consent: the policy says accounts are 18+. Confirm this is acceptable given "kids haircut" services booked by parents.
- [ ] Cross-border transfer: hosting (Vercel, managed Postgres) may be outside India; confirm there is no restriction notified for the countries used.
- [ ] Retention periods, breach-notification process, and whether a Data Protection Officer / grievance officer must be named.
- [ ] Face-photo claim: "processed on the device and never uploaded" must stay true in the apps. Re-verify with the app developer before launch and whenever Style Studio changes.

## Cold email, WhatsApp and SMS (sales)
- [ ] The admin console can create lead invite links. Before any outreach, confirm consent rules: TRAI telemarketing/DLT registration for SMS and calls, WhatsApp Business policy (opt-in required, template approval), and email best practice (identify sender, easy opt-out, honour requests).
- [ ] Decide what lead data is held (names, phones, notes) and add it to the Privacy Policy (lead/prospect data).
- [ ] Document a lawful basis / source for each lead (`source` field) and a deletion process on request.

## Reviews and content
- [ ] Review the Review policy against consumer-protection guidance on fake reviews and the platform's moderation duties.
- [ ] Confirm the AI suggestion disclaimer is sufficient and that no claim of accuracy appears in marketing.

## Terms of Service
- [ ] Governing law and jurisdiction clause (currently "laws of India", courts in India).
- [ ] Limitation of liability and indemnity language, intermediary status, and the right to suspend salons.
- [ ] Whether a click-wrap acceptance record (timestamp, version, IP) must be stored at registration. Currently only a checkbox is validated client- and server-side.

## Cookies
- [ ] Confirm that only essential cookies plus Razorpay Checkout are used so no consent banner is required; re-check if analytics or marketing tags are ever added.
