#!/usr/bin/env node
/**
 * Deterministic Spanish orthographic accent & technical acronym restorer for content/new/*.json.
 * Strictly preserves: path, slug, routeSegment, category, seoStatus, releaseAt, toc[].id, image.src,
 * and ALL HTML tags / attributes (href, id, class) by transforming HTML text nodes only.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const NEW_DIR = path.join(ROOT, "content", "new");

const WORD_MAP = {
  bano: "baño",
  banos: "baños",
  cumpleanos: "cumpleaños",
  anos: "años",
  pequeno: "pequeño",
  pequenos: "pequeños",
  pequena: "pequeña",
  pequenas: "pequeñas",
  muneca: "muñeca",
  pestanas: "pestañas",
  diseno: "diseño",
  danar: "dañar",
  danarlo: "dañarlo",
  pano: "paño",
  panos: "paños",
  empane: "empañe",
  clasico: "clásico",
  clasicos: "clásicos",
  clasica: "clásica",
  depilacion: "depilación",
  distorsion: "distorsión",
  diametro: "diámetro",
  segun: "según",
  guia: "guía",
  guias: "guías",
  ergonomica: "ergonómica",
  ergonomico: "ergonómico",
  ergonomicos: "ergonómicos",
  precision: "precisión",
  revision: "revisión",
  colocacion: "colocación",
  atenuacion: "atenuación",
  tactil: "táctil",
  bateria: "batería",
  baterias: "baterías",
  portatil: "portátil",
  portatiles: "portátiles",
  triptico: "tríptico",
  tripticos: "trípticos",
  magnetica: "magnética",
  magnetico: "magnético",
  magneticos: "magnéticos",
  automatico: "automático",
  automatica: "automática",
  inalambrica: "inalámbrica",
  fria: "fría",
  calida: "cálida",
  rigido: "rígido",
  rigidos: "rígidos",
  dia: "día",
  duracion: "duración",
  indice: "índice",
  lumenes: "lúmenes",
  util: "útil",
  liquida: "líquida",
  fotografia: "fotografía",
  concavo: "cóncavo",
  concavos: "cóncavos",
  practica: "práctica",
  practicas: "prácticas",
  practico: "práctico",
  dioptrias: "dioptrías",
  tipicos: "típicos",
  adaptacion: "adaptación",
  miopia: "miopía",
  extraccion: "extracción",
  aplicacion: "aplicación",
  mascara: "máscara",
  dermatologica: "dermatológica",
  boton: "botón",
  sintetica: "sintética",
  laton: "latón",
  laser: "láser",
  avion: "avión",
  optimo: "óptimo",
  optima: "óptima",
  minimo: "mínimo",
  minima: "mínima",
  rapido: "rápido",
  rapida: "rápida",
  barberia: "barbería",
  peluqueria: "peluquería",
  peluquerias: "peluquerías",
  clinica: "clínica",
  estetica: "estética",
  esteticos: "estéticos",
  trafico: "tráfico",
  caidas: "caídas",
  caido: "caído",
  desinfeccion: "desinfección",
  comodo: "cómodo",
  angulo: "ángulo",
  salon: "salón",
  tecnica: "técnica",
  tecnicas: "técnicas",
  raices: "raíces",
  iluminacion: "iluminación",
  frances: "francés",
  japones: "japonés",
  ratan: "ratán",
  coleccion: "colección",
  romantico: "romántico",
  patina: "pátina",
  decoracion: "decoración",
  nordico: "nórdico",
  optica: "óptica",
  opticas: "ópticas",
  optico: "óptico",
  opticos: "ópticos",
  amoniaco: "amoníaco",
  humedos: "húmedos",
  sujecion: "sujeción",
  reparacion: "reparación",
  hipoalergenicas: "hipoalergénicas",
  latex: "látex",
  acrilico: "acrílico",
  acrilicos: "acrílicos",
  electrico: "eléctrico",
  electricos: "eléctricos",
  cosmeticos: "cosméticos",
  metalico: "metálico",
  metalicos: "metálicos",
  simetria: "simetría",
  preparacion: "preparación",
  rincon: "rincón",
  basicas: "básicas",
  parpado: "párpado",
  bambu: "bambú",
  ecologicos: "ecológicos",
};

const WORD_KEYS = Object.keys(WORD_MAP).sort((a, b) => b.length - a.length);
// Use Unicode-aware boundaries so accented neighbors (e.g. "ó" in "óptica") are treated as letters
const WORD_RE = new RegExp(`(?<![\\p{L}\\p{N}_-])(${WORD_KEYS.join("|")})(?![\\p{L}\\p{N}_-])`, "giu");

function preserveCase(orig, replacement) {
  if (orig === orig.toUpperCase() && orig.length > 1) return replacement.toUpperCase();
  if (orig[0] === orig[0].toUpperCase()) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

function fixPlainText(input) {
  if (typeof input !== "string" || !input) return input;
  let s = input;

  // 1. Word-level Spanish accents & ñ
  s = s.replace(WORD_RE, (match) => {
    const rep = WORD_MAP[match.toLowerCase()];
    return rep ? preserveCase(match, rep) : match;
  });

  // 2. Interrogative & contextual phrase accents
  s = s.replace(/^Como(?=\s)/, "Cómo");
  s = s.replace(/(?<=\.\s|:\s|—\s|\?\s|¡|¿)Como(?=\s)/g, "Cómo");
  s = s.replace(/(?<![\p{L}])Por que(?=\s)/gu, "Por qué");
  s = s.replace(/(?<![\p{L}])por que(?=\s+(?:el|la|los|las|un|una|se)\b)/gu, "por qué");
  s = s.replace(/^Cuanto(?=\s)/, "Cuánto");
  s = s.replace(/^Cuantos(?=\s)/, "Cuántos");
  s = s.replace(/(?<![\p{L}])cuanto(?=\s+dura\b)/giu, (m) => preserveCase(m, "cuánto"));
  s = s.replace(/(?<![\p{L}])cuantos(?=\s+(?:lúmenes|diodos)\b)/giu, (m) => preserveCase(m, "cuántos"));
  s = s.replace(/^Cuando conviene(?=\s)/, "Cuándo conviene");
  s = s.replace(/^Que(?=\s+(?:diámetro|grosor|es\b|nivel|mango))/i, (m) => preserveCase(m, "qué"));
  s = s.replace(/^A que distancia(?=\s)/, "A qué distancia");
  s = s.replace(/(?<![\p{L}])a que distancia(?=\s)/gu, "a qué distancia");
  s = s.replace(/(?<![\p{L}])y como afecta(?=\s)/gu, "y cómo afecta");
  s = s.replace(/(?<![\p{L}])al reves(?![\p{L}])/giu, (m) => preserveCase(m, "al revés"));
  s = s.replace(/(?<![\p{L}])3 vias(?![\p{L}])/giu, "3 vías");
  s = s.replace(/(?<![\p{L}])art deco(?![\p{L}])/giu, (m) =>
    m[0] === "A" ? "Art Déco" : "art déco"
  );

  // 3. Technical acronyms & brand casing
  s = s.replace(/(?<![\p{L}\p{N}-])usb c(?![\p{L}\p{N}-])/giu, "USB-C");
  s = s.replace(/(?<![\p{L}\p{N}-])led(?![\p{L}\p{N}-])/giu, "LED");
  s = s.replace(/(?<![\p{L}\p{N}-])leds(?![\p{L}\p{N}-])/giu, "LEDs");
  s = s.replace(/(?<![\p{L}\p{N}-])cri(?![\p{L}\p{N}-])/giu, "CRI");
  s = s.replace(/(?<![\p{L}\p{N}-])pwm(?![\p{L}\p{N}-])/giu, "PWM");
  s = s.replace(/(?<![\p{L}\p{N}-])hd(?![\p{L}\p{N}-])/giu, "HD");
  s = s.replace(/(?<![\p{L}\p{N}-])2000mah(?![\p{L}\p{N}-])/giu, "2000 mAh");
  s = s.replace(/(?<![\p{L}\p{N}])(3000|4500|6000)k(?![\p{L}\p{N}])/giu, "$1K");
  s = s.replace(/(?<![\p{L}\p{N}-])amazon(?![\p{L}\p{N}-])/gu, "Amazon");

  return s;
}

function fixHtmlTextNodes(html) {
  if (typeof html !== "string" || !html) return html;
  return html
    .split(/(<[^>]+>)/g)
    .map((part) => (part.startsWith("<") ? part : fixPlainText(part)))
    .join("");
}

const files = fs.readdirSync(NEW_DIR).filter((f) => f.endsWith(".json")).sort();
let modifiedCount = 0;

for (const f of files) {
  const abs = path.join(NEW_DIR, f);
  const raw = fs.readFileSync(abs, "utf8");
  const doc = JSON.parse(raw);

  doc.title = fixPlainText(doc.title);
  doc.seoTitle = fixPlainText(doc.seoTitle);
  doc.metaDescription = fixPlainText(doc.metaDescription);
  doc.quickAnswer = fixPlainText(doc.quickAnswer);

  if (Array.isArray(doc.keyPoints)) {
    doc.keyPoints = doc.keyPoints.map(fixPlainText);
  }
  if (Array.isArray(doc.toc)) {
    doc.toc = doc.toc.map((item) => ({ ...item, text: fixPlainText(item.text) }));
  }
  if (doc.comparison) {
    if (Array.isArray(doc.comparison.columns)) {
      doc.comparison.columns = doc.comparison.columns.map(fixPlainText);
    }
    if (Array.isArray(doc.comparison.rows)) {
      doc.comparison.rows = doc.comparison.rows.map((row) => row.map(fixPlainText));
    }
  }
  if (Array.isArray(doc.products)) {
    doc.products = doc.products.map((p) => ({
      ...p,
      name: fixPlainText(p.name),
      ...(p.badge ? { badge: fixPlainText(p.badge) } : {}),
      ...(p.idealFor ? { idealFor: fixPlainText(p.idealFor) } : {}),
      ...(p.summary ? { summary: fixPlainText(p.summary) } : {}),
      ...(Array.isArray(p.pros) ? { pros: p.pros.map(fixPlainText) } : {}),
      ...(Array.isArray(p.cons) ? { cons: p.cons.map(fixPlainText) } : {}),
      ...(p.specs
        ? {
            specs: Object.fromEntries(
              Object.entries(p.specs).map(([k, v]) => [fixPlainText(k), fixPlainText(v)])
            ),
          }
        : {}),
    }));
  }
  if (Array.isArray(doc.faqs)) {
    doc.faqs = doc.faqs.map((faq) => ({
      q: fixPlainText(faq.q),
      a: fixPlainText(faq.a),
    }));
  }
  doc.html = fixHtmlTextNodes(doc.html);

  const next = JSON.stringify(doc, null, 2);
  if (next !== raw) {
    fs.writeFileSync(abs, next, "utf8");
    modifiedCount++;
  }
}

console.log(`Polished Spanish accents & acronyms in ${modifiedCount}/${files.length} files in content/new/`);
