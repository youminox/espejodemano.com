import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/wp-admin/", "/wp-login.php", "/wp-json/", "/xmlrpc.php"],
      },
      {
        userAgent: [
          "Bytespider",
          "PetalBot",
          "GPTBot",
          "CCBot",
          "ClaudeBot",
          "anthropic-ai",
          "SemrushBot",
          "AhrefsBot",
          "MJ12bot",
          "DotBot",
          "BLEXBot",
          "DataForSeoBot",
          "Barkrowler",
          "SeekportBot",
          "YisouSpider",
          "360Spider",
          "Sogou web spider",
        ],
        disallow: "/",
      },
    ],
    sitemap: `${SITE_URL}/sitemap-index.xml`,
    host: SITE_URL,
  };
}
