/**
 * Policy copy. DRAFTS written in plain language for India; they must be reviewed by a lawyer / CA before
 * launch (see docs/LEGAL_TODO.md). The "draft" status lives in the repo docs, not in the published text.
 * Operator wording: never claim a registered company.
 */
export interface PolicySection {
  h: string;
  p?: string[];
  ul?: string[];
  /** Paragraphs shown after the list. */
  after?: string[];
}
export interface Policy {
  slug: string;
  title: string;
  description: string;
  updated: string;
  intro: string;
  sections: PolicySection[];
}

const OPERATOR = "Trim is operated by Gautam Shah (sole proprietor), trading as Trim by TokenBurners";
const EMAIL = "connect@tokenburners.co.in";
const UPDATED = "1 November 2026";

export const POLICIES: Policy[] = [
  {
    slug: "terms",
    title: "Terms of Service",
    description: "The rules for using the Trim website, apps and salon subscriptions.",
    updated: UPDATED,
    intro: `${OPERATOR} ("Trim", "we", "us"). By creating an account or using Trim's website or apps you agree to these terms. If you do not agree, please do not use Trim.`,
    sections: [
      { h: "1. What Trim is", p: ["Trim is a platform that lets customers discover salons, get on-device hairstyle suggestions and book appointments, and lets salons manage bookings, check-in, staff and billing records. Trim is a software provider. We do not provide salon services and we are not a party to the arrangement between a customer and a salon."] },
      { h: "2. Accounts", ul: ["You must give accurate information and keep your password safe. You are responsible for activity under your account.", "You must be at least 18 years old to create an account. Parents or guardians can book services for children through their own account.", "Salon owners are responsible for the staff accounts they create and for the permissions they give them."] },
      { h: "3. Salon accounts and approval", p: ["New salons are reviewed before they become visible to customers. We may approve, decline, suspend or remove a salon that gives false information, breaks these terms, or harms customers or other users."] },
      { h: "4. Subscriptions", ul: ["Salons pay Trim a subscription (Starter or Pro), billed monthly or annually through Razorpay. Current prices are shown on the Pricing page and may change for future periods.", "New salons receive a 14-day trial at Pro level. After the trial a paid plan is needed to keep full access.", "If a subscription ends, lapses or is halted, the salon becomes read-only: no new bookings or bills, the salon is hidden from customer discovery, and existing confirmed bookings are still honoured. Staff can still view and check in existing bookings and export data.", "You receive a receipt for each subscription payment. Trim is not GST-registered at this time, so receipts are not tax invoices.", "See the Refund and Cancellation policy for cancellations and refunds."] },
      { h: "5. Payments between customers and salons", p: ["Customers pay the salon directly (cash, card, UPI or other methods the salon accepts). Trim does not collect, hold or refund those payments. Trim only records the payment method on the salon's bill. Read the Payments disclaimer for details."] },
      { h: "6. Bookings", ul: ["A selected slot is held for a few minutes while you confirm it. If you do not confirm in time the hold expires.", "Customers can cancel up to the cut-off time set by the salon (by default 2 hours before the appointment).", "Salons decide their own services, prices and durations. Please check these with the salon."] },
      { h: "7. Acceptable use", p: ["You agree not to:"], ul: ["break the law or infringe anyone's rights;", "post false, abusive or misleading content or reviews (see the Review policy);", "try to access accounts or data that are not yours, probe or disrupt our systems, or bypass limits and permissions;", "scrape, copy or resell the service without our written permission;", "upload images you do not have the right to use."] },
      { h: "8. Content you provide", p: ["You keep ownership of what you upload (such as salon logos, photos, service descriptions and reviews). You give Trim a non-exclusive licence to host and display it for running the service. Images are limited in size and type."] },
      { h: "9. AI hairstyle suggestions", p: ["Style suggestions are generated for inspiration only and may be wrong. See the AI suggestion disclaimer."] },
      { h: "10. Availability and changes", p: ["We work to keep Trim available but do not promise uninterrupted service. We may update features, plans and these terms. If we make a material change we will tell you through the website or app. Continuing to use Trim after a change means you accept it."] },
      { h: "11. Liability", p: ["Trim is provided on an \"as is\" basis. To the extent permitted by law, we are not liable for indirect or consequential loss, for the quality of salon services, for disputes between customers and salons, or for loss caused by events outside our reasonable control. Nothing in these terms limits liability that cannot be limited by law."] },
      { h: "12. Ending your account", p: ["You can stop using Trim at any time. Customers can delete their account from the app. We may suspend or end accounts that break these terms. Some records (such as salon bills and subscription receipts) may be kept as the law or legitimate record-keeping requires."] },
      { h: "13. Governing law and disputes", p: ["These terms are governed by the laws of India. Courts in India have jurisdiction, subject to any mandatory consumer rights you have. Please contact us first so we can try to resolve the issue."] },
      { h: "14. Contact", p: [`Questions about these terms: ${EMAIL}.`] },
    ],
  },
  {
    slug: "privacy",
    title: "Privacy Policy",
    description: "What personal data Trim collects, why, and your rights under India's DPDP Act 2023. Face photos stay on your device.",
    updated: UPDATED,
    intro: `${OPERATOR}, is the data fiduciary for the personal data described here under India's Digital Personal Data Protection Act, 2023 ("DPDP Act"). This policy explains what we collect, why, and the choices you have.`,
    sections: [
      { h: "1. Your face photos stay on your device", p: ["Trim's Style Studio feature analyses a photo you choose to find a likely face shape and suggest hairstyles. This analysis runs on your phone. The photo and the face measurements are not uploaded to Trim or to any server, and we do not store them. If you choose to save a styled image card, it is saved to your own phone gallery."] },
      { h: "2. What we collect", ul: ["Account details: name, phone number and/or email, and a password stored only as a salted hash.", "Salon details (for salon owners and staff): salon name, address, phone, hours, services, prices, staff names and roles, logo and photos you upload.", "Booking and billing records: appointments, services, times, the salon's bills and the payment method recorded by the salon.", "Reviews you write and replies from salons.", "Approximate or precise location, only if you allow it, to show nearby salons.", "A device token for notifications, stored so the service can send them in future.", "Messages you send us through the contact form, including your name, email, optional phone and salon name.", "Subscription records for salons: plan, status and Razorpay identifiers and receipts. We never see or store full card or UPI details; Razorpay handles those.", "Technical logs such as IP address, browser or app version and error information, used for security and troubleshooting."] },
      { h: "3. Why we use it", ul: ["To create and secure your account and run bookings, check-in and billing records.", "To show salons and services to customers and to show customers' booking details to the salon they book with.", "To take and confirm salon subscription payments and issue receipts.", "To respond to your messages and requests.", "To prevent fraud and abuse and keep the service secure.", "To meet legal obligations."], after: ["We rely on your consent where the DPDP Act requires it (for example, location access) and on legitimate uses permitted by the Act (for example, providing the service you asked for). You can withdraw consent at any time; this may limit features that need it."] },
      { h: "4. Who we share it with", ul: ["The salon you book with sees your name, phone number and booking details.", "Razorpay, our payment processor, for salon subscription payments.", "Service providers that host and run Trim (for example website hosting and a managed database). They process data on our instructions.", "Authorities, when the law requires it."], after: ["We do not sell your personal data."] },
      { h: "5. Where data is stored and for how long", p: ["Data is stored with our hosting providers, which may be located outside India. We keep personal data only as long as needed for the purposes above or as the law requires. Customer account deletion anonymises your personal details; salon bills and subscription receipts may be retained for record-keeping."] },
      { h: "6. Your rights", p: ["Under the DPDP Act you can:"], ul: ["ask for a summary of the personal data we hold about you and how it is used;", "ask us to correct or complete inaccurate data, and to erase data we no longer need;", "withdraw consent;", "nominate someone to exercise your rights if you die or become unable to;", "make a grievance and, if unresolved, complain to the Data Protection Board of India."], after: [`To use any of these rights or to raise a grievance, email ${EMAIL}. Customers can also delete their account in the app.`] },
      { h: "7. Children", p: ["Trim accounts are for people aged 18 and over. We do not knowingly collect personal data of children for their own accounts. If you believe a child has created an account, contact us and we will act on it."] },
      { h: "8. Security", p: ["We use encrypted connections, hashed passwords, access controls enforced on the server, and limits on login attempts. No system is perfectly secure. If a personal data breach affects you we will notify you and the authorities as the law requires."] },
      { h: "9. Cookies", p: ["See the Cookies notice. In short, we use only what is needed to keep you signed in and remember your theme."] },
      { h: "10. Changes", p: ["We may update this policy. We will post the new date here and tell you of material changes."] },
      { h: "11. Contact", p: [`Grievance and privacy contact: Gautam Shah, ${EMAIL}.`] },
    ],
  },
  {
    slug: "refund-cancellation",
    title: "Refund & Cancellation",
    description: "How salon subscriptions can be cancelled and when refunds apply.",
    updated: UPDATED,
    intro: `This policy covers Trim salon subscriptions. ${OPERATOR}. It does not cover payments for salon services, which are between you and the salon.`,
    sections: [
      { h: "1. Free trial", p: ["New salons get a 14-day trial at Pro level. You are not charged during the trial unless you choose to subscribe. You can stop using Trim at any time."] },
      { h: "2. Cancelling a subscription", ul: ["You can cancel from the owner portal. Cancellation takes effect at the end of the current billing period, and you keep access until then.", "After the period ends the salon becomes read-only (see the Terms of Service).", "You will not be charged again after cancelling."] },
      { h: "3. Refunds", ul: ["Subscription fees are generally not refunded for a period that has already started, including unused days in that period.", "If you were charged twice by mistake, or charged after a valid cancellation, tell us within 7 days at " + EMAIL + " and we will refund the extra amount.", "If a technical fault on our side made Trim unusable for a significant part of a paid period, we may refund or credit part of that period at our discretion.", "Annual plans are billed once a year. If you cancel an annual plan, it stays active until the end of the paid year."], after: ["Approved refunds are returned to the original payment method through Razorpay. Banks and Razorpay can take around 5 to 10 working days to show the money."] },
      { h: "4. Plan changes", p: ["You can move between Starter and Pro from the owner portal. Changes follow the plan and billing details shown at checkout."] },
      { h: "5. Failed payments", p: ["If a renewal payment fails, you have a 7-day grace period with full access while the payment is retried. If it still fails the subscription is paused and the salon becomes read-only until payment succeeds."] },
      { h: "6. Customers", p: ["Customers do not pay Trim anything. Refunds for salon services are decided by the salon. Customers can cancel bookings in the app up to the salon's cut-off time."] },
      { h: "7. How to ask", p: [`Email ${EMAIL} with your salon name and the payment details. We aim to reply within a few working days.`] },
    ],
  },
  {
    slug: "payments",
    title: "Payments disclaimer",
    description: "Trim does not process payments between customers and salons.",
    updated: UPDATED,
    intro: "Please read this so it is clear who handles which payment.",
    sections: [
      { h: "Customers pay the salon, not Trim", p: ["When you book through Trim, you pay the salon directly at the salon, by cash, card, UPI or another method the salon accepts. Trim does not collect, hold, transfer or refund that money, and Trim is not responsible for the price charged or for disputes about payment."] },
      { h: "What Trim records", p: ["The salon may record on its bill which payment method you used, for example \"UPI\" or \"cash\". This is a record for the salon and for you. It is not a Trim payment."] },
      { h: "Salon subscriptions", p: ["The only payments made to Trim are subscriptions paid by salons. These are processed by Razorpay. Trim does not see or store full card or UPI credentials. Subscription receipts are issued; Trim is not GST-registered at this time, so they are not tax invoices."] },
      { h: "Staying safe", ul: ["Do not pay anyone claiming to be Trim for a salon booking.", "Check the amount on the bill before you pay.", `Report anything suspicious to ${EMAIL}.`] },
    ],
  },
  {
    slug: "ai-suggestions",
    title: "AI suggestion disclaimer",
    description: "Style Studio's face-shape and hairstyle suggestions are guidance, not a guarantee.",
    updated: UPDATED,
    intro: "Style Studio in the Trim customer app suggests hairstyles based on an estimate of your face shape. Please read how it works and its limits.",
    sections: [
      { h: "How it works", p: ["You choose a photo. Software on your phone finds facial landmarks, measures proportions and applies simple rules to estimate a face shape such as oval, round, square, heart or oblong. It then lists hairstyles that are commonly suggested for that shape. This all happens on your device; the photo is not uploaded."] },
      { h: "Limits", ul: ["It is a suggestion, not a guarantee, and it can be wrong. Lighting, camera angle, glasses, hair covering the face and expressions affect the result.", "Face shapes are a rough guide. A style that suits you depends on hair type, density, lifestyle and personal taste.", "Suggestions are not medical, dermatological or professional styling advice.", "You can override the detected face shape yourself."] },
      { h: "Talk to your stylist", p: ["Treat the suggestion as a starting point for a conversation with a professional. The salon decides whether a style is suitable for your hair and what it will cost."] },
      { h: "Images", p: ["Saving a look creates an image card on your own phone. Sharing it is your choice. Please do not share photos of other people without their permission."] },
    ],
  },
  {
    slug: "reviews",
    title: "Review policy",
    description: "How reviews and replies work on Trim and what is not allowed.",
    updated: UPDATED,
    intro: "Reviews help customers choose a salon and help salons improve. This policy keeps them honest and fair.",
    sections: [
      { h: "Who can review", p: ["Only customers with a completed booking can review that salon, once per booking. This helps keep reviews based on real visits."] },
      { h: "What a review should be", ul: ["Your own honest experience, in your own words, up to 1,000 characters, with a rating from 1 to 5.", "Specific and respectful. Criticism of a service is welcome; abuse is not."] },
      { h: "What is not allowed", ul: ["Fake, paid or incentivised reviews, or reviews written by salon owners or staff about their own salon or competitors.", "Hate speech, threats, harassment or discriminatory language.", "Personal information about others, such as phone numbers or addresses.", "Spam, advertising or links.", "Content that is defamatory or unlawful."] },
      { h: "Salon replies", p: ["Salons with the right permission can reply publicly once to a review. Replies must follow the same rules and must not pressure or identify customers."] },
      { h: "Reporting and moderation", ul: ["Anyone can report a review in the app. Reported reviews may be hidden while we look at them.", "We may hide or remove reviews that break this policy. We do not remove reviews just because they are negative.", "Salons cannot delete reviews, and customers cannot edit a rating after posting. Contact us if there is a genuine error."], p: [`Questions or complaints about a review: ${EMAIL}.`] },
    ],
  },
  {
    slug: "cookies",
    title: "Cookies notice",
    description: "The few cookies and storage Trim uses on this website.",
    updated: UPDATED,
    intro: "Cookies are small pieces of data a website stores in your browser. Trim keeps this to a minimum.",
    sections: [
      { h: "What we use", ul: ["Sign-in cookies: when you sign in to the owner portal or admin console we set secure, HttpOnly cookies that keep you signed in. They are essential and cannot be switched off if you want to stay signed in.", "Theme preference: your light or dark choice is saved in your browser's local storage so the site looks the same next time.", "Payment: when you subscribe, Razorpay Checkout loads from Razorpay and may set its own cookies or storage for fraud prevention and payment processing, under Razorpay's own policies."] },
      { h: "What we do not use", p: ["We do not use advertising cookies or third-party tracking cookies on this website."] },
      { h: "Your choices", p: ["You can clear cookies and site data in your browser at any time. Signing out also removes the sign-in cookies. If you block essential cookies, you will not be able to sign in."] },
      { h: "Contact", p: [`Questions: ${EMAIL}.`] },
    ],
  },
];

export const POLICY_BY_SLUG: Record<string, Policy> = Object.fromEntries(POLICIES.map((p) => [p.slug, p]));
