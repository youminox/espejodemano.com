import "server-only";
import fs from "node:fs";
import path from "node:path";
import { PER_PAGE } from "@/lib/site";

export interface Category {
  slug: string;
  name: string;
  short: string;
  intro: string;
  order: number;
  color: "champagne" | "amber" | "rose" | "sage" | "slate";
  icon: string;
}

export interface ArticleImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface ArticleIndexEntry {
  path: string;
  routeSegment: string;
  slug: string;
  category: string;
  source: "wp" | "new";
  type: "informational" | "transactional";
  seoStatus: "indexed" | "vault";
  releaseAt: string;
  requiresImage?: boolean;
  title: string;
  seoTitle: string;
  excerpt: string;
  image: ArticleImage | null;
  datePublished: string;
  dateModified: string;
  words: number;
  readingMinutes: number;
  primaryKeyword: string;
  file: string;
}

export interface ComparisonData {
  columns: string[];
  rows: string[][];
}

export interface ArticleProduct {
  name: string;
  badge?: string;
  query?: string;
  queryES?: string;
  queryUS?: string;
  asinES?: string;
  asinUS?: string;
  specs?: Record<string, string>;
  idealFor?: string;
  summary?: string;
  pros?: string[];
  cons?: string[];
}

export interface ArticleFaq {
  q: string;
  a: string;
}

export interface ArticleDoc {
  source: "wp" | "new";
  type: "informational" | "transactional";
  seoStatus: "indexed" | "vault";
  releaseAt: string;
  requiresImage?: boolean;
  routeSegment: string;
  slug: string;
  category: string;
  path: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  primaryKeyword: string;
  datePublished: string;
  dateModified: string;
  image: ArticleImage | null;
  quickAnswer: string;
  keyPoints?: string[];
  comparison?: ComparisonData;
  products?: ArticleProduct[];
  html: string;
  toc?: { id: string; text: string }[];
  faqs?: ArticleFaq[];
  words: number;
  readingMinutes: number;
}

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, "data");
const PUBLIC_DIR = path.join(ROOT, "public");

let categoriesCache: Category[] | null = null;
let indexCache: ArticleIndexEntry[] | null = null;
let relatedCache: Record<string, string[]> | null = null;
const docCache = new Map<string, ArticleDoc>();

function readJsonFile<T>(absPath: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(absPath, "utf8")) as T;
  } catch {
    return fallback;
  }
}

