import { NextResponse } from "next/server";
import { getCategories, getPublishedByCategory, getTodayIso } from "@/lib/content";
import { LAUNCH_DATE, SITE_URL } from "@/lib/site";

export const revalidate = 86400;

function xmlEscape(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cleanId = id.replace(/\.xml$/i, "");
  const today = getTodayIso();

  if (cleanId === "core") {
    const categories = getCategories();
    const corePaths = [
      { path: "/", lastmod: today, priority: "1.0" },
      ...categories.map((c) => ({ path: `/${c.slug}/`, lastmod: today, priority: "0.9" })),
      { path: "/sobre-nosotros/", lastmod: LAUNCH_DATE, priority: "0.6" },
      { path: "/carlos-eden-lingan-borja/", lastmod: today, priority: "0.6" },
      { path: "/contacto/", lastmod: LAUNCH_DATE, priority: "0.5" },
      { path: "/aviso-legal/", lastmod: LAUNCH_DATE, priority: "0.3" },
      { path: "/politica-privacidad/", lastmod: LAUNCH_DATE, priority: "0.3" },
      { path: "/politica-de-cookies/", lastmod: LAUNCH_DATE, priority: "0.3" },
      { path: "/terminos-y-condiciones/", lastmod: LAUNCH_DATE, priority: "0.3" },
      { path: "/aviso-afiliados-amazon/", lastmod: LAUNCH_DATE, priority: "0.3" },
    ];

    const body = corePaths
      .map(
        (u) =>
          `<url><loc>${xmlEscape(`${SITE_URL}${u.path}`)}</loc><lastmod>${u.lastmod}</lastmod><priority>${u.priority}</priority></url>`
      )
      .join("\n");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>`;

    return new NextResponse(xml, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600",
      },
    });
  }

  // Category sub-sitemap: strictly active published articles (isArticlePublished === true)
  const articles = getPublishedByCategory(cleanId);
  if (articles.length === 0) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const body = articles
    .map(
      (a) =>
        `<url><loc>${xmlEscape(`${SITE_URL}${a.path}`)}</loc><lastmod>${a.dateModified}</lastmod></url>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600",
    },
  });
}
