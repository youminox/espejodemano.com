import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ArticleCard from "@/components/ArticleCard";
import OpenChatButton from "@/components/OpenChatButton";
import { JsonLd } from "@/components/Breadcrumbs";
import MirrorOpticalSelector from "@/components/home/MirrorOpticalSelector";
import LightTempSlider from "@/components/home/LightTempSlider";
import AmazonAffiliateBox from "@/components/AmazonAffiliateBox";
import { DEFAULT_MIRROR_CATALOG } from "@/lib/amazon";
import {
  getCategories,
  getFeaturedVisualArticles,
  getPublishedArticles,
  getSiteStats,
} from "@/lib/content";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "EspejoDeMano.com — Guías y Comparativas de Espejos de Mano, LED y Aumento",
  description:
    "Especialistas en espejos de mano, espejos de maquillaje con luz LED CRI >90, aumento 5x/10x/20x, bolsillo, barbería y tocador. Comparativas reales y selector óptico.",
  alternates: { canonical: `${SITE_URL}/` },
};

const MARQUEE_ITEMS = [
  "Cristal plateado sin cobre 3 mm",
  "Aumento 5x · 10x · 15x · 20x sin mareo",
  "Luz LED 3000K / 4500K / 6000K",
  "Reproducción cromática CRI >92",
  "Batería recargable USB-C",
  "Espejos compactos de bolso y viaje",
  "Espejos de nuca para barbería y salón",
  "Análisis independientes en español",
];

const QUICK_WIN_GUIDES = [
  {
    href: "/curiosidades/que-significa-una-mano-en-el-espejo-descubre-su-misterio/",
    tag: "Óptica y Curiosidades",
    title: "Qué significa una mano en el espejo: óptica de condensación y simbolismo",
  },
  {
    href: "/espejos-de-mano/como-saber-si-un-espejo-es-de-dos-caras/",
    tag: "Seguridad Óptica",
    title: "Cómo saber si un espejo es de dos caras: prueba de la uña y luz",
  },
  {
    href: "/resenas/refleja-tu-belleza-descubre-el-espejo-zoeva-perfecto-para-ti/",
    tag: "Análisis de Marca",
    title: "Espejo Zoeva de mano y tocador: análisis óptico y alternativas",
  },
  {
    href: "/maquillaje-de-noche/maquillaje-de-noche-para-vestido-rojo/",
    tag: "Maquillaje de Noche",
    title: "Maquillaje de noche para vestido rojo: equilibrio de ojos, labios y luz",
  },
  {
    href: "/maquillaje-piel-madura/que-base-de-maquillaje-es-la-apropiada-para-la-piel-madura/",
    tag: "Piel Madura",
    title: "Qué base de maquillaje elegir en piel madura (50 y 60 años)",
  },
  {
    href: "/maquillaje-piel-sensible/que-tipo-de-crema-usar-para-piel-sensible/",
    tag: "Piel Sensible",
    title: "Qué crema hidratante usar antes del maquillaje en piel sensible",
  },
  {
    href: "/espejos-con-luz-led/mejores-espejos-de-mano-con-luz-led-maquillaje/",
    tag: "Luz LED",
    title: "Mejores espejos de mano con luz LED para maquillaje sin sombras",
  },
  {
    href: "/espejos-de-aumento/mejores-espejos-de-maquillaje-con-aumento/",
    tag: "Aumento Real",
    title: "Mejores espejos de maquillaje con aumento 5x, 10x y 15x",
  },
];

const HOME_FAQS = [
  {
    q: "¿Qué nivel de aumento (5x, 10x, 15x o 20x) conviene elegir en un espejo de mano?",
    a: "Para uso diario cómodo y campo visual amplio, 5x funciona perfectamente a 18–22 cm. Para depilación precisa de cejas, eyeliner o presbicia moderada, 10x enfocado a 8–12 cm es el estándar. Reserva 15x o 20x para tareas puntuales de 1–3 minutos muy cerca del cristal (5–7 cm).",
  },
  {
    q: "¿Por qué la luz LED de 4500K con CRI >90 evita fallar en el tono de la base?",
    a: "Las luces cálidas de baño amarillean el rostro y esconden cortes entre cara y cuello. Una luz frontal neutra de 4500K con CRI superior a 90 reproduce los subtonos rosados, neutros u oliva con fidelidad similar a la luz solar.",
  },
  {
    q: "¿Cómo evitar que un espejo de mano o bolsillo se oxide por los bordes?",
    a: "Aplica siempre el limpiador sin amoniaco sobre un paño de microfibra y nunca directamente sobre las juntas del marco. Secar el canto del cristal tras su uso en baños con vapor evita la corrosión negra del plateado.",
  },
  {
    q: "¿Qué tamaño de espejo de mano recomiendan para peluquería o barbería?",
    a: "Un formato grande a partir de 22 × 16 cm con cristal plano 1x sin distorsión y peso por debajo de 310 gramos permite enseñar degradados, coronilla y nuca con comodidad durante toda la jornada.",
  },
];

