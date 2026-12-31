import { AMAZON_TAG_ES } from "@/lib/amazon";

export const AMAZON_PRODUCTS_ENDPOINT =
  "https://ehwjvuhbimqakvzqbvvg.supabase.co/functions/v1/amazon-products";

const ASIN_RE = /^[A-Z0-9]{10}$/;
const MEMORY_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const DEFAULT_TIMEOUT_MS = 6500;

export interface AmazonLiveItem {
  asin: string;
  country: string;
  partner_tag: string;
  marketplace: string;
  title: string | null;
  detail_page_url: string | null;
  image_large_url: string | null;
  image_medium_url: string | null;
  price_amount: number | null;
  price_currency: string | null;
  price_display: string | null;
  savings_amount: number | null;
  savings_percentage: number | null;
  list_price_display: string | null;
  availability_type: string | null;
  availability_message: string | null;
  is_buy_box_winner: boolean | null;
  merchant_name: string | null;
  in_stock: boolean;
  is_out_of_stock: boolean;
  fetched_at: string;
  expires_at?: string;
}

export interface AmazonVariation {
  asin: string;
  title: string | null;
  label: string;
  attributes: Record<string, string>;
  detail_page_url: string;
  image_url: string | null;
  price_amount: number | null;
  price_display: string | null;
  savings_percentage: number | null;
  list_price_display: string | null;
  in_stock: boolean;
  is_out_of_stock: boolean;
}

export interface AmazonBundleRequest {
  asins?: string[];
  searchQueries?: string[];
  variationAsin?: string;
  country?: "ES";
  partnerTag?: string;
}

export interface AmazonBundleResponse {
  ok: boolean;
  live: boolean;
  country: "ES";
  partner_tag: string;
  reason?: string;
  items: Record<string, AmazonLiveItem>;
  searches: Record<string, AmazonLiveItem[]>;
  dimensions: string[];
  variations: AmazonVariation[];
}

export interface AmazonVariationsResponse {
  ok: boolean;
  live: boolean;
  asin: string;
  dimensions: string[];
  variations: AmazonVariation[];
  reason?: string;
}

interface CacheEntry<T> {
  expiresAt: number;
  data: T;
}

const bundleCache = new Map<string, CacheEntry<AmazonBundleResponse>>();
const bundleInFlight = new Map<string, Promise<AmazonBundleResponse>>();

const variationsCache = new Map<string, CacheEntry<AmazonVariationsResponse>>();
const variationsInFlight = new Map<string, Promise<AmazonVariationsResponse>>();

export function sanitizeAsin(raw?: string | null): string | null {
  if (!raw) return null;
  const clean = raw.trim().toUpperCase();
  return ASIN_RE.test(clean) ? clean : null;
}

