import { z } from "zod";

/**
 * Environment validation. Public (NEXT_PUBLIC_*) values are referenced statically so Next can
 * inline them; server-only values are validated lazily and never reach the client bundle.
 */
const publicSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_API_BASE_URL: z.string().url().default("http://localhost:4000/v1"),
  NEXT_PUBLIC_USE_MOCK: z.enum(["0", "1"]).default("0"),
});

const serverSchema = z.object({
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  COOKIE_SECURE: z.enum(["0", "1"]).default("1"),
});

export type PublicEnv = z.infer<typeof publicSchema>;

function fail(scope: string, err: z.ZodError): never {
  const lines = err.issues.map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`).join("\n");
  throw new Error(`Invalid ${scope} environment configuration:\n${lines}\nSee .env.example.`);
}

export function parsePublicEnv(raw: Record<string, string | undefined>): PublicEnv {
  const r = publicSchema.safeParse(raw);
  if (!r.success) fail("public", r.error);
  return r.data;
}

export function getPublicEnv(): PublicEnv {
  return parsePublicEnv({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL || undefined,
    NEXT_PUBLIC_USE_MOCK: process.env.NEXT_PUBLIC_USE_MOCK || undefined,
  });
}

export function isMockMode(): boolean {
  return process.env.NEXT_PUBLIC_USE_MOCK === "1";
}

export type ServerEnv = z.infer<typeof serverSchema>;

export function parseServerEnv(raw: Record<string, string | undefined>, production: boolean): ServerEnv {
  // In non-production a throwaway dev secret is tolerated so `npm run dev` works out of the box.
  const withDev = { ...raw };
  if (!production && !withDev.SESSION_SECRET) withDev.SESSION_SECRET = "dev-only-session-secret-not-for-prod-0000";
  const r = serverSchema.safeParse(withDev);
  if (!r.success) fail("server", r.error);
  return r.data;
}

let cached: ServerEnv | undefined;
export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") throw new Error("getServerEnv() must not be called in the browser");
  cached ??= parseServerEnv(
    { SESSION_SECRET: process.env.SESSION_SECRET || undefined, COOKIE_SECURE: process.env.COOKIE_SECURE || undefined },
    process.env.NODE_ENV === "production",
  );
  return cached;
}