export default function HomePage() {
  const categories = getCategories();
  const published = getPublishedArticles();
  const visualFeatured = getFeaturedVisualArticles(20);
  const stats = getSiteStats();

  const catNameBySlug = new Map(categories.map((c) => [c.slug, c.name]));
  const countByCat = new Map<string, number>();
  for (const a of published) {
    countByCat.set(a.category, (countByCat.get(a.category) || 0) + 1);
  }

  // Latest active guides excluding those already in the visual gallery
  const visualPaths = new Set(visualFeatured.map((v) => v.path));
  const latestGuides = published.filter((a) => !visualPaths.has(a.path)).slice(0, 12);

  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      inLanguage: "es",
      description:
        "Guías técnicas, óptica de aumento, iluminación LED y comparativas de espejos de mano, bolsillo, barbería y tocador.",
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      email: "info@charlielingan.com",
    },
  ];

  return (
    <>
      <JsonLd data={schema} />
      <Header />

      <main>
        {/* Luminous Editorial Hero */}
        <section className="relative overflow-hidden border-b border-[#ebe0d5] bg-gradient-to-b from-[#fffdf9] via-[#faf3eb] to-[#fcfaf7]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-[#e9d2bd]/30 blur-3xl"
          />
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#e3d2c2] bg-white/90 px-3.5 py-1 text-xs font-extrabold uppercase tracking-[0.14em] text-[#8c5a3c]">
                ✦ Especialistas en Espejos de Mano y Óptica de Tocador
              </span>
              <h1 className="mt-5 font-serif-editorial text-4xl sm:text-5xl lg:text-[3.4rem] font-bold leading-[1.1] tracking-tight text-[#1c1917]">
                El espejo de mano exacto para tu vista, tu luz y tu tocador
              </h1>
              <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#57534e]">
                Comparamos cristales sin distorsión, aumentos reales (3x a 20x), temperatura LED (3000K–6000K)
                e índice CRI para que elijas con rigor espejos de mano, bolsillo, viaje, barbería y maquillaje.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <a
                  href="#galeria-destacada"
                  className="rounded-full bg-[#1c1917] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#8c5a3c] transition"
                >
                  Ver comparativas destacadas
                </a>
                <a
                  href="#selector-optico"
                  className="rounded-full border border-[#d8c6b6] bg-white px-6 py-3 text-sm font-bold text-[#292524] hover:border-[#8c5a3c] hover:text-[#8c5a3c] transition"
                >
                  Usar Selector Óptico
                </a>
                <OpenChatButton
                  label="Preguntar al Asesor IA"
                  className="rounded-full border border-[#e5d5c6] bg-[#f7ede3] px-5 py-3 text-sm font-bold text-[#7c4d31] hover:bg-[#efdecb]"
                />
              </div>

              <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-[#e8dbd0] pt-6 max-w-xl">
                <div>
                  <dt className="text-xs font-semibold text-[#78716c]">Guías activas</dt>
                  <dd className="mt-0.5 font-serif-editorial text-2xl font-bold text-[#1c1917]">
                    {stats.publishedCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-[#78716c]">Silos técnicos</dt>
                  <dd className="mt-0.5 font-serif-editorial text-2xl font-bold text-[#1c1917]">
                    {stats.categoriesCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-[#78716c]">Rigor óptico</dt>
                  <dd className="mt-0.5 font-serif-editorial text-2xl font-bold text-[#8c5a3c]">
                    CRI 90+
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Smooth 60fps Marquee Ribbon */}
          <div className="overflow-hidden border-t border-[#ebe0d5] bg-[#1c1917] py-3 text-xs font-semibold tracking-wider text-[#e8dcd0]">
            <div className="animate-edm-marquee">
              {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
                <span key={i} className="mx-6 inline-flex items-center gap-2 whitespace-nowrap">
                  <span className="text-[#d4a585]">✦</span>
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-7xl space-y-16 px-4 py-14 sm:px-6 lg:px-8">
          {/* Mandatory Home Visual Gallery (STRICTLY verified <100KB .webp articles, ZERO placeholders) */}
          {visualFeatured.length > 0 && (
            <section id="galeria-destacada" aria-label="Comparativas destacadas con fotografía real">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-[0.15em] text-[#8c5a3c]">
                    Selección Visual Verificada
                  </span>
                  <h2 className="mt-1 font-serif-editorial text-3xl sm:text-4xl font-bold text-[#1c1917]">
                    Mejores espejos de mano, LED y aumento analizados
                  </h2>
                </div>
                <Link
                  href="/espejos-de-mano/"
                  className="text-sm font-bold text-[#8c5a3c] hover:underline"
                >
                  Explorar todas las comparativas →
                </Link>
              </div>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visualFeatured.map((article) => (
                  <ArticleCard
                    key={article.path}
                    article={article}
                    categoryName={catNameBySlug.get(article.category)}
                    showImage
                  />
                ))}
              </div>
            </section>
          )}

          {/* Interactive Optical Mirror Selector */}
          <MirrorOpticalSelector />

          {/* Flagship Handheld & Makeup Mirrors Showcase (Amazon Creators API ES + US fallback) */}
          <AmazonAffiliateBox
            variant="showcase"
            eyebrow="Top 3 Espejos Estrella"
            heading="Espejos de mano y maquillaje más recomendados en Amazon"
            products={[
              DEFAULT_MIRROR_CATALOG.LED_RECHARGEABLE,
              DEFAULT_MIRROR_CATALOG.MAGNIFY_10X,
              DEFAULT_MIRROR_CATALOG.POCKET_LED,
            ]}
          />

          {/* 8 Strategic Silo Hubs */}
          <section aria-label="Categorías especializadas de espejos">
            <div className="mb-7">
              <span className="text-xs font-extrabold uppercase tracking-[0.15em] text-[#8c5a3c]">
                Arquitectura por Silos Temáticos
              </span>
              <h2 className="mt-1 font-serif-editorial text-3xl font-bold text-[#1c1917]">
                Explora por tipo de espejo y necesidad visual
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {categories.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/${cat.slug}/`}
                  className="group rounded-2xl border border-[#e8ddd3] bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-[#b67f5e] hover:shadow-md flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8c5a3c]">
                        {countByCat.get(cat.slug) || 0} guías
                      </span>
                      <span className="text-[#c89d7c] transition group-hover:translate-x-1">→</span>
                    </div>
                    <h3 className="mt-2 font-serif-editorial text-xl font-bold text-[#1c1917] group-hover:text-[#8c5a3c] transition">
                      {cat.name}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-[#78716c]">{cat.short}</p>
                    <p className="mt-2.5 text-xs leading-relaxed text-[#57534e] line-clamp-3">
                      {cat.intro}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Interactive 3000K / 4500K / 6000K Light Temperature Comparator */}
          <LightTempSlider />

          {/* Latest Editorial & Optical Guides */}
          <section aria-label="Guías técnicas y análisis recientes">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-[0.15em] text-[#8c5a3c]">
                  Biblioteca Técnica Activa
                </span>
                <h2 className="mt-1 font-serif-editorial text-3xl font-bold text-[#1c1917]">
                  Guías ópticas, mantenimiento y rutinas de tocador
                </h2>
              </div>
              <Link
                href="/cuidado-y-optica-espejos/"
                className="text-sm font-bold text-[#8c5a3c] hover:underline"
              >
                Ver guías de óptica →
              </Link>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {latestGuides.map((article) => (
                <ArticleCard
                  key={article.path}
                  article={article}
                  categoryName={catNameBySlug.get(article.category)}
                />
              ))}
            </div>
          </section>

          {/* Direct 1-Click Links to Top GSC Traffic & Quick-Win Guides */}
          <section aria-label="Consultas más buscadas por nuestros lectores" className="rounded-3xl border border-[#e8ddd3] bg-[#faf5ef] p-6 sm:p-9">
            <div className="mb-6">
              <span className="text-xs font-extrabold uppercase tracking-[0.15em] text-[#8c5a3c]">
                Destacadas en Buscadores
              </span>
              <h2 className="mt-1 font-serif-editorial text-2xl sm:text-3xl font-bold text-[#1c1917]">
                Consultas más buscadas por nuestros lectores
              </h2>
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {QUICK_WIN_GUIDES.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group rounded-2xl border border-[#e7dcd1] bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[#b67f5e] hover:shadow-sm flex flex-col justify-between gap-2"
                >
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#8c5a3c]">
                      {item.tag}
                    </span>
                    <h3 className="mt-1.5 text-sm font-bold leading-snug text-[#1c1917] group-hover:text-[#8c5a3c] transition">
                      {item.title}
                    </h3>
                  </div>
                  <span className="text-xs font-semibold text-[#b67f5e] group-hover:translate-x-0.5 transition">
                    Leer guía →
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* Home FAQs */}
          <section className="rounded-3xl border border-[#e8ddd3] bg-white p-6 sm:p-9">
            <h2 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#1c1917]">
              Dudas habituales antes de comprar un espejo de mano
            </h2>
            <div className="mt-5 divide-y divide-[#f0e6dc]">
              {HOME_FAQS.map((f, i) => (
                <details key={i} className="group py-4" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-[#1c1917] hover:text-[#8c5a3c]">
                    <span>{f.q}</span>
                    <span className="text-[#b67f5e] text-lg transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#57534e]">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}
