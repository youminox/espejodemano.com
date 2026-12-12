import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getCategories } from "@/lib/content";

export default function NotFound() {
  const categories = getCategories();

  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <span className="inline-block rounded-full bg-[#f6ece2] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.14em] text-[#8c5a3c]">
          Error 404
        </span>
        <h1 className="mt-4 font-serif-editorial text-4xl font-bold text-[#1c1917]">
          No encontramos esta página
        </h1>
        <p className="mt-3 text-base text-[#57534e]">
          La guía que buscas puede haber sido consolidada o eliminada en nuestra última revisión editorial.
          Explora cualquiera de nuestros silos actualizados:
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-2.5">
          {categories.map((c) => (
            <Link
              key={c.slug}
              href={`/${c.slug}/`}
              className="rounded-full border border-[#e3d5c8] bg-white px-4 py-2 text-xs font-bold text-[#44403c] hover:border-[#8c5a3c] hover:text-[#8c5a3c]"
            >
              {c.name}
            </Link>
          ))}
        </div>

        <div className="mt-8">
          <Link
            href="/"
            className="inline-flex rounded-full bg-[#1c1917] px-6 py-3 text-sm font-bold text-white hover:bg-[#8c5a3c]"
          >
            Volver al inicio
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
