"use client";

import { useEffect, useState } from "react";
import {
  AMAZON_TAG_ES,
  AMAZON_TAG_US,
  type AmazonStoreRegion,
  buildAmazonUrl,
  detectUserAmazonRegion,
} from "@/lib/amazon";
import type { ArticleProduct } from "@/lib/content";

export default function AmazonAffiliateBox({
  products,
  heading = "Modelos recomendados y verificados en Amazon",
  compact = false,
}: {
  products: ArticleProduct[];
  heading?: string;
  compact?: boolean;
}) {
  const [region, setRegion] = useState<AmazonStoreRegion>("ES");

  useEffect(() => {
    setRegion(detectUserAmazonRegion());
  }, []);

  if (!products || products.length === 0) return null;

  const storeLabel = region === "ES" ? "Amazon.es" : "Amazon.com";
  const tagLabel = region === "ES" ? AMAZON_TAG_ES : AMAZON_TAG_US;

  return (
    <section
      aria-label="Recomendaciones en Amazon"
      className="my-10 rounded-2xl border border-[#e5d5c6] bg-gradient-to-br from-[#fffdf9] via-[#faf4ed] to-[#f4e9de] p-5 sm:p-7 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8dacd] pb-4 mb-5">
        <div>
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#8c5a3c]">
            Selección Editorial Verificada
          </span>
          <h2 className="mt-0.5 font-serif-editorial text-xl sm:text-2xl font-bold text-[#1c1917]">
            {heading}
          </h2>
        </div>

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

      <div className={compact ? "grid gap-4 md:grid-cols-2" : "space-y-4"}>
        {products.map((prod, idx) => {
          const href = buildAmazonUrl(prod, region);
          return (
            <article
              key={`${prod.name}-${idx}`}
              className="rounded-xl border border-[#eadfd5] bg-white p-5 transition hover:border-[#c89d7c] hover:shadow-md"
            >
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
                      Ideal para: <span className="font-medium text-[#57534e]">{prod.idealFor}</span>
                    </p>
                  )}
                </div>

                <a
                  href={href}
                  target="_blank"
                  rel="nofollow sponsored noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#1c1917] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-[#8c5a3c]"
                >
                  <span>Ver en {storeLabel}</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>

              {prod.summary && (
                <p className="mt-3 text-sm leading-relaxed text-[#44403c]">{prod.summary}</p>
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

              {!compact && ((prod.pros && prod.pros.length > 0) || (prod.cons && prod.cons.length > 0)) && (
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
            </article>
          );
        })}
      </div>

      <p className="mt-4 text-[11px] text-[#78716c]">
        Enlaces de afiliado verificados hacia {storeLabel} ({tagLabel}). Comprar desde estas recomendaciones no supone ningún coste adicional para ti y financia nuestras pruebas independientes.
      </p>
    </section>
  );
}
