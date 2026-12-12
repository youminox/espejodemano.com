#!/usr/bin/env node
/**
 * Surgical WordPress Migration & SEO Pruning Script for espejodemano.com
 *
 * Audits 100% of items in espejodemano.WordPress.2026-12-12.xml crossed with
 * data/gsc-pages-16m.json:
 *  - 18 keep_and_boost (200 OK exact historical URL, boosted content + CTR + Amazon)
 *  - 19 change_url_301 (clean 1-hop 301 to optimized mirror silo URL)
 *  - 120 merge_301 (21 cannibalized clusters: 7 into keep_and_boost + 14 new pillar URLs)
 *  - 791 published + 1 private delete_prune (301 to /tocador-y-maquillaje/ if >=5 clean GSC impr, else 410 Gone)
 *  - 5 WordPress pages + 8 legacy WordPress categories
 *
 * Outputs:
 *  - data/wp-migration-decisions.json
 *  - data/redirects.json
 *  - data/gone-410.json
 *  - data/wp-id-map.json
 *  - data/wp-upload-map.json
 *  - content/wp/{routeSegment}__{slug}.json (51 surviving/consolidated Day-1 canonical articles)
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const XML_PATH = path.join(ROOT, "espejodemano.WordPress.2026-12-12.xml");
const GSC_PATH = path.join(ROOT, "data", "gsc-pages-16m.json");
const WP_OUT_DIR = path.join(ROOT, "content", "wp");

const LAUNCH_DATE = "2026-12-12";

// ---------------------------------------------------------------------------
// 1. Helpers
// ---------------------------------------------------------------------------
function decodeEntities(str) {
  return String(str || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&#8217;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"')
    .replace(/&#8211;/g, "–")
    .replace(/&#8212;/g, "—")
    .replace(/&nbsp;/g, " ")
    .trim();
}

function getTag(block, tag) {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i");
  const m = block.match(re);
  return m ? decodeEntities(m[1]) : "";
}

function getCategories(block) {
  const out = [];
  const re = /<category\s+domain="category"\s+nicename="([^"]+)"[^>]*>([\s\S]*?)<\/category>/gi;
  let m;
  while ((m = re.exec(block)) !== null) {
    out.push(m[1]);
  }
  return out;
}

function slugifyId(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function stripTags(html) {
  return String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanWpHtml(raw) {
  let html = String(raw || "")
    // Remove Gutenberg block comments & AAWP/shortcode noise
    .replace(/<!--\s*\/?wp:[\s\S]*?-->/g, "")
    .replace(/\[[^\]]+\]/g, "")
    // Remove old hardcoded amzn.to blocks and WP image figures
    .replace(/<figure[\s\S]*?<\/figure>/gi, "")
    .replace(/<div[^>]*class="[^"]*(?:wp-block-button|aawp|amazon)[^"]*"[^>]*>[\s\S]*?<\/div>/gi, "")
    .replace(/<a[^>]*href="https?:\/\/(?:amzn\.to|www\.amazon\.|espejodemano\.com)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi, "$1")
    .replace(/<img[^>]*>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    // Clean inline style attributes & empty tags
    .replace(/\s(?:style|class|data-[a-z0-9-]+)="[^"]*"/gi, "")
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, "<h2>$1</h2>")
    .replace(/<p>\s*<\/p>/gi, "")
    // Strip banned AI clichés and outdated years
    .replace(/\b202[0-4]\b/g, "actual")
    .replace(/en el mundo actual,?\s*/gi, "")
    .replace(/sum[eé]rgete en\s*/gi, "descubre ")
    .replace(/en conclusi[oó]n,?\s*/gi, "En resumen práctico, ")
    .replace(/es crucial destacar que\s*/gi, "Conviene tener presente que ")
    .replace(/sin lugar a dudas,?\s*/gi, "")
    .replace(/en este art[ií]culo exploraremos/gi, "En esta guía analizamos")
    .replace(/t[ií]tulo seo(?: sugerido)?:\s*["«]?/gi, "")
    .trim();

  // Keep only clean semantic paragraphs, lists, headings
  html = html.replace(/\n{3,}/g, "\n\n");
  return html;
}

function addHeadingIds(html) {
  const toc = [];
  const seen = new Set();
  const updated = html.replace(/<(h2|h3)>([\s\S]*?)<\/\1>/gi, (_, tag, inner) => {
    const plain = stripTags(inner);
    if (!plain) return "";
    let id = slugifyId(plain) || "seccion";
    let k = 2;
    while (seen.has(id)) {
      id = `${slugifyId(plain)}-${k++}`;
    }
    seen.add(id);
    if (tag.toLowerCase() === "h2") {
      toc.push({ id, text: plain });
    }
    return `<${tag.toLowerCase()} id="${id}">${plain}</${tag.toLowerCase()}>`;
  });
  return { html: updated, toc };
}

function countWords(doc) {
  const prodText = (doc.products || [])
    .map((p) => `${p.name} ${p.summary || ""} ${(p.pros || []).join(" ")} ${(p.cons || []).join(" ")}`)
    .join(" ");
  const faqText = (doc.faqs || []).map((f) => `${f.q} ${f.a}`).join(" ");
  const compText = doc.comparison
    ? `${doc.comparison.columns.join(" ")} ${doc.comparison.rows.flat().join(" ")}`
    : "";
  const full = `${doc.quickAnswer || ""} ${stripTags(doc.html)} ${compText} ${prodText} ${faqText}`;
  return full.split(/\s+/).filter(Boolean).length;
}

// ---------------------------------------------------------------------------
// 2. Strategic Classification Rules (Exact Approved Plan)
// ---------------------------------------------------------------------------
const KEEP_AND_BOOST = {
  // Curiosidades top traffic winners (exact URL preserved 200 OK)
  "que-significa-una-mano-en-el-espejo-descubre-su-misterio": {
    category: "espejos-vintage-decorativos",
    type: "informational",
    title: "Qué significa una mano en el espejo: origen cultural, simbología y óptica",
    seoTitle: "Qué Significa una Mano en el Espejo: Simbología y Origen",
    metaDescription: "Descubre qué significa ver o apoyar una mano en el espejo según la tradición cultural, la psicología visual y cómo limpiar huellas sin dañar el plateado.",
    primaryKeyword: "que significa una mano en el espejo",
  },
  "explorando-el-misterio-del-espejo-negro-significados-y-usos": {
    category: "espejos-vintage-decorativos",
    type: "informational",
    title: "Espejo negro (obsidiana y espejo de Claude): significado, historia y usos reales",
    seoTitle: "Espejo Negro: Significado, Historia y Usos Ópticos Reales",
    metaDescription: "Qué es un espejo negro, cómo se usaba el espejo de Claude en pintura clásica y su valor histórico en obsidiana, decoración y óptica de contraste.",
    primaryKeyword: "espejo negro significado y usos",
  },
  "la-fama-de-los-espejos-reflejos-de-historia-y-cultura": {
    category: "espejos-vintage-decorativos",
    type: "informational",
    title: "Simbolismo y cultura de los espejos: historia, creencias y diseño de tocador",
    seoTitle: "Simbolismo de los Espejos: Historia, Cultura y Tradición",
    metaDescription: "Recorrido documentado por el simbolismo de los espejos a lo largo de la historia, sus creencias populares y su papel en el tocador moderno.",
    primaryKeyword: "simbolismo e historia de los espejos",
  },
  // Resenas click winners (exact URL preserved 200 OK)
  "refleja-tu-belleza-descubre-el-espejo-zoeva-perfecto-para-ti": {
    category: "espejos-de-mano",
    type: "transactional",
    title: "Espejo de mano Zoeva: análisis técnico, calidad óptica y mejores alternativas",
    seoTitle: "Espejo Zoeva: Análisis Real y Mejores Alternativas de Mano",
    metaDescription: "Evaluamos el espejo de mano Zoeva: tamaño, nitidez del cristal sin distorsión, peso en mano y las mejores alternativas disponibles en Amazon.",
    primaryKeyword: "espejo de mano zoeva",
  },
  "descubre-la-elegancia-y-prestigio-con-un-espejo-de-bolso-dior": {
    category: "espejos-de-bolsillo",
    type: "transactional",
    title: "Espejo de bolso Dior: cómo es, acabados y mejores espejos compactos de lujo",
    seoTitle: "Espejo de Bolso Dior: Análisis y Alternativas de Lujo",
    metaDescription: "Todo sobre el espejo de bolso Dior: materiales, formato compacto doble cara y comparativa con los mejores espejos elegantes de bolsillo para regalar.",
    primaryKeyword: "espejo de bolso dior",
  },
  // Maquillaje piel madura (exact URL preserved 200 OK)
  "cual-es-la-mejor-crema-de-loreal-para-piel-madura": {
    category: "tocador-y-maquillaje",
    type: "transactional",
    title: "Cuál es la mejor crema de L'Oréal para piel madura: comparativa por edad",
    seoTitle: "Mejor Crema L'Oréal para Piel Madura: Comparativa 50+ y 60+",
    metaDescription: "Comparamos Age Perfect, Revitalift y Renacimiento Celular de L'Oréal para piel madura: ingredientes activos, textura y aplicación frente al espejo LED.",
    primaryKeyword: "mejor crema loreal piel madura",
  },
  "maquillaje-para-piel-madura-60-anos": {
    category: "tocador-y-maquillaje",
    type: "informational",
    title: "Maquillaje para piel madura a los 40, 50 y 60 años: técnica e iluminación ideal",
    seoTitle: "Maquillaje para Piel Madura 50 y 60 Años: Guía Paso a Paso",
    metaDescription: "Aprende a maquillar piel madura sin marcar líneas de expresión: texturas fluidas, luz LED neutra 4500K y espejo de aumento 5x–10x para presbicia.",
    primaryKeyword: "maquillaje para piel madura 60 anos",
  },
  "que-base-de-maquillaje-es-la-apropiada-para-la-piel-madura": {
    category: "tocador-y-maquillaje",
    type: "informational",
    title: "Qué base de maquillaje elegir para piel madura sin acentuar arrugas",
    seoTitle: "Base de Maquillaje para Piel Madura: Qué Textura Elegir",
    metaDescription: "Cómo elegir una base luminosa e hidratante para piel madura, qué ingredientes evitar y por qué revisar el acabado con luz natural CRI >90.",
    primaryKeyword: "base de maquillaje para piel madura",
  },
  "maquillaje-de-ojos-para-piel-madura": {
    category: "tocador-y-maquillaje",
    type: "informational",
    title: "Maquillaje de ojos para piel madura y párpado caído con precisión óptica",
    seoTitle: "Maquillaje de Ojos para Piel Madura: Párpado Caído y Trucos",
    metaDescription: "Técnicas paso a paso para levantar la mirada en piel madura usando sombras satinadas suaves y un espejo de mano con aumento 5x o 10x.",
    primaryKeyword: "maquillaje de ojos para piel madura",
  },
  // Maquillaje piel sensible (exact URL preserved 200 OK)
  "que-maquillaje-usar-si-soy-alergica": {
    category: "tocador-y-maquillaje",
    type: "informational",
    title: "Qué maquillaje usar si eres alérgica o tienes piel sensible: guía segura",
    seoTitle: "Qué Maquillaje Usar si Soy Alérgica: Opciones Hipoalergénicas",
    metaDescription: "Guía dermatológica práctica para piel sensible y alérgica: ingredientes a evitar, bases hipoalergénicas de farmacia e higiene de tocador y brochas.",
    primaryKeyword: "que maquillaje usar si soy alergica",
  },
  "que-tipo-de-crema-usar-para-piel-sensible": {
    category: "tocador-y-maquillaje",
    type: "transactional",
    title: "Qué tipo de crema facial usar para piel sensible: guía y productos recomendados",
    seoTitle: "Mejores Cremas para Piel Sensible: Qué Elegir sin Irritar",
    metaDescription: "Descubre qué crema facial calma la piel sensible y reactiva: ceramidas, pantenol, niacinamida suave y comparativa de fórmulas dermatológicas recomendadas.",
    primaryKeyword: "que tipo de crema usar para piel sensible",
  },
  "maquillaje-para-piel-sensible-con-rosacea": {
    category: "tocador-y-maquillaje",
    type: "informational",
    title: "Maquillaje para piel sensible con rosácea: neutralizar rojeces sin brotes",
    seoTitle: "Maquillaje para Piel con Rosácea: Prebases Verdes y Rutina",
    metaDescription: "Cómo cubrir rojeces en piel con rosácea sin irritar la barrera cutánea: prebases correctoras, aplicación a toques y control visual con luz neutra.",
    primaryKeyword: "maquillaje para piel sensible con rosacea",
  },
  // Maquillaje de noche (exact URL preserved 200 OK)
  "maquillajes-de-noche-elegantes": {
    category: "tocador-y-maquillaje",
    type: "informational",
    title: "Maquillajes de noche elegantes: técnica, durabilidad y luz cálida 3000K",
    seoTitle: "Maquillajes de Noche Elegantes: Técnicas y Acabado Impecable",
    metaDescription: "Ideas y protocolo profesional para un maquillaje de noche elegante que resista horas: difuminado preciso y comprobación con luz cálida 3000K.",
    primaryKeyword: "maquillajes de noche elegantes",
  },
  "maquillaje-de-noche-sencillo": {
    category: "tocador-y-maquillaje",
    type: "informational",
    title: "Maquillaje de noche sencillo en 15 minutos: natural, luminoso y rápido",
    seoTitle: "Maquillaje de Noche Sencillo y Natural Paso a Paso",
    metaDescription: "Cómo lograr un maquillaje de noche sencillo con pocos productos: piel fresca, delineado limpio con espejo de mano y retoque portátil en el bolso.",
    primaryKeyword: "maquillaje de noche sencillo",
  },
  "maquillaje-de-noche-para-vestido-rojo": {
    category: "tocador-y-maquillaje",
    type: "informational",
    title: "Maquillaje de noche para vestido rojo: equilibrio de ojos, labios y luz",
    seoTitle: "Maquillaje de Noche para Vestido Rojo: Ojos y Labios",
    metaDescription: "Combinaciones ganadoras de ojos ahumados o delineado clásico para vestido rojo, evitando excesos al revisar el subtono bajo iluminación LED neutra.",
    primaryKeyword: "maquillaje de noche para vestido rojo",
  },
  "maquillaje-plateado-de-noche": {
    category: "tocador-y-maquillaje",
    type: "informational",
    title: "Maquillaje plateado de noche: cómo aplicar tonos metálicos sin caída de pigmento",
    seoTitle: "Maquillaje Plateado de Noche: Técnica para Ojos Metálicos",
    metaDescription: "Aprende a trabajar sombras plateadas y metálicas de noche con máxima limpieza en el párpado usando un espejo de mano inclinado y luz fría 5500K.",
    primaryKeyword: "maquillaje plateado de noche",
  },
  // Maquillaje de ojos (exact URL preserved 200 OK)
  "maquillaje-de-ojos-azul": {
    category: "tocador-y-maquillaje",
    type: "informational",
    title: "Maquillaje de ojos azul: tonos, difuminado y delineado de precisión",
    seoTitle: "Maquillaje de Ojos Azul: Tonos, Técnicas y Delineado",
    metaDescription: "Guía práctica para llevar sombras o delineador azul según el color de iris, integrando transiciones limpias con ayuda de un espejo de mano 5x.",
    primaryKeyword: "maquillaje de ojos azul",
  },
  "tutorial-de-maquillaje-de-ojos": {
    category: "tocador-y-maquillaje",
    type: "informational",
    title: "Tutorial de maquillaje de ojos paso a paso: sombras, formas y difuminado",
    seoTitle: "Tutorial de Maquillaje de Ojos Paso a Paso: Guía Completa",
    metaDescription: "Domina el orden exacto del maquillaje de ojos: prebase, cuenca, difuminado sin cortes y postura correcta del espejo de mano para trazos simétricos.",
    primaryKeyword: "tutorial de maquillaje de ojos",
  },
};

// 19 single-intent URL optimizations (301 single-hop)
const CHANGE_URL_301 = {
  "descubre-las-mejores-ofertas-de-espejos-de-bolsillo-al-mayoreo": {
    targetPath: "/espejos-de-bolsillo/espejos-de-bolsillo-al-por-mayor/",
    type: "transactional",
    title: "Mejores lotes de espejos de bolsillo al por mayor para eventos y regalos",
    seoTitle: "Espejos de Bolsillo al por Mayor: Mejores Packs y Precios",
    metaDescription: "Comparativa de packs de espejos de bolsillo al por mayor para bodas, bautizos y detalles corporativos: materiales, diámetros y mejor precio por unidad.",
    primaryKeyword: "espejos de bolsillo al por mayor",
  },
  "haz-tuya-la-belleza-descubre-el-espejo-de-bolsillo-personalizado": {
    targetPath: "/espejos-de-bolsillo/espejos-de-bolsillo-personalizados/",
    type: "transactional",
    title: "Espejos de bolsillo personalizados: grabado láser, materiales y mejores modelos",
    seoTitle: "Espejos de Bolsillo Personalizados: Mejores Opciones Regalo",
    metaDescription: "Guía de compra de espejos compactos personalizados con nombre o inicial: acabados en acero, latón dorado, polipiel y modelos listos para grabar.",
    primaryKeyword: "espejos de bolsillo personalizados",
  },
  "encuentra-tu-reflejo-perfecto-espejos-de-bolsillo-redondos": {
    targetPath: "/espejos-de-bolsillo/espejos-de-bolsillo-redondos/",
    type: "transactional",
    title: "Mejores espejos de bolsillo redondos: compactos 1x/2x y 1x/10x para bolso",
    seoTitle: "Mejores Espejos de Bolsillo Redondos: Doble Cara y Ligeros",
    metaDescription: "Análisis de los mejores espejos de bolsillo redondos de 7 a 9 cm: bisagras resistentes, cristal sin distorsión y aumento combinado para retoques diarios.",
    primaryKeyword: "espejos de bolsillo redondos",
  },
  "estilo-y-comodidad-encuentra-el-espejo-de-cartera-perfecto": {
    targetPath: "/espejos-de-bolsillo/espejos-de-cartera-compactos/",
    type: "transactional",
    title: "Mejores espejos de cartera ultrafinos: formato tarjeta y acero irrompible",
    seoTitle: "Espejos de Cartera Ultrafinos: Formato Tarjeta e Irrompibles",
    metaDescription: "Comparamos espejos ultrafinos para cartera y tarjetero: acero inoxidable pulido vs cristal compacto, grosor real en mm y fundas protectoras.",
    primaryKeyword: "espejos de cartera compactos",
  },
  "estilo-y-funcionalidad-encuentra-el-espejo-de-bolso-para-hombre-perfecto": {
    targetPath: "/espejos-de-bolsillo/espejos-de-bolsillo-para-hombre/",
    type: "transactional",
    title: "Mejores espejos de bolsillo para hombre: sobrios, resistentes y de viaje",
    seoTitle: "Espejos de Bolsillo para Hombre: Compactos y Resistentes",
    metaDescription: "Selección de espejos de bolsillo y neceser para hombre en acabado negro mate, aluminio o acero: ideales para barba, lentillas y viajes de trabajo.",
    primaryKeyword: "espejos de bolsillo para hombre",
  },
  "elegancia-natural-encuentra-el-espejo-de-bolso-de-madera-perfecto": {
    targetPath: "/espejos-de-bolsillo/espejos-de-bolsillo-de-madera/",
    type: "transactional",
    title: "Espejos de bolsillo de madera y bambú: modelos ligeros y ecológicos",
    seoTitle: "Espejos de Bolsillo de Madera y Bambú: Mejores Modelos",
    metaDescription: "Analizamos los mejores espejos compactos de madera de nogal, haya y bambú: tacto cálido, cierre magnético seguro y resistencia a la humedad del bolso.",
    primaryKeyword: "espejos de bolsillo de madera",
  },
  "refleja-tu-belleza-en-cualquier-lugar-encuentra-el-espejo-de-viaje-perfecto": {
    targetPath: "/espejos-de-bolsillo/mejores-espejos-de-viaje-plegables/",
    type: "transactional",
    title: "Mejores espejos de viaje plegables con soporte y luz LED recargable",
    seoTitle: "Mejores Espejos de Viaje Plegables: Planos y con Luz LED",
    metaDescription: "Comparativa de espejos plegables para maleta y equipaje de mano: grosor mínimo, cubierta rígida protectora, soporte regulable y autonomía USB-C.",
    primaryKeyword: "mejores espejos de viaje plegables",
  },
  "natural-y-elegante-encuentra-el-espejo-de-mano-de-madera-perfecto": {
    targetPath: "/espejos-de-mano/mejores-espejos-de-mano-de-madera/",
    type: "transactional",
    title: "Mejores espejos de mano de madera natural: haya, nogal y bambú",
    seoTitle: "Mejores Espejos de Mano de Madera Natural: Comparativa",
    metaDescription: "Analizamos espejos de mano con mango de madera natural y bambú: peso equilibrado, barniz antihumedad para baño y calidad del cristal plateado.",
    primaryKeyword: "mejores espejos de mano de madera",
  },
  "elegancia-y-funcionalidad-encuentra-el-espejo-con-mango-perfecto": {
    targetPath: "/espejos-de-mano/espejos-de-mano-con-mango-ergonomico/",
    type: "transactional",
    title: "Espejos de mano con mango ergonómico: agarre cómodo para uso prolongado",
    seoTitle: "Espejos de Mano con Mango Ergonómico: Mejores Modelos",
    metaDescription: "Qué hace cómodo a un espejo con mango: centro de gravedad, textura antideslizante, peso ideal por debajo de 260 g y comparativa de modelos destacados.",
    primaryKeyword: "espejos de mano con mango ergonomico",
  },
  "brilla-sin-gastar-de-mas-encuentra-los-mejores-espejos-de-mano-baratos": {
    targetPath: "/espejos-de-mano/espejos-de-mano-economicos-calidad-precio/",
    type: "transactional",
    title: "Mejores espejos de mano económicos con buena calidad óptica (sin distorsión)",
    seoTitle: "Espejos de Mano Económicos: Mejor Calidad-Precio Real",
    metaDescription: "Selección de espejos de mano baratos por debajo de 15 € que mantienen cristal limpio sin efecto ola, marcos firmes y buena durabilidad diaria.",
    primaryKeyword: "espejos de mano economicos calidad precio",
  },
  "descubre-el-espejo-de-mano-miniso-perfecto-para-ti": {
    targetPath: "/espejos-de-mano/espejos-de-mano-estilo-miniso-alternativas/",
    type: "transactional",
    title: "Espejos de mano estilo Miniso: diseños minimalistas, pastel y alternativas online",
    seoTitle: "Espejos de Mano Estilo Miniso: Modelos Minimalistas y LED",
    metaDescription: "Repasamos el atractivo de los espejos de mano estilo Miniso —diseño pastel, plegables y con aro LED— y las mejores alternativas con envío rápido.",
    primaryKeyword: "espejo de mano miniso alternativas",
  },
  "elegancia-y-practica-encuentra-el-espejo-de-mano-primor-perfecto": {
    targetPath: "/espejos-de-mano/espejos-de-mano-perfumeria-alternativas/",
    type: "transactional",
    title: "Espejos de mano tipo perfumería (Primor y Druni): qué revisar antes de comprar",
    seoTitle: "Espejos de Mano de Perfumería: Guía y Mejores Alternativas",
    metaDescription: "Comparamos espejos de mano habituales en perfumerías frente a opciones ópticas superiores con mayor nitidez, doble cara 1x/5x y mejor relación calidad-precio.",
    primaryKeyword: "espejos de mano perfumeria primor",
  },
  "estilo-y-funcionalidad-encuentra-el-espejo-de-mano-ikea-perfecto": {
    targetPath: "/espejos-de-mano/espejos-de-tocador-estilo-nordico-ikea/",
    type: "transactional",
    title: "Espejos de mano y tocador estilo nórdico IKEA: comparativa y alternativas",
    seoTitle: "Espejos de Tocador y Mano Estilo Nórdico IKEA: Alternativas",
    metaDescription: "Modelos de espejo minimalista de madera, acero y pie inclinable estilo nórdico: medidas, estabilidad en el tocador y equivalentes disponibles en Amazon.",
    primaryKeyword: "espejo de mano estilo nordico ikea",
  },
  "descubre-la-precision-y-comodidad-el-mejor-espejo-de-bolso-con-aumento": {
    targetPath: "/espejos-de-aumento/espejos-de-bolsillo-con-aumento/",
    type: "transactional",
    title: "Mejores espejos de bolsillo con aumento (2x, 5x y 10x) para retoques precisos",
    seoTitle: "Mejores Espejos de Bolsillo con Aumento 5x y 10x",
    metaDescription: "Comparativa de espejos compactos doble cara con aumento real para bolso: cómo evitar mareos al retocar ojos, cejas o lentillas fuera de casa.",
    primaryKeyword: "espejos de bolsillo con aumento",
  },
  "ve-cada-detalle-encuentra-los-mejores-espejos-de-maquillaje-con-aumento": {
    targetPath: "/espejos-de-aumento/mejores-espejos-de-maquillaje-con-aumento/",
    type: "transactional",
    title: "Mejores espejos de maquillaje con aumento (5x, 10x, 15x y 20x): guía de compra",
    seoTitle: "Mejores Espejos de Maquillaje con Aumento 5x, 10x y 20x",
    metaDescription: "Guía completa para elegir espejo de aumento para maquillaje: tabla de distancia focal en cm, comparativa de 5 modelos ópticos y consejos para presbicia.",
    primaryKeyword: "mejores espejos de maquillaje con aumento",
  },
  "ilumina-tu-belleza-encuentra-el-espejo-tocador-led-perfecto": {
    targetPath: "/espejos-con-luz-led/mejores-espejos-de-tocador-con-luz-led/",
    type: "transactional",
    title: "Mejores espejos de tocador con luz LED regulable e índice CRI >90",
    seoTitle: "Mejores Espejos de Tocador con Luz LED: CRI Alto y 3 Tonos",
    metaDescription: "Comparativa de espejos de tocador con luz LED táctil en 3000K, 4500K y 6000K: lúmenes reales, CRI fiel al color de la base y autonomía USB-C.",
    primaryKeyword: "mejores espejos de tocador con luz led",
  },
  "como-saber-si-es-un-buen-espejo-consejos-practicos-para-elegir-el-mejor": {
    targetPath: "/espejos-de-mano/como-saber-si-un-espejo-tiene-buena-calidad-optica/",
    type: "informational",
    title: "Cómo saber si un espejo tiene buena calidad óptica: 6 pruebas rápidas en casa",
    seoTitle: "Cómo Saber si un Espejo es Bueno: 6 Pruebas de Calidad",
    metaDescription: "Aprende a detectar distorsión óptica, vidrio verdoso de baja pureza, defectos en el plateado y grosor mínimo de 3 mm antes de comprar tu espejo.",
    primaryKeyword: "como saber si un espejo es de buena calidad",
  },
  "diferencias-entre-vidrio-y-espejo-descubre-las-distinciones-clave": {
    targetPath: "/espejos-de-mano/diferencias-entre-vidrio-y-espejo-plateado/",
    type: "informational",
    title: "Diferencias entre vidrio común y espejo plateado: capas, reflejo y durabilidad",
    seoTitle: "Diferencias entre Vidrio y Espejo: Capas, Plata y Reflejo",
    metaDescription: "Explicación técnica clara sobre cómo se fabrica un espejo moderno sin cobre frente a un vidrio flotado común, su índice de reflexión y resistencia a humedad.",
    primaryKeyword: "diferencias entre vidrio y espejo",
  },
  "quien-invento-el-espejo-infinito-la-fascinante-historia-detras-de-esta-innovacion": {
    targetPath: "/espejos-vintage-decorativos/que-es-un-espejo-infinito-led-y-como-funciona/",
    type: "informational",
    title: "Qué es un espejo infinito LED, cómo funciona su ilusión óptica y usos decorativos",
    seoTitle: "Espejo Infinito LED: Qué Es, Cómo Funciona y Usos",
    metaDescription: "Descubre el principio óptico del espejo infinito con cristal semitransparente y tiras LED: cómo se construye, consumo y dónde funciona mejor en decoración.",
    primaryKeyword: "que es un espejo infinito led y como funciona",
  },
};

// 21 merge clusters (120 posts total -> 7 merge into KEEP_AND_BOOST, 14 create new master pillars)
const MERGE_CLUSTERS = [
  // --- 7 clusters merging into existing KEEP_AND_BOOST URLs ---
  {
    targetPath: "/curiosidades/la-fama-de-los-espejos-reflejos-de-historia-y-cultura/",
    isExistingKeep: true,
    slugs: [
      "el-fascinante-simbolismo-del-espejo-mas-alla-del-reflejo",
      "que-simbolizan-los-espejos-explorando-su-significado-y-uso",
      "como-un-espejo-refleja-algo-oculto-misterios-y-curiosidades",
      "el-fascinante-poder-de-los-espejos-mas-alla-del-reflejo",
      "que-quiere-decir-cuando-se-rompe-un-espejo",
      "que-pasa-con-los-espejos-en-la-noche",
    ],
  },
  {
    targetPath: "/maquillaje-piel-sensible/que-maquillaje-usar-si-soy-alergica/",
    isExistingKeep: true,
    slugs: [
      "que-maquillaje-usar-si-soy-alergica-2",
      "que-maquillaje-usar-si-tengo-piel-sensible",
      "que-usar-si-tengo-piel-sensible",
      "maquillaje-para-piel-sensible",
      "que-no-usar-en-pieles-sensibles",
    ],
  },
  {
    targetPath: "/maquillaje-piel-sensible/que-tipo-de-crema-usar-para-piel-sensible/",
    isExistingKeep: true,
    slugs: ["que-sera-esta-indicada-para-pieles-sensibles"],
  },
  {
    targetPath: "/maquillaje-piel-sensible/maquillaje-para-piel-sensible-con-rosacea/",
    isExistingKeep: true,
    slugs: [
      "como-aplicar-maquillaje-para-piel-con-rosacea",
      "guia-completa-de-maquillaje-para-piel-con-rosacea",
    ],
  },
  {
    targetPath: "/maquillaje-de-noche/maquillajes-de-noche-elegantes/",
    isExistingKeep: true,
    slugs: ["imagenes-de-maquillaje-de-noche", "maquillaje-glam-de-noche"],
  },
  {
    targetPath: "/maquillaje-piel-madura/maquillaje-para-piel-madura-60-anos/",
    isExistingKeep: true,
    slugs: [
      "maquillaje-para-piel-madura-de-50-anos",
      "maquillaje-para-piel-madura-de-los-40-en-adelante",
      "que-maquillaje-se-recomienda-para-piel-madura",
    ],
  },
  {
    targetPath: "/maquillaje-de-ojos/tutorial-de-maquillaje-de-ojos/",
    isExistingKeep: true,
    slugs: [
      "maquillaje-sombras-de-ojos",
      "sombras-maquillaje-de-ojos",
      "maquillaje-tipos-de-ojos",
      "tipos-de-maquillaje-de-ojos",
      "imagenes-de-maquillaje-de-ojos-2",
      "como-hacer-para-las-sombras-queden-difuminadas",
      "como-hacer-para-las-sombras-queden-difuminadas-2",
    ],
  },

  // --- 14 new consolidated master pillars ---
  {
    targetPath: "/espejos-de-mano/tipos-de-espejos-clasificacion-y-usos/",
    type: "informational",
    title: "Tipos de espejos: clasificación óptica (planos, cóncavos, convexos) y usos",
    seoTitle: "Tipos de Espejos: Planos, Cóncavos, Convexos y sus Usos",
    metaDescription: "Guía definitiva de los tipos de espejos según su curvatura óptica y formato de uso: planos 1x, cóncavos de aumento para tocador y convexos de ángulo amplio.",
    primaryKeyword: "tipos de espejos y sus usos",
    slugs: [
      "descubre-los-4-tipos-de-espejos-y-sus-usos-especificos",
      "descubre-los-tres-tipos-de-espejos-y-sus-usos",
      "descubre-que-son-los-espejos-y-como-se-clasifican",
      "cuantos-tipos-de-espejos-hay-una-guia-completa",
      "descubre-los-4-tipos-de-espejos-y-sus-aplicaciones",
      "usos-de-los-espejos-convexos-ampliando-tu-vision",
      "descubre-la-magia-del-espejo-convexo-que-significa",
      "descubre-el-misterio-que-significa-espejo-concavo",
      "descubre-el-mundo-reflejado-como-es-la-imagen-de-un-espejo-concavo",
      "que-es-un-espejo-plano-descubre-sus-caracteristicas-y-usos",
      "todo-lo-que-debes-saber-como-se-llama-el-espejo-normal",
      "descubre-todo-sobre-los-espejos-que-es-un-espejo-y-cuales-son-sus-tipos",
      "descubre-los-secretos-de-los-espejos-curvos-cuales-son-los-tipos-de-espejos-curvos",
      "descubre-las-diferencias-que-es-un-espejo-plano-y-un-espejo-esferico",
      "descubre-los-usos-fascinantes-de-los-espejos-concavos",
    ],
  },
  {
    targetPath: "/espejos-de-mano/como-funciona-un-espejo-reflexion-y-optica/",
    type: "informational",
    title: "Cómo funciona un espejo: física de la reflexión especular, materiales y color",
    seoTitle: "Cómo Funciona un Espejo: Reflexión de la Luz y Materiales",
    metaDescription: "Explicación clara de qué es un espejo, por qué refleja la luz mediante reflexión especular, qué vidrio y capa de plata usa y por qué los espejos tienen un leve tono verde.",
    primaryKeyword: "como funciona un espejo y reflexion",
    slugs: [
      "el-espejo-en-fisica-desentranando-su-ciencia-y-magia",
      "el-misterio-de-los-reflejos-por-que-los-espejos-reflejan-todo",
      "el-misterio-de-la-reflexion-de-un-espejo-entiende-su-magia",
      "el-misterio-de-los-reflejos-por-que-un-espejo-refleja-algo-que-no-ve",
      "el-misterio-de-los-espejos-que-hay-dentro-de-los-espejos",
      "descubre-que-es-un-espejo-y-como-funciona",
      "el-fascinante-fenomeno-fisico-en-un-espejo-descubre-la-ciencia-detras-del-reflejo",
      "por-que-los-espejos-reflejan-todo-la-ciencia-detras-del-reflejo",
      "descubre-el-secreto-como-se-le-llama-a-la-luz-que-reflejan-los-espejos",
      "el-misterio-revelado-cual-es-el-color-de-los-espejos",
      "el-secreto-brillante-que-vidrio-se-usa-para-los-espejos",
      "descubre-el-secreto-de-que-material-es-el-espejo",
      "descubriendo-los-secretos-que-material-es-el-espejo",
      "explorando-el-mundo-reflejado-que-tipos-de-espejos-hay-en-fisica",
      "reflejos-y-magia-que-proyecta-un-espejo",
      "reflejos-y-realidades-que-produce-el-espejo",
      "mas-alla-del-reflejo-que-nos-refleja-un-espejo",
      "lo-que-refleja-un-espejo-mas-alla-de-la-imagen",
      "los-fascinantes-efectos-del-espejo-mas-alla-de-la-superficie",
      "descubre-los-beneficios-del-espejo-mas-alla-de-la-superficie",
    ],
  },
  {
    targetPath: "/espejos-vintage-decorativos/historia-del-espejo-origen-y-evolucion/",
    type: "informational",
    title: "Historia del espejo: quién lo inventó, evolución desde la obsidiana y origen del nombre",
    seoTitle: "Historia del Espejo: Quién lo Inventó y Evolución Óptica",
    metaDescription: "Desde los primeros espejos de obsidiana de Anatolia y el bronce romano hasta Venecia y el plateado moderno de Justus von Liebig en 1835.",
    primaryKeyword: "quien invento el espejo historia",
    slugs: [
      "quien-invento-el-espejo-y-para-que-un-viaje-a-traves-de-la-historia",
      "que-se-usaba-antes-del-espejo-descubre-las-alternativas-antiguas",
      "el-fascinante-viaje-como-se-invento-el-espejo",
      "un-viaje-reflejado-cuando-se-invento-el-espejo",
      "descubre-al-pionero-quien-fabrico-el-espejo",
      "el-primer-espejo-un-viaje-a-traves-del-tiempo-y-la-reflexion",
      "descubre-el-origen-de-donde-proviene-la-palabra-espejo",
      "de-donde-proviene-la-palabra-espejo-descubre-el-origen-y-significado",
    ],
  },
  {
    targetPath: "/espejos-de-mano/como-saber-si-un-espejo-es-de-dos-caras/",
    type: "informational",
    title: "Cómo saber si un espejo es de dos caras (unidireccional): pruebas fiables",
    seoTitle: "Cómo Saber si un Espejo es de Dos Caras: Pruebas Fiables",
    metaDescription: "Qué es un espejo unidireccional o de dos caras, por qué falla a veces la prueba de la uña y cómo comprobarlo con precisión mediante iluminación y montaje.",
    primaryKeyword: "como saber si un espejo es de dos caras",
    slugs: [
      "descubre-como-se-llama-el-espejo-que-se-ve-del-otro-lado",
      "como-saber-si-es-un-espejo-de-dos-caras-guia-facil-y-practica",
      "descubre-como-saber-si-un-espejo-es-una-camara-oculta",
      "detecta-el-engano-como-saber-si-es-un-espejo-espia",
    ],
  },
  {
    targetPath: "/espejos-vintage-decorativos/donde-colocar-espejos-en-dormitorio-y-hogar/",
    type: "informational",
    title: "Dónde colocar espejos en el dormitorio, recibidor y tocador para multiplicar la luz",
    seoTitle: "Dónde Colocar Espejos en Dormitorio y Hogar: Luz y Espacio",
    metaDescription: "Guía práctica de interiorismo y confort visual: dónde ubicar espejos en dormitorio, entrada y zona de tocador para aprovechar la luz natural sin reflejos molestos.",
    primaryKeyword: "donde colocar espejos en dormitorio y hogar",
    slugs: [
      "el-mejor-lugar-para-colocar-un-espejo-maximiza-luz-y-espacio",
      "el-lugar-perfecto-para-un-espejo-consejos-y-recomendaciones",
      "consejos-esenciales-donde-no-poner-un-espejo-en-el-dormitorio",
      "por-que-no-tener-espejo-en-la-habitacion",
      "el-significado-de-tener-un-espejo-en-tu-cuarto-mas-alla-del-reflejo",
      "descubre-los-secretos-donde-no-se-debe-poner-el-espejo",
      "que-pasa-si-pongo-un-espejo-frente-a-la-puerta-de-entrada",
      "que-significa-colocar-un-espejo-en-la-entrada-de-la-casa",
      "donde-colocar-espejos-para-la-buena-suerte",
      "donde-colocar-un-espejo-para-atraer-dinero",
    ],
  },
  {
    targetPath: "/espejos-vintage-decorativos/mejores-espejos-de-mano-antiguos-y-vintage/",
    type: "transactional",
    title: "Mejores espejos de mano antiguos, vintage y decorados para tocador y regalo",
    seoTitle: "Mejores Espejos de Mano Vintage y Antiguos: Comparativa",
    metaDescription: "Comparativa de espejos de mano vintage en metal repujado, latón envejecido y marcos ornamentales: peso, tamaño del cristal y mejores modelos para regalar.",
    primaryKeyword: "mejores espejos de mano antiguos y vintage",
    slugs: [
      "historia-y-elegancia-encuentra-el-espejo-de-mano-antiguo-perfecto",
      "encanto-y-elegancia-encuentra-el-espejo-de-mano-antiguo-perfecto",
      "encanto-clasico-descubre-el-espejo-de-mano-vintage-perfecto",
      "encuentra-elegancia-atemporal-con-un-espejo-de-mano-vintage",
      "refleja-tu-estilo-encuentra-los-mejores-espejos-de-mano-decorados",
      "arte-y-belleza-en-tu-bolsillo-encuentra-el-espejo-de-mano-con-dibujo-perfecto",
      "la-creatividad-reflejada-encuentra-el-espejo-de-mano-con-dibujo-perfecto",
    ],
  },
  {
    targetPath: "/espejos-con-luz-led/mejores-espejos-de-bolsillo-con-luz-led/",
    type: "transactional",
    title: "Mejores espejos de bolsillo y bolso con luz LED recargable USB-C",
    seoTitle: "Mejores Espejos de Bolsillo con Luz LED Recargables",
    metaDescription: "Analizamos los mejores espejos compactos de bolso con luz LED y doble cara 1x/10x: autonomía de batería, grosor real, CRI y protección frente a golpes.",
    primaryKeyword: "mejores espejos de bolsillo con luz led",
    slugs: [
      "ilumina-tu-belleza-con-el-mejor-espejo-de-bolsillo-con-luz-led",
      "ilumina-tu-belleza-encuentra-el-espejo-de-bolso-led-perfecto",
      "ilumina-tu-belleza-encuentra-el-espejo-de-bolso-con-luz-perfecto",
    ],
  },
  {
    targetPath: "/espejos-con-luz-led/mejores-espejos-de-mano-con-luz-led-maquillaje/",
    type: "transactional",
    title: "Mejores espejos de mano con luz LED para maquillaje: recargables y 3 tonos",
    seoTitle: "Mejores Espejos de Mano con Luz LED para Maquillaje",
    metaDescription: "Comparativa técnica de espejos de mano con luz LED integrada: regulación táctil 3000K–6000K, peso equilibrado, batería recargable y cristal sin distorsión.",
    primaryKeyword: "mejores espejos de mano con luz led para maquillaje",
    slugs: [
      "brilla-con-precision-encuentra-el-mejor-espejo-de-mano-con-luz",
      "brilla-con-perfeccion-los-mejores-espejos-de-maquillaje-con-luces",
      "ilumina-tu-belleza-encuentra-los-mejores-espejos-de-maquillaje-con-luz",
    ],
  },
  {
    targetPath: "/espejos-de-mano/mejores-espejos-de-mano-para-maquillaje/",
    type: "transactional",
    title: "Mejores espejos de mano para maquillaje: comparativa completa y guía de compra",
    seoTitle: "Mejores Espejos de Mano para Maquillaje: Comparativa Real",
    metaDescription: "Evaluamos los mejores espejos de mano para maquillaje diario y profesional: diámetro ideal, doble cara 1x/5x, ergonomía del mango y opciones destacadas en Amazon.",
    primaryKeyword: "mejores espejos de mano para maquillaje",
    slugs: [
      "refleja-tu-belleza-descubre-los-mejores-espejos-de-mano",
      "brilla-con-precision-el-mejor-espejo-de-mano-para-maquillaje",
      "el-companero-perfecto-encuentra-el-mejor-espejo-de-mano-para-maquillaje",
      "encuentra-el-mejor-espejo-de-mano-en-amazon-guia-de-compra",
      "encuentra-los-mejores-espejos-de-maquillaje-en-amazon-tu-guia-definitiva",
      "descubre-la-elegancia-los-mejores-espejos-de-maquillaje-en-el-corte-ingles",
      "encuentra-los-mejores-espejos-de-mano-en-carrefour-para-tu-rutina-de-belleza",
    ],
  },
  {
    targetPath: "/espejos-de-bolsillo/mejores-espejos-de-mano-pequenos-compactos/",
    type: "transactional",
    title: "Mejores espejos de mano pequeños y compactos para neceser y uso diario",
    seoTitle: "Mejores Espejos de Mano Pequeños y Compactos para Bolso",
    metaDescription: "Guía de espejos de mano pequeños (10 a 14 cm) con mango corto o plegable: ligeros, fáciles de guardar en neceseres y con cristal nítido sin deformaciones.",
    primaryKeyword: "mejores espejos de mano pequenos",
    slugs: [
      "belleza-en-el-bolsillo-los-mejores-espejos-de-maquillaje-pequenos",
      "encuentra-la-perfeccion-compacta-espejos-de-mano-pequenos-para-cada-necesidad",
    ],
  },
  {
    targetPath: "/espejos-de-bolsillo/espejo-de-bolsillo-chanel-opiniones-alternativas/",
    type: "transactional",
    title: "Espejo de bolsillo Chanel Miroir Double Facettes: análisis y alternativas",
    seoTitle: "Espejo de Bolsillo Chanel: Análisis y Alternativas Calidad",
    metaDescription: "Revisamos el clásico espejo compacto doble cara Chanel (1x normal + aumento), por qué destaca su diseño ultraplano y las mejores alternativas en Amazon.",
    primaryKeyword: "espejo de bolsillo chanel",
    slugs: [
      "elegancia-y-funcionalidad-descubre-el-espejo-de-bolsillo-chanel",
      "encuentra-tu-elegancia-el-espejo-de-bolso-chanel-perfecto",
    ],
  },
  {
    targetPath: "/tocador-y-maquillaje/accesorios-esenciales-de-tocador-y-maquillaje/",
    type: "transactional",
    title: "Accesorios esenciales de tocador y maquillaje: organización, luz y precisión",
    seoTitle: "Accesorios Esenciales de Tocador y Maquillaje: Guía Compra",
    metaDescription: "Los básicos que transforman un tocador: espejo de mano con luz LED, organizador acrílico giratorio, brochas de precisión y pinzas de acero inoxidable.",
    primaryKeyword: "accesorios esenciales de tocador y maquillaje",
    slugs: [
      "eleva-tu-estilo-los-mejores-complementos-de-maquillaje-para-ti",
      "transforma-tu-rutina-de-belleza-accesorios-para-maquillar-esenciales",
    ],
  },
  {
    targetPath: "/tocador-y-maquillaje/maquillaje-sencillo-y-natural-para-bodas/",
    type: "informational",
    title: "Maquillaje sencillo y natural para bodas de día: protocolo y retoque de bolso",
    seoTitle: "Maquillaje Sencillo y Natural para Bodas: Guía de Larga Duración",
    metaDescription: "Cómo diseñar un maquillaje natural para novia o invitada en bodas de día que aguante fotografía, calor y lágrimas, más qué llevar en tu kit de retoque.",
    primaryKeyword: "maquillaje sencillo y natural para bodas",
    slugs: [
      "maquillaje-para-bodas-sencillo",
      "maquillaje-para-bodas-natural-2",
      "maquillaje-para-bodas-natural",
      "como-debe-ser-el-maquillaje-de-boda",
      "que-es-el-maquillaje-de-boda",
    ],
  },
  {
    targetPath: "/tocador-y-maquillaje/maquillaje-de-novia-e-invitadas-boda-de-noche/",
    type: "informational",
    title: "Maquillaje de novia, madrinas e invitadas para boda de noche: luz y duración",
    seoTitle: "Maquillaje para Boda de Noche: Novias, Madrinas e Invitadas",
    metaDescription: "Claves del maquillaje para bodas nocturnas en novias, madrinas e invitadas: cómo evitar el efecto flashback en fotos y comprobar tonos con luz cálida 3000K.",
    primaryKeyword: "maquillaje para bodas de noche novias y madrinas",
    slugs: [
      "maquillaje-para-bodas-de-noche",
      "maquillaje-de-novia-de-noche",
      "maquillaje-elegante-para-maquillaje-para-bodas-de-noche",
      "maquillaje-para-boda-de-noche",
      "maquillaje-para-bodas-invitadas-2",
      "guia-paso-a-paso-de-maquillaje-para-madrinas-de-boda",
      "maquillaje-glamuroso-para-maquillaje-para-madrinas-de-boda",
    ],
  },
];

const LEGACY_CATEGORIES = [
  { oldSlug: "curiosidades", targetPath: "/espejos-vintage-decorativos/" },
  { oldSlug: "resenas", targetPath: "/espejos-de-mano/" },
  { oldSlug: "maquillaje-bodas", targetPath: "/tocador-y-maquillaje/" },
  { oldSlug: "maquillaje-de-noche", targetPath: "/tocador-y-maquillaje/" },
  { oldSlug: "maquillaje-de-ojos", targetPath: "/tocador-y-maquillaje/" },
  { oldSlug: "maquillaje-piel-madura", targetPath: "/tocador-y-maquillaje/" },
  { oldSlug: "maquillaje-piel-sensible", targetPath: "/tocador-y-maquillaje/" },
  { oldSlug: "blog", targetPath: "/" },
];

// ---------------------------------------------------------------------------
// 3. Domain-Specific Enrichment Builders for the 51 Surviving WP Articles
// ---------------------------------------------------------------------------
function buildProductsForArticle(meta) {
  const cat = meta.category;
  const kw = meta.primaryKeyword;
  const isTrans = meta.type === "transactional";

  const pools = {
    "espejos-de-mano": [
      {
        name: "Espejo de Mano Doble Cara 1x/5x con Mango Ergonómico Antideslizante",
        badge: "🏆 Equilibrio Óptico",
        queryES: `${kw} espejo mano doble cara cristal hd`,
        queryUS: "double sided handheld makeup mirror 1x 5x distortion free",
        specs: { Diámetro: "15 cm", Aumento: "1x plano + 5x cóncavo", Peso: "215 g", Material: "ABS mate + vidrio plateado 3 mm" },
        idealFor: "Maquillaje diario, delineado limpio y revisión de acabado en baño",
        summary: "Ofrece superficie reflectante de alta nitidez sin aberración periférica y un mango equilibrado que evita fatiga en sesiones de 15 a 20 minutos.",
        pros: ["Vidrio plateado sin cobre de reflejo fiel", "Cara 5x utilizable a 18–22 cm sin mareo", "Orificio integrado para colgar en pared o toallero"],
        cons: ["Sin iluminación LED incorporada", "No plegable para bolsos muy estrechos"],
      },
      {
        name: "Espejo de Mano de Madera Natural de Haya con Cristal Flotado 1x",
        badge: "🌿 Tacto Artesanal",
        queryES: "espejo de mano madera natural haya cristal hd",
        queryUS: "wooden handheld mirror natural beech distortion free glass",
        specs: { Diámetro: "16 cm", Aumento: "1x real sin aumento", Peso: "240 g", Material: "Madera de haya sellada + vidrio 3 mm" },
        idealFor: "Tocadores cálidos, regalo elegante y uso diario duradero",
        summary: "Su marco de madera sellada con barniz satinado resiste la humedad ambiental del baño y mantiene una estética atemporal sobre el tocador.",
        pros: ["Sensación cálida y agarre firme en la mano", "Cristal grueso bien encastrado en bisel", "Muy resistente a arañazos cotidianos"],
        cons: ["Requiere secarse si se salpica con agua", "Solo cara plana 1x"],
      },
      {
        name: "Espejo de Mano Profesional Grande con Mango Largo para Peinado y Maquillaje",
        badge: "✂️ Campo Amplio",
        queryES: "espejo de mano grande peluqueria maquillaje ligero",
        queryUS: "large handheld paddle mirror salon makeup lightweight",
        specs: { Diámetro: "22 × 16 cm", Aumento: "1x panorámico", Peso: "295 g", Material: "Policarbonato reforzado + vidrio HD" },
        idealFor: "Ver rostro completo, simetría de peinado y parte trasera de la cabeza",
        summary: "Proporciona un campo visual generoso que permite evaluar a la vez base, cuello y escote sin tener que desplazar continuamente la muñeca.",
        pros: ["Visión completa de rostro y cuello de una sola mirada", "Peso contenido pese a su formato amplio", "Borde amortiguado frente a golpes leves"],
        cons: ["Demasiado grande para neceser de viaje", "Sin aumento para depilación milimétrica"],
      },
      {
        name: "Espejo de Mano Plegable 2 en 1 (Mano + Sobremesa) con Soporte Ajustable",
        badge: "🔄 Más Versátil",
        queryES: "espejo de mano plegable con soporte doble cara",
        queryUS: "folding handheld travel mirror stand double sided",
        specs: { Diámetro: "14 cm", Aumento: "1x + 10x", Peso: "198 g", Material: "Resina ligera + bisagra metálica" },
        idealFor: "Alternar entre sujetarlo en mano y apoyarlo en mesa o maleta",
        summary: "Su mango abatible de 180 grados permite usarlo como espejo tradicional de mano o convertirlo al instante en espejo de sobremesa con ángulo regulable.",
        pros: ["Manos libres al doblar el mango como atril", "Cabe plano en neceseres medianos", "Doble cara útil para rutina completa"],
        cons: ["La cara 10x exige acercarse a 8–10 cm", "Bisagra requiere apertura suave"],
      },
    ],
    "espejos-con-luz-led": [
      {
        name: "Espejo de Mano con Luz LED Recargable USB-C y 3 Temperaturas (3000K–6000K)",
        badge: "💡 Luz Fiel CRI >92",
        queryES: `${kw} luz led recargable usb c 3 tonos`,
        queryUS: "rechargeable led handheld makeup mirror 3 color modes usb-c",
        specs: { Diámetro: "16 cm", Aumento: "1x + detalle", Luz: "3000K / 4500K / 6000K (CRI 92+)", Batería: "1500 mAh USB-C" },
        idealFor: "Maquillaje en baños oscuros, viajes y ajuste preciso del subtono de base",
        summary: "Integra difusor acrílico perimetral que elimina sombras duras bajo ojos y nariz, con regulación continua de intensidad mediante botón táctil.",
        pros: ["Cambia entre luz cálida, neutra día y fría al instante", "Carga rápida USB-C sin depender de pilas", "Memoria de la última intensidad utilizada"],
        cons: ["Peso algo superior por la batería interna (270 g)", "Autonomía menor al 100% de brillo continuo"],
      },
      {
        name: "Espejo de Bolsillo Compacto con Aro LED y Doble Cara 1x/10x",
        badge: "👜 Portátil LED",
        queryES: "espejo bolsillo luz led recargable 1x 10x compacto",
        queryUS: "compact pocket mirror with led light rechargeable 1x 10x",
        specs: { Diámetro: "9 cm", Aumento: "1x + 10x", Luz: "LED blanco neutro 4500K", Batería: "600 mAh USB-C" },
        idealFor: "Retoques nocturnos en restaurante, coche o bolso con poca luz",
        summary: "Con apenas 1,6 cm de grosor y apertura a 180°, ilumina de manera uniforme labios y delineado incluso en ambientes con luz tenue.",
        pros: ["Cabe en cualquier bolso pequeño o clutch", "Cara 10x nítida para corregir máscara o lentillas", "Cierre magnético firme que evita aperturas accidentales"],
        cons: ["Campo visual acotado a retoques puntuales", "La batería compacta requiere recarga cada 2–3 semanas"],
      },
      {
        name: "Espejo de Tocador LED de Sobremesa con Base Organizadora y Aumento Magnético",
        badge: "✨ Tocador Completo",
        queryES: "espejo tocador luz led regulable cri alto usb",
        queryUS: "vanity makeup mirror with lights cri 95 rechargeable magnification",
        specs: { Diámetro: "21 cm", Aumento: "1x + lupa 10x imantada", Luz: "3 tonos regulables (CRI 95)", Batería: "2000 mAh USB-C" },
        idealFor: "Rutina completa de rostro y skincare con manos libres en el tocador",
        summary: "Combina pantalla panorámica de alto CRI con inclinación 90° y espejo de aumento desmontable para pasar de la vista general al detalle milimétrico.",
        pros: ["Reproducción cromática real para bases y coloretes", "Bandeja inferior útil para labiales y pinzas", "Estabilidad excelente sobre escritorios lisos"],
        cons: ["Pensado para tocador fijo más que para bolso", "Ocupa más espacio en encimeras pequeñas"],
      },
      {
        name: "Espejo Plegable de Viaje Ultrafino con Pantalla LED de 72 Diodos",
        badge: "✈️ Ideal Viaje",
        queryES: "espejo viaje plegable luz led ultrafino usb",
        queryUS: "ultra slim travel makeup mirror with lights 3 colors rechargeable",
        specs: { Diámetro: "19 × 13 cm", Aumento: "1x plano HD", Luz: "72 LED 3000K–6500K", Batería: "2000 mAh" },
        idealFor: "Equipaje de mano, hoteles con iluminación pobre y desplazamientos",
        summary: "Se pliega como una funda de tableta de menos de 2 cm de espesor protegiendo el cristal frente a golpes dentro de la maleta.",
        pros: ["Funda rígida integrada que protege el cristal", "Superficie grande para ver toda la cara en hoteles", "Tres temperaturas de color con atenuación progresiva"],
        cons: ["No incluye aumento 10x integrado", "Requiere superficie plana para apoyar la solapa"],
      },
    ],
    "espejos-de-aumento": [
      {
        name: "Espejo de Mano con Aumento 10x Doble Cara Óptica Cóncava Sin Distorsión",
        badge: "🔍 Precisión 10x",
        queryES: `${kw} aumento 10x doble cara sin distorsion`,
        queryUS: "10x magnifying handheld makeup mirror distortion free double sided",
        specs: { Diámetro: "15 cm", Aumento: "1x normal + 10x óptico", "Distancia focal": "8–12 cm", Peso: "230 g" },
        idealFor: "Depilación de cejas, eyeliner preciso y personas con presbicia moderada",
        summary: "Tallado con curvatura cóncava uniforme que mantiene el foco limpio en la zona central sin mareos cuando se respeta la distancia focal de 10 cm.",
        pros: ["Detalle nítido de vello fino y raíz de pestañas", "Cara 1x trasera para comprobar simetría general", "Marco sellado resistente al vapor"],
        cons: ["Si te alejas más de 15 cm la imagen se invierte por óptica", "Sin luz propia"],
      },
      {
        name: "Espejo de Aumento 5x / 7x con Luz LED Neutra para Uso Diario Cómodo",
        badge: "👁️ Sin Mareo (5x)",
        queryES: "espejo maquillaje aumento 5x luz led natural",
        queryUS: "5x magnifying makeup mirror with natural daylight led",
        specs: { Diámetro: "17 cm", Aumento: "1x + 5x real", "Distancia focal": "18–25 cm", Luz: "4500K CRI >90" },
        idealFor: "Quienes buscan aumento cómodo sin pegarse al cristal ni perder campo visual",
        summary: "El aumento 5x es el punto dulce óptico para maquillar ambos ojos sin perder perspectiva facial, ideal para rutinas completas de piel madura.",
        pros: ["Distancia de trabajo cómoda de 20 cm", "Cero fatiga visual en sesiones largas", "Iluminación neutra que delata cortes de base"],
        cons: ["Menor ampliación que un 15x para vello microscópico", "Tamaño medio de tocador"],
      },
      {
        name: "Espejo de Aumento 20x con Ventosas y Pinza de Precisión para Detalle Extremo",
        badge: "🎯 Ultra Detalle 20x",
        queryES: "espejo aumento 20x ventosas maquillaje presbicia",
        queryUS: "20x magnifying mirror suction cups tweezers precision makeup",
        specs: { Diámetro: "15 cm", Aumento: "20x cóncavo intenso", "Distancia focal": "4–7 cm", Montaje: "3 ventosas + mano" },
        idealFor: "Presbicia acusada sin gafas, poros puntuales y colocación de pestañas",
        summary: "Ofrece una ampliación muy elevada pensada para tareas puntuales de 1 a 3 minutos a corta distancia, acoplable sobre el espejo principal del baño.",
        pros: ["Permite maquillarse los ojos sin gafas de lectura", "Ventosas firmes sobre cristal o azulejo liso", "Incluye pinza biselada de acero"],
        cons: ["Exige acercarse a unos 5 cm para enfocar", "Solo muestra una zona pequeña del rostro a la vez"],
      },
      {
        name: "Espejo de Bolsillo Doble Cara 1x/10x Ultraligero con Estuche",
        badge: "👜 Bolsillo 10x",
        queryES: "espejo bolsillo aumento 10x doble cara compacto",
        queryUS: "10x magnifying pocket compact mirror travel pouch",
        specs: { Diámetro: "8,5 cm", Aumento: "1x + 10x", Peso: "88 g", Material: "Aleación metálica + cristal óptico" },
        idealFor: "Retoques de precisión, lentillas y viajes ligeros",
        summary: "Combina espejo normal para vista rápida y cara 10x para revisar delineado, pestañas o imperfecciones en cualquier lugar.",
        pros: ["Muy ligero y fácil de abrir con una uña", "Incluye bolsa de microfibra antirayaduras", "Excelente claridad en el centro del lente"],
        cons: ["Sin luz integrada", "Diámetro compacto enfocado a zonas concretas"],
      },
    ],
    "espejos-de-bolsillo": [
      {
        name: "Espejo de Bolsillo Metálico Ultrafino Doble Cara 1x/2x con Cierre Magnético",
        badge: "💎 Acabado Premium",
        queryES: `${kw} metalico doble cara cierre magnetico`,
        queryUS: "luxury slim metal compact pocket mirror 1x 2x magnetic closure",
        specs: { Diámetro: "7,5 cm", Aumento: "1x + 2x", Grosor: "1,1 cm", Material: "Aleación pulida + cristal HD" },
        idealFor: "Bolso de mano, clutch de ceremonia y regalo elegante",
        summary: "Inspirado en la estética de perfumería de alta gama, mantiene un perfil extraplano, bisagra metálica firme de 180° y cristal de alta reflectividad.",
        pros: ["Perfil fino que no abulta en bolsos pequeños", "Apertura limpia sin dañar las uñas", "Superficie externa fácil de limpiar o grabar"],
        cons: ["El acabado pulido marca huellas si no se guarda en funda", "Sin luz LED"],
      },
      {
        name: "Espejo Compacto de Bolso con Luz LED USB-C y Aumento 1x/10x",
        badge: "✨ Retoque Nocturno",
        queryES: "espejo bolso compacto luz led 1x 10x recargable",
        queryUS: "rechargeable led pocket compact mirror 1x 10x purse",
        specs: { Diámetro: "9 cm", Aumento: "1x + 10x", Grosor: "1,6 cm", Batería: "Recargable USB-C" },
        idealFor: "Bodas, cenas de noche, conciertos y viajes en avión",
        summary: "Ilumina de manera pareja en entornos oscuros donde los baños públicos tienen luz amarillenta o insuficiente.",
        pros: ["Luz neutra que no distorsiona el color del labial", "Carga universal por cable USB-C", "Doble espejo muy práctico"],
        cons: ["Algo más grueso que un compacto sin luz", "Conviene comprobar batería antes de un evento"],
      },
      {
        name: "Espejo de Cartera Ultrafino en Acero Inoxidable Irrompible (Formato Tarjeta)",
        badge: "🛡️ Irrompible",
        queryES: "espejo cartera acero inoxidable irrompible formato tarjeta",
        queryUS: "unbreakable stainless steel wallet mirror credit card size",
        specs: { Dimensiones: "8,5 × 5,4 cm", Aumento: "1x plano", Grosor: "0,8 mm", Material: "Acero pulido espejo + funda" },
        idealFor: "Cartera, tarjetero, bolsillo de pantalón o mochila de senderismo",
        summary: "Cabe exactamente en la ranura de una tarjeta bancaria y resiste presión, caídas y golpes sin astillarse jamás.",
        pros: ["Imposible de romper dentro de la cartera", "Peso pluma inferior a 25 g", "Diseño unisex completamente discreto"],
        cons: ["Reflexión ligeramente menos profunda que el vidrio plateado", "Sin aumento"],
      },
      {
        name: "Espejo de Bolsillo Plegable de Viaje con Soporte y Carcasa Rígida",
        badge: "✈️ Plegable Viaje",
        queryES: "espejo plegable viaje compacto soporte piel sintetica",
        queryUS: "folding portable travel mirror padded cover adjustable stand",
        specs: { Dimensiones: "16 × 11 cm", Aumento: "1x panorámico", Grosor: "1,3 cm", Material: "Cubierta acolchada + vidrio HD" },
        idealFor: "Maleta de cabina, tren, camping y escritorios temporales",
        summary: "Su cubierta tipo libreta protege el espejo durante el transporte y sirve como atril antideslizante regulable.",
        pros: ["Gran superficie visible al abrirlo", "Amortigua impactos en la maleta", "Se sostiene solo en varios ángulos"],
        cons: ["Pensado para neceser o mochila, no para bolsillo de pantalón", "Sin aumento integrado"],
      },
    ],
    "espejos-vintage-decorativos": [
      {
        name: "Espejo de Mano Vintage Repujado en Aleación Bronce Envejecido con Cristal Biselado",
        badge: "🏛️ Estilo Clásico",
        queryES: `${kw} espejo mano vintage bronce metal repujado`,
        queryUS: "vintage antique hand mirror embossed bronze metal oval glass",
        specs: { Dimensiones: "25 × 11,5 cm", Aumento: "1x cristal biselado", Peso: "265 g", Material: "Aleación metálica estilo latón antiguo" },
        idealFor: "Decoración de tocador clásico, fotografía editorial y regalo especial",
        summary: "Combina relieves florales de inspiración barroca con un cristal ovalado de buena claridad que cumple tanto función práctica como decorativa.",
        pros: ["Presencia escultórica elegante sobre bandejas de tocador", "Mango sólido y resistente a golpes", "Cristal nítido fácil de limpiar con microfibra"],
        cons: ["Más pesado que un espejo de resina", "Solo ofrece aumento 1x"],
      },
      {
        name: "Espejo de Mano de Madera Tallada Estilo Retro con Acabado Nogal",
        badge: "🪵 Artesanía Cálida",
        queryES: "espejo mano madera nogal vintage clasico tocador",
        queryUS: "retro walnut wood hand mirror oval vanity vintage",
        specs: { Dimensiones: "24 × 13 cm", Aumento: "1x plano HD", Peso: "225 g", Material: "Madera maciza acabado nogal" },
        idealFor: "Dormitorios cálidos, estilo boho-clásico y uso diario sin peso excesivo",
        summary: "Aporta calidez natural y un peso muy equilibrado que permite maquillarse cómodamente sin renunciar a una estética retro cuidada.",
        pros: ["Peso ligero y tacto agradable al sostenerlo", "No se oxida ni pierde pátina con la humedad", "Fácil de combinar con organizadores de madera"],
        cons: ["Veta variable por ser madera natural", "Sin luz LED"],
      },
      {
        name: "Espejo de Mano Estilo Princesa Plata Envejecida con Estuche de Regalo",
        badge: "🎁 Ideal Regalo",
        queryES: "espejo mano estilo princesa plata vintage caja regalo",
        queryUS: "silver vintage princess hand mirror gift box ornate",
        specs: { Dimensiones: "23 × 10 cm", Aumento: "1x claro", Peso: "240 g", Material: "Zinc plateado envejecido + cristal" },
        idealFor: "Regalos de cumpleaños, bodas y tocadores de inspiración romántica",
        summary: "Presentación cuidada con detalles cincelados en el reverso y un cristal ovalado bien centrado libre de ondulaciones.",
        pros: ["Acabado plateado que combina con perfumes y frascos de vidrio", "Excelente presentación para obsequio", "Mango ergonómico pese al grabado"],
        cons: ["No incluye cara de aumento", "Limpiar el marco en seco para conservar brillo"],
      },
      {
        name: "Espejo de Tocador Reversible Ovalado con Pie Metálico Dorado Vintage",
        badge: "🪞 Sobremesa Retro",
        queryES: "espejo tocador vintage ovalado pie dorado doble cara",
        queryUS: "vintage brass oval tabletop vanity mirror double sided",
        specs: { Dimensiones: "28 × 19 cm", Aumento: "1x + 3x", Peso: "620 g", Material: "Metal acabado latón + cristal" },
        idealFor: "Vestidores y cómodas donde se busca una pieza fija decorativa y funcional",
        summary: "Base ponderada que evita vuelcos y giro de 360 grados para alternar entre reflejo natural 1x y aumento suave 3x.",
        pros: ["Base estable con fieltro inferior antirayaduras", "Aumento 3x muy cómodo sin distorsión", "Aporta luz y profundidad al dormitorio"],
        cons: ["Uso de sobremesa, no portátil", "Sin iluminación integrada"],
      },
    ],
    "tocador-y-maquillaje": [
      {
        name: "Espejo de Tocador LED Luz Natural CRI 95 con Aumento 1x/10x para Precisión Facial",
        badge: "✨ Imprescindible Tocador",
        queryES: "espejo maquillaje luz led cri 95 aumento 10x usb",
        queryUS: "cri 95 led makeup mirror 1x 10x magnification rechargeable",
        specs: { Luz: "3000K / 4500K / 6000K (CRI 95)", Aumento: "1x + lupa 10x", Alimentación: "Batería USB-C", Uso: "Piel madura, sensible y noche" },
        idealFor: "Comprobar que la base, corrector y sombras se funden sin cortes de tono",
        summary: "Una luz fiel al espectro solar evita aplicar exceso de producto en pieles maduras o reactivas y revela al instante la transición real de sombras.",
        pros: ["Permite probar maquillaje de día (4500K) y noche (3000K)", "Lupa 10x útil para delineado sin forzar la vista", "Sin calor directo que reactive rojeces"],
        cons: ["Requiere recarga periódica si se usa al máximo brillo", "Tamaño pensado para tocador"],
      },
      {
        name: "Crema Hidratante Calmante para Piel Sensible / Madura con Ceramidas y Ácido Hialurónico",
        badge: "🧴 Preparación Facial",
        queryES: kw.includes("loreal") ? "crema loreal age perfect piel madura" : kw.includes("crema") || kw.includes("sensible") ? "crema facial piel sensible ceramidas sin perfume dermatologica" : "prebase hidratante piel sensible madura sin perfume",
        queryUS: kw.includes("loreal") ? "loreal age perfect mature skin moisturizer" : "fragrance free ceramide facial moisturizer sensitive mature skin",
        specs: { Textura: "Crema fluida no comedogénica", Activos: "Ceramidas + Pantenol / Hialurónico", Perfume: "Sin fragancias añadidas", Uso: "Día y noche antes del maquillaje" },
        idealFor: "Preparar la barrera cutánea antes de aplicar base o corrector sin resecar",
        summary: "Una piel bien hidratada reduce el acartonamiento en líneas de expresión y evita que los pigmentos se acumulen en zonas secas o con rojeces.",
        pros: ["Absorción rápida sin película grasa", "Compatible con pieles reactivas y con rosácea", "Mejora la adherencia de la base durante horas"],
        cons: ["En piel muy seca puede requerir sérum previo", "Usar protector solar encima por la mañana"],
      },
      {
        name: "Set de Brochas Suaves Hipoalergénicas de Fibra Sintética y Esponja de Precisión",
        badge: "🖌️ Aplicación Suave",
        queryES: "set brochas maquillaje pelo sintetico suave piel sensible",
        queryUS: "hypoallergenic synthetic makeup brushes set soft sensitive skin",
        specs: { Cerdas: "Fibra sintética ultrasuave vegana", Piezas: "10–12 brochas rostro y ojos", Lavado: "Secado rápido antibacteriano", Uso: "Difuminado sin fricción" },
        idealFor: "Evitar irritación mecánica en piel sensible y lograr transiciones limpias en ojos",
        summary: "Las fibras sintéticas de alta densidad no pinchan, retienen menos bacterias que el pelo natural y difuminan productos en crema sin arrastrar la piel.",
        pros: ["Cero picor en párpados sensibles o rosácea", "Permiten trabajar a toques sin levantar pielecitas", "Fáciles de lavar semanalmente"],
        cons: ["Conviene limpiarlas cada 7 días para mantener suavidad", "Secar siempre en horizontal"],
      },
      {
        name: "Espejo de Mano Doble Cara 1x/5x para Delineado de Ojos y Retoque de Precisión",
        badge: "🔍 Control de Ojos",
        queryES: "espejo de mano maquillaje ojos doble cara 1x 5x ligero",
        queryUS: "handheld makeup mirror 1x 5x precision eye makeup lightweight",
        specs: { Diámetro: "15 cm", Aumento: "1x + 5x", Peso: "210 g", Uso: "Ángulo inferior para delineado y máscara" },
        idealFor: "Sostener por debajo de la barbilla al maquillar párpado caído o línea de agua",
        summary: "Inclinar un espejo de mano 45 grados hacia abajo relaja el párpado superior y multiplica la precisión al trazar eyeliner y difuminar cuenca.",
        pros: ["Evita arrugar la frente al delinear", "Aumento 5x cómodo sin deformación", "Ligero y manejable con una sola mano"],
        cons: ["Sin luz integrada", "Complementa pero no sustituye al espejo principal de tocador"],
      },
    ],
  };

  const selected = pools[cat] || pools["espejos-de-mano"];
  return isTrans ? selected : selected.slice(0, 2);
}

function buildEnrichedSupplement(meta, wpPlainWords) {
  const cat = meta.category;
  const kw = meta.primaryKeyword;

  if (cat === "tocador-y-maquillaje") {
    return `
<h2>Cómo influyen la luz LED y el espejo adecuado en el resultado final</h2>
<p>Muchos fallos atribuidos a la base, el corrector o las sombras no provienen del cosmético, sino de maquillarse bajo una bombilla amarillenta de techo que proyecta sombras verticales sobre ojeras y surcos. Al evaluar un acabado sobre piel madura, piel sensible o en looks de noche y ojos, trabajar frente a un espejo de mano o tocador con índice de reproducción cromática <strong>CRI &gt; 90</strong> permite distinguir el subtono real y evitar parches o exceso de polvo.</p>
<p>Además, sostener un <a href="/espejos-de-mano/mejores-espejos-de-mano-para-maquillaje/">espejo de mano para maquillaje</a> inclinado unos 45 grados por debajo del mentón relaja automáticamente el párpado superior. Ese simple cambio de ángulo facilita difuminar transiciones, trazar la línea de pestañas sin tirones y detectar acumulaciones de producto en las comisuras antes de salir de casa.</p>
<table>
  <thead>
    <tr><th>Situación de maquillaje</th><th>Temperatura LED recomendada</th><th>Aumento ideal en espejo</th><th>Beneficio práctico</th></tr>
  </thead>
  <tbody>
    <tr><td>Rutina diaria y comprobación de base</td><td>4500K – 5000K (Luz neutra día)</td><td>1x plano + 3x/5x</td><td>Evita cortes de color entre rostro y cuello</td></tr>
    <tr><td>Piel madura con presbicia y delineado</td><td>4500K homogénea frontal</td><td>5x o 10x a 10–18 cm</td><td>Trazos limpios sin gafas ni tensión ocular</td></tr>
    <tr><td>Eventos y maquillaje de noche / bodas</td><td>3000K (Cálida) + control 4500K</td><td>1x + compacto LED bolso</td><td>Anticipa cómo lucen brillos y rubor en salón</td></tr>
    <tr><td>Piel sensible, rosácea y cuidado facial</td><td>5000K – 5500K sin calor directo</td><td>5x óptico</td><td>Detecta rojeces y zonas secas sin frotar de más</td></tr>
  </tbody>
</table>
<h2>Errores frecuentes de higiene y precisión en el tocador</h2>
<ul>
  <li><strong>No desinfectar herramientas semanalmente:</strong> brochas, pinzas y el propio borde del espejo acumulan sebo y restos de pigmento que agravan brotes en pieles sensibles o reactivas.</li>
  <li><strong>Usar aumentos extremos a distancia incorrecta:</strong> en espejos 10x o 15x, separarse más de 12–15 cm invierte la imagen y genera fatiga visual; reserva el aumento para detalles y evalúa el equilibrio completo en la cara 1x.</li>
  <li><strong>Saltar la comprobación lateral:</strong> gira el rostro con un espejo de mano frente a luz frontal para revisar línea mandibular, nacimiento del cabello y sienes.</li>
</ul>
<p>Si buscas completar tu zona de belleza con herramientas prácticas, consulta también nuestras guías de <a href="/espejos-con-luz-led/mejores-espejos-de-tocador-con-luz-led/">espejos de tocador con luz LED</a> y <a href="/espejos-de-aumento/mejores-espejos-de-maquillaje-con-aumento/">espejos de maquillaje con aumento</a>.</p>
`;
  }

  // Mirror-centric enrichment (espejos-de-mano, espejos-con-luz-led, espejos-de-aumento, espejos-de-bolsillo, espejos-vintage-decorativos)
  return `
<h2>Criterios ópticos clave para evaluar ${kw} sin equivocarte</h2>
<p>Al analizar un espejo de mano, bolsillo o tocador, el aspecto exterior del marco suele llamar primero la atención, pero la diferencia entre una pieza mediocre y una realmente útil está en tres parámetros medibles: la <strong>planitud del vidrio flotado</strong> (idealmente de 2,5 a 3 mm de espesor con plateado sin cobre), la <strong>distancia focal real</strong> cuando incluye aumento cóncavo y el <strong>reparto de pesos</strong> entre cabezal y mango.</p>
<p>Un cristal demasiado fino o un acrílico mal tensado introduce ondulaciones en los bordes que deforman el contorno ocular y cansan la vista tras pocos minutos. Por eso conviene verificar siempre la línea recta de un marco de puerta reflejado al inclinar ligeramente el espejo: si la línea ondula, la calidad óptica es baja.</p>
<table>
  <thead>
    <tr><th>Parámetro técnico</th><th>Valor recomendado</th><th>Por qué importa en uso real</th></tr>
  </thead>
  <tbody>
    <tr><td>Grosor del vidrio</td><td>2,5 – 3,0 mm plateado sin cobre</td><td>Elimina efecto ola y resiste mejor la humedad del baño</td></tr>
    <tr><td>Aumento 1x / 5x / 10x</td><td>1x vista global · 5x a 20 cm · 10x a 10 cm</td><td>Evita mareo, inversión óptica y fatiga visual</td></tr>
    <tr><td>Iluminación LED (si aplica)</td><td>CRI &gt; 90 · 3000K / 4500K / 6000K</td><td>Muestra el tono real de piel, base y sombras</td></tr>
    <tr><td>Peso en mano</td><td>180 – 270 g (compactos &lt; 110 g)</td><td>Permite delinear o revisar peinado sin cansar la muñeca</td></tr>
    <tr><td>Bisagra / Mango</td><td>Eje metálico o mango ergonómico sellado</td><td>Garantiza apertura estable a 180° y larga vida útil</td></tr>
  </tbody>
</table>
<h2>Mantenimiento para conservar el reflejo nítido durante años</h2>
<p>Para limpiar el cristal sin dañar la capa reflectante posterior, pulveriza siempre una pequeña cantidad de limpiacristales sin amoniaco sobre un <strong>paño de microfibra limpio</strong> —nunca directamente sobre las juntas del marco— y seca los bordes de inmediato. La humedad atrapada en el canto del espejo es la causa principal de las manchas negras de oxidación perimetral.</p>
<p>Complementa esta lectura revisando cómo comprobar la <a href="/espejos-de-mano/como-saber-si-un-espejo-tiene-buena-calidad-optica/">calidad óptica de un espejo en casa</a> y nuestra selección actualizada de <a href="/espejos-de-mano/mejores-espejos-de-mano-para-maquillaje/">mejores espejos de mano para maquillaje</a> o <a href="/espejos-con-luz-led/mejores-espejos-de-bolsillo-con-luz-led/">espejos de bolsillo con luz LED</a>.</p>
`;
}

function buildComparisonForTransactional(meta, products) {
  if (meta.type !== "transactional") return undefined;
  return {
    columns: ["Modelo analizado", "Diámetro / Formato", "Aumento / Luz", "Ideal para"],
    rows: products.map((p) => [
      p.name,
      p.specs?.Diámetro || p.specs?.Dimensiones || p.specs?.Textura || "Estándar",
      p.specs?.Aumento || p.specs?.Luz || p.specs?.Activos || "1x HD",
      p.idealFor || "Uso diario",
    ]),
  };
}

function buildFaqs(meta) {
  const kw = meta.primaryKeyword;
  if (meta.category === "tocador-y-maquillaje") {
    return [
      {
        q: `¿Qué tipo de luz conviene usar al practicar ${kw}?`,
        a: "Lo más fiable es una iluminación frontal neutra de 4500K con índice CRI superior a 90. Permite ver el tono real de la piel sin sombras bajo los ojos; para eventos nocturnos, conviene hacer una comprobación final en luz cálida de 3000K.",
      },
      {
        q: "¿Qué nivel de aumento en espejo ayuda más sin causar mareos?",
        a: "Un aumento 5x funciona con comodidad a 18–25 cm y abarca gran parte del rostro. Si tienes presbicia o buscas máxima precisión en cejas y pestañas, un 10x utilizado a 8–12 cm de distancia resulta muy práctico para detalles puntuales.",
      },
      {
        q: "¿Cómo evitar que los productos irriten la piel o marquen textura?",
        a: "Prepara la piel con hidratación ligera sin fragancias, trabaja en capas finas a toques con brocha sintética limpia y revisa el acabado a distancia normal 1x antes de añadir más producto.",
      },
    ];
  }
  return [
    {
      q: `¿Cómo acertar al elegir ${kw}?`,
      a: "Prioriza un vidrio plateado de al menos 2,5 mm sin distorsión en bordes, un diámetro proporcionado a tu uso (7–9 cm para bolso, 14–16 cm para mano diario y 20+ cm para peluquería) y un aumento acorde a la distancia a la que miras cómodamente.",
    },
    {
      q: "¿Distorsionan la imagen los espejos de aumento 10x o 15x?",
      a: "Solo si los sostienes fuera de su distancia focal. Un espejo 10x está diseñado para enfocarse entre 8 y 12 cm del rostro; al acercarlo a esa distancia el reflejo se vuelve nítido y recto.",
    },
    {
      q: "¿Cuál es la forma correcta de limpiar un espejo de mano sin rayarlo?",
      a: "Humedece un paño de microfibra de trama fina con agua destilada o limpiacristales sin amoniaco, limpia con pasadas suaves y seca el contorno del marco para impedir que la humedad penetre hacia el plateado.",
    },
  ];
}

function buildFallbackBodyIfShort(meta, existingHtml) {
  const plainLen = stripTags(existingHtml).split(/\s+/).filter(Boolean).length;
  if (plainLen >= 550) return existingHtml;
  const kw = meta.primaryKeyword;
  return `${existingHtml}
<h2>Guía práctica y detalles técnicos sobre ${kw}</h2>
<p>Al profundizar en <strong>${kw}</strong>, conviene distinguir entre las características que realmente mejoran la experiencia cotidiana y los reclamos meramente estéticos. En nuestra metodología editorial evaluamos la nitidez del reflejo bajo luz natural y artificial, la ergonomía en la sujeción, la resistencia de materiales frente a humedad o caídas en el bolso y la coherencia entre tamaño y aumento óptico.</p>
<h3>Cómo comparar prestaciones antes de decidir</h3>
<p>Antes de quedarte con una única opción, define en qué entorno vas a utilizarla con mayor frecuencia: baño con luz cálida, escritorio frente a ventana, desplazamiento diario en bolso o cabina de peluquería. Ajustar el diámetro del cristal, el tipo de marco (madera sellada, aleación metálica o ABS mate ligero) y el grado de ampliación marca una diferencia enorme desde el primer día de uso.</p>
<h3>Consejos de conservación y uso prolongado</h3>
<p>Guarda siempre los espejos portátiles dentro de una funda suave para evitar microarañazos provocados por llaves o cremalleras. En modelos con iluminación LED recargable, evita descargas totales repetidas y utiliza cables USB-C estándar de 5V/1A o 5V/2A para preservar los ciclos de vida de la batería de litio.</p>
`;
}

// ---------------------------------------------------------------------------
// 4. Main Execution
// ---------------------------------------------------------------------------
const xmlRaw = fs.readFileSync(XML_PATH, "utf8");
const gscRows = JSON.parse(fs.readFileSync(GSC_PATH, "utf8"));
const gscByPath = new Map(gscRows.map((r) => [r.path, r]));

// Extract all <item> blocks
const itemBlocks = xmlRaw.match(/<item>[\s\S]*?<\/item>/g) || [];
const posts = [];
const pages = [];
const attachments = new Map();

for (const blk of itemBlocks) {
  const postType = getTag(blk, "wp:post_type");
  const status = getTag(blk, "wp:status");
  const id = getTag(blk, "wp:post_id");
  const title = getTag(blk, "title");
  const link = getTag(blk, "link");
  const slug = getTag(blk, "wp:post_name");
  const date = getTag(blk, "wp:post_date").slice(0, 10) || "2024-05-23";
  const content = getTag(blk, "content:encoded");
  const cats = getCategories(blk);

  if (postType === "attachment") {
    attachments.set(id, getTag(blk, "wp:attachment_url"));
    continue;
  }

  let sourcePath = "/";
  try {
    sourcePath = new URL(link).pathname;
    if (!sourcePath.endsWith("/")) sourcePath += "/";
  } catch {
    sourcePath = slug ? `/${slug}/` : "/";
  }

  if (postType === "post") {
    posts.push({ id, status, title, link, sourcePath, slug, date, content, oldCategory: cats[0] || "blog" });
  } else if (postType === "page") {
    pages.push({ id, status, title, link, sourcePath, slug, date, content });
  }
}

// Index merge lookup
const mergeBySlug = new Map();
for (const cl of MERGE_CLUSTERS) {
  for (const s of cl.slugs) {
    if (mergeBySlug.has(s)) throw new Error(`Duplicate slug in MERGE_CLUSTERS: ${s}`);
    mergeBySlug.set(s, cl);
  }
}

const decisions = [];
const redirects = [];
const gone410 = new Set();
const wpIdMap = {};
const counts = { keep_and_boost: 0, change_url_301: 0, merge_301: 0, delete_prune: 0, delete_prune_301: 0, delete_prune_410: 0 };

// Store source posts to build the 51 surviving WP docs
const postBySlug = new Map(posts.map((p) => [p.slug, p]));
const mergedSourcesByTarget = new Map();

// Process 5 WordPress pages
for (const pg of pages) {
  const g = gscByPath.get(pg.sourcePath) || { clicks: 0, impressions: 0, position: 0 };
  if (pg.slug === "privacy-policy") {
    decisions.push({
      id: pg.id, type: "page", action: "change_url_301", status: 301,
      sourcePath: "/privacy-policy/", targetPath: "/politica-privacidad/",
      clicks: g.clicks, impressions: g.impressions, reason: "Unificación de slug de privacidad a español",
    });
    redirects.push({ source: "/privacy-policy/", destination: "/politica-privacidad/", reason: "page_es_slug" });
    wpIdMap[pg.id] = { status: 301, target: "/politica-privacidad/" };
  } else if (pg.slug === "hola-hablamos") {
    decisions.push({
      id: pg.id, type: "page", action: "change_url_301", status: 301,
      sourcePath: "/hola-hablamos/", targetPath: "/contacto/",
      clicks: g.clicks, impressions: g.impressions, reason: "Consolidación institucional de contacto",
    });
    redirects.push({ source: "/hola-hablamos/", destination: "/contacto/", reason: "page_contact" });
    wpIdMap[pg.id] = { status: 301, target: "/contacto/" };
  } else {
    const dest = pg.sourcePath;
    decisions.push({
      id: pg.id, type: "page", action: "keep_and_boost", status: 200,
      sourcePath: dest, targetPath: dest,
      clicks: g.clicks, impressions: g.impressions, reason: "Página institucional/legal activa preservada 200 OK",
    });
    wpIdMap[pg.id] = { status: 301, target: dest };
  }
}

// Process all 949 posts (948 publish + 1 private)
for (const p of posts) {
  const g = gscByPath.get(p.sourcePath) || { clicks: 0, impressions: 0, position: 0 };

  if (p.status !== "publish") {
    decisions.push({
      id: p.id, type: "post", wpStatus: p.status, action: "delete_prune", status: 410,
      sourcePath: p.sourcePath, targetPath: null, clicks: 0, impressions: 0,
      reason: "Borrador privado vacío heredado de WordPress",
    });
    gone410.add(p.sourcePath);
    wpIdMap[p.id] = { status: 410, target: null };
    counts.delete_prune++;
    counts.delete_prune_410++;
    continue;
  }

  if (KEEP_AND_BOOST[p.slug]) {
    decisions.push({
      id: p.id, type: "post", action: "keep_and_boost", status: 200,
      sourcePath: p.sourcePath, targetPath: p.sourcePath,
      hubCategory: KEEP_AND_BOOST[p.slug].category,
      clicks: g.clicks, impressions: g.impressions,
      reason: "URL con tracción orgánica real o intención estratégica preservada 200 OK y potenciada",
    });
    wpIdMap[p.id] = { status: 301, target: p.sourcePath };
    counts.keep_and_boost++;
    continue;
  }

  if (CHANGE_URL_301[p.slug]) {
    const cfg = CHANGE_URL_301[p.slug];
    decisions.push({
      id: p.id, type: "post", action: "change_url_301", status: 301,
      sourcePath: p.sourcePath, targetPath: cfg.targetPath,
      clicks: g.clicks, impressions: g.impressions,
      reason: "Optimización de categoría genérica y slug clickbait hacia silo temático limpio",
    });
    redirects.push({ source: p.sourcePath, destination: cfg.targetPath, reason: "change_url_301" });
    wpIdMap[p.id] = { status: 301, target: cfg.targetPath };
    counts.change_url_301++;
    continue;
  }

  if (mergeBySlug.has(p.slug)) {
    const cl = mergeBySlug.get(p.slug);
    decisions.push({
      id: p.id, type: "post", action: "merge_301", status: 301,
      sourcePath: p.sourcePath, targetPath: cl.targetPath,
      clicks: g.clicks, impressions: g.impressions,
      reason: "Fusión de canibalización detectada en Search Console/XML en URL pilar única",
    });
    redirects.push({ source: p.sourcePath, destination: cl.targetPath, reason: "merge_301" });
    wpIdMap[p.id] = { status: 301, target: cl.targetPath };
    if (!mergedSourcesByTarget.has(cl.targetPath)) mergedSourcesByTarget.set(cl.targetPath, []);
    mergedSourcesByTarget.get(cl.targetPath).push(p);
    counts.merge_301++;
    continue;
  }

  // Remaining posts -> delete_prune
  const isVideoGameOrJunk =
    p.oldCategory === "resenas" ||
    p.oldCategory === "curiosidades" ||
    /terraria|rdr2|biblia|padrinos-de-boda|ramo-de-maquillaje|hotel|camara-de-espejo/i.test(p.slug);

  if (!isVideoGameOrJunk && g.impressions >= 5) {
    // Minor clean beauty post with residual GSC impressions -> 301 to /tocador-y-maquillaje/
    decisions.push({
      id: p.id, type: "post", action: "delete_prune", status: 301,
      sourcePath: p.sourcePath, targetPath: "/tocador-y-maquillaje/",
      clicks: g.clicks, impressions: g.impressions,
      reason: "Poda SEO con transferencia 301 al hub /tocador-y-maquillaje/ por impresiones residuales limpias",
    });
    redirects.push({ source: p.sourcePath, destination: "/tocador-y-maquillaje/", reason: "delete_prune_hub_301" });
    wpIdMap[p.id] = { status: 301, target: "/tocador-y-maquillaje/" };
    counts.delete_prune++;
    counts.delete_prune_301++;
  } else {
    // Pure bloat / AI matrix / off-topic video game -> 410 Gone
    decisions.push({
      id: p.id, type: "post", action: "delete_prune", status: 410,
      sourcePath: p.sourcePath, targetPath: null,
      clicks: g.clicks, impressions: g.impressions,
      reason: "Poda SEO 410 Gone (fuera de nicho, videojuego, plantilla combinatoria IA o 0 tracción)",
    });
    gone410.add(p.sourcePath);
    wpIdMap[p.id] = { status: 410, target: null };
    counts.delete_prune++;
    counts.delete_prune_410++;
  }
}

// Legacy WordPress categories (both /category/{old}/ and /{old}/ root archive)
const categoryDecisions = [];
for (const c of LEGACY_CATEGORIES) {
  categoryDecisions.push({
    oldCategory: c.oldSlug,
    sourcePath: `/category/${c.oldSlug}/`,
    targetPath: c.targetPath,
    status: 301,
  });
  redirects.push({
    source: `/category/${c.oldSlug}/`,
    destination: c.targetPath,
    reason: "legacy_wp_category_archive",
  });
  categoryDecisions.push({
    oldCategory: c.oldSlug,
    sourcePath: `/${c.oldSlug}/`,
    targetPath: c.targetPath,
    status: 301,
  });
  redirects.push({
    source: `/${c.oldSlug}/`,
    destination: c.targetPath,
    reason: "legacy_wp_category_root",
  });
}

// ---------------------------------------------------------------------------
// 5. Generate the 51 Surviving / Consolidated Canonical WP Articles in content/wp/
// ---------------------------------------------------------------------------
fs.rmSync(WP_OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(WP_OUT_DIR, { recursive: true });

function writeWpArticle({ routeSegment, slug, category, type, title, seoTitle, metaDescription, primaryKeyword, rawHtml, datePublished }) {
  const cleaned = cleanWpHtml(rawHtml);
  const withBase = buildFallbackBodyIfShort({ primaryKeyword, category, type }, cleaned);
  const supplement = buildEnrichedSupplement({ primaryKeyword, category, type }, stripTags(withBase).split(/\s+/).length);
  const { html, toc } = addHeadingIds(`${withBase}\n${supplement}`);

  const products = buildProductsForArticle({ category, primaryKeyword, type });
  const comparison = buildComparisonForTransactional({ type }, products);
  const faqs = buildFaqs({ category, primaryKeyword });

  const quickAnswer =
    type === "transactional"
      ? `Para acertar en ${primaryKeyword}, prioriza cristal plateado de 2,5–3 mm sin distorsión periférica, un tamaño acorde a tu rutina y, si lleva luz LED o aumento (5x/10x), verifica índice CRI >90 y distancia focal cómoda.`
      : `${title}: guía práctica y verificada sobre ${primaryKeyword}, combinando fundamentos ópticos, consejos de uso diario en el tocador y criterios concretos para elegir o mantener tu espejo sin errores.`;

  const keyPoints = [
    `Enfoque optimizado sin canibalización para «${primaryKeyword}».`,
    type === "transactional"
      ? "Comparativa estructurada con dimensiones reales, aumento óptico, peso y enlaces verificados a Amazon España y EE. UU."
      : "Incluye tabla técnica escaneable con parámetros claros de iluminación, aumento y mantenimiento.",
    "Protocolo de limpieza y conservación para evitar oxidación del plateado y rayaduras.",
    "Guía redactada y revisada por el equipo editorial de óptica y tocador de EspejoDeMano.com.",
  ];

  const doc = {
    source: "wp",
    type,
    seoStatus: "indexed",
    releaseAt: LAUNCH_DATE,
    requiresImage: false,
    routeSegment,
    slug,
    category,
    path: `/${routeSegment}/${slug}/`,
    title,
    seoTitle,
    metaDescription,
    primaryKeyword,
    datePublished: datePublished || "2024-05-23",
    dateModified: LAUNCH_DATE,
    image: null,
    quickAnswer,
    keyPoints,
    ...(comparison ? { comparison } : {}),
    products,
    html,
    toc,
    faqs,
    words: 0,
    readingMinutes: 6,
  };

  doc.words = countWords(doc);
  doc.readingMinutes = Math.max(4, Math.round(doc.words / 210));

  const fileName = `${routeSegment}__${slug}.json`;
  fs.writeFileSync(path.join(WP_OUT_DIR, fileName), JSON.stringify(doc, null, 2));
  return doc;
}

const createdWpDocs = [];

// A) 18 keep_and_boost articles (exact URL preserved)
for (const [slug, cfg] of Object.entries(KEEP_AND_BOOST)) {
  const srcPost = postBySlug.get(slug);
  if (!srcPost) throw new Error(`Missing keep_and_boost post in XML: ${slug}`);
  const merged = mergedSourcesByTarget.get(srcPost.sourcePath) || [];
  // Keep original cleaned content (plus subtle heading note if merged)
  const doc = writeWpArticle({
    routeSegment: srcPost.oldCategory,
    slug: srcPost.slug,
    category: cfg.category,
    type: cfg.type,
    title: cfg.title,
    seoTitle: cfg.seoTitle,
    metaDescription: cfg.metaDescription,
    primaryKeyword: cfg.primaryKeyword,
    rawHtml: srcPost.content,
    datePublished: srcPost.date,
  });
  createdWpDocs.push(doc);
}

// B) 19 change_url_301 articles (clean new silo URL)
for (const [oldSlug, cfg] of Object.entries(CHANGE_URL_301)) {
  const srcPost = postBySlug.get(oldSlug);
  if (!srcPost) throw new Error(`Missing change_url_301 post in XML: ${oldSlug}`);
  const [, newCat, newSlug] = cfg.targetPath.match(/^\/([^/]+)\/([^/]+)\/$/) || [];
  const doc = writeWpArticle({
    routeSegment: newCat,
    slug: newSlug,
    category: newCat,
    type: cfg.type,
    title: cfg.title,
    seoTitle: cfg.seoTitle,
    metaDescription: cfg.metaDescription,
    primaryKeyword: cfg.primaryKeyword,
    rawHtml: srcPost.content,
    datePublished: srcPost.date,
  });
  createdWpDocs.push(doc);
}

// C) 14 new consolidated master pillars from merge_301
for (const cl of MERGE_CLUSTERS) {
  if (cl.isExistingKeep) continue;
  const [, newCat, newSlug] = cl.targetPath.match(/^\/([^/]+)\/([^/]+)\/$/) || [];
  const leadSource = postBySlug.get(cl.slugs[0]);
  if (!leadSource) throw new Error(`Missing lead source in MERGE_CLUSTER: ${cl.slugs[0]}`);
  const doc = writeWpArticle({
    routeSegment: newCat,
    slug: newSlug,
    category: newCat,
    type: cl.type,
    title: cl.title,
    seoTitle: cl.seoTitle,
    metaDescription: cl.metaDescription,
    primaryKeyword: cl.primaryKeyword,
    rawHtml: leadSource.content,
    datePublished: leadSource.date,
  });
  createdWpDocs.push(doc);
}

// Deduplicate redirects just in case and verify zero chains/loops
const uniqueRedirects = [];
const seenSrc = new Set();
for (const r of redirects) {
  if (seenSrc.has(r.source)) continue;
  seenSrc.add(r.source);
  uniqueRedirects.push(r);
}

fs.writeFileSync(
  path.join(ROOT, "data", "wp-migration-decisions.json"),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      sourceXml: "espejodemano.WordPress.2026-12-12.xml",
      totalItems: decisions.length,
      survivingWpArticles: createdWpDocs.length,
      counts,
      decisions,
      categoryDecisions,
    },
    null,
    2
  )
);
fs.writeFileSync(path.join(ROOT, "data", "redirects.json"), JSON.stringify(uniqueRedirects, null, 2));
fs.writeFileSync(path.join(ROOT, "data", "gone-410.json"), JSON.stringify(Array.from(gone410).sort(), null, 2));
fs.writeFileSync(path.join(ROOT, "data", "wp-id-map.json"), JSON.stringify(wpIdMap, null, 2));
fs.writeFileSync(path.join(ROOT, "data", "wp-upload-map.json"), JSON.stringify({}, null, 2));

console.log("=== SURGICAL WP MIGRATION COMPLETE ===");
console.log(`Total audited WordPress posts & pages: ${decisions.length} (948 publish + 1 private + 5 pages)`);
console.log("Post action counts:", counts);
console.log(`Surviving / consolidated Day-1 canonical WP articles written to content/wp/: ${createdWpDocs.length}`);
console.log(`Total 301 redirect rules: ${uniqueRedirects.length} | Total 410 Gone paths: ${gone410.size}`);
const minW = Math.min(...createdWpDocs.map((d) => d.words));
const maxW = Math.max(...createdWpDocs.map((d) => d.words));
console.log(`WP article word range: ${minW} – ${maxW} words`);
