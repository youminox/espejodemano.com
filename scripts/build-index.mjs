#!/usr/bin/env node
/**
 * Builds lightweight data/articles-index.json and data/related.json
 * from content/wp/*.json and content/new/*.json.
 * Guarantees temporal interlinking safety: related links NEVER point to future vault articles.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const WP_DIR = path.join(ROOT, "content", "wp");
const NEW_DIR = path.join(ROOT, "content", "new");
const PUBLIC_DIR = path.join(ROOT, "public");

function stripTags(html) {
  return String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function loadDir(dir, source) {
  if (!fs.existsSync(dir)) return [];
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  const out = [];
  for (const f of files) {
    const abs = path.join(dir, f);
    const doc = JSON.parse(fs.readFileSync(abs, "utf8"));
    let img = doc.image || null;
    if (img?.src) {
      const imgAbs = path.join(PUBLIC_DIR, img.src.replace(/^\//, ""));
      if (!fs.existsSync(imgAbs) || fs.statSync(imgAbs).size >= 100 * 1024) {
        img = null;
      }
    }
    const routeSegment = doc.routeSegment || doc.path.split("/").filter(Boolean)[0] || doc.category;
    out.push({
      path: doc.path,
      routeSegment,
      slug: doc.slug,
      category: doc.category,
      source: doc.source || source,
      type: doc.type || "informational",
      seoStatus: doc.seoStatus || "indexed",
      releaseAt: doc.releaseAt || "2026-12-12",
      requiresImage: Boolean(doc.requiresImage),
      title: doc.title,
      seoTitle: doc.seoTitle || doc.title,
      excerpt: (doc.metaDescription || doc.quickAnswer || stripTags(doc.html)).slice(0, 175),
      image: img,
      datePublished: doc.datePublished || doc.releaseAt || "2026-12-12",
      dateModified: doc.dateModified || doc.releaseAt || "2026-12-12",
      words: doc.words || 0,
      readingMinutes: doc.readingMinutes || Math.max(4, Math.round((doc.words || 1000) / 210)),
      primaryKeyword: doc.primaryKeyword || doc.title.toLowerCase(),
      file: `content/${source}/${f}`,
    });
  }
  return out;
}

const wp = loadDir(WP_DIR, "wp");
const nw = loadDir(NEW_DIR, "new");
const all = [...wp, ...nw];

// Deterministic ordering: visual Day-1 featured first, then WP survivors, then indexed new, then vault by releaseAt
all.sort((a, b) => {
  const score = (x) =>
    (x.requiresImage && x.image ? 0 : 10) +
    (x.seoStatus === "indexed" ? 0 : 100) +
    (x.source === "wp" ? 1 : 2);
  const ds = score(a) - score(b);
  if (ds !== 0) return ds;
  if (a.releaseAt !== b.releaseAt) return a.releaseAt.localeCompare(b.releaseAt);
  return a.path.localeCompare(b.path);
});

// Build temporally-safe related articles map (related target releaseAt <= source releaseAt)
const byCat = new Map();
for (const a of all) {
  if (!byCat.has(a.category)) byCat.set(a.category, []);
  byCat.get(a.category).push(a);
}

const related = {};
for (const a of all) {
  const selfDate = a.seoStatus === "indexed" ? "2026-12-12" : a.releaseAt;
  const pool = (byCat.get(a.category) || []).filter((other) => {
    if (other.path === a.path) return false;
    const otherDate = other.seoStatus === "indexed" ? "2026-12-12" : other.releaseAt;
    return otherDate <= selfDate;
  });

  // Deterministic pick mixing opposite type + same cluster
  const opposite = pool.filter((x) => x.type !== a.type);
  const same = pool.filter((x) => x.type === a.type);
  const picks = [];
  const start = Math.abs(a.slug.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0));
  for (let i = 0; i < 3 && opposite.length > 0; i++) {
    picks.push(opposite[(start + i) % opposite.length].path);
  }
  for (let i = 0; picks.length < 6 && i < same.length; i++) {
    const p = same[(start + i) % same.length].path;
    if (!picks.includes(p)) picks.push(p);
  }
  related[a.path] = picks.slice(0, 6);
}

fs.mkdirSync(path.join(ROOT, "data"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "data", "articles-index.json"), JSON.stringify(all));
fs.writeFileSync(path.join(ROOT, "data", "related.json"), JSON.stringify(related));

const today = "2026-12-12";
const activeDay1 = all.filter((a) => a.seoStatus === "indexed" || a.releaseAt <= today).length;
const vault = all.length - activeDay1;
console.log(
  `Built articles-index.json: ${all.length} total (${wp.length} WP + ${nw.length} new) | Day-1 active: ${activeDay1} | Vault: ${vault}`
);
