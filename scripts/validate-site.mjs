import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];

const activePages = new Set([
    "index.html",
    "auto/index.html",
    "software/index.html",
    "projects/index.html",
    "about/index.html",
    "contact/index.html",
    "game/index.html",
    "game/block-breaker/index.html",
    "computer-solutions.html",
    "atomic/index.html",
    "locallarry/index.html",
    "products/ai-starter-kit.html",
    "products/youtube-curator.html",
    "turbo/index.html",
    "privacy.html",
]);

const compatibilityPages = new Set([
    "about.html",
    "aicom.html",
    "bots.html",
    "calculator.html",
    "checkout-success/index.html",
    "coffee.html",
    "game.html",
    "locallarry.html",
    "novatrade.html",
    "Novixel.html",
    "products.html",
    // Splash for the old Rig Finder. Hidden while the Novixel/rigs Pages project site serves /rigs/.
    "rigs/index.html",
    "products/ai-assistant-course.html",
    "products/ai-fundamentals.html",
    "products/course-bundle.html",
    "products/forge-template.html",
    "products/galactic-empire-01/index.html",
    "products/galactic-empire-02/index.html",
    "products/galactic-empire-03/index.html",
    "products/galactic-empire-04/index.html",
    "products/galactic-empire-05/index.html",
    "products/galactic-empire-book/index.html",
    "products/galactic-empire-bundle/index.html",
    "products/landing-page-bundle.html",
    "products/pulse-template.html",
    "products/starter-template.html",
    "setup-demo-key.html",
    "starter-kit/index.html",
    "tradingbots.html",
    "turbo.html",
]);

const specialHtmlFiles = new Set(["9nq6lcsfatmhwo88nljxyzex811oci.html"]);
const prohibitedPaths = [
    "archive",
    "products/PRODUCT_TEMPLATE.html",
    "products/products-data.js",
];
const allowedDynamicPaths = new Set(["/api/send-email"]);
// Served by separate GitHub Pages project repositories under this custom domain, not by this repo.
const projectSitePaths = new Set(["/rigs/"]);
const requiredIntents = [
    "free-workflow-call",
    "workflow-audit",
    "ai-system",
    "custom-software",
    "api-integration",
    "tech-support",
    "product-question",
    "other",
];
const stableGuidanceHashes = new Map([
    ["Docs/agent/Identity.md", "DF6E3674E9225D2F914F29858BDF2123F310CA989A5D04664FC26203CD43418B"],
    ["Docs/agent/Core.md", "69A304D429674023171B4578AF4B81E626F68CC663538BA6EFF1AD16EC972180"],
    ["Docs/agent/ALIGN_PROJECT_PROMPT.md", "8EF412D18BB2E19B690819FF8079B54967405E2D905BA52E487D81F93BAF516F"],
]);
const skippedDirectories = new Set([
    ".git",
    ".github",
    ".codex-work",
    ".docs-validation-stage",
    "Docs",
    "node_modules",
    "scripts",
    "tempwork",
]);
const publicExtensions = new Set([".css", ".html", ".js", ".txt", ".xml"]);

function fail(message) {
    failures.push(message);
}

function toPosix(value) {
    return value.split(path.sep).join("/");
}

function relativeToRoot(absolutePath) {
    return toPosix(path.relative(root, absolutePath));
}

function walkFiles(directory, skip = new Set()) {
    const files = [];
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        if (entry.isDirectory() && skip.has(entry.name)) {
            continue;
        }
        const absolutePath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            files.push(...walkFiles(absolutePath, skip));
        } else if (entry.isFile()) {
            files.push(absolutePath);
        }
    }
    return files;
}

function read(relativePath) {
    return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function existsExactly(relativePath) {
    const segments = relativePath.replaceAll("\\", "/").split("/").filter(Boolean);
    let current = root;
    for (const segment of segments) {
        if (!fs.existsSync(current) || !fs.statSync(current).isDirectory()) {
            return null;
        }
        const exactEntry = fs.readdirSync(current).find((entry) => entry === segment);
        if (!exactEntry) {
            return null;
        }
        current = path.join(current, exactEntry);
    }
    return current;
}

function getAttribute(tag, attributeName) {
    const escapedName = attributeName.replace(/[.*+?^$()|[\]{}]/g, "\\$&");
    const expression = new RegExp(
        "\\s" + escapedName + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))",
        "i",
    );
    const match = tag.match(expression);
    return match ? (match[1] ?? match[2] ?? match[3] ?? "") : null;
}

