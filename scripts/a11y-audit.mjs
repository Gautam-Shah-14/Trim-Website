// Real-browser accessibility audit (axe-core + Playwright Chromium), light and dark, at 360px and 1280px.
// Usage: start the app (npm run build && npm start -- -p 3100, mock mode), then:
//   node scripts/a11y-audit.mjs http://localhost:3102 [screenshotDir]
import pw from "playwright-core";
const { chromium } = pw;
import AxeBuilder from "@axe-core/playwright";
import path from "node:path";

const base = process.argv[2] ?? "http://localhost:3100";
const shots = process.argv[3];
const pages = ["/", "/for-salons", "/pricing", "/register", "/login", "/contact", "/download", "/legal/refund-cancellation", "/legal/reviews"];
const authed = [
  { path: "/portal", email: "owner@trim.test" },
  { path: "/admin", email: "admin@trim.test" },
];

const browser = await chromium.launch();
let total = 0;
const report = [];

async function audit(page, label) {
  const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  for (const v of res.violations) {
    total += v.nodes.length;
    report.push(`${label}: [${v.impact}] ${v.id} (${v.nodes.length}) ${v.help}\n    ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
  }
}

for (const theme of ["light", "dark"]) {
  for (const width of [360, 1280]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    for (const p of pages) {
      await page.goto(base + p, { waitUntil: "networkidle" });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
      if (overflow) report.push(`${theme}/${width}${p}: horizontal overflow`);
      await audit(page, `${theme}/${width}${p}`);
      if (shots) await page.screenshot({ path: path.join(shots, `${theme}-${width}-${p.replace(/\W+/g, "_") || "home"}.png`), fullPage: true });
    }
    for (const a of authed) {
      await page.goto(base + "/login", { waitUntil: "networkidle" });
      await page.fill("#identifier", a.email);
      await page.fill("#password", "Trim1234");
      await Promise.all([page.waitForURL("**" + a.path, { timeout: 15000 }), page.click('button[type="submit"]')]);
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(800);
      await audit(page, `${theme}/${width}${a.path}`);
      if (shots) await page.screenshot({ path: path.join(shots, `${theme}-${width}-${a.path.slice(1)}.png`), fullPage: true });
      await ctx.clearCookies();
    }
    await ctx.close();
  }
}
await browser.close();
console.log(report.length ? report.join("\n") : "No axe violations or overflow found.");
console.log(`Total violating nodes: ${total}`);
process.exit(total ? 1 : 0);
