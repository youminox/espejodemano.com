import { NextResponse } from "next/server";
import { getCategories, getPublishedArticles, getTodayIso } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export const revalidate = 86400;

export function GET() {
  const today = getTodayIso();
  const categories = getCategories();
  const published = getPublishedArticles();

  const urls: string[] = [
    `<sitemap><loc>${SITE_URL}/sitemaps/core.xml</loc><lastmod>${today}</lastmod></sitemap>`,
  ];

  for (const cat of categories) {
    const inCat = published.filter((a) => a.category === cat.slug);
    if (inCat.length === 0) continue;
    const latestMod = inCat.reduce(
      (max, a) => (a.dateModified > max ? a.dateModified : max),
      "2026-12-12"
    );
    urls.push(
      `<sitemap><loc>${SITE_URL}/sitemaps/${cat.slug}.xml</loc><lastmod>${latestMod}</lastmod></sitemap>`
    );
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</sitemapindex>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600",
    },
  });
}
