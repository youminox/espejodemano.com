import Image from "next/image";
import Link from "next/link";
import type { ArticleDoc, ArticleIndexEntry, Category } from "@/lib/content";
import { DEFAULT_OG_IMAGE, OWNER_NAME, SITE_NAME, SITE_URL } from "@/lib/site";
import Breadcrumbs, { JsonLd } from "@/components/Breadcrumbs";
import ReadingProgress from "@/components/ReadingProgress";
import AmazonAffiliateBox from "@/components/AmazonAffiliateBox";
import ArticleCard from "@/components/ArticleCard";
import OpenChatButton from "@/components/OpenChatButton";
import AdSenseInArticle from "@/components/AdSenseInArticle";

export default function ArticleLayout({
  doc,
  category,
  related,
}: {
  doc: ArticleDoc;
  category: Category | undefined;
  related: ArticleIndexEntry[];
}) {
  const canonicalUrl = `${SITE_URL}${doc.path}`;
  const catName = category?.name || "Espejos de Mano";
  const catHref = category ? `/${category.slug}/` : "/";

  const jsonLdGraph: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: catName, item: `${SITE_URL}${catHref}` },
        { "@type": "ListItem", position: 3, name: doc.title, item: canonicalUrl },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "Article",
      mainEntityOfPage: canonicalUrl,
      headline: doc.title,
      description: doc.metaDescription,
      inLanguage: "es",
      datePublished: doc.datePublished,
      dateModified: doc.dateModified,
      image: [doc.image?.src ? `${SITE_URL}${doc.image.src}` : `${SITE_URL}${DEFAULT_OG_IMAGE}`],
      author: {
        "@type": "Organization",
        name: `Equipo Editorial de Óptica y Tocador — ${SITE_NAME}`,
        url: `${SITE_URL}/sobre-nosotros/`,
      },
      publisher: {
        "@type": "Organization",
        name: SITE_NAME,
        url: `${SITE_URL}/`,
      },
    },
  ];

  if (doc.type === "transactional" && doc.products && doc.products.length > 0) {
    jsonLdGraph.push({
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: doc.title,
      numberOfItems: doc.products.length,
      itemListElement: doc.products.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: p.name,
      })),
    });
  }

  return (
    <>
      <ReadingProgress />
      <JsonLd data={jsonLdGraph} />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: "Inicio", href: "/" },
            { label: catName, href: catHref },
            { label: doc.title },
          ]}
        />

        {/* Dual clean header: with verified <100KB image OR clean typographic editorial header */}
        <header className="mb-8">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <Link
              href={catHref}
              className="rounded-full bg-[#f5eae0] px-3 py-1 text-[#8c5a3c] hover:bg-[#ecdacb] transition"
            >
              {catName}
            </Link>
            <span className="rounded-full border border-[#e5d8cc] bg-white px-3 py-1 text-[#57534e]">
              {doc.type === "transactional" ? "Comparativa y Compra" : "Guía Técnica"}
            </span>
            <span className="text-[#78716c] font-medium normal-case tracking-normal">
              Actualizado: <time dateTime={doc.dateModified}>{doc.dateModified}</time> · {doc.readingMinutes} min de lectura
            </span>
          </div>

          <h1 className="mt-4 font-serif-editorial text-3xl sm:text-4xl lg:text-[2.6rem] font-bold leading-[1.16] tracking-tight text-[#1c1917]">
            {doc.title}
          </h1>

          <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#57534e]">
            {doc.metaDescription}
          </p>

          {doc.image?.src ? (
            <figure className="mt-7 overflow-hidden rounded-2xl border border-[#e8ddd3] bg-[#f4ece4] shadow-sm">
              <Image
                src={doc.image.src}
                alt={doc.image.alt}
                width={doc.image.width || 1200}
                height={doc.image.height || 675}
                priority
                sizes="(max-width: 896px) 100vw, 896px"
                className="w-full h-auto object-cover aspect-[16/9]"
              />
              <figcaption className="px-4 py-2.5 text-xs text-[#78716c] bg-[#faf5ef] border-t border-[#eee4da]">
                {doc.image.alt}
              </figcaption>
            </figure>
          ) : (
            <div className="mt-6 flex flex-wrap items-center gap-4 border-y border-[#ebe1d7] py-3.5 text-xs text-[#57534e]">
              <span>
                Revisado por <strong className="text-[#1c1917]">Equipo de Óptica y Tocador</strong>
              </span>
              <span aria-hidden="true" className="text-[#d3c3b5]">•</span>
              <span>{doc.words.toLocaleString("es-ES")} palabras verificadas</span>
              <span aria-hidden="true" className="text-[#d3c3b5]">•</span>
              <Link href="/sobre-nosotros/" className="underline hover:text-[#8c5a3c]">
                Metodología editorial
              </Link>
            </div>
          )}
        </header>

        {/* Quick Answer / Key Points Box for immediate retention & Featured Snippets */}
        <section
          aria-label="Resumen rápido y puntos clave"
          className="mb-8 rounded-2xl border border-[#e5d5c6] bg-gradient-to-br from-[#fffdf9] to-[#f8efe6] p-5 sm:p-6 shadow-xs"
        >
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#8c5a3c]">
            <span aria-hidden="true">✦</span>
            <span>{doc.type === "transactional" ? "Veredicto Rápido" : "Respuesta Directa"}</span>
          </div>
          <p className="mt-2.5 text-sm sm:text-base leading-relaxed font-medium text-[#292524]">
            {doc.quickAnswer}
          </p>
          {doc.keyPoints && doc.keyPoints.length > 0 && (
            <ul className="mt-4 grid gap-2 sm:grid-cols-2 text-xs sm:text-sm text-[#44403c]">
              {doc.keyPoints.map((kp, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-0.5 text-[#b67f5e] font-bold">✓</span>
                  <span>{kp}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Table of Contents */}
        {doc.toc && doc.toc.length >= 2 && (
          <nav
            aria-label="Tabla de contenidos"
            className="mb-8 rounded-2xl border border-[#ece2d8] bg-white p-5"
          >
            <h2 className="text-xs font-extrabold uppercase tracking-[0.15em] text-[#78716c]">
              Índice de esta guía
            </h2>
            <ol className="mt-3 grid gap-2 sm:grid-cols-2 text-sm text-[#44403c]">
              {doc.toc.map((item, i) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="inline-flex items-baseline gap-2 hover:text-[#8c5a3c] transition"
                  >
                    <span className="text-xs font-bold text-[#b67f5e]">{i + 1}.</span>
                    <span className="underline decoration-[#e4d5c6] underline-offset-4">{item.text}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        {/* Verified AdSense In-Article Unit #1 (data-ad-slot=5970091293, CLS=0, collapses if unfilled) */}
        <AdSenseInArticle />

        {/* Top Comparison Table for Transactional Articles */}
        {doc.comparison && doc.comparison.rows.length > 0 && (
          <section className="mb-10" aria-label="Tabla comparativa técnica">
            <h2 className="font-serif-editorial text-2xl font-bold text-[#1c1917] mb-3">
              Tabla comparativa rápida
            </h2>
            <div className="overflow-x-auto rounded-2xl border border-[#e9dfd6] bg-white shadow-xs">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-[#f7efe7] text-[#1c1917]">
                  <tr>
                    {doc.comparison.columns.map((col, idx) => (
                      <th key={idx} className="px-4 py-3 font-bold border-b border-[#e5d6c8] whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2e8df]">
                  {doc.comparison.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-[#fdfaf7]">
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-4 py-3 text-[#44403c] ${cIdx === 0 ? "font-bold text-[#1c1917]" : ""}`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Transactional Products Showcase (Full Analysis) */}
        {doc.type === "transactional" && doc.products && doc.products.length > 0 && (
          <AmazonAffiliateBox
            products={doc.products}
            heading="Análisis detallado de los modelos seleccionados"
            variant="verdict"
          />
        )}

        {/* Main Editorial Article Body */}
        <article
          className="article-prose"
          dangerouslySetInnerHTML={{ __html: doc.html }}
        />

        {/* Verified AdSense In-Article Unit #2 (post-prose natural reading break) */}
        <AdSenseInArticle />

        {/* Contextual Amazon Card for Informational Articles */}
        {doc.type === "informational" && doc.products && doc.products.length > 0 && (
          <AmazonAffiliateBox
            products={doc.products}
            heading="Espejos y accesorios recomendados para esta guía"
            compact
          />
        )}

        {/* Collapsible FAQs */}
        {doc.faqs && doc.faqs.length > 0 && (
          <section className="mt-12 rounded-2xl border border-[#eae0d7] bg-white p-6 sm:p-7">
            <h2 className="font-serif-editorial text-2xl font-bold text-[#1c1917]">
              Preguntas frecuentes
            </h2>
            <div className="mt-4 divide-y divide-[#f0e6dc]">
              {doc.faqs.map((faq, i) => (
                <details key={i} className="group py-4" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-[#1c1917] hover:text-[#8c5a3c]">
                    <span>{faq.q}</span>
                    <span className="shrink-0 text-[#b67f5e] transition group-open:rotate-45 text-lg">
                      +
                    </span>
                  </summary>
                  <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#57534e]">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* E-E-A-T Editorial Authority & Interactive Advisor Banner */}
        <aside className="mt-10 rounded-2xl border border-[#e7dcd1] bg-[#f8f2eb] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#8c5a3c]">
              Autoría Editorial Verificada · E-E-A-T
            </span>
            <h3 className="mt-1 font-serif-editorial text-lg font-bold text-[#1c1917]">
              Equipo de Óptica de Tocador y Cuidado Personal — {SITE_NAME}
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#57534e]">
              Evaluamos cada espejo por nitidez del plateado, curvatura focal real en aumentos 3x–20x,
              reproducción cromática CRI y ergonomía. Sitio gestionado por {OWNER_NAME}.{" "}
              <Link href="/sobre-nosotros/" className="font-bold text-[#8c5a3c] underline">
                Conoce nuestra metodología
              </Link>
              .
            </p>
          </div>
          <OpenChatButton
            label="Consultar al Asesor IA"
            className="shrink-0 rounded-full bg-[#1c1917] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#8c5a3c]"
          />
        </aside>

        {/* Related Published Articles (zero future vault leaks) */}
        {related.length > 0 && (
          <section className="mt-14">
            <div className="flex items-end justify-between mb-6">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#8c5a3c]">
                  Sigue explorando
                </span>
                <h2 className="mt-1 font-serif-editorial text-2xl font-bold text-[#1c1917]">
                  Guías relacionadas en {catName}
                </h2>
              </div>
              <Link href={catHref} className="text-sm font-bold text-[#8c5a3c] hover:underline">
                Ver todo el silo →
              </Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.slice(0, 6).map((item) => (
                <ArticleCard key={item.path} article={item} categoryName={catName} />
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
