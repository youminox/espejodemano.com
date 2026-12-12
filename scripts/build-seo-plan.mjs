#!/usr/bin/env node
/**
 * Generates data/seo-plan.json (JSONL: 1 JSON object per line, 1,600 exact items)
 * - 800 transactional + 800 informational across the 8 strategic silos
 * - 0% collision with the 51 surviving WordPress articles in content/wp/
 * - Exactly 20 flagship transactional articles marked requiresImage: true (all in Day-1 20% wave)
 * - Initial Active Wave: 20% (320 items = 160 transactional + 160 informational, seoStatus: "indexed", releaseAt: "2026-12-12")
 * - Progressive ISR Vault: 80% (1,280 items = 640 transactional + 640 informational, 10%/month = 160/month over 8 months,
 *   5-6 articles/day in Round-Robin across silos & types from 2026-12-13 to 2027-08-09)
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const WP_DIR = path.join(ROOT, "content", "wp");
const OUT_PATH = path.join(ROOT, "data", "seo-plan.json");

const LAUNCH_DATE = "2026-12-12";

// Load existing WP paths & keywords to guarantee 0% cannibalization
const wpPaths = new Set();
const wpSlugs = new Set();
const wpKeywords = new Set();
if (fs.existsSync(WP_DIR)) {
  for (const f of fs.readdirSync(WP_DIR).filter((x) => x.endsWith(".json"))) {
    const doc = JSON.parse(fs.readFileSync(path.join(WP_DIR, f), "utf8"));
    wpPaths.add(doc.path);
    wpSlugs.add(doc.slug);
    wpKeywords.add(norm(doc.primaryKeyword || doc.title));
  }
}

function norm(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function toSlug(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 84);
}

// ---------------------------------------------------------------------------
// 20 Flagship Transactional Articles with requiresImage: true (4+4+4+3+2+1+1+1 = 20)
// ---------------------------------------------------------------------------
const FLAGSHIP_20 = [
  // espejos-de-mano (4)
  {
    category: "espejos-de-mano",
    slug: "mejores-espejos-de-mano-doble-cara-1x-5x",
    primaryKeyword: "mejores espejos de mano doble cara 1x 5x",
    suggestedTitle: "Mejores espejos de mano doble cara 1x/5x sin distorsión óptica",
    imageSubject: "a refined double-sided 1x/5x handheld makeup mirror with matte champagne handle and crystal glass",
    imageAltBase: "Espejo de mano doble cara 1x y 5x sobre tocador luminoso de mármol",
  },
  {
    category: "espejos-de-mano",
    slug: "mejores-espejos-de-mano-de-bambu-ecologicos",
    primaryKeyword: "mejores espejos de mano de bambu ecologicos",
    suggestedTitle: "Mejores espejos de mano de bambú ecológicos resistentes a la humedad",
    imageSubject: "a natural carved bamboo handheld mirror with smooth ergonomic handle and crisp silvered oval glass",
    imageAltBase: "Espejo de mano de bambú ecológico con cristal nítido sobre bandeja natural",
  },
  {
    category: "espejos-de-mano",
    slug: "mejores-espejos-de-mano-con-soporte-2-en-1",
    primaryKeyword: "mejores espejos de mano con soporte 2 en 1",
    suggestedTitle: "Mejores espejos de mano con soporte plegable 2 en 1 (mano y mesa)",
    imageSubject: "a sleek folding 2-in-1 handheld and tabletop beauty mirror with brushed metallic hinge",
    imageAltBase: "Espejo de mano 2 en 1 con soporte plegable sobre tocador moderno",
  },
  {
    category: "espejos-de-mano",
    slug: "mejores-espejos-de-mano-irrompibles-para-bano",
    primaryKeyword: "mejores espejos de mano irrompibles para bano",
    suggestedTitle: "Mejores espejos de mano irrompibles y antivaho para ducha y baño",
    imageSubject: "a minimalist shatterproof matte-white bathroom hand mirror with subtle hanging loop",
    imageAltBase: "Espejo de mano irrompible y resistente al vapor para baño moderno",
  },
  // espejos-con-luz-led (4)
  {
    category: "espejos-con-luz-led",
    slug: "mejores-espejos-de-mano-led-recargables-usb-c",
    primaryKeyword: "mejores espejos de mano led recargables usb c",
    suggestedTitle: "Mejores espejos de mano con luz LED recargables USB-C de larga autonomía",
    imageSubject: "a modern rechargeable handheld mirror with glowing neutral-white perimeter LED ring light",
    imageAltBase: "Espejo de mano con aro LED recargable USB-C iluminando tocador blanco",
  },
  {
    category: "espejos-con-luz-led",
    slug: "mejores-espejos-led-cri-95-para-maquillaje-profesional",
    primaryKeyword: "mejores espejos led cri 95 para maquillaje profesional",
    suggestedTitle: "Mejores espejos con luz LED CRI >95 para maquillaje fiel al tono real",
    imageSubject: "a high-CRI backlit vanity makeup mirror with soft even daylight LED halo and minimalist stand",
    imageAltBase: "Espejo de maquillaje con luz LED CRI 95 de reproducción cromática natural",
  },
  {
    category: "espejos-con-luz-led",
    slug: "mejores-espejos-led-3-temperaturas-3000k-4500k-6000k",
    primaryKeyword: "mejores espejos led 3 temperaturas 3000k 4500k 6000k",
    suggestedTitle: "Mejores espejos LED con 3 temperaturas de color (3000K, 4500K y 6000K)",
    imageSubject: "a sleek ivory touch-dimmer LED beauty mirror displaying clean natural daylight glow",
    imageAltBase: "Espejo con iluminación LED regulable en tres temperaturas de color",
  },
  {
    category: "espejos-con-luz-led",
    slug: "mejores-espejos-de-viaje-plegables-con-luz-led",
    primaryKeyword: "mejores espejos de viaje plegables con luz led",
    suggestedTitle: "Mejores espejos plegables de viaje con luz LED ultrafinos para maleta",
    imageSubject: "an ultra-slim folding travel LED makeup mirror propped open beside a beige leather travel case",
    imageAltBase: "Espejo de viaje plegable con luz LED integrado sobre mesilla de hotel luminosa",
  },
  // espejos-de-aumento (4)
  {
    category: "espejos-de-aumento",
    slug: "mejores-espejos-de-mano-aumento-10x-para-cejas",
    primaryKeyword: "mejores espejos de mano aumento 10x para cejas",
    suggestedTitle: "Mejores espejos de mano con aumento 10x para cejas y delineado exacto",
    imageSubject: "a precision 10x magnifying handheld beauty mirror resting next to stainless steel slanted tweezers",
    imageAltBase: "Espejo de mano con aumento 10x óptico junto a pinzas de cejas de precisión",
  },
  {
    category: "espejos-de-aumento",
    slug: "mejores-espejos-de-aumento-15x-y-20x-para-presbicia",
    primaryKeyword: "mejores espejos de aumento 15x y 20x para presbicia",
    suggestedTitle: "Mejores espejos de aumento 15x y 20x para maquillarse con presbicia sin gafas",
    imageSubject: "a high-clarity 15x magnifying vanity mirror with slim satin-gold rim and optical glass lens",
    imageAltBase: "Espejo de aumento 15x y 20x de alta claridad para maquillaje con presbicia",
  },
  {
    category: "espejos-de-aumento",
    slug: "mejores-espejos-de-aumento-con-ventosa-y-luz-led",
    primaryKeyword: "mejores espejos de aumento con ventosa y luz led",
    suggestedTitle: "Mejores espejos de aumento 10x con ventosa bloqueable y luz LED para baño",
    imageSubject: "a round 10x magnifying LED bathroom mirror with clean swivel lock mount in bright daylight",
    imageAltBase: "Espejo de aumento 10x con ventosa y luz LED en baño luminoso",
  },
  {
    category: "espejos-de-aumento",
    slug: "mejores-espejos-de-aumento-5x-sin-distorsion",
    primaryKeyword: "mejores espejos de aumento 5x sin distorsion",
    suggestedTitle: "Mejores espejos de aumento 5x sin distorsión para rutina diaria sin mareos",
    imageSubject: "an elegant double-sided 1x/5x round tabletop mirror in brushed champagne finish",
    imageAltBase: "Espejo de aumento 5x sin distorsión con marco champán cepillado",
  },
  // espejos-de-bolsillo (3)
  {
    category: "espejos-de-bolsillo",
    slug: "mejores-espejos-compactos-metalicos-para-bolso",
    primaryKeyword: "mejores espejos compactos metalicos para bolso",
    suggestedTitle: "Mejores espejos compactos metálicos con cierre magnético para bolso",
    imageSubject: "a slim brushed-gold metal pocket compact mirror slightly opened beside a cream handbag",
    imageAltBase: "Espejo compacto metálico con cierre magnético junto a bolso de mano",
  },
  {
    category: "espejos-de-bolsillo",
    slug: "mejores-espejos-de-bolsillo-ultrafinos-para-clutch",
    primaryKeyword: "mejores espejos de bolsillo ultrafinos para clutch",
    suggestedTitle: "Mejores espejos de bolsillo ultrafinos para clutch de fiesta y bolsillos pequeños",
    imageSubject: "an ultra-thin pearl-enamel pocket mirror resting delicately on a pale marble tray",
    imageAltBase: "Espejo de bolsillo ultrafino elegante para bolso de fiesta o clutch",
  },
  {
    category: "espejos-de-bolsillo",
    slug: "mejores-espejos-de-bolsillo-para-regalar-en-bodas",
    primaryKeyword: "mejores espejos de bolsillo para regalar en bodas",
    suggestedTitle: "Mejores espejos de bolsillo elegantes para regalar a invitadas de boda",
    imageSubject: "two refined rose-gold pocket mirrors arranged neatly with linen pouches for bridal gifts",
    imageAltBase: "Espejos de bolsillo en tono oro rosa con funda de lino para regalo",
  },
  // espejos-barberia-peluqueria (2)
  {
    category: "espejos-barberia-peluqueria",
    slug: "mejores-espejos-de-mano-grandes-para-barberia",
    primaryKeyword: "mejores espejos de mano grandes para barberia",
    suggestedTitle: "Mejores espejos de mano grandes y ligeros para barbería profesional",
    imageSubject: "a large matte-black professional barber paddle hand mirror on an oiled oak salon station",
    imageAltBase: "Espejo de mano grande profesional negro mate sobre estación de barbería",
  },
  {
    category: "espejos-barberia-peluqueria",
    slug: "mejores-espejos-de-peluqueria-para-ver-la-nuca",
    primaryKeyword: "mejores espejos de peluqueria para ver la nuca",
    suggestedTitle: "Mejores espejos de peluquería y de 360 grados para ver la nuca y cortes en casa",
    imageSubject: "a sleek wide rectangular hairdressing hand mirror with ergonomic double-grip handle",
    imageAltBase: "Espejo de peluquería amplio con mango ergonómico para revisar corte y nuca",
  },
  // espejos-vintage-decorativos (1)
  {
    category: "espejos-vintage-decorativos",
    slug: "mejores-espejos-de-mano-estilo-princesa-barroco",
    primaryKeyword: "mejores espejos de mano estilo princesa barroco",
    suggestedTitle: "Mejores espejos de mano estilo princesa y barroco en latón envejecido",
    imageSubject: "an ornate antique brushed-brass oval hand mirror with fine floral filigree on a velvet tray",
    imageAltBase: "Espejo de mano estilo vintage barroco en latón envejecido sobre tocador",
  },
  // cuidado-y-optica-espejos (1)
  {
    category: "cuidado-y-optica-espejos",
    slug: "mejores-kits-limpieza-antivaho-para-espejos",
    primaryKeyword: "mejores kits limpieza antivaho para espejos",
    suggestedTitle: "Mejores kits de limpieza sin rayas y sprays antivaho para espejos ópticos",
    imageSubject: "a clean microfiber polishing cloth and minimalist glass spray bottle beside a spotless hand mirror",
    imageAltBase: "Kit de paño de microfibra y limpiador sin amoniaco junto a espejo de mano impecable",
  },
  // tocador-y-maquillaje (1)
  {
    category: "tocador-y-maquillaje",
    slug: "mejores-organizadores-de-tocador-para-espejos-y-brochas",
    primaryKeyword: "mejores organizadores de tocador para espejos y brochas",
    suggestedTitle: "Mejores organizadores de tocador para espejos de mano, brochas y cosméticos",
    imageSubject: "a curated transparent acrylic and ceramic vanity organizer holding clean brushes and a sleek hand mirror",
    imageAltBase: "Organizador de tocador luminoso con brochas limpias y espejo de mano",
  },
];

// ---------------------------------------------------------------------------
// Structured Non-Cannibalizing Topic Blueprints per Silo
// Exact quotas: { trans, info } -> Total = 800 trans + 800 info = 1,600
// ---------------------------------------------------------------------------
const SILO_QUOTAS = {
  "espejos-de-mano": { trans: 130, info: 110 },
  "espejos-con-luz-led": { trans: 130, info: 110 },
  "espejos-de-aumento": { trans: 120, info: 110 },
  "espejos-de-bolsillo": { trans: 110, info: 90 },
  "espejos-barberia-peluqueria": { trans: 90, info: 90 },
  "espejos-vintage-decorativos": { trans: 80, info: 80 },
  "cuidado-y-optica-espejos": { trans: 60, info: 110 },
  "tocador-y-maquillaje": { trans: 80, info: 100 },
};

const SILO_SEEDS = {
  "espejos-de-mano": {
    transProducts: [
      "espejos de mano rectangulares",
      "espejos de mano ovalados",
      "espejos de mano redondos grandes",
      "espejos de mano cuadrados",
      "espejos de mano con mango largo",
      "espejos de mano con mango corto",
      "espejos de mano ultraligeros",
      "espejos de mano de madera de nogal",
      "espejos de mano de madera de olivo",
      "espejos de mano de acetato carey",
      "espejos de mano de aluminio anodizado",
      "espejos de mano de acero inoxidable",
      "espejos de mano con marco de silicona",
      "espejos de mano con orificio para colgar",
      "espejos de mano plegables de sobremesa",
      "espejos de mano doble cara 1x 3x",
      "espejos de mano doble cara 1x 7x",
      "espejos de mano negros mate",
      "espejos de mano blancos minimalistas",
      "espejos de mano rosa palo",
      "espejos de mano con funda protectora",
      "espejos de mano sin marco biselados",
      "espejos de mano cristal extragrueso 4mm",
      "espejos de mano para ducha sin vapor",
      "espejos de mano para afeitado clasico",
      "espejos de mano para depilacion facial",
      "espejos de mano para personas mayores",
    ],
    transContexts: [
      "para uso diario en tocador",
      "para bano con mucha humedad",
      "para maquillaje de ojos preciso",
      "para revisar cuello y escote",
      "para regalo de cumpleanos",
      "calidad precio en amazon",
      "sin distorsion en bordes",
      "de agarre antideslizante",
    ],
    infoAngles: [
      "que diametro de espejo de mano elegir segun",
      "como sujetar un espejo de mano para",
      "peso ideal de un espejo de mano para",
      "diferencias entre marco de madera resina y metal en",
      "como comprobar que un espejo de mano no deforma en",
      "errores al elegir un espejo de mano para",
      "cuando conviene un espejo de mano doble cara frente a plano en",
      "como guardar y transportar un espejo de mano sin rayarlo en",
      "que grosor de cristal plateado necesita un espejo de mano para",
      "ventajas del espejo de mano con mango abatible para",
      "como combinar espejo de mano y espejo de pared para",
      "guia de postura ergonomica con espejo de mano en",
    ],
    infoContexts: [
      "maquillaje diario frente a ventana",
      "delineado de precision y pestanas",
      "afeitado apurado de patillas y barba",
      "bano pequeno sin buena luz",
      "tocadores minimalistas",
      "personas con muneca sensible",
      "piel madura y rutinas largas",
      "viajes en maleta de cabina",
      "higiene y revision de piel",
      "peinados y recogidos en casa",
      "colocacion de lentes de contacto",
      "revision de acabado natural en exteriores",
    ],
  },
  "espejos-con-luz-led": {
    transProducts: [
      "espejos de mano led con atenuacion tactil",
      "espejos de mano led con bateria 2000mah",
      "espejos de mano led con memoria de brillo",
      "espejos de mano led doble cara 1x 5x",
      "espejos de mano led doble cara 1x 10x",
      "espejos de tocador led hollywood compactos",
      "espejos de tocador led portatiles usb c",
      "espejos de tocador led con base organizadora",
      "espejos de tocador led tripticos plegables",
      "espejos de tocador led con lupa magnetica",
      "espejos de pared led sin cables recargables",
      "espejos de bano led antivaho portatiles",
      "espejos de escritorio led con soporte inclinable",
      "espejos led con aro difusor antideslumbramiento",
      "espejos led con sensor de encendido automatico",
      "espejos led con carga inalambrica",
      "espejos led de luz fria 6000k",
      "espejos led de luz neutra 4500k",
      "espejos led de luz calida 3000k",
      "espejos led compactos para neceser",
      "espejos led con estuche rigido de viaje",
      "espejos led ultraligeros para mano",
      "espejos led con apagado automatico",
      "espejos led profesionales para maquilladoras",
    ],
    transContexts: [
      "para habitaciones sin luz natural",
      "para maquillaje de dia sin cortes",
      "para eventos y maquillaje nocturno",
      "con bateria de larga duracion",
      "sin parpadeo ni fatiga visual",
      "para escritorios pequenos",
      "para viajes de trabajo y hotel",
    ],
    infoAngles: [
      "como elegir el indice cri adecuado en espejos led para",
      "diferencias reales entre 3000k 4500k y 6000k al usar",
      "cuantos lumenes necesita un espejo con luz led para",
      "cuanto dura la bateria usb c de un espejo led en",
      "por que los leds baratos alteran el color de la base en",
      "como evitar sombras bajo los ojos con un espejo led en",
      "que es el parpadeo pwm en espejos led y como afecta en",
      "espejo led a pilas frente a bateria recargable usb c en",
      "como colocar un espejo con luz led respecto a la ventana en",
      "por que un difusor opalino mejora el reflejo en",
      "cuantos diodos led necesita realmente un espejo de tocador para",
      "como prolongar la vida util de la bateria de un espejo led en",
    ],
    infoContexts: [
      "maquillaje con base liquida",
      "corrector de ojeras e iluminador",
      "piel con subtono oliva o neutro",
      "piel muy clara o con rojeces",
      "fotografia y videollamadas",
      "banos interiores sin ventana",
      "maquillaje de noche y bodas",
      "rutinas de skincare nocturno",
      "delineado y sombras oscuras",
      "viajes en hoteles mal iluminados",
      "ojos sensibles a la luz intensa",
    ],
  },
  "espejos-de-aumento": {
    transProducts: [
      "espejos de mano aumento 3x",
      "espejos de mano aumento 5x",
      "espejos de mano aumento 7x",
      "espejos de mano aumento 10x",
      "espejos de mano aumento 12x",
      "espejos de mano aumento 15x",
      "espejos de mano aumento 20x",
      "espejos de mano aumento 30x",
      "espejos de tocador aumento 5x con pie",
      "espejos de tocador aumento 10x con pie",
      "espejos de tocador aumento 15x con luz led",
      "espejos de aumento con ventosas para cristal",
      "espejos de aumento con brazo extensible bano",
      "espejos de aumento magneticos desmontables",
      "espejos de aumento plegables para viaje",
      "espejos de aumento con pinzas incluidas",
      "espejos de aumento extragrandes 20 cm",
      "espejos de aumento portatiles con estuche",
      "espejos de aumento doble cara giratorios 360",
      "espejos de aumento con luz natural cri 90",
      "espejos de aumento sin marco para bano",
      "espejos de aumento ligeros para mano",
    ],
    transContexts: [
      "para depilacion de cejas pelo a pelo",
      "para personas con presbicia sin gafas",
      "para miopia y delineado cercano",
      "para limpieza de poros y puntos negros",
      "para poner pestanas postizas",
      "para colocar lentillas con seguridad",
      "sin distorsion ni mareo visual",
    ],
    infoAngles: [
      "a que distancia focal exacta mirar un espejo de aumento en",
      "por que se ve al reves un espejo concavo cuando falla",
      "como elegir entre aumento 5x 10x y 15x para",
      "diferencias practicas entre espejo 10x y 20x en",
      "como evitar mareos y fatiga ocular con espejos de aumento en",
      "que nivel de aumento conviene segun tus dioptrias en",
      "como combinar espejo 1x y espejo de aumento en",
      "por que un diametro mayor mejora la nitidez en",
      "como fijar ventosas de un espejo de aumento sin que caigan en",
      "errores tipicos al comprar un espejo de aumento 20x o 30x para",
      "como iluminar correctamente un espejo de aumento sin sombras en",
      "guia de adaptacion visual a espejos concavos de tocador en",
    ],
    infoContexts: [
      "presbicia a partir de los 45 anos",
      "presbicia avanzada de 60 anos",
      "miopia moderada sin lentillas",
      "astigmatismo y delineado fino",
      "diseno y depilacion de cejas",
      "extraccion segura de vello facial",
      "aplicacion de mascara y pestanas",
      "colocacion diaria de lentes de contacto",
      "revision dermatologica de poros",
      "afeitado de precision en comisuras",
      "maquillaje en banos con poca luz",
    ],
  },
  "espejos-de-bolsillo": {
    transProducts: [
      "espejos de bolsillo con cierre magnetico",
      "espejos de bolsillo con boton pulsador",
      "espejos de bolsillo cuadrados planos",
      "espejos de bolsillo ovalados clasicos",
      "espejos de bolsillo en forma de concha",
      "espejos de bolsillo con cubierta de piel sintetica",
      "espejos de bolsillo de aluminio cepillado",
      "espejos de bolsillo de laton dorado",
      "espejos de bolsillo con funda de terciopelo",
      "espejos de bolsillo irrompibles de acero",
      "espejos de bolsillo con peine plegable",
      "espejos de bolsillo con aumento 1x 3x",
      "espejos de bolsillo con aumento 1x 5x",
      "espejos de bolsillo con aumento 1x 10x",
      "espejos de bolsillo recargables usb c",
      "espejos de bolsillo minimalistas blancos",
      "espejos de bolsillo negros mate elegantes",
      "espejos de bolsillo con grabado laser",
      "espejos plegables de viaje formato libreta",
      "espejos plegables de viaje con atril regulable",
      "espejos compactos con luz led perimetral",
    ],
    transContexts: [
      "para bolsos pequenos y bandoleras",
      "para equipaje de mano en avion",
      "para neceser de gimnasio y oficina",
      "para retoques de labial y polvo",
      "para regalar en eventos y detalles",
      "ultraligeros de menos de 90 gramos",
    ],
    infoAngles: [
      "grosor y diametro ideal de espejo de bolsillo para",
      "cierre magnetico o pestillo en espejo compacto para",
      "vidrio plateado o acero pulido en espejo portatil para",
      "como proteger un espejo compacto de llaves en",
      "normativa de espejo de viaje en cabina de avion para",
      "bisagras duraderas de 180 grados en espejos para",
      "peso optimo de espejo plegable con soporte para",
      "como limpiar un espejo de bolsillo led sin danarlo en",
      "errores al llevar espejo compacto sin funda en",
      "kit minimo de retoque con espejo de bolsillo para",
      "como elegir aumento 1x 5x o 10x en espejo compacto para",
      "cuando conviene espejo ultrafino de acero en",
    ],
    infoContexts: [
      "bolso diario de trabajo",
      "clutch de boda y fiesta",
      "mochila de viaje ligero",
      "cabina de avion y tren",
      "bolsillo de chaqueta o abrigo",
      "neceser de gimnasio",
      "coche y desplazamientos",
      "regalos personalizados de eventos",
      "retoques nocturnos sin luz",
      "cambio rapido de lentillas fuera de casa",
    ],
  },
  "espejos-barberia-peluqueria": {
    transProducts: [
      "espejos de mano barberia rectangulares grandes",
      "espejos de mano peluqueria con doble asa",
      "espejos de mano barberia antideslizantes",
      "espejos de mano peluqueria ultraligeros espuma eva",
      "espejos de mano barberia estilo vintage metal",
      "espejos de mano peluqueria con marco goma protectora",
      "espejos de mano grandes para mostrar degradados",
      "espejos de 3 vias 360 grados con gancho puerta",
      "espejos tripticos de autopeinado con luz led",
      "espejos de mano para clinica estetica y facial",
      "espejos de mano grandes para peluqueria a domicilio",
      "espejos de mano profesionales sin marco",
      "espejos de mano barberia con gancho pared",
      "espejos de mano grandes para tinte y mechas",
      "espejos de mano extragrandes 30 cm",
      "espejos dentales y esteticos con mango ergonomico",
    ],
    transContexts: [
      "para barberos y fades de precision",
      "para peluquerias de alto trafico",
      "para cortarse el pelo en casa",
      "para revisar nuca y coronilla",
      "resistentes a caidas y desinfeccion",
      "con agarre comodo para clientes",
    ],
    infoAngles: [
      "medidas y peso ideales de espejo de barberia para",
      "como desinfectar espejos de peluqueria sin danar",
      "como usar dos espejos para ver la nuca en",
      "espejo de mano grande frente a triptico 360 para",
      "como evitar fatiga de muneca del barbero en",
      "ventajas del marco de goma protectora en espejos para",
      "angulo de luz de salon al revisar el corte con",
      "como guardar espejos de mano en barberia para",
      "errores al comprar espejos de salon baratos para",
      "tecnica de doble reflejo para perfilar patillas en",
      "cristal hd sin distorsion en espejos de peluqueria para",
      "que mango ergonomico elegir en espejos profesionales para",
    ],
    infoContexts: [
      "degradados fade y contornos de nuca",
      "cortes de cabello en casa",
      "aplicacion de tinte en raices traseras",
      "revision de peinados de novia",
      "gabinetes de microblading y cejas",
      "protocolos de higiene de barberia",
      "estaciones de trabajo reducidas",
      "servicios de peluqueria a domicilio",
      "clientes con gafas o poca visibilidad",
      "iluminacion frontal y cenital de salon",
    ],
  },
  "espejos-vintage-decorativos": {
    transProducts: [
      "espejos de mano vintage de laton dorado",
      "espejos de mano vintage de plata envejecida",
      "espejos de mano estilo art deco",
      "espejos de mano estilo victoriano ovalados",
      "espejos de mano con relieves florales",
      "espejos de mano artesanales de madera tallada",
      "espejos de mano de resina nacarada",
      "espejos de mano con incrustaciones de cristal",
      "espejos de mano estilo tocador frances",
      "espejos de mano decorativos con base soporte",
      "juegos de espejo de mano y cepillo vintage",
      "espejos de mano estilo japones urushi",
      "espejos de mano de porcelana pintada",
      "espejos de mano bohemios de ratan y fibra",
      "espejos de tocador vintage reversibles con pie",
      "espejos de mano de coleccion con estuche",
    ],
    transContexts: [
      "para decorar tocadores clasicos",
      "para sesiones de fotos y bodas",
      "para regalo especial de aniversario",
      "con cristal biselado de calidad",
      "para dormitorios estilo romantico",
    ],
    infoAngles: [
      "como identificar materiales en espejos vintage de",
      "como restaurar un espejo antiguo sin danar el azogue en",
      "como combinar espejos vintage en bandejas de",
      "historia del diseno de espejos de mano en",
      "como conservar la patina de laton y bronce en",
      "diferencias entre cristal biselado antiguo y moderno en",
      "ideas de decoracion con espejos de mano vintage en",
      "errores al limpiar marcos dorados antiguos en",
      "como detectar imitaciones de espejos vintage en",
      "como exhibir una coleccion de espejos antiguos en",
    ],
    infoContexts: [
      "estilo victoriano y eduardiano",
      "estetica art deco de los anos veinte",
      "tocadores modernos con acento retro",
      "coleccionismo de objetos de belleza",
      "regalos de boda y sesiones nupciales",
      "plata envejecida y alpaca",
      "marcos de madera tallada y barnizada",
      "humedad y manchas negras de azogue",
      "dormitorios luminosos de estilo nordico",
      "vitrinas y bandejas de perfumes",
    ],
  },
  "cuidado-y-optica-espejos": {
    transProducts: [
      "panos de microfibra optica para espejos",
      "limpiacristales sin amoniaco para espejos",
      "sprays antivaho seguros para espejos de bano",
      "fundas acolchadas protectoras para espejos de mano",
      "estuches rigidos de viaje para espejos led",
      "selladores de cantos antihumedad para espejos",
      "ventosas de repuesto de alta sujecion para espejos",
      "cables usb c de carga lenta segura para espejos led",
      "soportes de sobremesa universales para espejos de mano",
      "kits de reparacion de bisagras de espejos compactos",
      "bandejas antideslizantes de silicona para tocador",
      "toallitas opticas sin pelusa para espejos de bolsillo",
    ],
    transContexts: [
      "para evitar rayas y marcas de agua",
      "para espejos con luz led delicados",
      "para proteger espejos en banos humedos",
      "para viajes frecuentes en maleta",
      "para mantener brillo optico intacto",
    ],
    infoAngles: [
      "como limpiar sin rayas ni halos",
      "por que el amoniaco oxida el plateado en",
      "como evitar manchas negras en bordes de",
      "como impedir que se empane con vapor",
      "distancia focal optica explicada para",
      "por que los cristales baratos distorsionan en",
      "como comprobar el tono verde del vidrio en",
      "como cuidar la bateria de litio en",
      "como limpiar marcos de madera y laton en",
      "como ajustar una bisagra floja en",
      "espejo plateado sin cobre frente a aluminio en",
      "como quitar restos de maquillaje y grasa en",
    ],
    infoContexts: [
      "espejos de mano de uso diario",
      "espejos de aumento 10x y 20x",
      "espejos con aro led y boton tactil",
      "banos pequenos con vapor intenso",
      "espejos compactos de bolso",
      "espejos vintage con azogue delicado",
      "marcos de madera natural y bambu",
      "salones de barberia y peluqueria",
      "agua dura con restos de cal",
      "almacenamiento prolongado en cajones",
    ],
  },
  "tocador-y-maquillaje": {
    transProducts: [
      "sets de brochas de ojos de precision",
      "pinzas de cejas biseladas de acero inoxidable",
      "bandejas organizadoras de tocador minimalistas",
      "rizadores de pestanas ergonomicos de precision",
      "esponjas de maquillaje hipoalergenicas sin latex",
      "luces led adhesivas para espejos de tocador",
      "soportes acrilicos para espejos y brochas",
      "neceseres rigidos de viaje con espejo integrado",
      "limpiadores de brochas electricos y alfombrillas",
      "bandas faciales de microfibra para skincare",
      "brochas kabuki suaves para piel sensible",
      "sets de manicura y cuidado facial de precision",
      "luces de tocador portatiles con pinza",
      "organizadores giratorios de cosmeticos",
      "maletines de maquillaje portatiles con luz led",
      "peines separadores de pestanas metalicos",
    ],
    transContexts: [
      "para piel madura y maquillaje suave",
      "para piel sensible y libre de irritaciones",
      "para delineado y cejas con espejo 10x",
      "para tocadores pequenos y ordenados",
      "para viajar ligero sin renunciar a precision",
    ],
    infoAngles: [
      "como organizar un tocador pequeno con espejo de mano para",
      "tecnica de espejo inclinado para lograr simetria en",
      "como evitar cortes de base usando luz led 4500k en",
      "protocolo de higiene de brochas pinzas y espejos en",
      "como adaptar el maquillaje frente al espejo en",
      "orden exacto de preparacion facial antes del maquillaje en",
      "como revisar corrector y polvos bajo luz natural en",
      "trucos opticos de luz y angulo de espejo para",
      "como montar un rincon de tocador luminoso en",
      "herramientas basicas junto al espejo de aumento en",
      "como iluminar un tocador sin sombras verticales en",
      "errores de iluminacion al maquillar ojos y labios en",
    ],
    infoContexts: [
      "piel madura de 50 y 60 anos",
      "piel sensible con tendencia a rojeces",
      "parpado encapotado o caido",
      "delineado fino y pestanas postizas",
      "maquillaje de noche y bodas",
      "rutina rapida de 10 minutos",
      "poca luz natural en invierno",
      "presbicia sin usar gafas de lectura",
      "depilacion y diseno de cejas en casa",
      "skincare nocturno y limpieza de poros",
    ],
  },
};

const usedSlugs = new Set(wpSlugs);
const usedPaths = new Set(wpPaths);
const usedKeywords = new Set(wpKeywords);

function capitalizeFirst(s) {
  if (!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function buildTransTitle(baseKw, idx) {
  const clean = baseKw.replace(/^mejores\s+/i, "");
  const patterns = [
    () => `Mejores ${clean}: comparativa técnica y guía de compra`,
    () => `Top ${clean}: análisis real de óptica, peso y durabilidad`,
    () => `${capitalizeFirst(clean)}: mejores modelos analizados paso a paso`,
    () => `Guía de compra de ${clean}: qué modelo elegir según tu uso`,
    () => `Comparativa de ${clean}: cristal, ergonomía y relación calidad-precio`,
  ];
  return patterns[idx % patterns.length]();
}

function buildInfoTitle(baseKw, idx) {
  const cap = capitalizeFirst(baseKw);
  const patterns = [
    () => `${cap}: guía técnica y parámetros reales`,
    () => `${cap}: explicación práctica paso a paso`,
    () => `${cap}: criterios ópticos y consejos de uso`,
    () => `${cap}: errores a evitar y recomendaciones`,
  ];
  return patterns[idx % patterns.length]();
}

const byCategory = {};
for (const cat of Object.keys(SILO_QUOTAS)) {
  byCategory[cat] = { trans: [], info: [] };
}

// 1. Seed the 20 Flagship requiresImage: true transactional items first
for (const f of FLAGSHIP_20) {
  const p = `/${f.category}/${f.slug}/`;
  if (usedPaths.has(p) || usedSlugs.has(f.slug)) {
    throw new Error(`Flagship collision with WP: ${p}`);
  }
  usedPaths.add(p);
  usedSlugs.add(f.slug);
  usedKeywords.add(norm(f.primaryKeyword));
  byCategory[f.category].trans.push({
    category: f.category,
    type: "transactional",
    slug: f.slug,
    path: p,
    primaryKeyword: f.primaryKeyword,
    suggestedTitle: f.suggestedTitle,
    requiresImage: true,
    imageSubject: f.imageSubject,
    imageAltBase: f.imageAltBase,
  });
}

// 2. Fill remaining transactional & informational items per silo with 0% collisions
for (const [cat, quota] of Object.entries(SILO_QUOTAS)) {
  const seed = SILO_SEEDS[cat];

  // Transactional
  let tIdx = 0;
  outerT: for (const prod of seed.transProducts) {
    for (const ctx of seed.transContexts) {
      if (byCategory[cat].trans.length >= quota.trans) break outerT;
      const kw = `${prod} ${ctx}`.replace(/\s+/g, " ").trim();
      const slug = toSlug(kw);
      const p = `/${cat}/${slug}/`;
      if (usedSlugs.has(slug) || usedPaths.has(p) || usedKeywords.has(norm(kw))) continue;
      usedSlugs.add(slug);
      usedPaths.add(p);
      usedKeywords.add(norm(kw));
      byCategory[cat].trans.push({
        category: cat,
        type: "transactional",
        slug,
        path: p,
        primaryKeyword: kw,
        suggestedTitle: buildTransTitle(kw, tIdx++),
        requiresImage: false,
      });
    }
  }
  if (byCategory[cat].trans.length !== quota.trans) {
    throw new Error(`Category ${cat} trans count=${byCategory[cat].trans.length} != ${quota.trans}`);
  }

  // Informational
  let iIdx = 0;
  outerI: for (const ang of seed.infoAngles) {
    for (const ctx of seed.infoContexts) {
      if (byCategory[cat].info.length >= quota.info) break outerI;
      const kw = `${ang} ${ctx}`.replace(/\s+/g, " ").trim();
      const slug = toSlug(kw);
      const p = `/${cat}/${slug}/`;
      if (usedSlugs.has(slug) || usedPaths.has(p) || usedKeywords.has(norm(kw))) continue;
      usedSlugs.add(slug);
      usedPaths.add(p);
      usedKeywords.add(norm(kw));
      byCategory[cat].info.push({
        category: cat,
        type: "informational",
        slug,
        path: p,
        primaryKeyword: kw,
        suggestedTitle: buildInfoTitle(kw, iIdx++),
        requiresImage: false,
      });
    }
  }
  if (byCategory[cat].info.length !== quota.info) {
    throw new Error(`Category ${cat} info count=${byCategory[cat].info.length} != ${quota.info}`);
  }
}

// ---------------------------------------------------------------------------
// 3. Split 20% Initial Active Wave (320 = 160 trans + 160 info) & 80% Vault (1,280 = 640 trans + 640 info)
//    - 100% of the 20 requiresImage: true MUST be in the Initial Wave
//    - Proportional across all 8 silos
//    - Vault scheduled at exact 10%/month (160/month over 8 months = 240 days, 5-6/day) in Round-Robin
// ---------------------------------------------------------------------------
const initialTrans = [];
const initialInfo = [];
const vaultTransQueues = {};
const vaultInfoQueues = {};

const catList = Object.keys(SILO_QUOTAS);
for (const cat of catList) {
  const tQuotaDay1 = Math.round(SILO_QUOTAS[cat].trans * 0.2);
  const iQuotaDay1 = Math.round(SILO_QUOTAS[cat].info * 0.2);

  // Flagship items are already at the front of byCategory[cat].trans
  const tAll = byCategory[cat].trans;
  const iAll = byCategory[cat].info;

  initialTrans.push(...tAll.slice(0, tQuotaDay1));
  vaultTransQueues[cat] = tAll.slice(tQuotaDay1);

  initialInfo.push(...iAll.slice(0, iQuotaDay1));
  vaultInfoQueues[cat] = iAll.slice(iQuotaDay1);
}

// Verify exact 160 + 160 = 320 initial wave
if (initialTrans.length !== 160 || initialInfo.length !== 160) {
  throw new Error(`Initial wave mismatch: trans=${initialTrans.length}, info=${initialInfo.length}`);
}

// Order Initial Wave: 20 requiresImage: true first, then interleaved trans & info
const initialFlagship = initialTrans.filter((x) => x.requiresImage);
const initialRestTrans = initialTrans.filter((x) => !x.requiresImage);
const initialOrdered = [...initialFlagship];
const maxLen = Math.max(initialRestTrans.length, initialInfo.length);
for (let i = 0; i < maxLen; i++) {
  if (i < initialRestTrans.length) initialOrdered.push(initialRestTrans[i]);
  if (i < initialInfo.length) initialOrdered.push(initialInfo[i]);
}

// Build Round-Robin Vault stream alternating transactional & informational across the 8 silos
const vaultOrdered = [];
let remaining = 1280;
let catCursor = 0;
let wantTrans = true;

while (remaining > 0) {
  let picked = null;
  for (let tries = 0; tries < catList.length * 2; tries++) {
    const c = catList[(catCursor + tries) % catList.length];
    const q = wantTrans ? vaultTransQueues[c] : vaultInfoQueues[c];
    if (q.length > 0) {
      picked = q.shift();
      catCursor = (catCursor + tries + 1) % catList.length;
      break;
    }
    if (tries === catList.length - 1) {
      wantTrans = !wantTrans;
    }
  }
  if (!picked) break;
  vaultOrdered.push(picked);
  remaining--;
  wantTrans = !wantTrans;
}

if (vaultOrdered.length !== 1280) {
  throw new Error(`Vault count mismatch: ${vaultOrdered.length} != 1280`);
}

// Schedule Vault over 240 days (8 months × 30 days = 240 days; 160 articles/30 days = 5-6/day exact!)
function addDaysIso(baseIso, days) {
  const d = new Date(`${baseIso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Pattern per 30-day block: 20 days of 5 + 10 days of 6 = 160/month exact (distributed evenly: every 3rd day has 6)
const daySlots = [];
for (let dayOffset = 1; dayOffset <= 240; dayOffset++) {
  const quota = dayOffset % 3 === 0 ? 6 : 5;
  const iso = addDaysIso(LAUNCH_DATE, dayOffset);
  for (let k = 0; k < quota; k++) {
    daySlots.push(iso);
  }
}
if (daySlots.length !== 1280) {
  throw new Error(`Day slots mismatch: ${daySlots.length} != 1280`);
}

// Assemble final 1,600 items
const finalPlan = [];
let seq = 1;

for (const item of initialOrdered) {
  finalPlan.push({
    id: seq++,
    slug: item.slug,
    category: item.category,
    path: item.path,
    type: item.type,
    primaryKeyword: item.primaryKeyword,
    suggestedTitle: item.suggestedTitle,
    requiresImage: Boolean(item.requiresImage),
    ...(item.imageSubject ? { imageSubject: item.imageSubject, imageAltBase: item.imageAltBase } : {}),
    seoStatus: "indexed",
    releaseAt: LAUNCH_DATE,
    status: "pending",
  });
}

for (let i = 0; i < vaultOrdered.length; i++) {
  const item = vaultOrdered[i];
  finalPlan.push({
    id: seq++,
    slug: item.slug,
    category: item.category,
    path: item.path,
    type: item.type,
    primaryKeyword: item.primaryKeyword,
    suggestedTitle: item.suggestedTitle,
    requiresImage: false,
    seoStatus: "vault",
    releaseAt: daySlots[i],
    status: "pending",
  });
}

fs.writeFileSync(OUT_PATH, finalPlan.map((o) => JSON.stringify(o)).join("\n") + "\n");

const stats = {
  total: finalPlan.length,
  transactional: finalPlan.filter((x) => x.type === "transactional").length,
  informational: finalPlan.filter((x) => x.type === "informational").length,
  requiresImage: finalPlan.filter((x) => x.requiresImage).length,
  indexedDay1: finalPlan.filter((x) => x.seoStatus === "indexed").length,
  vaultTotal: finalPlan.filter((x) => x.seoStatus === "vault").length,
  firstVaultDate: daySlots[0],
  lastVaultDate: daySlots[daySlots.length - 1],
};
console.log("=== SEO PLAN GENERATED (data/seo-plan.json) ===");
console.log(stats);