export function normalizeSearchQuery(raw?: string | null): string {
  if (!raw) return "";
  return raw
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

function makeEmptyBundle(partnerTag: string): AmazonBundleResponse {
  return {
    ok: false,
    live: false,
    country: "ES",
    partner_tag: partnerTag,
    items: {},
    searches: {},
    dimensions: [],
    variations: [],
  };
}

function buildBundleCacheKey(
  asins: string[],
  searchQueries: string[],
  variationAsin: string,
  partnerTag: string
): string {
  return JSON.stringify({
    c: "ES",
    t: partnerTag,
    a: [...asins].sort(),
    q: [...searchQueries].sort(),
    v: variationAsin,
  });
}

async function fetchJsonWithTimeout<T>(
  url: string,
  payload: Record<string, unknown>,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Deduplicated, memory-cached client for Amazon Creators API ES via Supabase Edge Function `amazon-products`.
 * Supports GetItems (`asins`), automatic SearchItems (`search_queries`, up to 6),
 * and GetVariations (`variation_asin` for magnifications 1x/5x/10x and finishes/colors).
 */
export async function fetchAmazonCreatorsBundle(
  req: AmazonBundleRequest
): Promise<AmazonBundleResponse> {
  const partnerTag = req.partnerTag || AMAZON_TAG_ES;
  const asins = Array.from(
    new Set(
      (req.asins || [])
        .map((a) => sanitizeAsin(a))
        .filter((a): a is string => Boolean(a))
    )
  ).slice(0, 10);

  const searchQueries = Array.from(
    new Set(
      (req.searchQueries || [])
        .map((q) => normalizeSearchQuery(q))
        .filter(Boolean)
    )
  ).slice(0, 6);

  const variationAsin = sanitizeAsin(req.variationAsin) || "";

  if (asins.length === 0 && searchQueries.length === 0 && !variationAsin) {
    return {
      ok: true,
      live: false,
      country: "ES",
      partner_tag: partnerTag,
      items: {},
      searches: {},
      dimensions: [],
      variations: [],
    };
  }

  const key = buildBundleCacheKey(asins, searchQueries, variationAsin, partnerTag);
  const now = Date.now();
  const cached = bundleCache.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const existingPromise = bundleInFlight.get(key);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = (async (): Promise<AmazonBundleResponse> => {
    const raw = await fetchJsonWithTimeout<Partial<AmazonBundleResponse>>(
      AMAZON_PRODUCTS_ENDPOINT,
      {
        action: "bundle",
        country: "ES",
        partner_tag: partnerTag,
        asins,
        search_queries: searchQueries,
        ...(variationAsin ? { variation_asin: variationAsin } : {}),
      }
    );

    if (!raw || raw.ok !== true) {
      const fallback = makeEmptyBundle(partnerTag);
      bundleCache.set(key, {
        expiresAt: Date.now() + 60 * 1000,
        data: fallback,
      });
      return fallback;
    }

    const normalized: AmazonBundleResponse = {
      ok: true,
      live: Boolean(raw.live),
      country: "ES",
      partner_tag: raw.partner_tag || partnerTag,
      reason: raw.reason,
      items: raw.items && typeof raw.items === "object" ? raw.items : {},
      searches: raw.searches && typeof raw.searches === "object" ? raw.searches : {},
      dimensions: Array.isArray(raw.dimensions) ? raw.dimensions : [],
      variations: Array.isArray(raw.variations) ? raw.variations : [],
    };

    bundleCache.set(key, {
      expiresAt: Date.now() + (normalized.live ? MEMORY_CACHE_TTL_MS : 2 * 60 * 1000),
      data: normalized,
    });

    return normalized;
  })();

  bundleInFlight.set(key, promise);
  try {
    return await promise;
  } finally {
    bundleInFlight.delete(key);
  }
}

/**
 * Deduplicated, memory-cached GetVariations lookup for a specific ASIN in Amazon.es
 * (magnifications 1x/5x/10x, finishes, colors).
 */
export async function fetchAmazonVariations(
  asinRaw: string,
  partnerTag = AMAZON_TAG_ES
): Promise<AmazonVariationsResponse> {
  const asin = sanitizeAsin(asinRaw);
  if (!asin) {
    return { ok: false, live: false, asin: "", dimensions: [], variations: [] };
  }

  const key = `ES:${partnerTag}:${asin}`;
  const now = Date.now();
  const cached = variationsCache.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const existing = variationsInFlight.get(key);
  if (existing) {
    return existing;
  }

  const promise = (async (): Promise<AmazonVariationsResponse> => {
    const raw = await fetchJsonWithTimeout<Partial<AmazonVariationsResponse>>(
      AMAZON_PRODUCTS_ENDPOINT,
      {
        action: "variations",
        country: "ES",
        partner_tag: partnerTag,
        asin,
      }
    );

    const normalized: AmazonVariationsResponse = {
      ok: Boolean(raw?.ok),
      live: Boolean(raw?.live),
      asin,
      dimensions: Array.isArray(raw?.dimensions) ? raw.dimensions : [],
      variations: Array.isArray(raw?.variations) ? raw.variations : [],
      reason: raw?.reason,
    };

    variationsCache.set(key, {
      expiresAt: Date.now() + (normalized.live ? MEMORY_CACHE_TTL_MS : 2 * 60 * 1000),
      data: normalized,
    });
    return normalized;
  })();

  variationsInFlight.set(key, promise);
  try {
    return await promise;
  } finally {
    variationsInFlight.delete(key);
  }
}

/**
 * Formats an ISO timestamp from Amazon Creators API (`fetched_at`) into Spanish date & time
 * for the legal disclaimer footer.
 */
export function formatAmazonFetchedAt(iso?: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  try {
    return new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Madrid",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 16).replace("T", " ");
  }
}
