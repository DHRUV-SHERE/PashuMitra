// Postbuild: static per-route HTML for crawlers that do not run JavaScript.
//
// For every public route in src/seo/routes.js this writes dist/<route>/index.html
// with that route's <title>, meta description, canonical, Open Graph / Twitter
// tags, JSON-LD and a <noscript> semantic fallback (h1, text, links, FAQ).
// React still mounts into #root exactly as before; the <Seo> component removes
// the `data-seo-static` tags on mount so nothing is duplicated.
//
// Also: generic SPA shell (dist/app-shell.html, used by the vercel.json rewrite),
// sitemap.xml, SITE_URL substitution in robots/llms files, hero image preload.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadEnv } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const publicDir = path.join(root, "public");

// Make VITE_SITE_URL from .env / Vercel visible to routes.js (it reads process.env in Node).
const env = loadEnv(process.env.NODE_ENV || "production", root, "VITE_");
if (env.VITE_SITE_URL && !process.env.VITE_SITE_URL) process.env.VITE_SITE_URL = env.VITE_SITE_URL;

const mod = await import(pathToFileURL(path.join(root, "src/seo/routes.js")).href);
const {
  ROUTES,
  SITE_URL,
  DEFAULT_SITE_URL,
  SITE_NAME,
  LOCALE,
  DEFAULT_IMAGE,
  IMAGE_ALT,
  LAST_UPDATED,
  CONTACT_EMAIL,
  absoluteUrl,
  sitemapPaths,
} = mod;

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* ------------------------------ sitemap ------------------------------ */
const buildSitemap = (site) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  sitemapPaths()
    .map((p) => `  <url>\n    <loc>${site}${p}</loc>\n    <lastmod>${LAST_UPDATED}</lastmod>\n  </url>`)
    .join("\n") +
  `\n</urlset>\n`;

if (process.argv.includes("--write-public-sitemap")) {
  fs.writeFileSync(path.join(publicDir, "sitemap.xml"), buildSitemap(DEFAULT_SITE_URL));
  console.log("wrote public/sitemap.xml");
  process.exit(0);
}

if (!fs.existsSync(path.join(dist, "index.html"))) {
  console.error("prerender-meta: dist/index.html not found. Run `vite build` first.");
  process.exit(1);
}

/* ------------------------------ copy checks ------------------------------ */
const problems = [];
for (const [p, r] of Object.entries(ROUTES)) {
  if (r.title.length > 60) problems.push(`${p}: title is ${r.title.length} chars (max 60)`);
  if (r.description.length < 120 || r.description.length > 160)
    problems.push(`${p}: description is ${r.description.length} chars (want 120-160)`);
}
if (problems.length) {
  console.error("prerender-meta: SEO copy problems:\n  " + problems.join("\n  "));
  process.exit(1);
}

/* ------------------------------ html builders ------------------------------ */
const headTags = ({ title, description, path: p, noindex, jsonLd }) => {
  const url = absoluteUrl(p);
  const img = absoluteUrl(DEFAULT_IMAGE);
  const t = [];
  const add = (s) => t.push(`    ${s}`);
  add(`<title data-seo-static>${esc(title)}</title>`);
  if (description) add(`<meta data-seo-static name="description" content="${esc(description)}" />`);
  add(
    `<meta data-seo-static name="robots" content="${
      noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large"
    }" />`,
  );
  if (!noindex) {
    add(`<link data-seo-static rel="canonical" href="${esc(url)}" />`);
    add(`<link data-seo-static rel="alternate" hreflang="en-IN" href="${esc(url)}" />`);
    add(`<link data-seo-static rel="alternate" hreflang="x-default" href="${esc(url)}" />`);
  }
  add(`<meta data-seo-static property="og:type" content="website" />`);
  add(`<meta data-seo-static property="og:site_name" content="${SITE_NAME}" />`);
  add(`<meta data-seo-static property="og:locale" content="${LOCALE}" />`);
  add(`<meta data-seo-static property="og:title" content="${esc(title)}" />`);
  if (description) add(`<meta data-seo-static property="og:description" content="${esc(description)}" />`);
  add(`<meta data-seo-static property="og:url" content="${esc(url)}" />`);
  add(`<meta data-seo-static property="og:image" content="${esc(img)}" />`);
  add(`<meta data-seo-static property="og:image:width" content="1200" />`);
  add(`<meta data-seo-static property="og:image:height" content="630" />`);
  add(`<meta data-seo-static property="og:image:alt" content="${esc(IMAGE_ALT)}" />`);
  add(`<meta data-seo-static name="twitter:card" content="summary_large_image" />`);
  add(`<meta data-seo-static name="twitter:title" content="${esc(title)}" />`);
  if (description) add(`<meta data-seo-static name="twitter:description" content="${esc(description)}" />`);
  add(`<meta data-seo-static name="twitter:image" content="${esc(img)}" />`);
  add(`<meta data-seo-static name="twitter:image:alt" content="${esc(IMAGE_ALT)}" />`);
  if (jsonLd) {
    add(
      `<script data-seo-static type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`,
    );
  }
  return t.join("\n");
};

