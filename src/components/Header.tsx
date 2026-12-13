import Link from "next/link";
import { getCategories } from "@/lib/content";
import OpenChatButton from "@/components/OpenChatButton";

const NAV_LABELS: Record<string, string> = {
  "espejos-de-mano": "Espejos de Mano",
  "espejos-con-luz-led": "Con Luz LED",
  "espejos-de-aumento": "De Aumento",
  "espejos-de-bolsillo": "De Bolsillo",
  "espejos-barberia-peluqueria": "Barbería",
  "espejos-vintage-decorativos": "Vintage",
};

export default function Header() {
  const categories = getCategories();
  const topNav = categories.slice(0, 6);

  return (
    <header className="sticky top-0 z-40 border-b border-[#ece2d8] bg-[#fcfaf7]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1c1917] text-[#f4e4d7] shadow-sm transition group-hover:scale-105">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
              <circle cx="12" cy="9" r="6" />
              <path d="M9.5 6.5L12 4M9 10L14 5" strokeLinecap="round" />
              <path d="M12 15v6" strokeLinecap="round" strokeWidth={2.4} />
            </svg>
          </span>
          <div className="leading-tight">
            <span className="block font-serif-editorial text-lg font-bold tracking-tight text-[#1c1917]">
              EspejoDeMano<span className="text-[#b67f5e]">.com</span>
            </span>
            <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#78716c]">
              Óptica, Luz LED y Tocador
            </span>
          </div>
        </Link>

        <nav aria-label="Navegación principal" className="hidden lg:flex items-center gap-5 text-sm font-medium text-[#44403c]">
          {topNav.map((cat) => (
            <Link
              key={cat.slug}
              href={`/${cat.slug}/`}
              className="hover:text-[#8c5a3c] transition whitespace-nowrap"
            >
              {NAV_LABELS[cat.slug] || cat.name}
            </Link>
          ))}
          <Link href="/tocador-y-maquillaje/" className="hover:text-[#8c5a3c] transition whitespace-nowrap">
            Tocador
          </Link>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/#selector-optico"
            className="hidden sm:inline-flex items-center rounded-full border border-[#dfd1c4] bg-white px-3.5 py-1.5 text-xs font-bold text-[#292524] hover:border-[#b67f5e] hover:text-[#8c5a3c] transition"
          >
            Selector Óptico
          </Link>
          <OpenChatButton
            label="Asesor IA"
            className="rounded-full bg-[#1c1917] px-4 py-1.5 text-xs font-bold text-[#fcfaf7] shadow-sm hover:bg-[#3a312c]"
          />
        </div>
      </div>

      {/* Horizontal mobile category ribbon */}
      <div className="lg:hidden overflow-x-auto border-t border-[#f1e9e1] bg-[#fcfaf7]/95">
        <div className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#57534e] w-max">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/${cat.slug}/`}
              className="rounded-full border border-[#e7dcd1] bg-white px-3 py-1 hover:border-[#b67f5e] hover:text-[#8c5a3c] whitespace-nowrap"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
}
