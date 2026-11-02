// Copies the shared Trim brand kit (../brand-kit) into this repo. Run: npm run brand:sync
import { cpSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const kit = path.resolve(root, "../brand-kit");
if (!existsSync(kit)) {
  console.error("brand-kit not found at", kit);
  process.exit(1);
}
const copy = (from, to) => cpSync(path.join(kit, from), path.join(root, to));
copy("tokens.css", "src/app/tokens.css");
copy("design-tokens.json", "docs/design-tokens.json");
for (const f of ["wordmark-light.png", "wordmark-dark.png", "pin-master.png", "lockup-light.png", "lockup-dark.png"]) copy(`logo/${f}`, `public/brand/${f}`);
for (const f of ["favicon.ico", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "og-image-1200x630.png"]) copy(`web/${f}`, `public/brand/${f}`);
copy("web/favicon.ico", "src/app/favicon.ico");
copy("web/apple-touch-icon.png", "src/app/apple-icon.png");
copy("web/icon-192.png", "src/app/icon.png");
copy("web/og-image-1200x630.png", "src/app/opengraph-image.png");
copy("web/og-image-1200x630.png", "src/app/twitter-image.png");
console.log("brand kit synced");
