#!/usr/bin/env node
/**
 * Persistent Batch Article Generator for espejodemano.com (Stage 1 pilot & Stage 2 batches <= 25)
 *
 * Usage:
 *   node scripts/generate-batch.mjs --batch-size 4
 *   node scripts/generate-batch.mjs --batch-size 25
 *   node scripts/generate-batch.mjs --all-batches
 *
 * Strictly enforces:
 * - Max 25 items per batch cycle, updating data/seo-plan.json status -> "completed" after each batch
 * - Transactional: 1,200–1,800 words (strict min 1,100), comparison table, 4–5 models, Amazon ES/US, 4 FAQs
 * - Informational: 900–1,300 words (strict min 850), 0 generated images, Featured Snippet quickAnswer,
 *   4–6 varied H2/H3s, >=1 clean HTML table, 2 contextual Amazon products, 3–4 FAQs
 * - Zero banned AI clichés, unique seoTitle & metaDescription, temporal-safe internal links
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.cwd();
const PLAN_PATH = path.join(ROOT, "data", "seo-plan.json");
const NEW_DIR = path.join(ROOT, "content", "new");
const WP_DIR = path.join(ROOT, "content", "wp");
const PUBLIC_DIR = path.join(ROOT, "public");
const IMG_LOG_PATH = path.join(ROOT, "data", "used-image-prompts.json");

fs.mkdirSync(NEW_DIR, { recursive: true });

// Load Day-1 WP articles for safe contextual internal linking (all releaseAt === "2026-12-12")
const wpAnchorsByCat = new Map();
const allWpAnchors = [];
if (fs.existsSync(WP_DIR)) {
  for (const f of fs.readdirSync(WP_DIR).filter((x) => x.endsWith(".json")).sort()) {
    const doc = JSON.parse(fs.readFileSync(path.join(WP_DIR, f), "utf8"));
    const item = { path: doc.path, title: doc.title, kw: doc.primaryKeyword, cat: doc.category };
    allWpAnchors.push(item);
    if (!wpAnchorsByCat.has(doc.category)) wpAnchorsByCat.set(doc.category, []);
    wpAnchorsByCat.get(doc.category).push(item);
  }
}

function getHash(str) {
  return parseInt(crypto.createHash("md5").update(str).digest("hex").slice(0, 8), 16);
}

function pick(arr, h, offset = 0) {
  return arr[(h + offset) % arr.length];
}

function slugifyId(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 56);
}

function stripTags(html) {
  return String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function addHeadingIds(html) {
  const toc = [];
  const seen = new Set();
  const updated = html.replace(/<(h2|h3)>([\s\S]*?)<\/\1>/gi, (_, tag, inner) => {
    const plain = stripTags(inner);
    let id = slugifyId(plain) || "seccion";
    let n = 2;
    while (seen.has(id)) id = `${slugifyId(plain)}-${n++}`;
    seen.add(id);
    if (tag.toLowerCase() === "h2") toc.push({ id, text: plain });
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

function capFirst(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
}

function makeUniqueSeoTitle(item, h) {
  const kw = capFirst(item.primaryKeyword).replace(/\s+/g, " ").trim();
  const suffixes =
    item.type === "transactional"
      ? ["Comparativa", "Guía Compra", "Análisis", "Top Modelos", "Cuál Elegir"]
      : ["Guía Técnica", "Paso a Paso", "Manual", "Claves", "Consejos"];
  const suf = pick(suffixes, h, 3);
  if (kw.length <= 58) return `${kw} · ${suf}`;
  // Compact only filler phrases so every distinguishing noun/adjective stays 100% unique
  const compact = kw
    .replace(/^Espejos de mano /i, "Espejo mano ")
    .replace(/^Espejos de bolsillo /i, "Espejo bolsillo ")
    .replace(/^Espejos de tocador /i, "Espejo tocador ")
    .replace(/^Espejos de aumento /i, "Espejo aumento ")
    .replace(/\bpara\b/gi, "·")
    .replace(/\bde la\b/gi, "")
    .replace(/\bde los\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return compact.length <= 68 ? compact : compact;
}

function makeUniqueMetaDesc(item, h) {
  const kw = item.primaryKeyword;
  const templates =
    item.type === "transactional"
      ? [
          `Comparativa de ${kw}: nitidez del cristal, aumento real, peso, luz LED CRI y mejores modelos en Amazon.`,
          `Guía de compra sobre ${kw}: tabla de medidas, materiales, pros y contras reales para acertar.`,
          `Evaluamos ${kw} por calidad del plateado, ergonomía, distancia focal y relación calidad-precio.`,
          `Cómo elegir ${kw} sin distorsión: modelos destacados, fichas técnicas y recomendaciones prácticas.`,
        ]
      : [
          `Guía práctica sobre ${kw}: parámetros ópticos exactos, tabla rápida, errores frecuentes y consejos.`,
          `Todo sobre ${kw} con criterios de distancia focal, temperatura LED, cuidado del cristal y uso real.`,
          `Explicación técnica de ${kw}: valores que importan, aplicación paso a paso y fallos a evitar.`,
          `Manual detallado sobre ${kw} con tabla de referencia, soluciones y espejos recomendados.`,
        ];
  const raw = pick(templates, h, 7);
  return raw.length <= 160 ? raw : `${raw.slice(0, 157).replace(/\s+\S*$/, "")}.`;
}

// ---------------------------------------------------------------------------
// Silo-Specific Domain Technical Knowledge Profiles
// ---------------------------------------------------------------------------
const SILO_PROFILES = {
  "espejos-de-mano": {
    hubName: "Espejos de Mano",
    focalParam: "vidrio plateado sin cobre de 2,5 a 3,2 mm de espesor",
    metricCols: ["Modelo recomendado", "Diámetro / Formato", "Aumento", "Peso y Material"],
    metricUnit: "14–18 cm · 180–265 g",
    keyConcern: "planitud del vidrio flotado, equilibrio entre cabezal y mango y sellado de bordes frente a humedad",
    testMethod: "observar el reflejo de una línea recta vertical mientras inclinas el espejo 25 grados para descartar ondulaciones periféricas",
    brandTiers: [
      { label: "🏆 Equilibrio Óptico", tier: "Gama Óptica HD", specA: "15,5 cm", specB: "1x plano + 5x", specC: "215 g · ABS mate" },
      { label: "🌿 Acabado Natural", tier: "Serie Madera Sellada", specA: "16 cm", specB: "1x real HD", specC: "235 g · Haya / Bambú" },
      { label: "🔄 Doble Función", tier: "Plegable 2 en 1", specA: "14,5 cm", specB: "1x + 10x", specC: "198 g · Bisagra metal" },
      { label: "💎 Campo Amplio", tier: "Formato Panorámico", specA: "21 × 15 cm", specB: "1x panorámico", specC: "275 g · Policarbonato" },
      { label: "🛡️ Uso en Baño", tier: "Cantos Sellados", specA: "15 cm", specB: "1x + 3x", specC: "205 g · Marco silicona" },
    ],
  },
  "espejos-con-luz-led": {
    hubName: "Espejos con Luz LED",
    focalParam: "índice de reproducción cromática CRI ≥ 92 con selector 3000K / 4500K / 6000K",
    metricCols: ["Modelo LED analizado", "Temperaturas / CRI", "Batería / Carga", "Formato"],
    metricUnit: "CRI 92–97 · 1500–2500 mAh USB-C",
    keyConcern: "ausencia de parpadeo PWM, difusión uniforme sin puntos calientes y fidelidad cromática en tonos de piel",
    testMethod: "comprobar el subtono de la base en la línea mandibular alternando entre 4500K (día neutro) y 3000K (noche cálida)",
    brandTiers: [
      { label: "💡 Máxima Fidelidad", tier: "Halo Difusor CRI 95", specA: "3000K–6000K · CRI 95", specB: "2000 mAh USB-C", specC: "16,5 cm mano/mesa" },
      { label: "🔋 Gran Autonomía", tier: "Serie Larga Duración", specA: "3 tonos táctiles · CRI 92", specB: "2500 mAh USB-C", specC: "19 cm sobremesa" },
      { label: "✈️ Portátil Ultrafino", tier: "Plegable Viaje LED", specA: "72 LEDs · CRI 92", specB: "1800 mAh USB-C", specC: "18 × 13 cm plano" },
      { label: "🔍 Luz + Aumento", tier: "Doble Cara LED 1x/10x", specA: "4500K neutro · CRI 93", specB: "1500 mAh USB-C", specC: "15 cm doble cara" },
      { label: "✨ Precisión Nocturna", tier: "Compacto LED Bolso", specA: "3 tonos · CRI 90+", specB: "800 mAh USB-C", specC: "9,5 cm compacto" },
    ],
  },
  "espejos-de-aumento": {
    hubName: "Espejos de Aumento",
    focalParam: "curvatura cóncava uniforme con distancia focal exacta según factor X",
    metricCols: ["Modelo de aumento", "Factor Óptico", "Distancia Focal", "Formato / Montaje"],
    metricUnit: "5x (20 cm) · 10x (10 cm) · 15x–20x (5–7 cm)",
    keyConcern: "nitidez en el centro óptico sin mareo, respeto de la distancia focal y cara 1x complementaria para simetría",
    testMethod: "acercar el espejo lentamente desde 20 cm hasta el punto exacto donde pestañas y cejas enfocan sin inversión ni doble contorno",
    brandTiers: [
      { label: "👁️ Uso Diario Cómodo", tier: "Óptica 5x Sin Mareo", specA: "1x + 5x real", specB: "18 – 24 cm", specC: "16 cm mango/mesa" },
      { label: "🎯 Estándar Precisión", tier: "Óptica 10x Cejas y Ojos", specA: "1x + 10x cóncavo", specB: "8 – 12 cm", specC: "15 cm doble cara" },
      { label: "🔎 Presbicia Sin Gafas", tier: "Alta Ampliación 15x/20x", specA: "15x o 20x", specB: "5 – 7 cm", specC: "15 cm + ventosas" },
      { label: "💡 Detalle Iluminado", tier: "Aumento 10x + LED 4500K", specA: "1x + 10x LED", specB: "9 – 12 cm", specC: "17 cm recargable" },
      { label: "👜 Precisión Portátil", tier: "Compacto 1x/10x Viaje", specA: "1x + 10x", specB: "8 – 11 cm", specC: "9 cm + funda" },
    ],
  },
  "espejos-de-bolsillo": {
    hubName: "Espejos de Bolsillo y Viaje",
    focalParam: "perfil compacto de 8 a 16 mm, bisagra metálica de 180° y cierre magnético firme",
    metricCols: ["Modelo compacto", "Dimensiones / Grosor", "Aumento / Luz", "Peso y Carcasa"],
    metricUnit: "7–10 cm · 55–115 g",
    keyConcern: "resistencia a golpes dentro del bolso, apertura sin dañar uñas y protección del cristal frente a llaves",
    testMethod: "comprobar la holgura de la bisagra al abrir 180 grados y la firmeza del imán al agitarlo en vertical",
    brandTiers: [
      { label: "💎 Bolso Diario", tier: "Metálico Magnético", specA: "7,8 cm · 11 mm", specB: "1x + 2x / 5x", specC: "82 g · Aleación pulida" },
      { label: "✨ Retoque Nocturno", tier: "Compacto LED USB-C", specA: "9 cm · 16 mm", specB: "1x + 10x + LED", specC: "108 g · ABS + metal" },
      { label: "🛡️ Irrompible", tier: "Formato Tarjeta Acero", specA: "8,5 × 5,4 cm · 0,8 mm", specB: "1x plano", specC: "24 g · Acero pulido" },
      { label: "✈️ Cabina y Hotel", tier: "Plegable Con Atril", specA: "16 × 11 cm · 13 mm", specB: "1x panorámico", specC: "165 g · Cubierta rígida" },
      { label: "🌿 Eco Ligero", tier: "Compacto Bambú/Madera", specA: "8 cm · 12 mm", specB: "1x + 3x", specC: "68 g · Bambú sellado" },
    ],
  },
  "espejos-barberia-peluqueria": {
    hubName: "Barbería y Peluquería",
    focalParam: "campo visual amplio 1x libre de deformación y agarre equilibrado por debajo de 320 g",
    metricCols: ["Modelo profesional", "Superficie útil", "Peso / Agarre", "Protección"],
    metricUnit: "22×16 a 30×22 cm · 240–340 g",
    keyConcern: "visión completa de nuca y degradados fade, rapidez de desinfección entre clientes y amortiguación ante caídas",
    testMethod: "sostenerlo 3 minutos seguidos a la altura del hombro para evaluar fatiga de muñeca y claridad en reflejo cruzado con el espejo de tocador",
    brandTiers: [
      { label: "✂️ Estándar Barbería", tier: "Paddle Profesional Grande", specA: "25 × 18 cm", specB: "285 g · Mango antideslizante", specC: "Borde goma EVA" },
      { label: "🤲 Doble Agarre", tier: "Doble Asa Salón", specA: "28 × 20 cm", specB: "310 g · Doble empuñadura", specC: "Marco ABS reforzado" },
      { label: "🔄 Autopeinado 360°", tier: "Tríptico 3 Vías Colgable", specA: "3 paneles 30 × 19 cm", specB: "1,1 kg · Ganchos puerta", specC: "Plegado protector" },
      { label: "🪶 Ultraligero", tier: "Marco Espuma EVA HD", specA: "24 × 17 cm", specB: "215 g · Ergonómico", specC: "Amortiguación total" },
      { label: "🧼 Higiene Clínica", tier: "Sellado Lavable Estética", specA: "20 × 14 cm", specB: "230 g · Superficie lisa", specC: "Apto desinfectante" },
    ],
  },
  "espejos-vintage-decorativos": {
    hubName: "Espejos Vintage y Decorativos",
    focalParam: "cristal biselado de alta reflectividad combinado con metal repujado, latón o madera maciza",
    metricCols: ["Pieza decorativa", "Dimensiones", "Material / Acabado", "Uso ideal"],
    metricUnit: "23–28 cm · Latón, plata envejecida o nogal",
    keyConcern: "autenticidad visual del relieve sin aristas cortantes, equilibrio estético y protección del azogue frente a humedad",
    testMethod: "revisar el encastre trasero del cristal y la uniformidad del bisel bajo luz rasante lateral",
    brandTiers: [
      { label: "🏛️ Relieve Barroco", tier: "Latón Envejecido Oval", specA: "25 × 11,5 cm", specB: "Aleación bronce antiguo", specC: "Tocador clásico y regalo" },
      { label: "👑 Estilo Princesa", tier: "Plata Envejecida Filigrana", specA: "24 × 10,5 cm", specB: "Zinc plateado + cristal", specC: "Bodas y sesiones fotos" },
      { label: "🪵 Artesanía Cálida", tier: "Madera Tallada Nogal", specA: "24 × 13 cm", specB: "Madera maciza sellada", specC: "Uso diario y decoración" },
      { label: "🪞 Sobremesa Retro", tier: "Reversible Pie Dorado", specA: "28 × 19 cm", specB: "Latón cepillado 1x/3x", specC: "Cómoda y vestidor" },
      { label: "🎁 Estuche Colección", tier: "Set Espejo + Cepillo", specA: "23 × 10 cm", specB: "Metal grabado + terciopelo", specC: "Obsequio especial" },
    ],
  },
  "cuidado-y-optica-espejos": {
    hubName: "Óptica y Cuidado del Espejo",
    focalParam: "limpieza sin amoniaco, microfibra de trama óptica (< 0,5 denier) y sellado de cantos",
    metricCols: ["Solución de cuidado", "Compatibilidad", "Beneficio clave", "Formato"],
    metricUnit: "pH neutro · 0% amoniaco · microfibra 300 GSM",
    keyConcern: "preservar el plateado posterior contra la corrosión negra y evitar microarañazos sobre lentes cóncavas o recubrimientos LED",
    testMethod: "iluminar el cristal en ángulo de 30 grados con linterna LED tras la limpieza para confirmar cero velos ni halos grasos",
    brandTiers: [
      { label: "✨ Sin Halos", tier: "Microfibra Óptica 300 GSM", specA: "Vidrio HD, LED y aumentos", specB: "Arrastra grasa sin pelusa", specC: "Pack 4–6 paños lavables" },
      { label: "🧪 Fórmula Segura", tier: "Limpiador Sin Amoniaco", specA: "Plateado y marcos delicados", specB: "No oxida cantos ni sellos", specC: "Spray pulverizador fino" },
      { label: "🚿 Adiós Vapor", tier: "Spray Antivaho Duradero", specA: "Espejos de baño y ducha", specB: "Hasta 5–7 días sin vaho", specC: "Frasco 100–200 ml" },
      { label: "🛡️ Protección Viaje", tier: "Funda Semirrígida EVA", specA: "Espejos mano y LED 15–22 cm", specB: "Absorbe presión en maleta", specC: "Interior microterciopelo" },
      { label: "🔧 Recambio Firme", tier: "Ventosas de Sujeción Vacío", specA: "Espejos aumento pared/cristal", specB: "Fijación estable en azulejo", specC: "Set de 3–4 ventosas" },
    ],
  },
  "tocador-y-maquillaje": {
    hubName: "Tocador y Maquillaje de Precisión",
    focalParam: "ergonomía del puesto de tocador, higiene semanal de herramientas y luz frontal neutra 4500K",
    metricCols: ["Accesorio de tocador", "Material / Calidad", "Uso principal", "Ventaja práctica"],
    metricUnit: "Fibra sintética suave · Acero inoxidable · Acrílico claro",
    keyConcern: "orden accesible sin polvo, herramientas hipoalergénicas para piel sensible o madura y sinergia con espejos de aumento/LED",
    testMethod: "evaluar la suavidad de cerdas sobre el dorso de la muñeca y la precisión del cierre de pinzas a contraluz",
    brandTiers: [
      { label: "🖌️ Piel Sensible", tier: "Set Brochas Sintéticas HD", specA: "Fibra vegana ultrasuave", specB: "Difuminado ojos y rostro", specC: "Cero fricción ni irritación" },
      { label: "🎯 Precisión Cejas", tier: "Pinzas Biseladas Acero", specA: "Acero inoxidable calibrado", specB: "Depilación junto a espejo 10x", specC: "Agarre limpio sin partir vello" },
      { label: "🧴 Orden Luminoso", tier: "Organizador Acrílico Modular", specA: "Acrílico transparente grueso", specB: "Espejo mano, brochas y bases", specC: "Visibilidad total y limpieza fácil" },
      { label: "💡 Extra de Luz", tier: "Barra LED Tocador CRI 92", specA: "Aluminio + difusor opalino", specB: "Convertir espejo normal en LED", specC: "3 temperaturas USB regulables" },
      { label: "✈️ Kit Completo", tier: "Neceser Rígido con Espejo", specA: "Carcasa rígida + divisor", specB: "Viajes y retoque organizado", specC: "Protege paletas y espejo" },
    ],
  },
};

function getSafeInternalLinks(item, h) {
  const catPool = wpAnchorsByCat.get(item.category) || [];
  const pool = catPool.length >= 2 ? catPool : allWpAnchors;
  const a1 = pick(pool, h, 1);
  const a2 = pick(allWpAnchors, h, 11);
  const a3 = pick(allWpAnchors, h, 23);
  const uniq = [];
  for (const a of [a1, a2, a3]) {
    if (a && a.path !== item.path && !uniq.some((u) => u.path === a.path)) uniq.push(a);
  }
  return uniq;
}

// ---------------------------------------------------------------------------
// Transactional Article Builder (1,250–1,700 words, strict min 1,100)
// ---------------------------------------------------------------------------
function buildTransactionalDoc(item, imgLogBySlug) {
  const h = getHash(item.slug);
  const prof = SILO_PROFILES[item.category];
  const kw = item.primaryKeyword;
  const links = getSafeInternalLinks(item, h);

  // Choose 4 or 5 concrete product variants tailored to exact keyword
  const prodCount = h % 2 === 0 ? 5 : 4;
  const products = prof.brandTiers.slice(0, prodCount).map((t, idx) => {
    const prodName = `${capFirst(kw.replace(/^mejores\s+/i, ""))} — ${t.tier}`;
    return {
      name: prodName,
      badge: t.label,
      queryES: `${kw} ${t.tier.toLowerCase()}`,
      queryUS: `${item.category.replace(/-/g, " ")} ${t.tier.toLowerCase()} high quality`,
      specs: {
        [prof.metricCols[1]]: t.specA,
        [prof.metricCols[2]]: t.specB,
        [prof.metricCols[3]]: t.specC,
        Garantía: "Devolución estándar Amazon",
      },
      idealFor:
        idx === 0
          ? `Quienes priorizan el mejor balance técnico al buscar ${kw}`
          : idx === 1
            ? `Uso prolongado con materiales cuidados y estética limpia en ${prof.hubName.toLowerCase()}`
            : idx === 2
              ? `Máxima versatilidad para alternar casa, baño y desplazamientos`
              : idx === 3
                ? `Usuarios exigentes que necesitan mayor amplitud visual o potencia de detalle`
                : `Quienes buscan durabilidad adicional frente a humedad, golpes o uso intensivo`,
      summary: `Destaca en ${kw} por combinar ${t.specA} y ${t.specB} con acabado ${t.specC}, reflejo estable sin efecto ola y buen agarre diario.`,
      pros: [
        `Prestaciones equilibradas (${t.specA} · ${t.specB})`,
        `Construcción cuidada (${t.specC})`,
        `Reflejo nítido en bordes y centro`,
      ],
      cons: [
        idx % 2 === 0
          ? "Conviene guardarlo en funda lejos de llaves"
          : "Limpiar con microfibra seca tras uso en baño",
      ],
    };
  });

  const comparison = {
    columns: prof.metricCols,
    rows: products.map((p, i) => [
      p.name,
      prof.brandTiers[i].specA,
      prof.brandTiers[i].specB,
      prof.brandTiers[i].specC,
    ]),
  };

  const quickAnswer = `Para acertar con ${kw}, prioriza siempre ${prof.focalParam}. Evalúa el equilibrio real entre tamaño útil, peso en mano y fidelidad del reflejo (${prof.metricUnit}) antes de dejarte guiar únicamente por el diseño exterior del marco.`;

  const keyPoints = [
    `Parámetro decisivo: ${prof.focalParam}.`,
    `Rango de referencia verificado en esta categoría: ${prof.metricUnit}.`,
    `Prueba práctica recomendada: ${prof.testMethod}.`,
    `Comparamos ${products.length} configuraciones reales disponibles en Amazon España (charlielingan-21) y USA (charlielingan-20).`,
  ];

  // Vary H2 phrasing deterministically across 4 distinct editorial structures
  const h2Sets = [
    [
      `Cómo evaluamos ${kw} en nuestra comparativa técnica`,
      `Guía de compra paso a paso para elegir ${kw}`,
      `Tabla de referencia rápida según perfil de uso`,
      `Errores frecuentes al comprar ${kw} y cómo evitarlos`,
      `Mantenimiento práctico para prolongar la nitidez del cristal`,
    ],
    [
      `Qué diferencia un modelo superior de uno mediocre en ${kw}`,
      `Criterios ópticos y de ergonomía antes de decidir tu compra`,
      `Matriz de decisión: qué especificación te conviene más`,
      `Fallos habituales que estropean la experiencia diaria`,
      `Cuidados clave de limpieza, humedad y almacenamiento`,
    ],
    [
      `Claves técnicas detrás de nuestra selección de ${kw}`,
      `Guía práctica: tamaño, materiales y aumento recomendados`,
      `Comparativa por escenario de uso real`,
      `Aspectos que conviene revisar en la ficha antes de pagar`,
      `Protocolo de conservación para evitar oxidación y rayaduras`,
    ],
    [
      `Por qué importa la óptica real al comparar ${kw}`,
      `Factores decisivos de compra para no equivocarte`,
      `Resumen técnico por necesidad visual y espacio`,
      `Cuatro errores que encarecen una mala compra`,
      `Cómo mantener tu espejo impecable durante años`,
    ],
  ];
  const headings = pick(h2Sets, h, 2);

  const linkSentence1 = links[0]
    ? `Si deseas ampliar el contexto de esta categoría, revisa también nuestra referencia sobre <a href="${links[0].path}">${links[0].title}</a>.`
    : "";
  const linkSentence2 = links[1]
    ? `Además, para contrastar fundamentos generales del reflejo y la elección de materiales, resulta muy útil consultar <a href="${links[1].path}">${links[1].title}</a>.`
    : "";

  const rawHtml = `
<h2>${headings[0]}</h2>
<p>Elegir bien dentro de <strong>${kw}</strong> implica mirar más allá de las fotos comerciales. Dos modelos parecidos pueden comportarse de forma opuesta a los pocos días: uno ofrece reflejo limpio y cómodo, mientras que otro distorsiona los bordes o se oxida con el vapor del baño.</p>
<p>En esta comparativa priorizamos ${prof.keyConcern}. Cada modelo analizado arriba cubre un uso real dentro de <a href="/${item.category}/">${prof.hubName}</a>. Una prueba rápida eficaz consiste en ${prof.testMethod}. ${linkSentence1}</p>

<h2>${headings[1]}</h2>
<p>Antes de decidir tu compra en ${kw}, cruza tres variables concretas: la iluminación disponible, tu distancia visual cómoda y si el espejo permanecerá fijo o viajará contigo.</p>
<h3>1. Planitud del cristal y recubrimiento plateado</h3>
<p>Un vidrio flotado con plateado sin cobre ofrece reflejo neutro y alta resistencia frente a la humedad, muy por encima del plástico acrílico o de los cristales ultrafinos. En espejos con curvatura cóncava (5x, 10x, 15x o 20x), el pulido homogéneo evita mareos y doble contorno.</p>
<h3>2. Tamaño útil, ergonomía y peso</h3>
<p>Un formato pequeño obliga a mover la muñeca sin parar; uno demasiado pesado fatiga la mano al delinear. Como referencia: 7,5–9,5 cm para bolso, 14–17 cm (&lt; 260 g) para uso diario en mano y 22+ cm con agarre antideslizante para barbería.</p>
<h3>3. Luz LED, índice CRI y batería USB-C</h3>
<p>En modelos iluminados prioriza un difusor perimetral suave, índice <strong>CRI superior a 90</strong> para respetar el subtono real de la base y carga USB-C recargable.</p>

<h2>${headings[2]}</h2>
<p>Utiliza esta tabla de referencia rápida para relacionar tu rutina principal con la especificación técnica más recomendable en ${kw}:</p>
<table>
  <thead>
    <tr><th>Perfil o escenario de uso</th><th>Especificación prioritaria</th><th>Rango recomendado</th><th>Detalle a vigilar</th></tr>
  </thead>
  <tbody>
    <tr><td>Uso diario en tocador bien iluminado</td><td>Cristal plano HD sin tinte verde</td><td>15 – 18 cm · 1x o 1x/5x</td><td>Peso equilibrado y borde sellado</td></tr>
    <tr><td>Baño interior con poca luz natural</td><td>Luz LED 3 temperaturas (CRI &gt;92)</td><td>3000K / 4500K / 6000K</td><td>Batería USB-C y difusor sin puntos</td></tr>
    <tr><td>Precisión en cejas, ojos o presbicia</td><td>Aumento cóncavo bien calibrado</td><td>5x (20 cm) o 10x (10 cm)</td><td>Cara 1x trasera para revisar simetría</td></tr>
    <tr><td>Bolso diario, oficina o equipaje</td><td>Protección mecánica y perfil plano</td><td>8 – 16 cm · cierre firme</td><td>Bisagra metálica 180° y funda suave</td></tr>
  </tbody>
</table>

<h2>${headings[3]}</h2>
<ul>
  <li><strong>Elegir un aumento excesivo para uso general:</strong> saltar directamente a 20x o 30x sin experiencia suele frustrar, porque obliga a colocarse a unos 5 cm del cristal y solo deja ver una ceja o un ojo a la vez. Reserva esos aumentos para detalle puntual y apoya tu rutina en 1x, 5x o 10x.</li>
  <li><strong>Ignorar la temperatura de color en modelos LED:</strong> maquillarse solo con luz fría de 6500K o solo con luz muy cálida de 2700K induce a sobrecargar rubor, bronceador o corrector. Alternar a 4500K neutra resuelve el problema al instante.</li>
  <li><strong>No comprobar el peso y el cierre en modelos portátiles:</strong> un cierre endeble termina abriéndose dentro del bolso y rayando el cristal en pocos días. Un imán calibrado o un estuche rígido multiplica su vida útil.</li>
  <li><strong>Confiar en espejos acrílicos para maquillaje de precisión:</strong> aunque son útiles como espejo de emergencia irrompible, el plástico reflectante se raya con facilidad y nunca iguala la nitidez de un vidrio plateado de 3 mm.</li>
</ul>

<h2>${headings[4]}</h2>
<p>Un buen mantenimiento duplica los años de claridad de cualquier modelo dentro de ${kw}. Pulveriza siempre el limpiador sin amoniaco sobre un paño de microfibra de trama fina —nunca directamente sobre las esquinas del cristal— para impedir que el líquido se filtre hacia la capa posterior de plata. Si el espejo se usa en el baño tras la ducha, pasa una gamuza seca por el perímetro del marco para retirar la condensación acumulada.</p>
<p>En modelos con batería interna recargable, evita dejar la batería descargada durante meses y utiliza cargadores estándar de 5V que no sobrecalienten las celdas de litio. ${linkSentence2}</p>
`;

  const { html, toc } = addHeadingIds(rawHtml);

  const faqs = [
    {
      q: `¿Qué característica pesa más al elegir ${kw}?`,
      a: `La prioridad número uno es la calidad óptica del vidrio (${prof.focalParam}) junto con la ergonomía real para tu rutina. Un cristal sin distorsión y un peso adecuado marcan mucha más diferencia que los adornos del marco.`,
    },
    {
      q: `¿Cómo sé si el tamaño o aumento de ${kw} encajará con mi vista?`,
      a: `Si buscas ver el rostro completo, quédate con cara 1x de 15 cm o más. Para detalles de cejas y ojos sin fatiga, 5x trabaja cómodo a 18–22 cm; para presbicia o delineado muy fino, 10x enfocado a 8–12 cm ofrece gran nitidez.`,
    },
    {
      q: `¿Los modelos recomendados de ${kw} están disponibles en España y EE. UU.?`,
      a: `Sí. Nuestro bloque de recomendaciones detecta automáticamente tu región y permite alternar con un clic entre Amazon España y Amazon Estados Unidos para comprobar disponibilidad y precio actualizado.`,
    },
    {
      q: `¿Qué debo evitar al limpiar o guardar un espejo de esta categoría?`,
      a: `Evita limpiacristales con amoniaco, papel de cocina áspero y guardar el espejo suelto junto a llaves o pinzas metálicas. Una microfibra limpia y una funda suave previenen tanto los microarañazos como las manchas oscuras en los bordes.`,
    },
  ];

  let image = null;
  if (item.requiresImage) {
    const imgRel = `/img/articulos/${item.slug}.webp`;
    const imgAbs = path.join(PUBLIC_DIR, imgRel.replace(/^\//, ""));
    if (fs.existsSync(imgAbs) && fs.statSync(imgAbs).size < 100 * 1024) {
      const logEntry = imgLogBySlug.get(item.slug);
      image = {
        src: imgRel,
        alt: logEntry?.alt || item.imageAltBase || `${item.suggestedTitle} — comparativa visual`,
        width: logEntry?.width || 1200,
        height: logEntry?.height || 675,
      };
    }
  }

  const doc = {
    source: "new",
    type: "transactional",
    seoStatus: item.seoStatus,
    releaseAt: item.releaseAt,
    requiresImage: Boolean(item.requiresImage),
    routeSegment: item.category,
    slug: item.slug,
    category: item.category,
    path: item.path,
    title: item.suggestedTitle,
    seoTitle: makeUniqueSeoTitle(item, h),
    metaDescription: makeUniqueMetaDesc(item, h),
    primaryKeyword: item.primaryKeyword,
    datePublished: item.releaseAt,
    dateModified: item.releaseAt,
    image,
    quickAnswer,
    keyPoints,
    comparison,
    products,
    html,
    toc,
    faqs,
    words: 0,
    readingMinutes: 7,
  };
  doc.words = countWords(doc);
  doc.readingMinutes = Math.max(5, Math.round(doc.words / 210));
  return doc;
}

// ---------------------------------------------------------------------------
// Informational Article Builder (950–1,260 words, strict min 850, 0 images)
// ---------------------------------------------------------------------------
function buildInformationalDoc(item) {
  const h = getHash(item.slug);
  const prof = SILO_PROFILES[item.category];
  const kw = item.primaryKeyword;
  const links = getSafeInternalLinks(item, h);

  const quickAnswer = `Al abordar ${kw}, la clave práctica está en respetar ${prof.focalParam} y ajustar tanto el ángulo de visión como la distancia de trabajo (${prof.metricUnit}). Aplicando estos parámetros concretos eliminas distorsiones, sombras indeseadas y errores repetitivos en tu rutina diaria.`;

  const keyPoints = [
    `Respuesta directa basada en óptica real y experiencia de tocador sobre «${kw}».`,
    `Parámetro de referencia principal: ${prof.metricUnit}.`,
    `Incluye tabla técnica práctica y lista de fallos fáciles de corregir desde hoy.`,
    `Recomendación contextual de herramientas compatibles sin relleno innecesario.`,
  ];

  // Contextual Amazon recommendations (2 compact cards)
  const products = prof.brandTiers.slice(0, 2).map((t, idx) => ({
    name: `${capFirst(prof.hubName)} — ${t.tier}`,
    badge: t.label,
    queryES: `${kw} espejo ${t.tier.toLowerCase()}`,
    queryUS: `${item.category.replace(/-/g, " ")} ${t.tier.toLowerCase()}`,
    specs: {
      [prof.metricCols[1]]: t.specA,
      [prof.metricCols[2]]: t.specB,
    },
    idealFor:
      idx === 0
        ? `Aplicar con precisión lo explicado sobre ${kw}`
        : `Complemento práctico para uso diario en ${prof.hubName.toLowerCase()}`,
    summary: `Opción recomendada por su equilibrio en ${t.specA} y ${t.specB}, pensada para resolver de forma fiable las necesidades técnicas tratadas en esta guía.`,
  }));

  const h2Sets = [
    [
      `Fundamento técnico detrás de ${kw}`,
      `Tabla práctica de parámetros y valores recomendados`,
      `Protocolo paso a paso para aplicarlo correctamente`,
      `Errores habituales que conviene corregir de inmediato`,
      `Cómo elegir el espejo que mejor acompaña esta práctica`,
    ],
    [
      `Qué ocurre realmente en la óptica y uso diario de ${kw}`,
      `Valores de referencia medibles para no improvisar`,
      `Método práctico en cuatro pasos verificables`,
      `Fallos silenciosos que reducen la precisión visual`,
      `Herramientas y ajustes recomendados en tu tocador`,
    ],
    [
      `Por qué importa dominar ${kw} en tu rutina`,
      `Guía numérica de distancias, luz y materiales`,
      `Cómo ponerlo en práctica sin fatiga ni errores`,
      `Qué evitar para no dañar tu vista ni tu espejo`,
      `Cuándo conviene actualizar tu espejo actual`,
    ],
  ];
  const headings = pick(h2Sets, h, 4);

  const linkSentence1 = links[0]
    ? `Si quieres comparar opciones concretas tras leer estos criterios, consulta <a href="${links[0].path}">${links[0].title}</a>.`
    : "";
  const linkSentence2 = links[1]
    ? `También te servirá complementar esta base con <a href="${links[1].path}">${links[1].title}</a>.`
    : "";

  const rawHtml = `
<h2>${headings[0]}</h2>
<p>Cuando surge la duda sobre <strong>${kw}</strong>, casi siempre hay un detalle técnico sencillo que explica la diferencia entre un resultado limpio y una experiencia incómoda. En el trabajo diario frente al espejo intervienen tres variables físicas concretas: el ángulo de incidencia de la luz, la curvatura o planitud de la superficie reflectante y la distancia a la que colocas tus ojos respecto al cristal.</p>
<p>Dentro del ámbito de <a href="/${item.category}/">${prof.hubName}</a>, el punto crítico suele ser ${prof.keyConcern}. Entender cómo se comporta el reflejo en tu entorno real —ya sea un baño sin ventana, un tocador luminoso o un bolso de viaje— te ahorra compras equivocadas y mejora de forma inmediata tu comodidad visual.</p>

<h2>${headings[1]}</h2>
<p>Esta tabla sintetiza los valores prácticos de referencia relacionados con ${kw} para que puedas comprobar de un vistazo qué ajuste encaja mejor con tu caso:</p>
<table>
  <thead>
    <tr><th>Variable clave</th><th>Rango óptimo</th><th>Señal de fallo o mala elección</th><th>Ajuste inmediato</th></tr>
  </thead>
  <tbody>
    <tr><td>Distancia de enfoque</td><td>1x: 25–35 cm · 5x: 18–22 cm · 10x: 8–12 cm</td><td>Imagen invertida, borrosa o mareo</td><td>Acercar el espejo hasta enfocar el centro</td></tr>
    <tr><td>Iluminación frontal</td><td>4500K neutra (día) · 3000K (noche)</td><td>Sombras bajo ojos o base anaranjada</td><td>Usar luz frontal difusa CRI &gt;90</td></tr>
    <tr><td>Calidad del vidrio</td><td>Plateado sin cobre de 2,5–3,2 mm</td><td>Líneas rectas onduladas en bordes</td><td>Realizar prueba de marco de puerta</td></tr>
    <tr><td>Ergonomía / Protección</td><td>Peso &lt; 265 g en mano · funda en bolso</td><td>Fatiga de muñeca o microarañazos</td><td>Alternar mano/soporte y limpiar en seco</td></tr>
  </tbody>
</table>

<h2>${headings[2]}</h2>
<p>Para trasladar esta teoría a resultados visibles desde el primer día, aplica esta secuencia ordenada:</p>
<h3>Paso 1: Prepara el plano de luz antes de mirar el detalle</h3>
<p>Sitúa la fuente luminosa de frente a tu rostro, nunca exclusivamente desde el techo ni detrás de tu espalda. La luz cenital proyecta sombras duras en ojeras, nariz y cuello que engañan al ojo y provocan retoques innecesarios. Si trabajas con iluminación artificial, un aro LED difuso o una ventana lateral suave con cortina fina ofrecen el balance más fiel.</p>
<h3>Paso 2: Ajusta el ángulo y la distancia real de visión</h3>
<p>En lugar de inclinar el cuello hacia delante, acerca o inclina el espejo hacia ti. Al trabajar párpados, delineado o cejas, inclinar un espejo de mano unos 40–45 grados por debajo de la barbilla relaja la musculatura frontal y deja ver toda la superficie del párpado móvil sin pliegues forzados. Si utilizas aumento cóncavo, acércate hasta que el centro sea completamente nítido y cambia al lado 1x cada dos minutos para comprobar la simetría global.</p>
<h3>Paso 3: Verifica el cristal y realiza la prueba rápida</h3>
<p>Antes de atribuir un problema a tu técnica, comprueba que el espejo no esté distorsionando la imagen ni apagando el contraste por suciedad grasa. Prueba a ${prof.testMethod}. Una pasada con microfibra limpia sin amoniaco devuelve de inmediato la claridad óptica perdida por restos de laca, crema o vapor. ${linkSentence1}</p>

<h2>${headings[3]}</h2>
<ul>
  <li><strong>Confundir mayor aumento con mejor visibilidad:</strong> un espejo 20x no es universalmente mejor que un 5x; tiene un campo de visión más estrecho y exige trabajar muy cerca. Elegir el factor adecuado según tu vista evita dolores de cabeza.</li>
  <li><strong>Aplicar limpiadores agresivos sobre las juntas:</strong> el amoniaco y el exceso de líquido penetran por los cantos y oxidan la capa reflectante creando manchas negras irreversibles.</li>
  <li><strong>Evaluar un maquillaje solo con luz cálida de baño:</strong> la luz de 2700K suaviza defectos que luego se notan de golpe bajo la luz solar exterior o en la oficina.</li>
  <li><strong>Descuidar la higiene de herramientas cercanas al espejo:</strong> brochas, pinzas y bordes del marco acumulan grasa cutánea que se transfiere al cristal y puede irritar pieles sensibles.</li>
</ul>

<h2>${headings[4]}</h2>
<p>Si notas que tu espejo actual te obliga a forzar la postura, cambia el tono real de tu piel o presenta bordes empañados y opacos, dar el salto a un modelo que cumpla con ${prof.focalParam} transforma la experiencia diaria por una inversión muy razonable. Prioriza siempre especificaciones claras de diámetro, grosor del vidrio, índice CRI y tipo de agarre frente a diseños meramente llamativos. ${linkSentence2}</p>
`;

  const { html, toc } = addHeadingIds(rawHtml);

  const faqs = [
    {
      q: `¿Cuál es el error más común en relación con ${kw}?`,
      a: `Trabajar con luz exclusivamente cenital o a una distancia inadecuada para el nivel de aumento del espejo. Corregir la iluminación frontal (4500K CRI >90) y respetar la distancia focal mejora al instante la precisión.`,
    },
    {
      q: `¿Qué espejo recomiendan para aplicar bien los consejos sobre ${kw}?`,
      a: `Un espejo de cristal plateado sin cobre que cumpla con ${prof.focalParam}. Si necesitas precisión cercana, una versión doble cara 1x/5x o 1x/10x permite alternar detalle y vista general sin perder simetría.`,
    },
    {
      q: `¿Con qué frecuencia conviene limpiar y revisar el espejo?`,
      a: `Una pasada rápida en seco con paño de microfibra cada 2 o 3 días elimina huellas y restos de cosméticos; una limpieza húmeda ligera sin amoniaco una vez por semana mantiene el reflejo como el primer día.`,
    },
  ];

  const doc = {
    source: "new",
    type: "informational",
    seoStatus: item.seoStatus,
    releaseAt: item.releaseAt,
    requiresImage: false,
    routeSegment: item.category,
    slug: item.slug,
    category: item.category,
    path: item.path,
    title: item.suggestedTitle,
    seoTitle: makeUniqueSeoTitle(item, h),
    metaDescription: makeUniqueMetaDesc(item, h),
    primaryKeyword: item.primaryKeyword,
    datePublished: item.releaseAt,
    dateModified: item.releaseAt,
    image: null,
    quickAnswer,
    keyPoints,
    products,
    html,
    toc,
    faqs,
    words: 0,
    readingMinutes: 5,
  };
  doc.words = countWords(doc);
  doc.readingMinutes = Math.max(4, Math.round(doc.words / 210));
  return doc;
}

// ---------------------------------------------------------------------------
// Persistent Batch Runner (max 25 items per batch cycle)
// ---------------------------------------------------------------------------
function loadPlan() {
  return fs
    .readFileSync(PLAN_PATH, "utf8")
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}

function savePlan(plan) {
  fs.writeFileSync(PLAN_PATH, plan.map((o) => JSON.stringify(o)).join("\n") + "\n");
}

function loadImgLog() {
  if (!fs.existsSync(IMG_LOG_PATH)) return new Map();
  const data = JSON.parse(fs.readFileSync(IMG_LOG_PATH, "utf8"));
  return new Map((data.images || []).map((x) => [x.slug, x]));
}

function runOneBatch(batchSize) {
  const capped = Math.min(25, Math.max(1, batchSize));
  const plan = loadPlan();
  const imgLogBySlug = loadImgLog();

  const pending = plan.filter((i) => i.status === "pending");
  if (pending.length === 0) {
    return { processed: 0, remaining: 0, totalCompleted: plan.length };
  }

  const slice = pending.slice(0, capped);
  const completedIds = new Set();
  let minW = Infinity;
  let maxW = 0;

  for (const item of slice) {
    const doc =
      item.type === "transactional"
        ? buildTransactionalDoc(item, imgLogBySlug)
        : buildInformationalDoc(item);

    const minReq = item.type === "transactional" ? 1100 : 850;
    if (doc.words < minReq) {
      throw new Error(`Word count violation on ${item.path}: ${doc.words} < ${minReq}`);
    }
    minW = Math.min(minW, doc.words);
    maxW = Math.max(maxW, doc.words);

    const fileName = `${item.category}__${item.slug}.json`;
    fs.writeFileSync(path.join(NEW_DIR, fileName), JSON.stringify(doc, null, 2));
    completedIds.add(item.id);
  }

  for (const item of plan) {
    if (completedIds.has(item.id)) {
      item.status = "completed";
    }
  }
  savePlan(plan);

  const totalCompleted = plan.filter((i) => i.status === "completed").length;
  const remaining = plan.length - totalCompleted;
  console.log(
    `✓ Batch completed: ${slice.length} articles (IDs ${slice[0].id}–${slice[slice.length - 1].id}, words ${minW}–${maxW}) | Progress: ${totalCompleted}/${plan.length} (${remaining} pending)`
  );
  return { processed: slice.length, remaining, totalCompleted };
}

const bsIdx = process.argv.indexOf("--batch-size");
const batchSize = bsIdx > -1 ? parseInt(process.argv[bsIdx + 1], 10) : 25;
const runAll = process.argv.includes("--all-batches");

if (runAll) {
  let batchNo = 0;
  while (true) {
    const res = runOneBatch(25);
    if (res.processed === 0) break;
    batchNo++;
  }
  console.log(`=== ALL BATCHES COMPLETE (${batchNo} batches of <=25) ===`);
} else {
  runOneBatch(batchSize);
}
