import { describe, expect, it } from "vitest";
import {
  contactSchema, fieldErrors, loginSchema, password, phoneE164, planEditSchema, registerOwnerSchema, rupeesToPaise, toRegisterOwnerPayload,
} from "@/lib/validators";

const validOwner = {
  fullName: "Asha Verma", phone: "98765 43210", email: "  Asha@Example.com ", password: "Sup3rsecret", confirmPassword: "Sup3rsecret",
  salon: { name: "Glow Studio", city: "Pune", state: "", pincode: "", addressLine: "" }, acceptTerms: true,
};

describe("phone", () => {
  it("normalises 10-digit Indian mobiles to E.164", () => {
    expect(phoneE164.parse("98765-43210")).toBe("+919876543210");
  });
  it("accepts international E.164", () => expect(phoneE164.parse("+14155552671")).toBe("+14155552671"));
  it.each(["12345", "5876543210", "abc", "+0123456789"])("rejects %s", (v) => expect(phoneE164.safeParse(v).success).toBe(false));
});

describe("password", () => {
  it("requires length, a letter and a digit", () => {
    expect(password.safeParse("short1").success).toBe(false);
    expect(password.safeParse("allletters").success).toBe(false);
    expect(password.safeParse("12345678").success).toBe(false);
    expect(password.safeParse("goodpass1").success).toBe(true);
  });
});

describe("registerOwnerSchema", () => {
  it("accepts a valid owner and normalises fields", () => {
    const r = registerOwnerSchema.safeParse(validOwner);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.email).toBe("asha@example.com");
      expect(r.data.phone).toBe("+919876543210");
      expect(r.data.salon.state).toBeUndefined();
      expect(toRegisterOwnerPayload(r.data)).not.toHaveProperty("confirmPassword");
      expect(toRegisterOwnerPayload(r.data)).not.toHaveProperty("acceptTerms");
    }
  });
  it("rejects mismatched passwords with a field error", () => {
    const r = registerOwnerSchema.safeParse({ ...validOwner, confirmPassword: "different1" });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).confirmPassword).toMatch(/do not match/);
  });
  it("requires terms acceptance", () => {
    const r = registerOwnerSchema.safeParse({ ...validOwner, acceptTerms: false });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).acceptTerms).toBeTruthy();
  });
  it("validates nested salon fields and PIN code", () => {
    const r = registerOwnerSchema.safeParse({ ...validOwner, salon: { name: "", city: "P", pincode: "12" } });
    expect(r.success).toBe(false);
    if (!r.success) {
      const fe = fieldErrors(r.error);
      expect(fe["salon.name"]).toBeTruthy();
      expect(fe["salon.city"]).toBeTruthy();
      expect(fe["salon.pincode"]).toBeTruthy();
    }
  });
  it("sends inviteCode to the API only when present", () => {
    const withCode = registerOwnerSchema.parse({ ...validOwner, inviteCode: "abc123" });
    expect(toRegisterOwnerPayload(withCode)).toMatchObject({ inviteCode: "abc123" });
    const without = registerOwnerSchema.parse({ ...validOwner, inviteCode: "" });
    expect(toRegisterOwnerPayload(without)).not.toHaveProperty("inviteCode");
  });
  it("rejects unknown fields (strict)", () => {
    expect(registerOwnerSchema.safeParse({ ...validOwner, role: "admin" }).success).toBe(false);
  });
});

describe("loginSchema / contactSchema", () => {
  it("trims the identifier", () => expect(loginSchema.parse({ identifier: "  a@b.co ", password: "x" }).identifier).toBe("a@b.co"));
  it("rejects a filled honeypot", () => {
    const base = { name: "Priya", email: "p@x.com", message: "Hello there, a question." };
    expect(contactSchema.safeParse({ ...base, website: "http://spam" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...base, website: "" }).success).toBe(true);
    expect(contactSchema.safeParse(base).success).toBe(true);
  });
  it("requires a meaningful message", () => {
    expect(contactSchema.safeParse({ name: "Pr", email: "p@x.com", message: "hey" }).success).toBe(false);
  });
});

describe("plan price editing", () => {
  it("parses rupee strings into paise", () => {
    expect(rupeesToPaise("₹1,299")).toBe(129900);
    expect(rupeesToPaise("599.50")).toBe(59950);
    expect(rupeesToPaise("-5")).toBeNull();
    expect(rupeesToPaise("abc")).toBeNull();
  });
  it("caps prices at the API limits", () => {
    expect(planEditSchema.safeParse({ priceMonthlyPaise: 100_000_001, priceAnnualPaise: 1 }).success).toBe(false);
    expect(planEditSchema.safeParse({ priceMonthlyPaise: 10_000_001, priceAnnualPaise: 1 }).success).toBe(true);
    expect(planEditSchema.safeParse({ priceMonthlyPaise: 59900, priceAnnualPaise: 599900 }).success).toBe(true);
    expect(planEditSchema.safeParse({ priceMonthlyPaise: 59.5, priceAnnualPaise: 1 }).success).toBe(false);
  });
});
