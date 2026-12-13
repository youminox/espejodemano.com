import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import ArticleCard from "@/components/ArticleCard";
import Pagination from "@/components/Pagination";
import { getCategoryBySlug, getPaginatedCategoryArticles } from "@/lib/content";
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 86400;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ categoria: string; num: string }>;
}): Promise<Metadata> {
  const { categoria, num } = await params;
  const cat = getCategoryBySlug(categoria);
  const pageNum = parseInt(num, 10);
  if (!cat || !Number.isFinite(pageNum) || pageNum < 2) {
    return { title: "No encontrado", robots: { index: false, follow: true } };
  }

  return {
    title: `${cat.name} — Página ${pageNum}`,
    description: `${cat.intro} Página ${pageNum} del archivo temático.`,
    alternates: { canonical: `${SITE_URL}/${cat.slug}/page/${pageNum}/` },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    openGraph: {
      type: "website",
      url: `${SITE_URL}/${cat.slug}/page/${pageNum}/`,
      title: `${cat.name} — Página ${pageNum} | ${SITE_NAME}`,
      description: `${cat.intro} Página ${pageNum} del archivo temático.`,
      images: [
        {
          url: `${SITE_URL}${DEFAULT_OG_IMAGE}`,
          width: 1200,
          height: 675,
          alt: `${cat.name} — ${SITE_NAME}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${cat.name} — Página ${pageNum}`,
      description: `${cat.intro} Página ${pageNum} del archivo temático.`,
      images: [`${SITE_URL}${DEFAULT_OG_IMAGE}`],
    },
  };
}

export default async function CategoryPaginatedPage({
  params,
}: {
  params: Promise<{ categoria: string; num: string }>;
}) {
  const { categoria, num } = await params;
  const cat = getCategoryBySlug(categoria);
  if (!cat) notFound();

  const pageNum = parseInt(num, 10);
  if (pageNum === 1) redirect(`/${cat.slug}/`);
  if (!Number.isFinite(pageNum) || pageNum < 2) notFound();

  const { items, total, totalPages, page } = getPaginatedCategoryArticles(cat.slug, pageNum);
  if (pageNum > totalPages) notFound();

  return (
    <>
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: "Inicio", href: "/" },
            { label: cat.name, href: `/${cat.slug}/` },
            { label: `Página ${page}` },
          ]}
        />

        <header className="mb-8">
          <h1 className="font-serif-editorial text-3xl font-bold text-[#1c1917]">
            {cat.name} — Página {page} de {totalPages}
          </h1>
          <p className="mt-2 text-sm text-[#57534e]">
            Mostrando archivo paginado ({total} artículos publicados en esta categoría).
          </p>
        </header>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((article) => (
            <ArticleCard key={article.path} article={article} categoryName={cat.name} />
          ))}
        </div>

        <Pagination basePath={`/${cat.slug}/`} currentPage={page} totalPages={totalPages} />
      </main>
      <Footer />
    </>
  );
}