const li = (items) => items.map((i) => `<li>${esc(i)}</li>`).join("");

const renderSection = (s) => {
  const out = [`<section>`, `<h2>${esc(s.h2)}</h2>`];
  for (const para of s.paragraphs || []) out.push(`<p>${esc(para)}</p>`);
  if (s.facts) out.push(`<dl>${s.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`);
  if (s.list) out.push(`<ul>${li(s.list)}</ul>`);
  if (s.ordered) out.push(`<ol>${li(s.ordered)}</ol>`);
  for (const sub of s.subsections || []) {
    out.push(`<h3>${esc(sub.h3)}</h3>`);
    if (sub.ordered) out.push(`<ol>${li(sub.ordered)}</ol>`);
  }
  if (s.faqs) for (const [q, a] of s.faqs) out.push(`<h3>${esc(q)}</h3><p>${esc(a)}</p>`);
  if (s.links) {
    out.push(`<ul>${s.links.map(([href, label]) => `<li><a href="${esc(href)}">${esc(label)}</a></li>`).join("")}</ul>`);
  }
  out.push(`</section>`);
  return out.join("\n");
};

const noscriptFallback = (content) =>
  [
    `    <noscript data-seo-static>`,
    `      <header><nav aria-label="Main"><a href="/">PashuMitra home</a> | <a href="/about">About PashuMitra</a> | <a href="/contact">Contact PashuMitra</a> | <a href="/signup">Sign up</a> | <a href="/login">Log in</a></nav></header>`,
    `      <main>`,
    `<h1>${esc(content.h1)}</h1>`,
    `<p>${esc(content.lead)}</p>`,
    ...content.sections.map(renderSection),
    `      </main>`,
    `      <footer><p>PashuMitra is a student project at U.V. Patel College of Engineering, Ganpat University, Mehsana, Gujarat, India. Contact: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>. JavaScript is required for the interactive site.</p></footer>`,
    `    </noscript>`,
  ].join("\n");

const baseHtml = fs.readFileSync(path.join(dist, "index.html"), "utf8");

// Strip the default tags from index.html (single-line tags + the default noscript).
const stripDefaults = (html) =>
  html
    .replace(/^[ \t]*<(?:title|meta|link|script)\b[^\n]*data-seo-static[^\n]*\n/gm, "")
    .replace(/[ \t]*<noscript data-seo-static>[\s\S]*?<\/noscript>\n?/g, "");

const applySite = (s) => (SITE_URL === DEFAULT_SITE_URL ? s : s.split(DEFAULT_SITE_URL).join(SITE_URL));

const heroPreload = () => {
  const assets = path.join(dist, "assets");
  const f = fs.existsSync(assets)
    ? fs.readdirSync(assets).find((n) => /^Common_Hero_1-.*\.webp$/.test(n))
    : null;
  if (!f) {
    console.warn("prerender-meta: hero image not found in dist/assets; skipping preload");
    return "";
  }
  return `    <link rel="preload" as="image" fetchpriority="high" href="/assets/${f}" />\n`;
};

const build = (route, p) => {
  let html = stripDefaults(baseHtml);
  const head = headTags({
    title: route.title,
    description: route.description,
    path: p,
    noindex: !!route.noindex,
    jsonLd: route.jsonLd ? route.jsonLd() : null,
  });
  const preload = p === "/" ? heroPreload() : "";
  html = html.replace("</head>", () => `${head}\n${preload}  </head>`);
  html = html.replace(/(<div id="root"><\/div>)/, (m) => `${m}\n${noscriptFallback(route.content)}`);
  return applySite(html);
};

/* ------------------------------ write output ------------------------------ */

// 1. Generic shell for the SPA rewrite (portal deep links, unknown URLs): no canonical, noindex.
{
  let html = stripDefaults(baseHtml);
  const head = [
    `    <title data-seo-static>${SITE_NAME}</title>`,
    `    <meta data-seo-static name="robots" content="noindex, nofollow" />`,
  ].join("\n");
  html = html.replace("</head>", () => `${head}\n  </head>`);
  fs.writeFileSync(path.join(dist, "app-shell.html"), applySite(html));
}

// 2. Public routes (home overwrites dist/index.html; others get dist/<route>/index.html).
const written = [];
for (const [p, route] of Object.entries(ROUTES)) {
  const file = p === "/" ? path.join(dist, "index.html") : path.join(dist, p.replace(/^\//, ""), "index.html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, build(route, p));
  written.push(path.relative(dist, file).replace(/\\/g, "/"));
}

// 3. sitemap + domain substitution in static text files.
fs.writeFileSync(path.join(dist, "sitemap.xml"), buildSitemap(SITE_URL));
for (const f of ["robots.txt", "llms.txt", "llms-full.txt"]) {
  const file = path.join(dist, f);
  if (fs.existsSync(file)) fs.writeFileSync(file, applySite(fs.readFileSync(file, "utf8")));
}

console.log(`prerender-meta: wrote ${written.length} routes + app-shell.html + sitemap.xml for ${SITE_URL}`);
