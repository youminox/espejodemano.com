"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AMAZON_TAG_ES,
  AMAZON_TAG_US,
  type AmazonProductRecommendation,
  type AmazonStoreRegion,
  buildAmazonUrl,
  detectUserAmazonRegion,
} from "@/lib/amazon";
import {
  type AmazonBundleResponse,
  type AmazonLiveItem,
  type AmazonVariation,
  fetchAmazonCreatorsBundle,
  fetchAmazonVariations,
  formatAmazonFetchedAt,
  normalizeSearchQuery,
  sanitizeAsin,
} from "@/lib/amazon-creators-client";
import type { ArticleProduct } from "@/lib/content";

export type AffiliateBoxProduct = ArticleProduct | AmazonProductRecommendation;
export type AffiliateBoxVariant = "default" | "verdict" | "vs" | "showcase";

interface NormalizedProduct {
  key: string;
  name: string;
  badge?: string;
  idealFor?: string;
  summary?: string;
  specs?: Record<string, string>;
  pros?: string[];
  cons?: string[];
  features?: string[];
  asinES?: string;
  asinUS?: string;
  queryES?: string;
  queryUS?: string;
  query?: string;
  ctaLabel?: string;
  categoryType?: AmazonProductRecommendation["categoryType"];
}

function normalizeProduct(prod: AffiliateBoxProduct, idx: number): NormalizedProduct {
  if ("title" in prod) {
    return {
      key: prod.id || `${prod.title}-${idx}`,
      name: prod.title,
      badge: prod.badge,
      summary: prod.subtitle,
      features: prod.features,
      asinES: prod.asinES,
      asinUS: prod.asinUS,
      queryES: prod.queryES,
      queryUS: prod.queryUS,
      ctaLabel: prod.ctaLabel,
      categoryType: prod.categoryType,
    };
  }
  return {
    key: `${prod.name}-${idx}`,
    name: prod.name,
    badge: prod.badge,
    idealFor: prod.idealFor,
    summary: prod.summary,
    specs: prod.specs,
    pros: prod.pros,
    cons: prod.cons,
    asinES: prod.asinES,
    asinUS: prod.asinUS,
    queryES: prod.queryES,
    queryUS: prod.queryUS,
    query: prod.query,
  };
}

