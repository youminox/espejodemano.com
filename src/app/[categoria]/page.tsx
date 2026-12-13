import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs, { JsonLd } from "@/components/Breadcrumbs";
import ArticleCard from "@/components/ArticleCard";
import Pagination from "@/components/Pagination";
import {
  getCategories,
  getCategoryBySlug,
  getPaginatedCategoryArticles,
} from "@/lib/content";
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 86400;

export function generateStaticParams() {
  return getCategories().map((c) => ({ categoria: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ categoria: string }>;
}): Promise<Metadata> {
  const { categoria } = await params;
  const cat = getCategoryBySlug(categoria);
  if (!cat) return { title: "No encontrado" };

  return {
    title: `${cat.name}: Comparativas y Guías Técnicas`,
    description: cat.intro,
    alternates: { canonical: `${SITE_URL}/${cat.slug}/` },
    openGraph: {
      type: "website",
      url: `${SITE_URL}/${cat.slug}/`,
      title: `${cat.name}: Comparativas y Guías Técnicas | ${SITE_NAME}`,
      description: cat.intro,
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
      title: `${cat.name}: Comparativas y Guías Técnicas`,
      description: cat.intro,
      images: [`${SITE_URL}${DEFAULT_OG_IMAGE}`],
    },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ categoria: string }>;
}) {
  const { categoria } = await params;
  const cat = getCategoryBySlug(categoria);
  if (!cat) notFound();

  const { items, total, totalPages, page } = getPaginatedCategoryArticles(cat.slug, 1);

  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: cat.name, item: `${SITE_URL}/${cat.slug}/` },
    ],
  };

  return (
    <>
      <JsonLd data={schema} />
      <Header />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: cat.name }]} />

        <header className="mb-10 rounded-3xl border border-[#e8ddd3] bg-gradient-to-br from-[#fffdf9] to-[#f6ece2]/75 p-6 sm:p-9">
          <span className="text-xs font-extrabold uppercase tracking-[0.15em] text-[#8c5a3c]">
            Silo Especializado · {total} guías activas
          </span>
          <h1 className="mt-2 font-serif-editorial text-3xl sm:text-4xl font-bold text-[#1c1917]">
            {cat.name}
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#57534e]">
            {cat.intro}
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
