/**
 * Founding-salon waitlist copy. The owner confirms this wording: edit it HERE only; the waitlist
 * page, home page and pricing page all read from this file.
 */

export const WAITLIST_CTA = {
  label: "Join the waitlist",
  note: "Get notified when Trim is ready.",
  href: "/waitlist",
} as const;

export const FOUNDING = {
  heading: "Join the waitlist. Be a founding salon.",
  offer: "Founding salons get a 2-month free trial, starting from your first login after launch.",
  /** Shown next to the offer, before the "Trial terms" link. Card only for now (no UPI yet). */
  cardNote: "A card is added to start the trial.",
  consent: "We’ll message you when Trim is ready. Nothing else.",
  freeToJoin: "Free to join. No card needed to join the waitlist.",
  success:
    "You’re on the list. You’ll get a 2-month free trial from your first login after launch. We’ll notify you when Trim is ready.",
  pricesFromLaunch: "Prices apply from launch.",
  /** Short explanation used where trials are compared (pricing page, home CTA). */
  trialsExplained:
    "Founding salons (joined the waitlist before launch) get 2 months of Starter free, starting from their first login after launch. Salons that join after launch get the standard 14-day trial.",
  closed: "The founding-salon waitlist has closed. Trim is live, register your salon instead.",
} as const;

/** Small print inside the "Trial terms" disclosure on /waitlist#terms. */
export const FOUNDING_TERMS: readonly string[] = [
  "The 2-month free trial is for salons that join the waitlist before launch. It starts from your first login after launch. The waitlist closes when Trim launches on the Play Store.",
  "You choose your plan and add a card at your first login after launch; the 2-month Starter trial starts then.",
  "The free trial is on the Starter plan. You can switch to Pro at any time; Pro is charged from the day you switch.",
  "To start the trial you add a card for automatic payments. Razorpay makes a small verification charge (currently ₹5) and refunds it automatically. It can take a few working days to show in your account.",
  "Your first payment, ₹599 a month for Starter, is taken after the 2-month trial. We remind you before the trial ends. Cancel anytime from your dashboard before then and you won't be charged.",
  "Salons that join after launch get the standard 14-day trial.",
];