function getTags(html, tagName) {
    return html.match(new RegExp("<" + tagName + "\\b[^>]*>", "gi")) ?? [];
}

function hasToken(value, token) {
    return (value ?? "").toLowerCase().split(/[\s,]+/).filter(Boolean).includes(token.toLowerCase());
}

function canonicalFor(relativePath) {
    if (relativePath === "index.html") {
        return "https://novixel.ca/";
    }
    if (relativePath.endsWith("/index.html")) {
        return "https://novixel.ca/" + relativePath.slice(0, -"index.html".length);
    }
    return "https://novixel.ca/" + relativePath;
}

function decodeHtmlUrl(value) {
    return value.replaceAll("&amp;", "&").replaceAll("&#38;", "&").trim();
}

function isSkippedUrl(value) {
    const lower = value.toLowerCase();
    return (
        !value ||
        lower.startsWith("mailto:") ||
        lower.startsWith("tel:") ||
        lower.startsWith("sms:") ||
        lower.startsWith("data:") ||
        lower.startsWith("blob:") ||
        value.includes("{{") ||
        value.includes("<%")
    );
}

function resolveReference(sourceRelativePath, originalValue) {
    let value = decodeHtmlUrl(originalValue);
    if (isSkippedUrl(value)) {
        return null;
    }
    if (value.toLowerCase().startsWith("javascript:")) {
        fail(sourceRelativePath + ": javascript: URL is not allowed: " + originalValue);
        return null;
    }
    if (value.startsWith("//")) {
        return null;
    }

    if (/^https?:\/\//i.test(value)) {
        let parsed;
        try {
            parsed = new URL(value);
        } catch {
            fail(sourceRelativePath + ": invalid URL: " + originalValue);
            return null;
        }
        if (!["novixel.ca", "www.novixel.ca"].includes(parsed.hostname.toLowerCase())) {
            return null;
        }
        value = parsed.pathname + parsed.search + parsed.hash;
    } else if (/^[a-z][a-z0-9+.-]*:/i.test(value)) {
        return null;
    }

    const hashIndex = value.indexOf("#");
    let fragment = "";
    if (hashIndex >= 0) {
        fragment = value.slice(hashIndex + 1);
        value = value.slice(0, hashIndex);
    }
    const queryIndex = value.indexOf("?");
    if (queryIndex >= 0) {
        value = value.slice(0, queryIndex);
    }

    let decodedPath;
    try {
        decodedPath = decodeURIComponent(value);
        fragment = decodeURIComponent(fragment);
    } catch {
        fail(sourceRelativePath + ": malformed URL encoding: " + originalValue);
        return null;
    }
    if (decodedPath.startsWith("/") && (allowedDynamicPaths.has(decodedPath) || projectSitePaths.has(decodedPath))) {
        return null;
    }

    let normalized;
    if (!decodedPath) {
        normalized = sourceRelativePath;
    } else if (decodedPath.startsWith("/")) {
        normalized = path.posix.normalize(decodedPath.slice(1));
    } else {
        normalized = path.posix.normalize(
            path.posix.join(path.posix.dirname(sourceRelativePath), decodedPath),
        );
    }
    if (!normalized || normalized === ".") {
        normalized = "index.html";
    }
    if (normalized === ".." || normalized.startsWith("../")) {
        fail(sourceRelativePath + ": local URL escapes the site root: " + originalValue);
        return null;
    }

    const candidates = [];
    if (decodedPath === "/") {
        candidates.push("index.html");
    } else if (decodedPath.endsWith("/") || normalized.endsWith("/")) {
        candidates.push(normalized.replace(/\/+$/, "") + "/index.html");
    } else {
        candidates.push(normalized);
        if (!path.posix.extname(normalized)) {
            candidates.push(normalized + ".html");
            candidates.push(normalized + "/index.html");
        }
    }

    let exactPath = null;
    let matchedRelativePath = null;
    for (const candidate of candidates) {
        const candidatePath = existsExactly(candidate);
        if (candidatePath && fs.statSync(candidatePath).isFile()) {
            exactPath = candidatePath;
            matchedRelativePath = relativeToRoot(candidatePath);
            break;
        }
    }
    if (!exactPath) {
        fail(sourceRelativePath + ": missing or case-mismatched local target: " + originalValue);
        return null;
    }
    return { fragment, relativePath: matchedRelativePath };
}

