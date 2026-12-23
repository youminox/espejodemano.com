import Link from "next/link";
import { getCategories } from "@/lib/content";
import { OWNER_CITY, OWNER_EMAIL, OWNER_NAME, SITE_NAME } from "@/lib/site";

export default function Footer() {
  const categories = getCategories();

  return (
    <footer className="mt-20 border-t border-[#e7dcd1] bg-[#181513] text-[#e7e0d9]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#b67f5e] text-[#181513] font-bold">
                E
              </span>
              <span className="font-serif-editorial text-xl font-bold text-white">
                EspejoDeMano<span className="text-[#d4a585]">.com</span>
              </span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-[#b7ada4]">
              Guía independiente en español especializada en espejos de mano, óptica de aumento 3x–20x,
              iluminación LED de alto CRI, espejos de bolsillo, barbería y organización de tocador.
            </p>
            <p className="mt-4 text-xs text-[#9c9288]">
              {OWNER_CITY} ·{" "}
              <a href={`mailto:${OWNER_EMAIL}`} className="underline hover:text-white">
                {OWNER_EMAIL}
              </a>
            </p>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#d4a585]">
              Silos de Espejos
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#cfc5bc]">
              {categories.slice(0, 4).map((c) => (
                <li key={c.slug}>
                  <Link href={`/${c.slug}/`} className="hover:text-white transition">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#d4a585]">
              Especialidades y Óptica
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#cfc5bc]">
              {categories.slice(4).map((c) => (
                <li key={c.slug}>
                  <Link href={`/${c.slug}/`} className="hover:text-white transition">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#d4a585]">
              Transparencia y Legal
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#cfc5bc]">
              <li>
                <Link href="/sobre-nosotros/" className="hover:text-white transition">
                  Sobre Nosotros y Metodología
                </Link>
              </li>
              <li>
                <Link href="/contacto/" className="hover:text-white transition">
                  Contacto
                </Link>
              </li>
              <li>
                <Link href="/aviso-afiliados-amazon/" className="hover:text-white transition">
                  Aviso de Afiliados de Amazon
                </Link>
              </li>
              <li>
                <Link href="/aviso-legal/" className="hover:text-white transition">
                  Aviso Legal
                </Link>
              </li>
              <li>
                <Link href="/politica-privacidad/" className="hover:text-white transition">
                  Política de Privacidad
                </Link>
              </li>
              <li>
                <Link href="/politica-de-cookies/" className="hover:text-white transition">
                  Política de Cookies
                </Link>
              </li>
              <li>
                <Link href="/terminos-y-condiciones/" className="hover:text-white transition">
                  Términos y Condiciones
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-[#2c2622] pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#9c9288]">
          <p>
            © {new Date().getFullYear()} {SITE_NAME} · Esta web es Propiedad de{" "}
            <Link
              href="/carlos-eden-lingan-borja/"
              className="font-semibold text-[#d4a585] underline underline-offset-4 hover:text-white transition"
            >
              CARLOS EDEN LINGAN BORJA
            </Link>
            .
          </p>
          <p>
            Participamos en el Programa de Afiliados de Amazon (amazon.es / amazon.com): algunos enlaces pueden generar comisión sin coste extra para ti.
          </p>
        </div>
      </div>
    </footer>
  );
}
