import type { Interval, Subscription } from "./types";

export const RAZORPAY_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

interface RazorpayOptions {
  key: string;
  subscription_id: string;
  name: string;
  description: string;
  prefill?: { name?: string; email?: string; contact?: string };
  theme?: { color: string };
  /** NOT trusted. Payment is confirmed only by polling GET subscription (webhook is the source of truth). */
  handler: () => void;
  modal?: { ondismiss?: () => void };
}
interface RazorpayCtor {
  new (o: RazorpayOptions): { open(): void; on(ev: string, cb: (r: unknown) => void): void };
}
declare global {
  interface Window {
    Razorpay?: RazorpayCtor;
  }
}

let scriptPromise: Promise<void> | null = null;

/** Loads the official Checkout script once. */
export function loadRazorpay(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("browser only"));
  if (window.Razorpay) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = RAZORPAY_SCRIPT;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error("Could not load Razorpay Checkout. Check your connection or ad-blocker and try again."));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export interface OpenCheckoutArgs {
  keyId: string;
  subscriptionId: string;
  salonName: string;
  planName: string;
  prefill?: { name?: string; email?: string; contact?: string };
  onSubmitted: () => void;
  onDismiss: () => void;
}

export async function openRazorpayCheckout(a: OpenCheckoutArgs): Promise<void> {
  await loadRazorpay();
  if (!window.Razorpay) throw new Error("Razorpay Checkout is unavailable.");
  const rz = new window.Razorpay({
    key: a.keyId,
    subscription_id: a.subscriptionId,
    name: "Trim",
    description: `${a.planName} subscription for ${a.salonName}`,
    prefill: a.prefill,
    theme: { color: "#FFB808" },
    handler: a.onSubmitted,
    modal: { ondismiss: a.onDismiss },
  });
  rz.open();
}

export interface CheckoutTarget {
  planCode: string;
  interval: Interval;
}

/** The only definition of "payment confirmed": the server says the subscription is active on the chosen plan. */
export function isCheckoutConfirmed(sub: Pick<Subscription, "status" | "planCode" | "interval">, target: CheckoutTarget): boolean {
  return sub.status === "active" && sub.planCode === target.planCode && sub.interval === target.interval;
}

export interface PollOptions {
  intervalMs?: number;
  timeoutMs?: number;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  signal?: AbortSignal;
}

/** Polls `fetchSub` until `isDone` is true; resolves with the final subscription or `null` on timeout. */
export async function pollSubscription(
  fetchSub: () => Promise<Subscription>,
  isDone: (s: Subscription) => boolean,
  o: PollOptions = {},
): Promise<Subscription | null> {
  const interval = o.intervalMs ?? 2500;
  const timeout = o.timeoutMs ?? 90_000;
  const sleep = o.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const now = o.now ?? Date.now;
  const start = now();
  for (;;) {
    if (o.signal?.aborted) return null;
    try {
      const s = await fetchSub();
      if (isDone(s)) return s;
    } catch {
      /* transient error: keep polling until timeout */
    }
    if (now() - start + interval > timeout) return null;
    await sleep(interval);
  }
}
