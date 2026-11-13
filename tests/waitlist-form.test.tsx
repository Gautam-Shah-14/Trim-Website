import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TrialTerms } from "@/components/TrialTerms";
import { WaitlistForm, waitlistProblem } from "@/components/WaitlistForm";
import { ApiError } from "@/lib/api-client";
import { indianMobile, waitlistSchema } from "@/lib/validators";

type Reply = { status: number; body: unknown; headers?: Record<string, string> };

/** fetch stub: GET /api/waitlist -> status, POST /api/waitlist -> `post`. Records POST bodies. */
function stubFetch(post: Reply, status: Reply = { status: 200, body: { data: { open: true } } }) {
  const posts: unknown[] = [];
  const f = vi.fn(async (url: string, init?: RequestInit) => {
    const r = init?.method === "POST" ? post : status;
    if (init?.method === "POST") posts.push(JSON.parse(String(init.body)));
    expect(url).toBe("/api/waitlist");
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { "Content-Type": "application/json", ...r.headers } });
  });
  vi.stubGlobal("fetch", f);
  return posts;
}

async function fillValid(user: ReturnType<typeof userEvent.setup>, email = "owner@salon.test") {
  await user.type(screen.getByLabelText(/Salon name/), "Glow Studio");
  await user.type(screen.getByLabelText(/Owner name/), "Asha Rao");
  await user.type(screen.getByLabelText(/^Email/), email);
  await user.type(screen.getByLabelText(/^Phone/), "98765 43210");
  await user.click(screen.getByRole("checkbox"));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("waitlistSchema", () => {
  const base = { salonName: "Glow Studio", ownerName: "Asha Rao", email: "A@B.co", consent: true };
  it("accepts a minimal valid entry and fills defaults", () => {
    expect(waitlistSchema.parse(base)).toEqual({ ...base, email: "a@b.co", website: "", source: "website", phone: undefined });
  });
  it("requires email, consent and names of 2-80 characters", () => {
    expect(waitlistSchema.safeParse({ ...base, email: "" }).success).toBe(false);
    expect(waitlistSchema.safeParse({ ...base, consent: false }).success).toBe(false);
    expect(waitlistSchema.safeParse({ ...base, salonName: "A" }).success).toBe(false);
    expect(waitlistSchema.safeParse({ ...base, ownerName: "x".repeat(81) }).success).toBe(false);
    expect(waitlistSchema.safeParse({ ...base, email: `${"a".repeat(250)}@b.co` }).success).toBe(false);
  });
  it("phone is optional and must be an Indian mobile", () => {
    expect(waitlistSchema.parse({ ...base, phone: "" }).phone).toBeUndefined();
    expect(indianMobile.parse("98765 43210")).toBe("+919876543210");
    expect(indianMobile.parse("+91 98765-43210")).toBe("+919876543210");
    expect(indianMobile.parse("09876543210")).toBe("+919876543210");
    expect(indianMobile.safeParse("5876543210").success).toBe(false);
    expect(indianMobile.safeParse("+14155552671").success).toBe(false);
  });
  it("rejects unknown keys", () => expect(waitlistSchema.safeParse({ ...base, admin: true }).success).toBe(false));
});

describe("waitlistProblem", () => {
  it("maps 409 WAITLIST_CLOSED", () => expect(waitlistProblem(new ApiError(409, "CONFLICT", "x", { reason: "WAITLIST_CLOSED" }))).toEqual({ kind: "closed" }));
  it("maps 429 with Retry-After", () => {
    const p = waitlistProblem(new ApiError(429, "RATE_LIMITED", "x", { retryAfterSec: 30 }));
    expect(p).toEqual({ kind: "message", text: "Too many attempts right now. Please try again in 30 seconds." });
  });
  it("maps network and 5xx", () => {
    expect(waitlistProblem(new ApiError(0, "NETWORK", "x"))).toMatchObject({ text: expect.stringMatching(/couldn't reach/) });
    expect(waitlistProblem(new ApiError(502, "UPSTREAM_UNAVAILABLE", "x"))).toMatchObject({ text: expect.stringMatching(/on our side/) });
  });
});

describe("TrialTerms", () => {
  it("auto-opens on #terms, shows the card-only ₹5 wording and the card note", async () => {
    window.history.replaceState(null, "", "/waitlist#terms");
    Element.prototype.scrollIntoView = vi.fn();
    const { container } = render(<TrialTerms />);
    const details = container.querySelector("details#terms") as HTMLDetailsElement;
    await waitFor(() => expect(details.open).toBe(true));
    expect(details).toHaveTextContent("To start the trial you add a card for automatic payments. Razorpay makes a small verification charge (currently ₹5) and refunds it automatically.");
    expect(details).not.toHaveTextContent(/UPI/);
    expect(screen.getByText(/A card is added to start the trial\./)).toBeInTheDocument();
    const results = await axe(container, { rules: { "color-contrast": { enabled: false } } });
    expect(results).toHaveNoViolations();
    window.history.replaceState(null, "", "/");
  });
  it("stays closed without the hash", () => {
    const { container } = render(<TrialTerms />);
    expect((container.querySelector("details#terms") as HTMLDetailsElement).open).toBe(false);
  });
});

describe("WaitlistForm", () => {
  it("shows the copy and has no axe violations", async () => {
    stubFetch({ status: 201, body: {} });
    const { container } = render(<WaitlistForm />);
    expect(screen.getByText("We’ll message you when Trim is ready. Nothing else.")).toBeInTheDocument();
    expect(screen.getByText("Free to join. No card needed to join the waitlist.")).toBeInTheDocument();
    const results = await axe(container, { rules: { "color-contrast": { enabled: false } } });
    expect(results).toHaveNoViolations();
  });

  it("validates on the client and does not submit", async () => {
    const posts = stubFetch({ status: 201, body: {} });
    const user = userEvent.setup();
    render(<WaitlistForm />);
    await user.click(screen.getByRole("button", { name: "Join the waitlist" }));
    expect(await screen.findByText("Salon name is required")).toBeInTheDocument();
    expect(screen.getByText("Owner name is required")).toBeInTheDocument();
    expect(screen.getByText(/Please tick the box/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Email/)).toHaveAttribute("aria-invalid", "true");
    expect(posts).toHaveLength(0);
  });

  it("submits the normalised body and shows the success state", async () => {
    const posts = stubFetch({ status: 201, body: { data: { status: "joined", founding: true, createdAt: "2026-11-13T00:00:00Z" } } });
    const user = userEvent.setup();
    render(<WaitlistForm />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "Join the waitlist" }));
    expect(await screen.findByRole("heading", { name: "You’re on the list." })).toHaveFocus();
    expect(screen.getByText(/You’ll get a 2-month free trial from your first login after launch\. We’ll notify you when Trim is ready\./)).toBeInTheDocument();
    expect(screen.getByText(/confirmation email is on its way/)).toBeInTheDocument();
    expect(posts[0]).toEqual({
      salonName: "Glow Studio", ownerName: "Asha Rao", email: "owner@salon.test", phone: "+919876543210", consent: true, website: "", source: "website",
    });
  });

  it("409 WAITLIST_CLOSED shows the closed message and disables submit", async () => {
    stubFetch({ status: 409, body: { error: { code: "CONFLICT", message: "closed", reason: "WAITLIST_CLOSED" } } });
    const user = userEvent.setup();
    render(<WaitlistForm />);
    await fillValid(user, "closed@salon.test");
    await user.click(screen.getByRole("button", { name: "Join the waitlist" }));
    expect(await screen.findByText(/The founding-salon waitlist has closed\. Trim is live, register your salon instead\./)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Join the waitlist" })).toBeDisabled();
    // Waitlist mode is on by default, so no register link is offered yet.
    expect(screen.queryByRole("link", { name: /register/i })).toBeNull();
  });

  it("429 honours Retry-After and disables submit meanwhile", async () => {
    stubFetch({ status: 429, body: { error: { code: "RATE_LIMITED", message: "slow down" } }, headers: { "Retry-After": "45" } });
    const user = userEvent.setup();
    render(<WaitlistForm />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "Join the waitlist" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Please try again in 45 seconds.");
    expect(screen.getByRole("button", { name: "Join the waitlist" })).toBeDisabled();
  });

  it("422 from the server marks the field", async () => {
    stubFetch({ status: 422, body: { error: { code: "VALIDATION_FAILED", message: "bad", details: [{ field: "body.email", issue: "This email address cannot receive mail" }] } } });
    const user = userEvent.setup();
    render(<WaitlistForm />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "Join the waitlist" }));
    expect(await screen.findByText("This email address cannot receive mail")).toBeInTheDocument();
    expect(screen.getByText("Please check the highlighted fields.")).toBeInTheDocument();
  });

  it("shows the closed notice up front when status says the list is closed", async () => {
    stubFetch({ status: 201, body: {} }, { status: 200, body: { data: { open: false } } });
    render(<WaitlistForm />);
    await waitFor(() => expect(screen.getByText(/waitlist has closed/)).toBeInTheDocument());
  });
});
