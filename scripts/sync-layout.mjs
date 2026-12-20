// Writes the shared site header and footer into every page that has layout markers.
//
// The site has no build step, so each page carries its own copy of the header
// and footer. Edit them here, then run:
//   node scripts/sync-layout.mjs          (rewrite pages)
//   node scripts/sync-layout.mjs --check  (exit 1 if any page is out of date; used by npm run check)
//
// A page opts in with these markers and a section name on <body>:
//   <body class="dark-mode" data-section="auto">
//   <!-- layout:header --><!-- /layout:header -->
//   <!-- layout:footer --><!-- /layout:footer -->
// The nav link whose data-nav matches data-section gets aria-current="page".
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const checkOnly = process.argv.includes("--check");

const icon = (name) => '<svg class="icon" aria-hidden="true"><use href="/assets/icons.svg#i-' + name + '"></use></svg>';

const NAV = [
    ["auto", "/auto/", "Automotive"],
    ["software", "/software/", "Software"],
    ["projects", "/projects/", "Projects"],
    ["game", "/game/", "Games"],
    ["about", "/about/", "About"],
    ["contact", "/contact/", "Contact"],
];

function header(section) {
    const links = NAV.map(([key, href, label]) =>
        '                <a href="' + href + '" data-nav="' + key + '"' + (key === section ? ' aria-current="page"' : "") + ">" + label + "</a>",
    ).join("\n");
    return [
        "",
        '    <a class="skipLink" href="#main">Skip to content</a>',
        '    <header class="siteHeader">',
        '        <div class="container headerInner">',
        '            <a class="brand" href="/"' + (section === "home" ? ' aria-current="page"' : "") + '>',
        '                <img src="/assets/novixel-logo-128.webp" width="38" height="38" alt="">',
        '                <span>Novixel <span class="brandSub">Labs</span></span>',
        "            </a>",
        '            <nav class="siteNav" aria-label="Main">',
        links,
        "            </nav>",
        '            <div class="headerActions">',
        '                <a class="btn primary small" href="/contact/?intent=tech-support">Get a Quote</a>',
        '                <button class="iconBtn" type="button" data-theme-toggle aria-label="Use light color mode" aria-pressed="false">' + icon("sun") + "</button>",
        "            </div>",
        "        </div>",
        "    </header>",
        "    ",
    ].join("\n");
}

function footer() {
    return [
        "",
        '    <footer class="siteFooter">',
        '        <div class="container footerGrid">',
        '            <div class="footerBrand">',
        '                <a class="brand" href="/">',
        '                    <img src="/assets/novixel-logo-128.webp" width="38" height="38" alt="" loading="lazy">',
        '                    <span>Novixel <span class="brandSub">Labs</span></span>',
        "                </a>",
        "                <p>Remote starters, vehicle accessories and custom software. Founder-run in Dawson Creek, BC, serving the Peace Region.</p>",
        '                <div class="footerContact">',
        '                    <a href="tel:+12502194276">' + icon("phone") + "(250) 219-4276</a>",
        '                    <a href="mailto:Novixel@novixel.ca">' + icon("mail") + "Novixel@novixel.ca</a>",
        "                </div>",
        "            </div>",
        '            <nav aria-labelledby="footer-auto">',
        '                <h2 id="footer-auto">Automotive</h2>',
        '                <a href="/auto/">Remote starters</a>',
        '                <a href="/auto/#accessories">Vehicle accessories</a>',
        '                <a href="/auto/#deposit">Booking &amp; deposit</a>',
        '                <a href="/auto/#faq">Remote start FAQ</a>',
        "            </nav>",
        '            <nav aria-labelledby="footer-software">',
        '                <h2 id="footer-software">Software</h2>',
        '                <a href="/software/">Custom software</a>',
        '                <a href="/projects/">Projects</a>',
        '                <a href="https://gotorig.ca/">GoToRig</a>',
        '                <a href="/game/">Free browser games</a>',
        "            </nav>",
        '            <nav aria-labelledby="footer-company">',
        '                <h2 id="footer-company">Company</h2>',
        '                <a href="/about/">About</a>',
        '                <a href="/contact/">Contact</a>',
        '                <a href="/privacy.html">Privacy</a>',
        "            </nav>",
        "        </div>",
        '        <div class="container footerBase">',
        "            <p>&copy; 2026 Novixel Labs &middot; Dawson Creek, BC</p>",
        '            <p><a href="/contact/?intent=tech-support">Get a Remote Start Quote</a></p>',
        "        </div>",
        "    </footer>",
        "    ",
    ].join("\n");
}

const skipped = new Set([".git", ".github", "Docs", "node_modules", "scripts"]);
function htmlFiles(directory) {
    const found = [];
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        if (entry.isDirectory()) {
            if (!skipped.has(entry.name)) found.push(...htmlFiles(path.join(directory, entry.name)));
        } else if (entry.name.endsWith(".html")) {
            found.push(path.join(directory, entry.name));
        }
    }
    return found;
}

function replaceBlock(html, name, content) {
    const pattern = new RegExp("(<!-- layout:" + name + " -->)[\\s\\S]*?(<!-- /layout:" + name + " -->)");
    return html.replace(pattern, (match, open, close) => open + content + close);
}

const stale = [];
let synced = 0;
for (const file of htmlFiles(root)) {
    const html = fs.readFileSync(file, "utf8");
    if (!html.includes("<!-- layout:header -->")) continue;
    const section = (html.match(/<body[^>]*\sdata-section="([^"]+)"/) || [])[1];
    const relative = path.relative(root, file).split(path.sep).join("/");
    if (!section) {
        console.error(relative + ": has layout markers but no data-section on <body>");
        process.exitCode = 1;
        continue;
    }
    const next = replaceBlock(replaceBlock(html, "header", header(section)), "footer", footer());
    synced += 1;
    if (next !== html) {
        if (checkOnly) stale.push(relative);
        else fs.writeFileSync(file, next);
    }
}

if (checkOnly && stale.length) {
    console.error("Shared layout is out of date in: " + stale.join(", ") + ". Run node scripts/sync-layout.mjs");
    process.exitCode = 1;
} else if (!process.exitCode) {
    console.log((checkOnly ? "Layout in sync on " : "Synced layout on ") + synced + " pages.");
}