const publicFiles = walkFiles(root, skippedDirectories)
    .filter((absolutePath) => publicExtensions.has(path.extname(absolutePath).toLowerCase()))
    .sort((left, right) => left.localeCompare(right));
const htmlFiles = publicFiles.filter(
    (absolutePath) => path.extname(absolutePath).toLowerCase() === ".html",
);
const pageInfo = new Map();

for (const absolutePath of htmlFiles) {
    const relativePath = relativeToRoot(absolutePath);
    const html = fs.readFileSync(absolutePath, "utf8");
    const idCounts = new Map();
    for (const tag of html.match(/<[a-z][^>]*>/gi) ?? []) {
        const id = getAttribute(tag, "id");
        if (id) {
            idCounts.set(id, (idCounts.get(id) ?? 0) + 1);
        }
    }
    for (const [id, count] of idCounts) {
        if (count > 1) {
            fail(relativePath + ': duplicate id="' + id + '" (' + count + " occurrences)");
        }
    }

    const robotsTags = getTags(html, "meta").filter(
        (tag) => (getAttribute(tag, "name") ?? "").toLowerCase() === "robots",
    );
    const noindex = robotsTags.some((tag) => hasToken(getAttribute(tag, "content"), "noindex"));
    const canonicalValues = getTags(html, "link")
        .filter((tag) => hasToken(getAttribute(tag, "rel"), "canonical"))
        .map((tag) => getAttribute(tag, "href"))
        .filter((value) => value !== null);

    pageInfo.set(relativePath, {
        canonicalValues,
        html,
        ids: new Set(idCounts.keys()),
        noindex,
    });
}

for (const activePage of activePages) {
    const info = pageInfo.get(activePage);
    if (!info) {
        fail("Missing active public page: " + activePage);
        continue;
    }
    if (info.noindex) {
        fail(activePage + ": active page must not be noindex");
    }
    if (info.canonicalValues.length !== 1) {
        fail(activePage + ": expected exactly one canonical link");
    } else if (info.canonicalValues[0] !== canonicalFor(activePage)) {
        fail(
            activePage + ": canonical must be " + canonicalFor(activePage) +
            ", found " + info.canonicalValues[0],
        );
    }
}

for (const compatibilityPage of compatibilityPages) {
    const info = pageInfo.get(compatibilityPage);
    if (!info) {
        fail("Missing retired compatibility page: " + compatibilityPage);
    } else if (!info.noindex) {
        fail(compatibilityPage + ": retired compatibility page must be noindex");
    }
}

for (const [relativePath, info] of pageInfo) {
    if (!activePages.has(relativePath) && !specialHtmlFiles.has(relativePath) && !info.noindex) {
        fail(relativePath + ": unrecognized page must be noindex or explicitly declared active");
    }
}

for (const prohibitedPath of prohibitedPaths) {
    if (existsExactly(prohibitedPath)) {
        fail("Retired public artifact must not exist: " + prohibitedPath);
    }
}