function FallbackMirrorIcon({ categoryType }: { categoryType?: string }) {
  return (
    <div
      aria-hidden="true"
      className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[#eadfd5] bg-gradient-to-br from-[#fffdf9] to-[#f4e8dc] text-[#8c5a3c]"
    >
      {categoryType === "led" ? (
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="12" cy="10" r="6" />
          <path d="M12 16v5M9 21h6M12 2v1M4.9 4.9l.7.7M19.1 4.9l-.7.7M2 10h1M21 10h1" strokeLinecap="round" />
        </svg>
      ) : categoryType === "magnify" ? (
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="M15.5 15.5 21 21M8 10.5h5M10.5 8v5" strokeLinecap="round" />
        </svg>
      ) : categoryType === "pocket" ? (
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.6">
          <ellipse cx="12" cy="8.5" rx="6.5" ry="4.5" />
          <ellipse cx="12" cy="15.5" rx="6.5" ry="4.5" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.6">
          <ellipse cx="12" cy="9" rx="5.5" ry="6.5" />
          <path d="M12 15.5v6.5M10 18.5h4" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
}

export default function AmazonAffiliateBox({
  products,
  heading = "Modelos recomendados y verificados en Amazon",
  compact = false,
  variant = "default",
  eyebrow = "Selección Editorial Verificada",
}: {
  products: AffiliateBoxProduct[];
  heading?: string;
  compact?: boolean;
  variant?: AffiliateBoxVariant;
  eyebrow?: string;
}) {
  const [region, setRegion] = useState<AmazonStoreRegion>("ES");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [bundle, setBundle] = useState<AmazonBundleResponse | null>(null);
  const [variationsByIdx, setVariationsByIdx] = useState<Record<number, AmazonVariation[]>>({});
  const [selectedVarAsin, setSelectedVarAsin] = useState<Record<number, string>>({});
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const normalized = useMemo(
    () => (Array.isArray(products) ? products.map(normalizeProduct) : []),
    [products]
  );

  const supportsComparisonToggle =
    (variant === "verdict" || variant === "vs" || variant === "showcase") && normalized.length > 1;

  useEffect(() => {
    setRegion(detectUserAmazonRegion());
  }, []);

  const requestSpec = useMemo(() => {
    const asins: string[] = [];
    const searchQueries: string[] = [];
    const queryByIdx: Record<number, string> = {};
    let primaryVariationAsin = "";
    let primaryVariationIdx = -1;

    normalized.forEach((prod, idx) => {
      const asin = sanitizeAsin(prod.asinES);
      if (asin) {
        asins.push(asin);
        if (!primaryVariationAsin) {
          primaryVariationAsin = asin;
          primaryVariationIdx = idx;
        }
      }
      const q = normalizeSearchQuery(prod.queryES || prod.query || prod.name);
      if (q) {
        queryByIdx[idx] = q;
        if (searchQueries.length < 6 && !searchQueries.includes(q)) {
          searchQueries.push(q);
        }
      }
    });

    return {
      asins: asins.slice(0, 10),
      searchQueries: searchQueries.slice(0, 6),
      queryByIdx,
      primaryVariationAsin,
      primaryVariationIdx,
    };
  }, [normalized]);

  useEffect(() => {
    if (region !== "ES" || normalized.length === 0) return;

    let cancelled = false;

    fetchAmazonCreatorsBundle({
      asins: requestSpec.asins,
      searchQueries: requestSpec.searchQueries,
      variationAsin: requestSpec.primaryVariationAsin || undefined,
      country: "ES",
      partnerTag: AMAZON_TAG_ES,
    }).then(async (res) => {
      if (cancelled) return;
      setBundle(res);

      const nextVars: Record<number, AmazonVariation[]> = {};
      if (res.variations.length > 1 && requestSpec.primaryVariationIdx >= 0) {
        nextVars[requestSpec.primaryVariationIdx] = res.variations;
      }

      // If no manual ASIN variations were fetched, check variations for the first resolved live SearchItems ASIN
      if (res.live && Object.keys(nextVars).length === 0) {
        let firstLiveAsin = "";
        let firstLiveIdx = -1;
        for (let i = 0; i < normalized.length; i++) {
          const asin = sanitizeAsin(normalized[i].asinES);
          const q = requestSpec.queryByIdx[i];
          const item =
            (asin ? res.items[asin] : undefined) ||
            (q ? res.searches[q]?.[0] : undefined);
          if (item?.asin) {
            firstLiveAsin = item.asin;
            firstLiveIdx = i;
            break;
          }
        }
        if (firstLiveAsin && firstLiveIdx >= 0) {
          const vRes = await fetchAmazonVariations(firstLiveAsin, AMAZON_TAG_ES);
          if (!cancelled && vRes.live && vRes.variations.length > 1) {
            nextVars[firstLiveIdx] = vRes.variations;
          }
        }
      }

      if (!cancelled && Object.keys(nextVars).length > 0) {
        setVariationsByIdx(nextVars);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [region, normalized, requestSpec]);

  if (normalized.length === 0) return null;

  const storeLabel = region === "ES" ? "Amazon.es" : "Amazon.com";
  const tagLabel = region === "ES" ? AMAZON_TAG_ES : AMAZON_TAG_US;
  const isEsLive = region === "ES" && Boolean(bundle?.live);

  const resolveProductState = (prod: NormalizedProduct, idx: number) => {
    const asin = sanitizeAsin(prod.asinES);
    const query = requestSpec.queryByIdx[idx];
    const searchCandidates: AmazonLiveItem[] =
      isEsLive && query && bundle?.searches?.[query] ? bundle.searches[query] : [];

    const baseLiveItem: AmazonLiveItem | null = isEsLive
      ? (asin && bundle?.items?.[asin]) || searchCandidates[0] || null
      : null;

    const variations = isEsLive ? variationsByIdx[idx] || [] : [];
    const activeVarAsin = selectedVarAsin[idx];
    const activeVariation =
      variations.length > 1 && activeVarAsin
        ? variations.find((v) => v.asin === activeVarAsin) || null
        : null;

    const imageUrl =
      (isEsLive &&
        (activeVariation?.image_url ||
          baseLiveItem?.image_large_url ||
          baseLiveItem?.image_medium_url)) ||
      null;

    const priceDisplay = isEsLive
      ? activeVariation
        ? activeVariation.price_display
        : baseLiveItem?.price_display || null
      : null;

    const listPriceDisplay = isEsLive
      ? activeVariation
        ? activeVariation.list_price_display
        : baseLiveItem?.list_price_display || null
      : null;

    const savingsPercentage = isEsLive
      ? activeVariation
        ? activeVariation.savings_percentage
        : baseLiveItem?.savings_percentage || null
      : null;

    const isOutOfStock = isEsLive
      ? activeVariation
        ? activeVariation.is_out_of_stock
        : Boolean(baseLiveItem?.is_out_of_stock)
      : false;

    const inStock = isEsLive
      ? activeVariation
        ? activeVariation.in_stock && !activeVariation.is_out_of_stock
        : Boolean(baseLiveItem?.in_stock && !baseLiveItem?.is_out_of_stock)
      : false;

    const href =
      isEsLive && activeVariation?.detail_page_url
        ? activeVariation.detail_page_url
        : isEsLive && baseLiveItem?.detail_page_url
          ? baseLiveItem.detail_page_url
          : buildAmazonUrl(prod, region);

    const activeAsin = activeVariation?.asin || baseLiveItem?.asin || asin || "";

    const inStockAlternatives =
      isEsLive && isOutOfStock
        ? searchCandidates
            .filter(
              (alt) =>
                alt.in_stock &&
                !alt.is_out_of_stock &&
                alt.asin !== activeAsin &&
                Boolean(alt.detail_page_url)
            )
            .slice(0, 2)
        : [];

    return {
      baseLiveItem,
      variations,
      activeVariation,
      imageUrl,
      priceDisplay,
      listPriceDisplay,
      savingsPercentage,
      isOutOfStock,
      inStock,
      href,
      inStockAlternatives,
    };
  };

  const latestFetchedAt = useMemo(() => {
    if (!isEsLive || !bundle) return null;
    const timestamps: string[] = [];
    Object.values(bundle.items).forEach((item) => {
      if (item?.fetched_at) timestamps.push(item.fetched_at);
    });
    Object.values(bundle.searches).forEach((list) => {
      list.forEach((item) => {
        if (item?.fetched_at) timestamps.push(item.fetched_at);
      });
    });
    timestamps.sort();
    return formatAmazonFetchedAt(timestamps[timestamps.length - 1] || null);
  }, [isEsLive, bundle]);

  const cardContainerClass =
    variant === "showcase"
      ? "grid gap-5 lg:grid-cols-3"
      : variant === "vs" || compact
        ? "grid gap-4 md:grid-cols-2"
        : "space-y-4";

  return (
    <section
      aria-label="Recomendaciones en Amazon"
      className="my-10 rounded-2xl border border-[#e5d5c6] bg-gradient-to-br from-[#fffdf9] via-[#faf4ed] to-[#f4e9de] p-5 sm:p-7 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8dacd] pb-4 mb-5">
        <div>
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#8c5a3c]">
            {eyebrow}
          </span>
          <h2 className="mt-0.5 font-serif-editorial text-xl sm:text-2xl font-bold text-[#1c1917]">
            {heading}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {supportsComparisonToggle && (
            <div
              role="group"
              aria-label="Cambiar vista de productos"
              className="inline-flex items-center rounded-full border border-[#dfd1c4] bg-white p-1 text-xs font-bold text-[#57534e]"
            >
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`rounded-full px-3 py-1 transition cursor-pointer ${
                  viewMode === "cards" ? "bg-[#8c5a3c] text-white" : "hover:text-[#1c1917]"
                }`}
              >
                Tarjetas
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`rounded-full px-3 py-1 transition cursor-pointer ${
                  viewMode === "table" ? "bg-[#8c5a3c] text-white" : "hover:text-[#1c1917]"
                }`}
              >
                Tabla Comparativa
              </button>
            </div>
          )}

          <div className="inline-flex items-center gap-1 rounded-full border border-[#dfd1c4] bg-white p-1 text-xs font-bold text-[#57534e]">
            <span className="px-2 text-[11px] font-semibold text-[#78716c]">Tienda:</span>
            <button
              type="button"
              onClick={() => setRegion("ES")}
              title={`Amazon España (${AMAZON_TAG_ES})`}
              className={`rounded-full px-2.5 py-1 transition cursor-pointer ${
                region === "ES" ? "bg-[#1c1917] text-white" : "hover:text-[#1c1917]"
              }`}
            >
              🇪🇸 España
            </button>
            <button
              type="button"
              onClick={() => setRegion("US")}
              title={`Amazon USA / Global (${AMAZON_TAG_US})`}
              className={`rounded-full px-2.5 py-1 transition cursor-pointer ${
                region === "US" ? "bg-[#1c1917] text-white" : "hover:text-[#1c1917]"
              }`}
            >
              🇺🇸 USA / Latam
            </button>
          </div>
        </div>
      </div>

      {supportsComparisonToggle && viewMode === "table" ? (
        <div className="overflow-x-auto rounded-xl border border-[#eadfd5] bg-white shadow-xs">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead className="bg-[#f7efe7] text-[#1c1917]">
              <tr>
                <th className="px-4 py-3 font-bold border-b border-[#e5d6c8]">Modelo</th>
                <th className="px-4 py-3 font-bold border-b border-[#e5d6c8] whitespace-nowrap">
                  Precio y Stock
                </th>
                <th className="px-4 py-3 font-bold border-b border-[#e5d6c8]">Puntos Clave</th>
                <th className="px-4 py-3 font-bold border-b border-[#e5d6c8] text-right whitespace-nowrap">
                  Amazon
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f2e8df]">
              {normalized.map((prod, idx) => {
                const state = resolveProductState(prod, idx);
                const imgKey = `${prod.key}-${state.imageUrl || ""}`;
                const showPhoto = Boolean(state.imageUrl && !brokenImages[imgKey]);
                const highlights = prod.specs
                  ? Object.entries(prod.specs)
                      .slice(0, 3)
                      .map(([k, v]) => `${k}: ${v}`)
                  : (prod.features || []).slice(0, 3);

                return (
                  <tr key={prod.key} className="hover:bg-[#fdfaf7] align-top">
                    <td className="px-4 py-3.5 min-w-[220px]">
                      <div className="flex items-start gap-3">
                        {showPhoto ? (
                          <div className="h-14 w-14 shrink-0 rounded-lg border border-[#eadfd5] bg-white p-1 flex items-center justify-center">
                            <img
                              src={state.imageUrl!}
                              alt={prod.name}
                              loading="lazy"
                              onError={() =>
                                setBrokenImages((prev) => ({ ...prev, [imgKey]: true }))
                              }
                              className="h-full w-full object-contain"
                            />
                          </div>
                        ) : null}
                        <div>
                          {prod.badge && (
                            <span className="inline-block rounded-full bg-[#f6ece2] px-2 py-0.5 text-[10px] font-bold text-[#7c4d31] border border-[#e8d5c3]">
                              {prod.badge}
                            </span>
                          )}
                          <p className="mt-1 font-bold text-[#1c1917] leading-snug">{prod.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {isEsLive && state.isOutOfStock ? (
                        <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-300 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                          Temporalmente sin stock
                        </span>
                      ) : isEsLive && state.priceDisplay ? (
                        <div className="space-y-1">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-base font-extrabold text-[#1c1917]">
                              {state.priceDisplay}
                            </span>
                            {state.listPriceDisplay &&
                              state.listPriceDisplay !== state.priceDisplay && (
                                <span className="text-xs text-[#78716c] line-through">
                                  {state.listPriceDisplay}
                                </span>
                              )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {state.savingsPercentage && state.savingsPercentage > 0 && (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                -{state.savingsPercentage}%
                              </span>
                            )}
                            {state.inStock && (
                              <span className="text-[11px] font-bold text-emerald-700">
                                ✓ En stock
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-[#78716c]">
                          Consultar en {storeLabel}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 min-w-[200px]">
                      {highlights.length > 0 ? (
                        <ul className="space-y-1 text-xs text-[#44403c]">
                          {highlights.map((h, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="text-[#b67f5e] font-bold">·</span>
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-xs text-[#57534e]">{prod.idealFor || prod.summary}</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <a
                        href={state.href}
                        target="_blank"
                        rel="nofollow sponsored noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#1c1917] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#8c5a3c]"
                      >
                        <span>Ver en {storeLabel}</span>
                        <span aria-hidden="true">↗</span>
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={cardContainerClass}>
          {normalized.map((prod, idx) => {
            const state = resolveProductState(prod, idx);
            const imgKey = `${prod.key}-${state.imageUrl || ""}`;
            const showPhoto = Boolean(state.imageUrl && !brokenImages[imgKey]);
            const isShowcase = variant === "showcase";

            return (
              <article
                key={prod.key}
                className="flex flex-col justify-between rounded-xl border border-[#eadfd5] bg-white p-5 transition hover:border-[#c89d7c] hover:shadow-md"
              >
                <div>
                  <div
                    className={`flex gap-4 ${
                      isShowcase ? "flex-col" : "flex-col sm:flex-row sm:items-start"
                    }`}
                  >
                    {showPhoto ? (
                      <a
                        href={state.href}
                        target="_blank"
                        rel="nofollow sponsored noopener noreferrer"
                        className={`shrink-0 overflow-hidden rounded-xl border border-[#eadfd5] bg-white p-2.5 flex items-center justify-center ${
                          isShowcase ? "h-44 w-full" : "h-28 w-28 sm:h-32 sm:w-32"
                        }`}
                      >
                        <img
                          src={state.imageUrl!}
                          alt={prod.name}
                          loading="lazy"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [imgKey]: true }))
                          }
                          className="h-full w-full object-contain"
                        />
                      </a>
                    ) : (
                      isShowcase && <FallbackMirrorIcon categoryType={prod.categoryType} />
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          {prod.badge && (
                            <span className="inline-flex items-center rounded-full bg-[#f6ece2] px-2.5 py-0.5 text-[11px] font-bold text-[#7c4d31] border border-[#e8d5c3]">
                              {prod.badge}
                            </span>
                          )}
                          <h3 className="mt-2 text-base sm:text-lg font-bold text-[#1c1917] leading-snug">
                            {prod.name}
                          </h3>
                          {prod.idealFor && (
                            <p className="mt-1 text-xs font-semibold text-[#8c5a3c]">
                              Ideal para:{" "}
                              <span className="font-medium text-[#57534e]">{prod.idealFor}</span>
                            </p>
                          )}
                        </div>

                        {!isShowcase && (
                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            {isEsLive && state.priceDisplay && !state.isOutOfStock && (
                              <div className="text-right">
                                <div className="flex items-baseline justify-end gap-2">
                                  <span className="text-xl font-extrabold text-[#1c1917]">
                                    {state.priceDisplay}
                                  </span>
                                  {state.listPriceDisplay &&
                                    state.listPriceDisplay !== state.priceDisplay && (
                                      <span className="text-xs text-[#78716c] line-through">
                                        {state.listPriceDisplay}
                                      </span>
                                    )}
                                </div>
                                <div className="mt-0.5 flex items-center justify-end gap-1.5">
                                  {state.savingsPercentage && state.savingsPercentage > 0 && (
                                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-extrabold text-emerald-800">
                                      -{state.savingsPercentage}%
                                    </span>
                                  )}
                                  {state.inStock && (
                                    <span className="text-[11px] font-bold text-emerald-700">
                                      ✓ En stock
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}

                            <a
                              href={state.href}
                              target="_blank"
                              rel="nofollow sponsored noopener noreferrer"
                              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#1c1917] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-[#8c5a3c]"
                            >
                              <span>{prod.ctaLabel ? `${prod.ctaLabel.replace(/en Amazon.*/i, "").trim()} en ${storeLabel}` : `Ver en ${storeLabel}`}</span>
                              <span aria-hidden="true">↗</span>
                            </a>
                          </div>
                        )}
                      </div>

                      {isShowcase && isEsLive && state.priceDisplay && !state.isOutOfStock && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span className="text-xl font-extrabold text-[#1c1917]">
                            {state.priceDisplay}
                          </span>
                          {state.listPriceDisplay &&
                            state.listPriceDisplay !== state.priceDisplay && (
                              <span className="text-xs text-[#78716c] line-through">
                                {state.listPriceDisplay}
                              </span>
                            )}
                          {state.savingsPercentage && state.savingsPercentage > 0 && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-extrabold text-emerald-800">
                              -{state.savingsPercentage}%
                            </span>
                          )}
                          {state.inStock && (
                            <span className="text-[11px] font-bold text-emerald-700">
                              ✓ En stock
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Out-of-stock amber alert + SearchItems in-stock alternatives */}
                  {isEsLive && state.isOutOfStock && (
                    <div className="mt-3.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                      <p className="font-bold flex items-center gap-1.5">
                        <span aria-hidden="true">⚠</span>
                        <span>Temporalmente sin stock en Amazon.es</span>
                      </p>
                      {state.inStockAlternatives.length > 0 && (
                        <div className="mt-2.5 space-y-2">
                          <p className="text-[11px] font-semibold text-amber-900">
                            Alternativas similares disponibles en stock ahora:
                          </p>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {state.inStockAlternatives.map((alt) => (
                              <a
                                key={alt.asin}
                                href={alt.detail_page_url || buildAmazonUrl(prod, "ES")}
                                target="_blank"
                                rel="nofollow sponsored noopener noreferrer"
                                className="flex items-center gap-2.5 rounded-lg border border-amber-200 bg-white p-2 hover:border-[#8c5a3c] transition"
                              >
                                {(alt.image_medium_url || alt.image_large_url) && (
                                  <img
                                    src={(alt.image_medium_url || alt.image_large_url)!}
                                    alt={alt.title || prod.name}
                                    loading="lazy"
                                    className="h-10 w-10 shrink-0 rounded bg-white object-contain"
                                  />
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="truncate font-bold text-[#1c1917]">
                                    {alt.title || "Alternativa disponible"}
                                  </p>
                                  <div className="flex items-center gap-1.5 text-[11px]">
                                    {alt.price_display && (
                                      <span className="font-extrabold text-[#1c1917]">
                                        {alt.price_display}
                                      </span>
                                    )}
                                    <span className="font-bold text-emerald-700">✓ En stock</span>
                                  </div>
                                </div>
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Interactive GetVariations selector (1x/5x/10x, finishes, colors) */}
                  {isEsLive && state.variations.length > 1 && (
                    <div className="mt-3.5 rounded-xl border border-[#efe5dc] bg-[#faf6f1] p-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#78716c]">
                        Opciones y variantes disponibles ({state.variations.length})
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {state.variations.map((v) => {
                          const isSelected =
                            (state.activeVariation?.asin || state.baseLiveItem?.asin) === v.asin;
                          return (
                            <button
                              key={v.asin}
                              type="button"
                              onClick={() =>
                                setSelectedVarAsin((prev) => ({ ...prev, [idx]: v.asin }))
                              }
                              className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                                isSelected
                                  ? "border-[#1c1917] bg-[#1c1917] text-white"
                                  : "border-[#dfd1c4] bg-white text-[#44403c] hover:border-[#8c5a3c]"
                              }`}
                            >
                              <span>{v.label}</span>
                              {v.price_display && !v.is_out_of_stock && (
                                <span className="ml-1 opacity-85">· {v.price_display}</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {prod.summary && (
                    <p className="mt-3 text-sm leading-relaxed text-[#44403c]">{prod.summary}</p>
                  )}

                  {prod.features && prod.features.length > 0 && (
                    <ul className="mt-3 space-y-1.5 text-xs text-[#44403c]">
                      {prod.features.map((feat, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="font-bold text-[#8c5a3c] shrink-0">✓</span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {prod.specs && Object.keys(prod.specs).length > 0 && (
                    <dl className="mt-3.5 grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-lg bg-[#faf6f1] p-3 text-xs border border-[#efe5dc]">
                      {Object.entries(prod.specs).map(([k, v]) => (
                        <div key={k}>
                          <dt className="font-semibold text-[#78716c]">{k}</dt>
                          <dd className="mt-0.5 font-bold text-[#1c1917]">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  )}

                  {!compact &&
                    ((prod.pros && prod.pros.length > 0) ||
                      (prod.cons && prod.cons.length > 0)) && (
                      <div className="mt-3.5 grid gap-3 sm:grid-cols-2 text-xs">
                        {prod.pros && prod.pros.length > 0 && (
                          <ul className="space-y-1 text-[#2f5233]">
                            {prod.pros.map((p, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <span className="font-bold shrink-0">✓</span>
                                <span>{p}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                        {prod.cons && prod.cons.length > 0 && (
                          <ul className="space-y-1 text-[#7c3f44]">
                            {prod.cons.map((c, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <span className="font-bold shrink-0">−</span>
                                <span>{c}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                </div>

                {isShowcase && (
                  <div className="mt-5 pt-3 border-t border-[#f2e8df]">
                    <a
                      href={state.href}
                      target="_blank"
                      rel="nofollow sponsored noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1c1917] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-[#8c5a3c]"
                    >
                      <span>
                        {prod.ctaLabel
                          ? `${prod.ctaLabel.replace(/en Amazon.*/i, "").trim()} en ${storeLabel}`
                          : `Ver en ${storeLabel}`}
                      </span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div className="mt-4 space-y-1 text-[11px] text-[#78716c]">
        {isEsLive && latestFetchedAt && (
          <p>
            Precios y disponibilidad verificados en Amazon.es el{" "}
            <strong className="font-semibold text-[#57534e]">{latestFetchedAt}</strong> (hora
            peninsular). Los precios y la disponibilidad son exactos en la fecha y hora indicadas y
            están sujetos a cambios.
          </p>
        )}
        <p>
          Enlaces de afiliado verificados hacia {storeLabel} ({tagLabel}). Comprar desde estas
          recomendaciones no supone ningún coste adicional para ti y financia nuestras pruebas
          independientes.
        </p>
      </div>
    </section>
  );
}
