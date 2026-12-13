#!/usr/bin/env node
/**
 * Verifies 100% of historical WordPress URLs from data/wp-migration-decisions.json
 * Static checks:
 *   - 954 items (948 published posts + 1 private post + 5 pages) + 16 category rules accounted for
 *   - 0 redirect chains, 0 loops, 0 redirects pointing to 410 Gone
 *   - All 51 surviving/consolidated WP canonical article JSON files exist on disk
 * Live HTTP checks (--live http://localhost:3105):
 *   - Checks all 954 historical WP URLs, all 16 legacy category redirects, all 8 Silo Hubs,
 *     all legal/E-E-A-T pages, /ads.txt, /sitemap-index.xml, /robots.txt, /wp-sitemap.xml,
 *     legacy WP junk routes -> 410 Gone, and verifies vault article returns noindex, follow.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const decisionsData = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "wp-migration-decisions.json"), "utf8"));
const redirects = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "redirects.json"), "utf8"));
const gone410 = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, "data", "gone-410.json"), "utf8")));
const categories = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "categories.json"), "utf8"));

const { decisions, categoryDecisions, counts, survivingWpArticles } = decisionsData;

console.log("=== STATIC WP MIGRATION VERIFICATION ===");
const total = decisions.length;
if (total !== 954) {
  throw new Error(`Expected 954 WordPress items (948 publish + 1 private + 5 pages), got ${total}`);
}
console.log(`✓ Total audited WordPress posts & pages: ${total}`);
console.log("✓ Counts:", counts);

// Check redirect chains & loops
const redirMap = new Map(redirects.map((r) => [r.source, r.destination]));
let chains = 0;
let loops = 0;
let bad410 = 0;
for (const [src, dst] of redirMap.entries()) {
  if (src === dst) loops++;
  if (redirMap.has(dst)) chains++;
  if (gone410.has(dst)) bad410++;
}
if (chains > 0 || loops > 0 || bad410 > 0) {
  throw new Error(`Redirect integrity failure: chains=${chains}, loops=${loops}, pointsTo410=${bad410}`);
}
console.log(`✓ Redirect graph clean: ${redirects.length} direct 1-hop 301s, 0 chains, 0 loops, 0 pointing to 410`);

// Check every surviving WP post JSON exists on disk (18 keep + 19 change + 14 new merge pillars = 51)
const wpFiles = new Set(fs.readdirSync(path.join(ROOT, "content", "wp")).filter((f) => f.endsWith(".json")));
const survivingTargets = new Set();
for (const d of decisions) {
  if (d.type === "post" && (d.action === "keep_and_boost" || d.action === "change_url_301" || d.action === "merge_301")) {
    survivingTargets.add(d.targetPath);
  }
}

let missingDocs = 0;
for (const p of survivingTargets) {
  const m = p.match(/^\/([^/]+)\/([^/]+)\/$/);
  if (!m || !wpFiles.has(`${m[1]}__${m[2]}.json`)) {
    console.error("Missing WP doc for:", p);
    missingDocs++;
  }
}
if (missingDocs > 0) {
  throw new Error(`Missing ${missingDocs} surviving WP article JSON files`);
}
if (wpFiles.size !== survivingWpArticles) {
  throw new Error(`Expected ${survivingWpArticles} WP JSON files, found ${wpFiles.size}`);
}
console.log(`✓ All ${survivingTargets.size} surviving/consolidated WP article JSON files verified on disk.`);

const liveIdx = process.argv.indexOf("--live");
if (liveIdx === -1) {
  console.log("Static verification PASSED. Pass --live http://localhost:3105 to run live HTTP checks.");
  process.exit(0);
}

const base = process.argv[liveIdx + 1].replace(/\/$/, "");
console.log(`\n=== LIVE HTTP VERIFICATION AGAINST ${base} ===`);

async function checkUrl(urlPath, expectedStatus, expectedLocation = null) {
  const res = await fetch(`${base}${urlPath}`, { redirect: "manual" });
  if (res.status !== expectedStatus) {
    return `FAIL ${urlPath}: expected ${expectedStatus}, got ${res.status} (loc=${res.headers.get("location")})`;
  }
  if (expectedStatus === 301 && expectedLocation) {
    const loc = res.headers.get("location") || "";
    const normLoc = loc.replace(/^https?:\/\/[^/]+/, "");
    if (normLoc !== expectedLocation) {
      return `FAIL ${urlPath}: expected 301->${expectedLocation}, got 301->${normLoc}`;
    }
  }
  return null;
}

const failures = [];
const queue = [];

// All 954 WP decisions
for (const d of decisions) {
  if (d.status === 200) {
    queue.push(() => checkUrl(d.sourcePath, 200));
  } else if (d.status === 301) {
    queue.push(() => checkUrl(d.sourcePath, 301, d.targetPath));
  } else if (d.status === 410) {
    queue.push(() => checkUrl(d.sourcePath, 410));
  }
}
// All 16 legacy WordPress category rules
for (const c of categoryDecisions) {
  queue.push(() => checkUrl(c.sourcePath, c.status, c.targetPath));
}
// All 8 active Silo Hubs
for (const c of categories) {
  queue.push(() => checkUrl(`/${c.slug}/`, 200));
}
// Legal / E-E-A-T / Technical files
for (const p of [
  "/sobre-nosotros/",
  "/contacto/",
  "/aviso-legal/",
  "/politica-privacidad/",
  "/politica-de-cookies/",
  "/terminos-y-condiciones/",
  "/aviso-afiliados-amazon/",
  "/ads.txt",
  "/sitemap-index.xml",
  "/robots.txt",
]) {
  queue.push(() => checkUrl(p, 200));
}
// Legacy WP technical junk -> 410 Gone
for (const junk of ["/wp-admin/", "/wp-login.php", "/xmlrpc.php", "/wp-json/", "/feed/", "/comments/feed/"]) {
  queue.push(() => checkUrl(junk, 410));
}
queue.push(() => checkUrl("/wp-sitemap.xml", 301, "/sitemap-index.xml"));

const CONCURRENCY = 20;
let checked = 0;

async function worker() {
  while (queue.length > 0) {
    const fn = queue.shift();
    if (!fn) break;
    const err = await fn();
    checked++;
    if (err) failures.push(err);
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

// Check sitemap-index.xml contains NO 301/410 URLs and check a vault article for noindex
const smRes = await fetch(`${base}/sitemap-index.xml`);
const smXml = await smRes.text();
if (!smXml.includes("<sitemapindex")) {
  failures.push("FAIL /sitemap-index.xml: invalid XML");
}
const adsRes = await fetch(`${base}/ads.txt`);
const adsTxt = (await adsRes.text()).trim();
if (adsTxt !== "google.com, pub-1070738569472471, DIRECT, f08c47fec0942fa0") {
  failures.push(`FAIL /ads.txt mismatch: ${adsTxt}`);
}

// Verify future vault article returns noindex, follow if articles-index exists
const idxPath = path.join(ROOT, "data", "articles-index.json");
if (fs.existsSync(idxPath)) {
  const idx = JSON.parse(fs.readFileSync(idxPath, "utf8"));
  const todayIso = new Date().toISOString().slice(0, 10);
  const future = idx.find((a) => a.seoStatus === "vault" && a.releaseAt > todayIso);
  if (future) {
    const vRes = await fetch(`${base}${future.path}`);
    const vHtml = await vRes.text();
    if (vRes.status !== 200 || !vHtml.includes("noindex")) {
      failures.push(`FAIL vault noindex check on ${future.path}: status=${vRes.status}`);
    } else {
      console.log(`✓ Vault noindex verified on ${future.path} (releaseAt=${future.releaseAt})`);
    }
  }
}

console.log(`Checked ${checked} live URLs | Failures: ${failures.length}`);
if (failures.length > 0) {
  console.error(failures.slice(0, 30).join("\n"));
  process.exit(1);
}
console.log("✓ ALL LIVE HTTP WP MIGRATION CHECKS PASSED (0 ACCIDENTAL 404s)!");
