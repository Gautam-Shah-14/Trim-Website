import { z } from "zod";

const text = (min: number, max: number, label: string) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, `${label} is required`)
    .max(max, `${label} is too long`);

/** Accepts a 10-digit Indian mobile or an international +number; normalises to E.164. */
export const phoneE164 = z
  .string({ error: "Phone is required" })
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .transform((v) => (/^[6-9]\d{9}$/.test(v) ? `+91${v}` : v))
  .pipe(z.string().regex(/^\+[1-9]\d{7,14}$/, "Enter a valid phone number (10-digit Indian mobile or +country code)"));

export const email = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .max(254, "Email is too long")
  .pipe(z.email("Enter a valid email address"));

/** Same rule as the API: at least 8 characters, 1 letter and 1 digit. */
export const password = z
  .string({ error: "Password is required" })
  .min(8, "Use at least 8 characters")
  .max(128, "Password is too long")
  .refine((v) => /[A-Za-z]/.test(v), "Include at least one letter")
  .refine((v) => /\d/.test(v), "Include at least one number");

const optionalBlank = <T extends z.ZodType>(schema: T) =>
  z.union([z.literal("").transform(() => undefined), schema.optional()]);

export const registerOwnerSchema = z
  .object({
    fullName: text(2, 120, "Your name"),
    phone: phoneE164,
    email,
    password,
    confirmPassword: z.string(),
    salon: z.object({
      name: text(2, 120, "Salon name"),
      city: text(2, 80, "City"),
      state: optionalBlank(z.string().trim().max(80)),
      pincode: optionalBlank(z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a 6-digit PIN code")),
      addressLine: optionalBlank(z.string().trim().max(200)),
    }),
    acceptTerms: z.literal(true, { error: "Please accept the terms of use and privacy policy" }),
    inviteCode: optionalBlank(z.string().trim().max(64)),
  })
  .strict()
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

export type RegisterOwnerInput = z.infer<typeof registerOwnerSchema>;

/** The body actually sent to POST /auth/register-owner (openapi.yaml; inviteCode is optional). */
export function toRegisterOwnerPayload(v: RegisterOwnerInput) {
  const { fullName, phone, email, password, salon, inviteCode } = v;
  return { fullName, phone, email, password, salon, ...(inviteCode ? { inviteCode } : {}) };
}

export const loginSchema = z
  .object({
    identifier: z.string().trim().min(3, "Enter your email or phone").max(254),
    password: z.string().min(1, "Enter your password").max(128),
  })
  .strict();
export type LoginInput = z.infer<typeof loginSchema>;

export const contactSchema = z
  .object({
    name: text(2, 120, "Name"),
    email,
    phone: optionalBlank(phoneE164),
    salonName: optionalBlank(z.string().trim().max(120)),
    message: text(5, 4000, "Message"),
    /** Honeypot: real users never fill this. */
    website: z.string().max(0, "Invalid submission").default(""),
  })
  .strict();
export type ContactInput = z.infer<typeof contactSchema>;

export const checkoutSchema = z
  .object({ planCode: z.enum(["starter", "pro"]), interval: z.enum(["monthly", "annual"]) })
  .strict();

export const leadSchema = z
  .object({
    salonName: text(2, 120, "Salon name"),
    ownerName: optionalBlank(z.string().trim().max(120)),
    phone: optionalBlank(phoneE164),
    email: optionalBlank(email),
    city: optionalBlank(z.string().trim().max(80)),
    source: optionalBlank(z.string().trim().max(60)),
    notes: optionalBlank(z.string().trim().max(4000)),
  })
  .strict();

export const planEditSchema = z
  .object({
    // Limits mirror PATCH /admin/plans/{code} in openapi.yaml.
    priceMonthlyPaise: z.number().int().min(0).max(100_000_000),
    priceAnnualPaise: z.number().int().min(0).max(1_000_000_000),
  })
  .strict();

/** Flatten a ZodError into { "salon.name": "message" } for form display. */
export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

/** Parses a rupee string like "1,299" into paise; null when invalid. */
export function rupeesToPaise(input: string): number | null {
  const cleaned = input.replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  return Math.round(parseFloat(cleaned) * 100);
}