for (const absolutePath of htmlFiles) {
    const relativePath = relativeToRoot(absolutePath);
    const html = fs.readFileSync(absolutePath, "utf8");
    for (const tag of html.match(/<[a-z][^>]*>/gi) ?? []) {
        const tagNameMatch = tag.match(/^<([a-z][\w:-]*)/i);
        const tagName = tagNameMatch ? tagNameMatch[1].toLowerCase() : "";
        for (const attributeName of ["href", "src", "poster", "action"]) {
            const value = getAttribute(tag, attributeName);
            if (value === null) {
                continue;
            }
            const resolved = resolveReference(relativePath, value);
            if (
                resolved &&
                resolved.fragment &&
                resolved.fragment.toLowerCase() !== "top" &&
                resolved.relativePath.endsWith(".html")
            ) {
                const targetInfo = pageInfo.get(resolved.relativePath);
                if (targetInfo && !targetInfo.ids.has(resolved.fragment)) {
                    fail(
                        relativePath + ": missing fragment #" + resolved.fragment +
                        " in " + resolved.relativePath,
                    );
                }
            }
        }

        const srcset = getAttribute(tag, "srcset");
        if (srcset) {
            for (const candidate of srcset.split(",")) {
                const value = candidate.trim().split(/\s+/)[0];
                if (value) {
                    resolveReference(relativePath, value);
                }
            }
        }

        if (tagName === "meta") {
            const httpEquiv = (getAttribute(tag, "http-equiv") ?? "").toLowerCase();
            if (httpEquiv === "refresh") {
                const content = getAttribute(tag, "content") ?? "";
                const match = content.match(/url\s*=\s*(.+)$/i);
                if (!match) {
                    fail(relativePath + ": meta refresh is missing a URL");
                } else {
                    resolveReference(relativePath, match[1].trim().replace(/^['"]|['"]$/g, ""));
                }
            }
        }
    }

    for (const anchor of getTags(html, "a")) {
        const href = decodeHtmlUrl(getAttribute(anchor, "href") ?? "");
        const target = (getAttribute(anchor, "target") ?? "").toLowerCase();
        const rel = getAttribute(anchor, "rel") ?? "";
        if (target === "_blank" && !hasToken(rel, "noopener")) {
            fail(relativePath + ": target=_blank link is missing rel=noopener: " + href);
        }
        if (/^http:\/\//i.test(href)) {
            fail(relativePath + ": external HTTP link must use HTTPS: " + href);
        }
    }

    for (const match of html.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi)) {
        resolveReference(relativePath, match[2]);
    }
}

for (const absolutePath of publicFiles) {
    if (path.extname(absolutePath).toLowerCase() !== ".css") {
        continue;
    }
    const relativePath = relativeToRoot(absolutePath);
    const css = fs.readFileSync(absolutePath, "utf8");
    for (const match of css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi)) {
        resolveReference(relativePath, match[2]);
    }
}

const prohibitedContent = [
    { label: "Stripe Payment Link", pattern: /buy\.stripe\.com/i },
    {
        label: "Google Tag Manager or Analytics",
        pattern: /googletagmanager\.com|google-analytics\.com|\bgtag\s*\(/i,
    },
    {
        label: "legacy NovaLite destination",
        pattern: /https:\/\/(?:www\.)?novalite\.app(?=[/"'#?\s<]|$)/i,
    },
    { label: "legacy Hotmail contact identity", pattern: /novixel@hotmail\.com/i },
    {
        label: "public legacy download Worker",
        pattern: /novixel-downloads(?:\.[a-z0-9-]+)*\.workers\.dev/i,
    },
    {
        label: "public or signed R2 URL",
        pattern: /\.r2\.dev|r2\.cloudflarestorage\.com|X-Amz-(?:Algorithm|Credential|Signature)/i,
    },
];

for (const absolutePath of publicFiles) {
    const relativePath = relativeToRoot(absolutePath);
    const content = fs.readFileSync(absolutePath, "utf8");
    for (const rule of prohibitedContent) {
        if (rule.pattern.test(content)) {
            fail(relativePath + ": contains prohibited " + rule.label);
        }
    }
}

const sitemapPath = existsExactly("sitemap.xml");
if (!sitemapPath) {
    fail("Missing sitemap.xml");
} else {
    const sitemap = fs.readFileSync(sitemapPath, "utf8");
    const actualLocations = Array.from(
        sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi),
        (match) => match[1],
    );
    const expectedLocations = Array.from(activePages, canonicalFor).sort();
    const sortedActualLocations = [...new Set(actualLocations)].sort();
    if (actualLocations.length !== sortedActualLocations.length) {
        fail("sitemap.xml contains duplicate locations");
    }
    if (JSON.stringify(sortedActualLocations) !== JSON.stringify(expectedLocations)) {
        fail(
            "sitemap.xml locations must exactly match active pages. Expected " +
            expectedLocations.join(", ") + "; found " + sortedActualLocations.join(", "),
        );
    }
}

const robotsPath = existsExactly("robots.txt");
if (!robotsPath) {
    fail("Missing robots.txt");
} else {
    const robots = fs.readFileSync(robotsPath, "utf8");
    if (!/^User-agent:\s*\*/im.test(robots)) {
        fail("robots.txt must declare User-agent: *");
    }
    if (!/^Sitemap:\s*https:\/\/novixel\.ca\/sitemap\.xml\s*$/im.test(robots)) {
        fail("robots.txt must advertise https://novixel.ca/sitemap.xml");
    }
}

// The quote form lives on /contact/ since the 2026-12 move from homepage tabs to real pages.
const indexSource = pageInfo.get("index.html")?.html ?? "";
const contactSource = pageInfo.get("contact/index.html")?.html ?? "";
const scriptSource = existsExactly("script.js") ? read("script.js") : "";
for (const intent of requiredIntents) {
    if (!contactSource.includes('value="' + intent + '"')) {
        fail("contact/index.html: missing inquiry intent option " + intent);
    }
    if (!scriptSource.includes('"' + intent + '"') && !scriptSource.includes("'" + intent + "'")) {
        fail("script.js: missing allowlisted inquiry intent " + intent);
    }
}
for (const page of ["index.html", "auto/index.html"]) {
    if (!(pageInfo.get(page)?.html ?? "").includes("Get a Remote Start Quote")) {
        fail(page + ': missing primary "Get a Remote Start Quote" CTA');
    }
}
if (!contactSource.includes('data-action="contact-intake"')) {
    fail('contact/index.html: Turnstile widget must declare data-action="contact-intake"');
}
if (!(contactSource + "\n" + scriptSource).includes("/api/send-email")) {
    fail("contact implementation must use same-origin /api/send-email");
}
if (!/\bformProps\.consent\s*=\s*formData\.has\(\s*['"]consent['"]\s*\)\s*;/.test(scriptSource)) {
    fail("script.js: inquiry consent must be serialized as a boolean");
}

// Search and sharing basics for every indexable page.
const seenTitles = new Map();
const seenDescriptions = new Map();
for (const activePage of activePages) {
    const html = pageInfo.get(activePage)?.html;
    if (!html) {
        continue;
    }
    const titles = html.match(/<title>([\s\S]*?)<\/title>/gi) ?? [];
    const title = titles.length === 1 ? titles[0].replace(/<\/?title>/gi, "").trim() : "";
    if (!title) {
        fail(activePage + ": expected exactly one non-empty <title>");
    } else if (seenTitles.has(title)) {
        fail(activePage + ": <title> duplicates " + seenTitles.get(title));
    } else {
        seenTitles.set(title, activePage);
    }
    const descriptionTag = getTags(html, "meta").find(
        (tag) => (getAttribute(tag, "name") ?? "").toLowerCase() === "description",
    );
    const description = descriptionTag ? (getAttribute(descriptionTag, "content") ?? "").trim() : "";
    if (!description) {
        fail(activePage + ": missing meta description");
    } else if (seenDescriptions.has(description)) {
        fail(activePage + ": meta description duplicates " + seenDescriptions.get(description));
    } else {
        seenDescriptions.set(description, activePage);
    }
    const h1Count = (html.match(/<h1\b/gi) ?? []).length;
    if (h1Count !== 1) {
        fail(activePage + ": expected exactly one <h1>, found " + h1Count);
    }
    if (!getTags(html, "meta").some((tag) => getAttribute(tag, "property") === "og:image")) {
        fail(activePage + ": missing og:image");
    }
}

// Images need alt text (empty is fine for decoration) and intrinsic dimensions to avoid layout shift.
for (const [relativePath, info] of pageInfo) {
    for (const tag of getTags(info.html, "img")) {
        if (getAttribute(tag, "alt") === null) {
            fail(relativePath + ": <img> is missing an alt attribute: " + tag);
        }
        if (activePages.has(relativePath) && (getAttribute(tag, "width") === null || getAttribute(tag, "height") === null)) {
            fail(relativePath + ": <img> needs width and height: " + tag);
        }
    }
}

// Every icon a page uses must exist in the sprite (rebuild it with scripts/build-icons.mjs).
// Scripts build some icon names at runtime, so only HTML is checked here.
const spritePath = existsExactly("assets/icons.svg");
if (spritePath) {
    // One malformed comment makes browsers drop the whole sprite, so every icon vanishes.
    for (const match of fs.readFileSync(spritePath, "utf8").matchAll(/<!--([\s\S]*?)-->/g)) {
        if (match[1].includes("--")) {
            fail("assets/icons.svg: XML comments must not contain --");
        }
    }
}
const spriteIds = new Set(
    spritePath ? Array.from(fs.readFileSync(spritePath, "utf8").matchAll(/<symbol id="([^"]+)"/g), (match) => match[1]) : [],
);
for (const [relativePath, info] of pageInfo) {
    for (const match of info.html.matchAll(/\/assets\/icons\.svg#([a-z0-9-]+)/g)) {
        if (!spriteIds.has(match[1])) {
            fail(relativePath + ": icon #" + match[1] + " is not in assets/icons.svg");
        }
    }
}

const privacySource = pageInfo.get("privacy.html")?.html ?? "";
if (!/12\s+months?/i.test(privacySource)) {
    fail("privacy.html: missing 12-month inquiry-retention statement");
}
if (!privacySource.includes("Novixel@novixel.ca")) {
    fail("privacy.html: missing canonical public email");
}

for (const [relativePath, expectedHash] of stableGuidanceHashes) {
    const absolutePath = existsExactly(relativePath);
    if (!absolutePath) {
        fail("Missing approved guidance file: " + relativePath);
        continue;
    }
    const actualHash = crypto
        .createHash("sha256")
        .update(fs.readFileSync(absolutePath))
        .digest("hex")
        .toUpperCase();
    if (actualHash !== expectedHash) {
        fail(relativePath + ": approved template hash changed; expected " + expectedHash);
    }
}

const tick = String.fromCharCode(96);
const expectedAgents =
    "# Project Agent Instructions\n\n" +
    "Before starting any project task, read and follow " +
    tick + "Docs/agent/README.md" + tick + ".\n";
if (!existsExactly("AGENTS.md")) {
    fail("Missing root AGENTS.md");
} else if (read("AGENTS.md") !== expectedAgents) {
    fail("AGENTS.md must remain the minimal approved read-first pointer");
}

if (!existsExactly("Docs/agent/project.md")) {
    fail("Missing aligned Docs/agent/project.md");
}
if (!existsExactly("Docs/agent/README.md")) {
    fail("Missing aligned Docs/agent/README.md");
} else {
    const guide = read("Docs/agent/README.md");
    const markers = [
        "Mode: " + tick + "ALIGNED" + tick,
        "Target project: " + tick + "Novixel Labs Website" + tick,
        "Completed 2026-08-06",
        "1. " + tick + "Docs/agent/README.md" + tick,
        "2. " + tick + "Docs/agent/project.md" + tick,
        "3. " + tick + "Docs/agent/Identity.md" + tick,
        "4. " + tick + "Docs/agent/Core.md" + tick,
    ];
    for (const marker of markers) {
        if (!guide.includes(marker)) {
            fail("Docs/agent/README.md: missing alignment marker " + marker);
        }
    }
}

if (!existsExactly("CNAME") || read("CNAME").trim() !== "novixel.ca") {
    fail("CNAME must contain only novixel.ca");
}

const uniqueFailures = [...new Set(failures)].sort();
if (uniqueFailures.length > 0) {
    console.error("Site validation failed with " + uniqueFailures.length + " issue(s):");
    for (const issue of uniqueFailures) {
        console.error("- " + issue);
    }
    process.exitCode = 1;
} else {
    console.log(
        "Site validation passed: " + htmlFiles.length + " HTML files, " +
        publicFiles.length + " public source files, " +
        activePages.size + " indexable routes.",
    );
}
