/**
 * Short Trim notices. DRAFTS for lawyer review (see docs/LEGAL_TODO.md); the draft status lives in
 * the repo docs, not in the published text. Voice: plain, direct, sentence case, no emoji.
 * Terms of use, Privacy policy and Cookies notice are NOT hosted here: they live on tokenburners.co.in
 * (src/lib/legal.ts). Never name an individual, never claim a registered company.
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

const EMAIL = "connect@tokenburners.co.in";
const UPDATED = "6 November 2026";

export const POLICIES: Policy[] = [
  {
    slug: "refund-cancellation",
    title: "Refund and cancellation",
    description: "How to cancel a salon subscription and when we refund.",
    updated: UPDATED,
    intro: "This notice covers Trim salon subscriptions. It does not cover what you pay a salon for services; that is between you and the salon.",
    sections: [
      {
        h: "Free trial",
        p: [
          "Founding salons (salons that joined the waitlist before launch) get 2 months of Starter free, starting from their first login after launch. Salons that join after launch get the standard 14-day trial.",
          "To start a trial you add a card for automatic payments. Razorpay makes a small verification charge and refunds it automatically. You pay nothing else during the trial. If you cancel from your dashboard before the trial ends, you are not charged. You can stop using Trim at any time.",
        ],
      },
      { h: "Cancelling", ul: ["Cancel from the owner portal. It takes effect at the end of the current billing period, and you keep full access until then.", "After that the salon becomes read-only: no new bookings or bills, and it is hidden from customers. You can still view and export your data.", "You are not charged again after you cancel."] },
      {
        h: "Refunds",
        ul: [
          "Subscription fees are not refunded for a period that has already started, including unused days.",
          `If we charged you twice by mistake, or charged you after a valid cancellation, write to ${EMAIL} within 7 days and we will refund the extra amount.`,
          "If a fault on our side made Trim unusable for a large part of a paid period, we may refund or credit part of it.",
          "An annual plan stays active until the end of the paid year if you cancel.",
        ],
        after: ["Approved refunds go back to the original payment method through Razorpay. Banks can take 5 to 10 working days to show them."],
      },
      { h: "Failed payments", p: ["If a renewal fails, you get a 7-day grace period with full access while the payment is retried. If it still fails, the subscription pauses and the salon becomes read-only until payment succeeds."] },
      { h: "Changing plan", p: ["You can switch from Starter to Pro, or buy a monthly or annual plan, at any time from the owner portal, including during a free trial. The new plan is charged from the day you switch. A billing period you have already paid for is not refunded (see Refunds above)."] },
      { h: "Customers", p: ["Customers pay Trim nothing. Refunds for salon services are the salon's call. You can cancel a booking in the app up to the salon's cut-off time."] },
      { h: "Ask us", p: [`Email ${EMAIL} with your salon name and the payment details.`] },
    ],
  },
  {
    slug: "payments",
    title: "Payments notice",
    description: "Trim does not process payments between customers and salons.",
    updated: UPDATED,
    intro: "Who handles which payment.",
    sections: [
      { h: "Customers pay the salon", p: ["You pay the salon directly at the salon, by cash, card, UPI or another method it accepts. Trim does not collect, hold, move or refund that money, and is not responsible for the price charged or for payment disputes between you and the salon."] },
      { h: "What Trim records", p: ["The salon can note on its bill how you paid, for example UPI or cash. That is a record, not a Trim payment."] },
      { h: "Salon subscriptions", p: ["The only payments made to Trim are subscriptions paid by salons. Razorpay processes them. Trim never sees or stores full card or UPI details. We issue a receipt for each payment. Receipts are not tax invoices, and Trim is not GST-registered at this time."] },
      { h: "Stay safe", ul: ["Do not pay anyone who says they are Trim for a salon booking.", "Check the amount on the bill before you pay.", `Report anything suspicious to ${EMAIL}.`] },
    ],
  },
  {
    slug: "ai-suggestions",
    title: "AI suggestion notice",
    description: "Style Studio suggestions are guidance, not a guarantee.",
    updated: UPDATED,
    intro: "Style Studio in the Trim customer app suggests hairstyles from an estimate of your face shape.",
    sections: [
      { h: "How it works", p: ["You pick a photo. Software on your phone finds facial landmarks, measures proportions and applies simple rules to estimate a shape such as oval, round, square, heart or oblong. It then lists styles often suggested for that shape. This happens on your device. The photo is not uploaded to Trim."] },
      { h: "Limits", ul: ["It is a suggestion and it can be wrong. Lighting, angle, glasses, hair across the face and expression all change the result.", "Face shapes are a rough guide. What suits you also depends on hair type, density, upkeep and taste.", "It is not medical, skin or professional styling advice.", "You can override the detected shape yourself."] },
      { h: "Ask your stylist", p: ["Use the suggestion as a starting point for a conversation. The salon decides whether a style works for your hair and what it costs."] },
      { h: "Saved images", p: ["Saving a look creates an image on your own phone. Sharing it is your choice. Do not share photos of other people without their permission."] },
    ],
  },
  {
    slug: "reviews",
    title: "Review guidelines",
    description: "How reviews and replies work on Trim.",
    updated: UPDATED,
    intro: "Reviews help customers choose a salon and help salons improve. These guidelines keep them honest.",
    sections: [
      { h: "Who can review", p: ["Only customers with a completed booking can review that salon, once per booking."] },
      { h: "What a review is", ul: ["Your own honest experience, in your own words, up to 1,000 characters, with a rating from 1 to 5.", "Specific and respectful. Criticism is welcome; abuse is not."] },
      { h: "Not allowed", ul: ["Fake, paid or incentivised reviews, or reviews by salon owners or staff about their own salon or a competitor.", "Hate speech, threats, harassment or discrimination.", "Other people's personal details, such as phone numbers or addresses.", "Spam, adverts or links.", "Defamatory or unlawful content."] },
      { h: "Salon replies", p: ["Salons with the right permission can reply publicly. Replies follow the same rules and must not pressure or identify the customer."] },
      { h: "Reporting and moderation", ul: ["Anyone can report a review in the app. Reported reviews may be hidden while we check them.", "We may hide or remove reviews that break these guidelines. We do not remove a review because it is negative.", "Salons cannot delete reviews and customers cannot change a rating after posting. If something is genuinely wrong, write to us."], after: [`Questions or complaints about a review: ${EMAIL}.`] },
    ],
  },
];

export const POLICY_BY_SLUG: Record<string, Policy> = Object.fromEntries(POLICIES.map((p) => [p.slug, p]));
