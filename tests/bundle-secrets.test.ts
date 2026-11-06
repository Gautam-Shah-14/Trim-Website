// @vitest-environment node
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

/** Env var names that must only ever be read by server code. */
const SERVER_ONLY = ["BFF_SHARED_SECRET", "SESSION_SECRET"];
const ALLOWED = [/src[\\/]lib[\\/]env\.ts$/, /src[\\/]lib[\\/]upstream-headers\.ts$/, /src[\\/]lib[\\/]server[\\/]/, /src[\\/]instrumentation\.ts$/];

describe("server-only secrets stay out of client code", () => {
  const srcFiles = walk(path.join(root, "src")).filter((f) => /\.(ts|tsx)$/.test(f));

  it("only server modules reference the server-only env vars", () => {
    const offenders = srcFiles.filter((f) => !ALLOWED.some((re) => re.test(f)) && SERVER_ONLY.some((n) => readFileSync(f, "utf8").includes(n)));
    expect(offenders).toEqual([]);
  });
  it("no 'use client' module imports the server env or server-only helpers", () => {
    const clients = srcFiles.filter((f) => /^\s*["']use client["']/.test(readFileSync(f, "utf8")));
    expect(clients.length).toBeGreaterThan(0);
    const bad = clients.filter((f) => /lib\/server\/|lib\/env["']|upstream-headers/.test(readFileSync(f, "utf8")));
    expect(bad).toEqual([]);
  });
  it("no server secret is exposed through a NEXT_PUBLIC_ variable", () => {
    const text = srcFiles.map((f) => readFileSync(f, "utf8")).join("\n") + readFileSync(path.join(root, ".env.example"), "utf8");
    expect(text).not.toMatch(/NEXT_PUBLIC_[A-Z_]*(SECRET|BFF_KEY|TOKEN)/);
  });
  it(".env.example documents the BFF secret with a placeholder only", () => {
    const ex = readFileSync(path.join(root, ".env.example"), "utf8");
    expect(ex).toMatch(/^BFF_SHARED_SECRET=replace-with/m);
  });

  const staticDir = path.join(root, ".next", "static");
  it.skipIf(!existsSync(staticDir))("built client bundles (.next/static) contain neither the secret names nor any env secret value", () => {
    const files = walk(staticDir).filter((f) => /\.(js|css|map|html|json)$/.test(f));
    expect(files.length).toBeGreaterThan(0);
    const values = SERVER_ONLY.map((n) => process.env[n]).filter((v): v is string => Boolean(v && v.length >= 16));
    for (const f of files) {
      const text = readFileSync(f, "utf8");
      for (const name of [...SERVER_ONLY, "X-Trim-BFF-Key"]) expect(text, `${name} in ${f}`).not.toContain(name);
      for (const v of values) expect(text, `secret value in ${f}`).not.toContain(v);
    }
  });
});