export function getTodayIso(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/**
 * Core ISR Vault gate (server-only, cost $0 on Vercel with revalidate = 86400).
 * - Day-1 "indexed" articles (100% approved WP + 20% initial wave new articles) are always published.
 * - "vault" articles unlock automatically once todayIso >= releaseAt
 *   unless VAULT_DRIP_DISABLED === "true" or todayIso < VAULT_PAUSE_UNTIL.
 */
export function isArticlePublished(
  article: { seoStatus?: string; releaseAt?: string },
  now: Date = new Date()
): boolean {
  const status = article.seoStatus ?? "indexed";
  if (status === "indexed") return true;
  if (status !== "vault" || !article.releaseAt) return false;
  if (process.env.VAULT_DRIP_DISABLED === "true") return false;
  const todayIso = getTodayIso(now);
  const pauseUntil = (process.env.VAULT_PAUSE_UNTIL || "").trim();
  if (pauseUntil && todayIso < pauseUntil) return false;
  return todayIso >= article.releaseAt;
}

export function verifyImage(img: ArticleImage | null | undefined): ArticleImage | null {
  if (!img || !img.src) return null;
  const rel = img.src.startsWith("/") ? img.src.slice(1) : img.src;
  const abs = path.join(PUBLIC_DIR, rel);
  if (!fs.existsSync(abs)) return null;
  const size = fs.statSync(abs).size;
  if (size <= 0 || size >= 100 * 1024) return null;
  return img;
}

export function getCategories(): Category[] {
  if (!categoriesCache) {
    categoriesCache = readJsonFile<Category[]>(path.join(DATA_DIR, "categories.json"), []).sort(
      (a, b) => a.order - b.order
    );
  }
  return categoriesCache;
}

export function getCategoryBySlug(slug: string): Category | undefined {
  return getCategories().find((c) => c.slug === slug);
}

export function getRawIndex(): ArticleIndexEntry[] {
  if (!indexCache) {
    indexCache = readJsonFile<ArticleIndexEntry[]>(path.join(DATA_DIR, "articles-index.json"), []);
  }
  return indexCache;
}

export function getPublishedArticles(now: Date = new Date()): ArticleIndexEntry[] {
  return getRawIndex().filter((a) => isArticlePublished(a, now));
}

export function getPublishedByCategory(categorySlug: string, now: Date = new Date()): ArticleIndexEntry[] {
  return getPublishedArticles(now).filter((a) => a.category === categorySlug);
}

export function getPaginatedCategoryArticles(
  categorySlug: string,
  pageNum: number,
  now: Date = new Date()
): { items: ArticleIndexEntry[]; total: number; totalPages: number; page: number } {
  const all = getPublishedByCategory(categorySlug, now);
  const total = all.length;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const safePage = Math.min(Math.max(1, pageNum), totalPages);
  const start = (safePage - 1) * PER_PAGE;
  return {
    items: all.slice(start, start + PER_PAGE),
    total,
    totalPages,
    page: safePage,
  };
}

/**
 * Strictly verified-image active transactional articles for the mandatory Home Visual Gallery.
 * Never returns placeholders or broken image cards.
 */
export function getFeaturedVisualArticles(limit = 20, now: Date = new Date()): ArticleIndexEntry[] {
  return getPublishedArticles(now)
    .filter((a) => a.type === "transactional" && a.requiresImage === true && verifyImage(a.image) !== null)
    .slice(0, limit);
}

export function getArticleByRoute(routeSegment: string, slug: string): ArticleDoc | null {
  const targetPath = `/${routeSegment}/${slug}/`;
  const cached = docCache.get(targetPath);
  if (cached) return cached;

  const entry = getRawIndex().find((a) => a.path === targetPath);
  if (!entry) return null;

  const abs = path.join(ROOT, entry.file);
  if (!fs.existsSync(abs)) return null;
  const doc = readJsonFile<ArticleDoc | null>(abs, null);
  if (!doc) return null;
  doc.image = verifyImage(doc.image);
  docCache.set(targetPath, doc);
  return doc;
}

export function getRelatedArticles(articlePath: string, limit = 6, now: Date = new Date()): ArticleIndexEntry[] {
  if (!relatedCache) {
    relatedCache = readJsonFile<Record<string, string[]>>(path.join(DATA_DIR, "related.json"), {});
  }
  const published = getPublishedArticles(now);
  const byPath = new Map(published.map((a) => [a.path, a]));
  const precomputed = (relatedCache[articlePath] || [])
    .map((p) => byPath.get(p))
    .filter((a): a is ArticleIndexEntry => Boolean(a));

  if (precomputed.length >= limit) {
    return precomputed.slice(0, limit);
  }

  const current = byPath.get(articlePath);
  const seen = new Set<string>([articlePath, ...precomputed.map((a) => a.path)]);
  const fallback = published.filter((a) => !seen.has(a.path) && (!current || a.category === current.category));
  return [...precomputed, ...fallback].slice(0, limit);
}

export function getSiteStats(now: Date = new Date()) {
  const raw = getRawIndex();
  const published = raw.filter((a) => isArticlePublished(a, now));
  const withImages = published.filter((a) => verifyImage(a.image) !== null).length;
  return {
    totalInRepo: raw.length,
    publishedCount: published.length,
    vaultPendingCount: raw.length - published.length,
    categoriesCount: getCategories().length,
    withImagesCount: withImages,
  };
}
