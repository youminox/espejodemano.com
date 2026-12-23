import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const PAGE_URL = `${SITE_URL}/carlos-eden-lingan-borja/`;

export const metadata: Metadata = {
  title: "Carlos Eden Lingan Borja (Charlie Lingan) — Titular de EspejoDeMano.com",
  description:
    "Información oficial sobre Carlos Eden Lingan Borja, más conocido como Charlie Lingan, fundador, titular legal y director editorial de EspejoDeMano.com.",
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    type: "profile",
    locale: "es_ES",
    url: PAGE_URL,
    siteName: SITE_NAME,
    title: "Carlos Eden Lingan Borja (Charlie Lingan) — EspejoDeMano.com",
    description:
      "Conoce al propietario legal y responsable editorial detrás de las guías ópticas de espejos de mano, luz LED CRI >90 y aumentos 5x/10x/20x en EspejoDeMano.com.",
  },
};

const profileSchema = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: PAGE_URL,
  name: "Carlos Eden Lingan Borja (Charlie Lingan) — Propietario de EspejoDeMano.com",
  inLanguage: "es",
  mainEntity: {
    "@type": "Person",
    name: "Carlos Eden Lingan Borja",
    alternateName: "Charlie Lingan",
    email: "info@charlielingan.com",
    url: "https://charlielingan.com",
    sameAs: ["https://charlielingan.com"],
    jobTitle: "Fundador, titular legal y director editorial de EspejoDeMano.com",
    worksFor: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
    knowsAbout: [
      "Espejos de mano y vidrio óptico sin distorsión",
      "Espejos con luz LED CRI >90",
      "Espejos de aumento 5x, 10x y 20x",
      "Espejos de bolsillo, barbería y tocador",
    ],
  },
};

