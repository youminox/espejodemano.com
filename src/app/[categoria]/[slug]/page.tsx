import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ArticleLayout from "@/components/ArticleLayout";
import {
  getArticleByRoute,
  getCategoryBySlug,
  getRawIndex,
  getRelatedArticles,
  isArticlePublished,
} from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export const revalidate = 86400;

export function generateStaticParams() {
  // Pre-render all active + legacy keep_and_boost routes cleanly via routeSegment + slug
  return getRawIndex().map((a) => ({
    categoria: a.routeSegment,
    slug: a.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ categoria: string; slug: string }>;
}): Promise<Metadata> {
  const { categoria, slug } = await params;
  const doc = getArticleByRoute(categoria, slug);
  if (!doc) return { title: "Artículo no encontrado" };

  const published = isArticlePublished(doc);
  const canonicalUrl = `${SITE_URL}${doc.path}`;

  return {
    title: doc.seoTitle || doc.title,
    description: doc.metaDescription,
    alternates: { canonical: canonicalUrl },
    robots: published ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      type: "article",
      url: canonicalUrl,
      title: doc.seoTitle || doc.title,
      description: doc.metaDescription,
      publishedTime: doc.datePublished,
      modifiedTime: doc.dateModified,
      ...(doc.image?.src
        ? { images: [{ url: `${SITE_URL}${doc.image.src}`, width: 1200, height: 675, alt: doc.image.alt }] }
        : {}),
    },
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ categoria: string; slug: string }>;
}) {
  const { categoria, slug } = await params;
  const doc = getArticleByRoute(categoria, slug);
  if (!doc) notFound();

  const category = getCategoryBySlug(doc.category);
  const related = getRelatedArticles(doc.path, 6);

  return (
    <>
      <Header />
      <ArticleLayout doc={doc} category={category} related={related} />
      <Footer />
    </>
  );
}
