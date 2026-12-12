export const AMAZON_TAG_US = "charlielingan-20";
export const AMAZON_TAG_ES = "charlielingan-21";

export type AmazonStoreRegion = "ES" | "US";

export interface AmazonProductRecommendation {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  features: string[];
  categoryType: "hand" | "led" | "magnify" | "pocket" | "salon" | "vanity";
  asinUS?: string;
  asinES?: string;
  queryUS: string;
  queryES: string;
  ctaLabel: string;
}

/**
 * Generates an official Amazon Affiliate link with automatic geolocation store support:
 * - Spain / Europe (ES): amazon.es with tag=charlielingan-21
 * - USA & Latin America (US): amazon.com with tag=charlielingan-20
 */
export function buildAmazonUrl(
  product: { asinES?: string; asinUS?: string; queryES?: string; queryUS?: string; query?: string },
  region: AmazonStoreRegion
): string {
  if (region === "ES") {
    if (product.asinES) {
      return `https://www.amazon.es/dp/${product.asinES}?tag=${AMAZON_TAG_ES}`;
    }
    const q = encodeURIComponent(product.queryES || product.query || "espejo de mano maquillaje");
    return `https://www.amazon.es/s?k=${q}&tag=${AMAZON_TAG_ES}`;
  }

  if (product.asinUS) {
    return `https://www.amazon.com/dp/${product.asinUS}?tag=${AMAZON_TAG_US}`;
  }
  const q = encodeURIComponent(product.queryUS || product.query || "handheld makeup mirror");
  return `https://www.amazon.com/s?k=${q}&tag=${AMAZON_TAG_US}`;
}

/**
 * Detects whether the user is browsing from Spain/Europe or USA/LATAM
 * based on browser timezone and locale.
 * Defaults to "ES" during SSR since Spain leads GSC clicks and AdSense RPM.
 */
export function detectUserAmazonRegion(): AmazonStoreRegion {
  if (typeof window === "undefined") {
    return "ES";
  }
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    const lang = (navigator.language || "").toLowerCase();
    if (
      tz === "Europe/Madrid" ||
      tz === "Atlantic/Canary" ||
      tz === "Europe/Ceuta" ||
      tz.startsWith("Europe/") ||
      lang === "es-es"
    ) {
      return "ES";
    }
    return "US";
  } catch {
    return "ES";
  }
}

export const DEFAULT_MIRROR_CATALOG: Record<string, AmazonProductRecommendation> = {
  LED_RECHARGEABLE: {
    id: "led-rechargeable",
    badge: "💡 Luz Natural CRI >92",
    title: "Espejo de Mano y Tocador LED Recargable USB-C (3000K / 4500K / 6000K)",
    subtitle: "Tres temperaturas de color táctiles con regulación continua de brillo y cristal libre de distorsión.",
    features: [
      "Reproducción fiel de tonos de base y corrector (CRI >92)",
      "Batería de litio recargable USB-C sin depender de pilas",
      "Diseño ligero convertible de mano a sobremesa",
    ],
    categoryType: "led",
    queryES: "espejo de mano luz led recargable usb c 3 tonos maquillaje",
    queryUS: "rechargeable led handheld makeup mirror 3 color modes usb c",
    ctaLabel: "Ver precio en Amazon",
  },
  MAGNIFY_10X: {
    id: "magnify-10x",
    badge: "🔍 Óptica 1x / 10x",
    title: "Espejo de Mano Doble Cara con Aumento 10x Óptico sin Distorsión",
    subtitle: "Cristal plano 1x por una cara y cóncavo 10x por la opuesta para cejas, delineado y presbicia.",
    features: [
      "Distancia focal nítida a 8–12 cm para máxima precisión",
      "Mango ergonómico con orificio para colgar en el baño",
      "Vidrio plateado sin cobre resistente a la humedad",
    ],
    categoryType: "magnify",
    queryES: "espejo de mano doble cara aumento 10x sin distorsion",
    queryUS: "10x magnifying handheld makeup mirror double sided distortion free",
    ctaLabel: "Ver oferta en Amazon",
  },
  POCKET_LED: {
    id: "pocket-led",
    badge: "👜 Bolso y Viaje",
    title: "Espejo Compacto de Bolsillo con Aro LED USB-C y Aumento 1x/10x",
    subtitle: "Ultraligero de 9 cm con cierre magnético firme y apertura de 180° para retoques con poca luz.",
    features: [
      "Cabe en bolsos pequeños, clutches y neceser de avión",
      "Luz blanca neutra que no altera el tono del labial",
      "Carcasa resistente a golpes y arañazos cotidianos",
    ],
    categoryType: "pocket",
    queryES: "espejo bolsillo compacto luz led recargable 1x 10x",
    queryUS: "compact pocket mirror with led light rechargeable 1x 10x",
    ctaLabel: "Ver compacto en Amazon",
  },
  BARBER_PADDLE: {
    id: "barber-paddle",
    badge: "✂️ Barbería y Salón",
    title: "Espejo de Mano Profesional Grande con Agarre Antideslizante para Nuca",
    subtitle: "Superficie amplia panorámica y estructura amortiguada ligera para estilistas, barberos y uso doméstico.",
    features: [
      "Visión completa de nuca, patillas y peinado en un gesto",
      "Peso equilibrado por debajo de 300 g para jornadas largas",
      "Marco resistente a caídas leves y fácil de higienizar",
    ],
    categoryType: "salon",
    queryES: "espejo de mano grande barberia peluqueria profesional",
    queryUS: "large barber salon handheld paddle mirror lightweight",
    ctaLabel: "Ver modelo en Amazon",
  },
};