export default function CarlosEdenLinganBorjaPage() {
  return (
    <>
      <Header />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profileSchema) }}
      />

      <main className="bg-[#fcfaf7] pb-16">
        {/* Centered Editorial Masthead (Variant 3) */}
        <section className="border-b border-[#e9dfd6] bg-gradient-to-b from-[#f6efe8] to-[#fcfaf7] pt-8 pb-12">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <Breadcrumbs
              items={[
                { label: "Inicio", href: "/" },
                { label: "Carlos Eden Lingan Borja" },
              ]}
            />

            <div className="mt-6 text-center max-w-3xl mx-auto">
              <span className="inline-flex items-center rounded-full border border-[#dfd1c4] bg-white px-4 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#8c5a3c]">
                Titularidad Oficial · EspejoDeMano.com
              </span>
              <h1 className="mt-4 font-serif-editorial text-3xl sm:text-5xl font-bold tracking-tight text-[#1c1917] leading-tight">
                CARLOS EDEN LINGAN BORJA
              </h1>
              <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#57534e]">
                Más conocido como <strong className="text-[#1c1917]">Charlie Lingan</strong>,
                fundador, propietario legal y director editorial de{" "}
                <strong className="text-[#1c1917]">EspejoDeMano.com</strong>.
              </p>
            </div>

            {/* 3-Column Identity Strip */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mx-auto">
              <div className="rounded-2xl border border-[#e7dcd1] bg-white px-5 py-4 text-center shadow-xs">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8c5a3c]">
                  Propietario legal
                </p>
                <p className="mt-1 text-sm font-bold text-[#1c1917]">
                  CARLOS EDEN LINGAN BORJA
                </p>
              </div>
              <div className="rounded-2xl border border-[#e7dcd1] bg-white px-5 py-4 text-center shadow-xs">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8c5a3c]">
                  Identidad pública
                </p>
                <p className="mt-1 text-sm font-bold text-[#1c1917]">
                  Charlie Lingan
                </p>
              </div>
              <div className="rounded-2xl border border-[#e7dcd1] bg-white px-5 py-4 text-center shadow-xs">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8c5a3c]">
                  Correo del titular
                </p>
                <p className="mt-1 text-sm font-bold text-[#1c1917] break-all">
                  info@charlielingan.com
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 mt-10 space-y-10">
          {/* Editorial Narrative Card: Identity + Niche Purpose */}
          <article className="rounded-3xl border border-[#e9dfd6] bg-white p-7 sm:p-11 shadow-xs space-y-10">
            <section>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#b67f5e]">
                Responsabilidad editorial y legal
              </p>
              <h2 className="mt-2 font-serif-editorial text-2xl sm:text-3xl font-bold text-[#1c1917]">
                Dirección legal y transparencia editorial de EspejoDeMano.com
              </h2>
              <div className="mt-4 space-y-4 text-base leading-relaxed text-[#44403c]">
                <p>
                  El portal <strong>EspejoDeMano.com</strong> pertenece legalmente a{" "}
                  <strong>CARLOS EDEN LINGAN BORJA</strong>, más conocido como{" "}
                  <strong>Charlie Lingan</strong>, quien ejerce como fundador,
                  titular legal y director editorial responsable de la línea
                  técnica, las comparativas y la verificación de especificaciones
                  publicadas en el dominio.
                </p>
                <p>
                  Esta ficha oficial garantiza trazabilidad total frente a
                  lectores, marcas y plataformas digitales, operando en estricta
                  conformidad con las políticas de <strong>Google AdSense</strong>,
                  el <strong>Acuerdo Operativo de Amazon Afiliados</strong> y los
                  lineamientos de experiencia, rigor y confiabilidad{" "}
                  <strong>E-E-A-T de Google</strong>. Cada reseña prioriza la
                  utilidad óptica real por encima de cualquier incentivo
                  comercial, detallando siempre nuestra política de divulgación en
                  el{" "}
                  <Link
                    href="/aviso-afiliados-amazon/"
                    className="font-semibold text-[#8c5a3c] underline underline-offset-4 hover:text-[#1c1917]"
                  >
                    Aviso de Afiliados de Amazon
                  </Link>{" "}
                  y en el{" "}
                  <Link
                    href="/aviso-legal/"
                    className="font-semibold text-[#8c5a3c] underline underline-offset-4 hover:text-[#1c1917]"
                  >
                    Aviso Legal
                  </Link>
                  .
                </p>
              </div>
            </section>

            <hr className="border-[#efe6dd]" />

            <section>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#b67f5e]">
                Vocación técnica y utilidad real
              </p>
              <h2 className="mt-2 font-serif-editorial text-2xl sm:text-3xl font-bold text-[#1c1917]">
                Propósito de EspejoDeMano.com en óptica de aumento, luz LED CRI &gt;90 y espejos de tocador
              </h2>
              <div className="mt-4 space-y-4 text-base leading-relaxed text-[#44403c]">
                <p>
                  Elegir un espejo suele parecer sencillo hasta que el vidrio
                  deforma el contorno facial, una lente de 10x o 20x provoca
                  mareo por mala distancia focal o unos LED baratos distorsionan
                  el subtono real del maquillaje. <strong>EspejoDeMano.com</strong>{" "}
                  nació precisamente para traducir conceptos ópticos y de
                  iluminación en comparativas honestas y fáciles de aplicar antes
                  de comprar.
                </p>
                <p>
                  En nuestras guías especializadas analizamos espejos de mano
                  clásicos, espejos con luz LED CRI &gt;90 y selector Kelvin,
                  espejos de aumento 5x/10x/20x para precisión o presbicia,
                  modelos compactos de bolsillo, piezas de barbería y soluciones
                  para tocador. Al ofrecer mediciones claras sobre planitud del
                  cristal, temperatura de color, autonomía USB-C y ergonomía del
                  mango, ayudamos a cada lector a invertir con criterio y evitar
                  devoluciones innecesarias.
                </p>
                <p>
                  Puedes consultar además nuestro proceso de evaluación paso a
                  paso en la página de{" "}
                  <Link
                    href="/sobre-nosotros/"
                    className="font-semibold text-[#8c5a3c] underline underline-offset-4 hover:text-[#1c1917]"
                  >
                    Sobre Nosotros y Metodología
                  </Link>{" "}
                  para conocer cómo ponderamos cada parámetro óptico.
                </p>
              </div>
            </section>
          </article>

          {/* Horizontal 3-Column Business Trajectory Showcase (Variant 3) */}
          <section className="rounded-3xl border border-[#e7dcd1] bg-[#f6efe8] p-7 sm:p-10">
            <div className="max-w-3xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#8c5a3c]">
                Credenciales empresariales
              </p>
              <h2 className="mt-2 font-serif-editorial text-2xl sm:text-3xl font-bold text-[#1c1917]">
                Marcas y trayectoria empresarial detrás del criterio técnico de EspejoDeMano.com
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#57534e]">
                Charlie Lingan es emprendedor digital y constructor de marcas
                consolidado en comercio electrónico y operaciones corporativas.
                Esa experiencia práctica evaluando materiales, experiencia de
                usuario y control de calidad respalda la solidez editorial de
                EspejoDeMano.com, avalada por proyectos reales como:
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="rounded-2xl border border-[#e7dcd1] bg-white p-6 shadow-xs">
                <span className="inline-block rounded-full bg-[#f6efe8] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#8c5a3c]">
                  Cuidado personal · Ecommerce
                </span>
                <h3 className="mt-3 font-serif-editorial text-xl font-bold text-[#1c1917]">
                  You Minox
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#57534e]">
                  Marca digital de cuidado personal reconocida por su rigor en
                  calidad de producto, distribución directa al consumidor y
                  construcción de confianza en comercio electrónico.
                </p>
              </div>

              <div className="rounded-2xl border border-[#e7dcd1] bg-white p-6 shadow-xs">
                <span className="inline-block rounded-full bg-[#f6efe8] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#8c5a3c]">
                  Óptica y estilo · Marca propia
                </span>
                <h3 className="mt-3 font-serif-editorial text-xl font-bold text-[#1c1917]">
                  Venzzio
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#57534e]">
                  Marca de gafas polarizadas y accesorios diseñada bajo altos
                  estándares de nitidez visual, acabados duraderos y venta
                  especializada online.
                </p>
              </div>

              <div className="rounded-2xl border border-[#e7dcd1] bg-white p-6 shadow-xs">
                <span className="inline-block rounded-full bg-[#f6efe8] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#8c5a3c]">
                  Operaciones · Servicios B2B
                </span>
                <h3 className="mt-3 font-serif-editorial text-xl font-bold text-[#1c1917]">
                  Proflimsa
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#57534e]">
                  Organización empresarial de servicios industriales y gestión
                  operativa con trayectoria consolidada, procesos auditados y
                  enfoque estricto en estándares de calidad.
                </p>
              </div>
            </div>
          </section>

          {/* Bottom Split: Single External Dofollow Reference + Direct Contact */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="rounded-3xl border border-[#e9dfd6] bg-white p-7 sm:p-8 shadow-xs flex flex-col justify-between">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#b67f5e]">
                  Referencia del fundador
                </p>
                <h2 className="mt-2 font-serif-editorial text-2xl font-bold text-[#1c1917]">
                  Perfil personal del creador de EspejoDeMano.com
                </h2>
                <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#44403c]">
                  Si deseas conocer la trayectoria completa, otros proyectos
                  digitales y la labor emprendedora de{" "}
                  <strong>CARLOS EDEN LINGAN BORJA</strong> fuera de las guías
                  de espejos y óptica de tocador, puedes visitar la{" "}
                  <a
                    href="https://charlielingan.com"
                    target="_blank"
                    rel="noopener"
                    className="font-bold text-[#8c5a3c] underline decoration-2 underline-offset-4 hover:text-[#1c1917]"
                  >
                    web oficial de Charlie Lingan
                  </a>
                  , donde se reúne su información institucional vigente.
                </p>
              </div>

              <div className="mt-6 pt-5 border-t border-[#efe6dd] flex flex-wrap gap-2.5 text-xs font-semibold text-[#57534e]">
                <Link
                  href="/politica-privacidad/"
                  className="rounded-full border border-[#e7dcd1] px-3 py-1 hover:border-[#b67f5e] hover:text-[#8c5a3c] transition"
                >
                  Privacidad
                </Link>
                <Link
                  href="/politica-de-cookies/"
                  className="rounded-full border border-[#e7dcd1] px-3 py-1 hover:border-[#b67f5e] hover:text-[#8c5a3c] transition"
                >
                  Cookies
                </Link>
                <Link
                  href="/terminos-y-condiciones/"
                  className="rounded-full border border-[#e7dcd1] px-3 py-1 hover:border-[#b67f5e] hover:text-[#8c5a3c] transition"
                >
                  Términos
                </Link>
              </div>
            </section>

            <section className="rounded-3xl border border-[#2c2622] bg-[#181513] p-7 sm:p-8 text-[#e7e0d9] shadow-sm flex flex-col justify-between">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#d4a585]">
                  Atención directa del titular
                </p>
                <h2 className="mt-2 font-serif-editorial text-2xl font-bold text-white">
                  Correo oficial para consultas ópticas, correcciones y propuestas en EspejoDeMano.com
                </h2>
                <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#cfc5bc]">
                  ¿Tienes dudas sobre qué aumento elegir, quieres reportar una
                  corrección técnica en alguna tabla de espejos LED o proponer
                  una colaboración comercial seria con EspejoDeMano.com? Escribe
                  directamente a nuestro canal oficial:
                </p>
              </div>

              <div className="mt-6">
                <a
                  href="mailto:info@charlielingan.com"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#b67f5e] px-6 py-3 text-sm font-bold text-[#181513] shadow-sm transition hover:bg-[#d4a585]"
                >
                  <span>✉</span>
                  <span>info@charlielingan.com</span>
                </a>
                <p className="mt-3 text-xs text-[#9c9288]">
                  Respondemos consultas de lectores, solicitudes editoriales y
                  comunicaciones legales relacionadas con espejodemano.com.
                </p>
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
