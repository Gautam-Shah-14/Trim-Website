import { render } from "@testing-library/react";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import { Field } from "@/components/Field";
import { Footer } from "@/components/Footer";
import { CustomerPhone, DesktopDashboard, SalonScanPhone } from "@/components/Mockups";
import { PricingView } from "@/components/PricingView";
import { ContactForm } from "@/components/ContactForm";
import { Header } from "@/components/Header";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: (p: { src: string; alt: string }) => <img src={p.src} alt={p.alt} />,
}));

async function check(ui: React.ReactElement) {
  const { container } = render(ui);
  // jsdom cannot compute real colours, so contrast is verified separately from the token table.
  const results = await axe(container, { rules: { "color-contrast": { enabled: false } } });
  expect(results).toHaveNoViolations();
}

describe("axe smoke (jsdom)", () => {
  it("Header", () => check(<Header />));
  it("Footer", () => check(<Footer />));
  it("Mockups", () => check(<div><CustomerPhone /><SalonScanPhone /><DesktopDashboard /></div>));
  it("PricingView", () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    return check(<PricingView />);
  });
  it("ContactForm", () => check(<ContactForm />));
  it("Field with error and hint", () => check(<Field id="e" name="e" label="Email" error="Bad" hint="Hint" />));
});
