// Builds assets/icons.svg, the site's SVG icon sprite, from Lucide icon files.
//
// The site has no npm dependencies, so the Lucide icons are not installed here.
// To rebuild after adding a name to ICONS:
//   npm pack lucide-static        (in any scratch folder, then extract the .tgz)
//   node scripts/build-icons.mjs <path-to-extracted>/package
//
// Pages reference an icon as <svg class="icon" aria-hidden="true"><use href="/assets/icons.svg#i-NAME"></use></svg>.
// Stroke styling comes from the .icon rule in style.css.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ICONS = [
    "arrow-left-right", "arrow-right", "arrow-up", "bot", "brain", "cable", "calendar", "camera", "car",
    "chart-line", "circle-check", "circle-help", "clipboard-check", "code", "cog", "cpu", "database",
    "brick-wall", "download", "external-link", "file-text", "fingerprint", "fuel", "gamepad-2", "git-branch", "globe",
    "hand", "house", "inbox", "key-round", "layout-dashboard", "lightbulb", "lock", "mail", "map", "map-pin",
    "menu", "message-square", "mic", "monitor", "moon", "pause", "phone", "play", "plug", "radio-tower",
    "receipt", "rocket", "rotate-ccw", "route", "satellite-dish", "search", "shield", "shield-check",
    "smartphone", "snowflake", "sparkles", "sun", "tags", "timer", "trophy", "truck", "user-check",
    "video", "volume-2", "volume-x", "warehouse", "wifi", "workflow", "wrench", "zap",
];

const packageDir = process.argv[2];
if (!packageDir) {
    console.error("Usage: node scripts/build-icons.mjs <lucide-static package folder>");
    process.exit(1);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const license = fs.readFileSync(path.join(packageDir, "LICENSE"), "utf8").replace(/-{2,}/g, "-");
const symbols = ICONS.map((name) => {
    const source = fs.readFileSync(path.join(packageDir, "icons", name + ".svg"), "utf8");
    const body = source
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/^[\s\S]*?<svg[^>]*>/, "")
        .replace(/<\/svg>[\s\S]*$/, "")
        .replace(/\s*\/>/g, "/>")
        .replace(/\s+/g, " ")
        .trim();
    return '<symbol id="i-' + name + '" viewBox="0 0 24 24">' + body + "</symbol>";
});

const sprite =
    '<svg xmlns="http://www.w3.org/2000/svg">\n<!--\nIcons from Lucide (https://lucide.dev).\n' +
    license.trim() + "\n-->\n" + symbols.join("\n") + "\n</svg>\n";

fs.mkdirSync(path.join(root, "assets"), { recursive: true });
fs.writeFileSync(path.join(root, "assets", "icons.svg"), sprite);
console.log("Wrote assets/icons.svg with " + ICONS.length + " icons (" + sprite.length + " bytes).");
