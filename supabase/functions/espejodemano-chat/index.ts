import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sync-key",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY") || "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const SYNC_KEY = "espejodemano-sync-2026";

const AMAZON_TAG_ES = "charlielingan-21";
const AMAZON_TAG_US = "charlielingan-20";
const AMAZON_SEARCH_TIMEOUT_MS = 2200;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
const SITE = "https://espejodemano.com";
const ALLOWED_MODELS = ["gpt-4o-mini", "gpt-4o"];

interface ArticleRow {
  slug: string;
  url_path: string;
  title: string;
  category: string;
  category_name: string;
  excerpt: string | null;
  featured_image: string | null;
  read_time: string | null;
  search_text: string | null;
}

interface CuratedMirrorProduct {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  categoryType: "hand" | "led" | "magnify" | "pocket" | "salon" | "vanity";
  asinES?: string;
  asinUS?: string;
  queryES: string;
  queryUS: string;
  ctaLabel: string;
  keywords: string[];
}

interface RecommendedProductPayload {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  url: string;
  image_url: string | null;
  price_display: string | null;
  list_price_display: string | null;
  savings_percentage: number | null;
  in_stock: boolean;
  is_out_of_stock: boolean;
  live: boolean;
  region: "ES" | "US";
  store_label: string;
  cta_label: string;
  asin: string | null;
  fetched_at: string | null;
}

interface LiveAmazonItem {
  asin?: string;
  title?: string | null;
  detail_page_url?: string | null;
  image_large_url?: string | null;
  image_medium_url?: string | null;
  price_display?: string | null;
  list_price_display?: string | null;
  savings_percentage?: number | null;
  in_stock?: boolean;
  is_out_of_stock?: boolean;
  availability_type?: string | null;
  fetched_at?: string | null;
}

const CURATED_MIRROR_CATALOG: CuratedMirrorProduct[] = [
  {
    id: "led-rechargeable",
    badge: "💡 Luz Natural CRI >92",
    title: "Espejo de Mano y Tocador LED Recargable USB-C (3000K / 4500K / 6000K)",
    subtitle:
      "Tres temperaturas de color táctiles con regulación continua de brillo y cristal libre de distorsión.",
    categoryType: "led",
    queryES: "espejo de mano luz led recargable usb c 3 tonos maquillaje",
    queryUS: "rechargeable led handheld makeup mirror 3 color modes usb c",
    ctaLabel: "Ver precio en Amazon",
    keywords: [
      "led",
      "luz",
      "iluminacion",
      "recargable",
      "usb",
      "cri",
      "3000k",
      "4500k",
      "6000k",
      "maquillaje",
      "base",
      "sombras",
      "tocador",
      "calida",
      "neutra",
      "fria",
    ],
  },
  {
    id: "magnify-10x",
    badge: "🔍 Óptica 1x / 10x",
    title: "Espejo de Mano Doble Cara con Aumento 10x Óptico sin Distorsión",
    subtitle:
      "Cristal plano 1x por una cara y cóncavo 10x por la opuesta para cejas, delineado y presbicia.",
    categoryType: "magnify",
    queryES: "espejo de mano doble cara aumento 10x sin distorsion",
    queryUS: "10x magnifying handheld makeup mirror double sided distortion free",
    ctaLabel: "Ver oferta en Amazon",
    keywords: [
      "10x",
      "aumento",
      "aumentos",
      "doble cara",
      "cejas",
      "delineado",
      "eyeliner",
      "presbicia",
      "vista cansada",
      "depilacion",
      "pinzas",
      "piel madura",
      "maquillaje",
      "lupa",
    ],
  },
  {
    id: "pocket-led",
    badge: "👜 Bolso y Viaje",
    title: "Espejo Compacto de Bolsillo con Aro LED USB-C y Aumento 1x/10x",
    subtitle:
      "Ultraligero de 9 cm con cierre magnético firme y apertura de 180° para retoques con poca luz.",
    categoryType: "pocket",
    queryES: "espejo bolsillo compacto luz led recargable 1x 10x",
    queryUS: "compact pocket mirror with led light rechargeable 1x 10x",
    ctaLabel: "Ver compacto en Amazon",
    keywords: [
      "bolsillo",
      "bolso",
      "compacto",
      "viaje",
      "portatil",
      "pequeno",
      "plegable",
      "retoque",
      "neceser",
      "avion",
      "led",
      "10x",
    ],
  },
  {
    id: "barber-paddle",
    badge: "✂️ Barbería y Salón",
    title: "Espejo de Mano Profesional Grande con Agarre Antideslizante para Nuca",
    subtitle:
      "Superficie amplia panorámica y estructura amortiguada ligera para estilistas, barberos y uso doméstico.",
    categoryType: "salon",
    queryES: "espejo de mano grande barberia peluqueria profesional",
    queryUS: "large barber salon handheld paddle mirror lightweight",
    ctaLabel: "Ver modelo en Amazon",
    keywords: [
      "barberia",
      "barbero",
      "peluqueria",
      "salon",
      "nuca",
      "grande",
      "paddle",
      "degradado",
      "peinado",
      "cabello",
      "pelo",
      "profesional",
      "estilista",
    ],
  },
  {
    id: "magnify-5x-daily",
    badge: "✨ Uso Diario 1x / 5x",
    title: "Espejo de Mano Doble Cara 1x / 5x Sin Mareo para Rutina Diaria",
    subtitle:
      "Campo visual amplio a 18–22 cm para skincare, contorno y maquillaje diario sin fatiga visual.",
    categoryType: "magnify",
    queryES: "espejo de mano aumento 5x doble cara maquillaje",
    queryUS: "5x magnifying handheld makeup mirror double sided",
    ctaLabel: "Ver en Amazon",
    keywords: [
      "5x",
      "3x",
      "mareo",
      "sin distorsion",
      "diario",
      "skincare",
      "rutina",
      "natural",
      "comodo",
      "campo visual",
    ],
  },
  {
    id: "magnify-15x-precision",
    badge: "🎯 Precisión 15x / 20x",
    title: "Espejo con Ventosa y Mano Aumento 15x / 20x para Máximo Detalle",
    subtitle:
      "Enfoque de precisión a 5–7 cm ideal para lentillas, cejas rebeldes y presbicia alta.",
    categoryType: "magnify",
    queryES: "espejo maquillaje aumento 15x 20x ventosa precision",
    queryUS: "15x 20x magnifying makeup mirror suction precision",
    ctaLabel: "Ver en Amazon",
    keywords: [
      "15x",
      "20x",
      "lentillas",
      "ventosa",
      "presbicia",
      "miopia",
      "detalle",
      "bano",
      "ducha",
      "muy cerca",
    ],
  },
];

const CURATED_BY_ID = new Map(CURATED_MIRROR_CATALOG.map((p) => [p.id, p]));

function calculateCostUsd(model: string, promptTokens: number, completionTokens: number): number {
  if (model.includes("mini")) {
    return Number((promptTokens * 0.00000015 + completionTokens * 0.0000006).toFixed(6));
  }
  return Number((promptTokens * 0.0000025 + completionTokens * 0.00001).toFixed(6));
}

const norm = (s: string) =>
  (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const STOPWORDS = new Set([
  "como", "cual", "cuales", "que", "donde", "cuando", "para", "con", "sin",
  "una", "uno", "los", "las", "del", "hola", "quiero", "puedo", "saber",
  "mejor", "mejores", "sobre", "este", "esta", "mas", "muy", "hay", "tiene",
  "guia", "espejo", "espejos", "mano",
]);

let cache: { at: number; rows: ArticleRow[]; bySlug: Map<string, ArticleRow> } | null = null;

async function loadCatalog() {
  if (cache && Date.now() - cache.at < 10 * 60 * 1000 && cache.rows.length > 0) return cache;
  const { data } = await supabase
    .from("espejodemano_articles")
    .select("slug, url_path, title, category, category_name, excerpt, featured_image, read_time, search_text")
    .eq("active", true)
    .limit(1000);
  const rows = (data || []) as ArticleRow[];
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  cache = { at: Date.now(), rows, bySlug };
  return cache;
}

function searchArticles(rows: ArticleRow[], query: string, limit = 12): ArticleRow[] {
  const tokens = norm(query)
    .split(" ")
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  if (tokens.length === 0) return rows.slice(0, 8);
  const scored = rows
    .map((r) => {
      const t = norm(r.title);
      const s = r.search_text || `${t} ${norm(r.category_name)} ${norm(r.excerpt || "")}`;
      let score = 0;
      for (const tok of tokens) {
        if (t.includes(tok)) score += 14;
        else if (s.includes(tok)) score += 5;
      }
      return { r, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.r);
}

function buildFallbackAmazonUrl(prod: CuratedMirrorProduct, region: "ES" | "US"): string {
  if (region === "ES") {
    if (prod.asinES) {
      return `https://www.amazon.es/dp/${prod.asinES}?tag=${AMAZON_TAG_ES}`;
    }
    return `https://www.amazon.es/s?k=${encodeURIComponent(prod.queryES)}&tag=${AMAZON_TAG_ES}`;
  }
  if (prod.asinUS) {
    return `https://www.amazon.com/dp/${prod.asinUS}?tag=${AMAZON_TAG_US}`;
  }
  return `https://www.amazon.com/s?k=${encodeURIComponent(prod.queryUS)}&tag=${AMAZON_TAG_US}`;
}

function selectCuratedProducts(
  userMessage: string,
  replyText: string,
  aiProductIds: string[],
  limit = 3
): CuratedMirrorProduct[] {
  const picked: CuratedMirrorProduct[] = [];
  const seen = new Set<string>();

  for (const rawId of aiProductIds) {
    const item = CURATED_BY_ID.get(String(rawId || "").trim());
    if (item && !seen.has(item.id)) {
      picked.push(item);
      seen.add(item.id);
    }
  }

  const combinedNorm = norm(`${userMessage} ${replyText}`);
  const userNorm = norm(userMessage);
  const scored = CURATED_MIRROR_CATALOG.map((item) => {
    let score = 0;
    for (const kw of item.keywords) {
      const k = norm(kw);
      if (!k) continue;
      if (userNorm.includes(k)) score += 10;
      else if (combinedNorm.includes(k)) score += 4;
    }
    return { item, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  for (const s of scored) {
    if (picked.length >= limit) break;
    if (!seen.has(s.item.id)) {
      picked.push(s.item);
      seen.add(s.item.id);
    }
  }

  // Ensure buying/recommendation queries always surface flagship options even if phrased generically
  const hasBuyingIntent =
    /(compr|recomend|amazon|precio|ofert|mejor|modelo|regal|busco|quiero|espejo)/i.test(userNorm);
  if (picked.length === 0 && hasBuyingIntent) {
    picked.push(CURATED_MIRROR_CATALOG[0], CURATED_MIRROR_CATALOG[1]);
  }

  return picked.slice(0, limit);
}

function isLiveInStockItem(item: LiveAmazonItem | null | undefined): boolean {
  if (!item) return false;
  const avail = String(item.availability_type || "").toUpperCase();
  const isOut =
    item.is_out_of_stock === true ||
    avail === "OUT_OF_STOCK" ||
    avail === "UNAVAILABLE" ||
    avail === "PREORDER_UNAVAILABLE";
  return !isOut && Boolean(item.in_stock || item.price_display);
}

async function lookupLiveProductES(prod: CuratedMirrorProduct): Promise<LiveAmazonItem | null> {
  const nowIso = new Date().toISOString();

  // 1. Check amazon_products_cache by ASIN if available
  if (prod.asinES) {
    try {
      const { data: prodRow } = await supabase
        .from("amazon_products_cache")
        .select(
          "asin,title,detail_page_url,image_large_url,image_medium_url,price_display,list_price_display,savings_percentage,availability_type,fetched_at"
        )
        .eq("country", "ES")
        .eq("partner_tag", AMAZON_TAG_ES)
        .eq("asin", prod.asinES.toUpperCase())
        .gt("expires_at", nowIso)
        .maybeSingle();
      if (prodRow) {
        const avail = String(prodRow.availability_type || "").toUpperCase();
        const isOut = avail === "OUT_OF_STOCK" || avail === "UNAVAILABLE";
        return {
          ...prodRow,
          in_stock: !isOut && Boolean(prodRow.price_display || avail === "IN_STOCK"),
          is_out_of_stock: isOut,
        };
      }
    } catch {
      // silent fallback
    }
  }

  // 2. Check amazon_search_cache by query_key
  const cleanKeywords = prod.queryES.trim().slice(0, 140);
  const queryKey = `all:${cleanKeywords.toLowerCase()}`;
  try {
    const { data: searchRow } = await supabase
      .from("amazon_search_cache")
      .select("items")
      .eq("country", "ES")
      .eq("partner_tag", AMAZON_TAG_ES)
      .eq("query_key", queryKey)
      .gt("expires_at", nowIso)
      .maybeSingle();
    if (searchRow && Array.isArray(searchRow.items) && searchRow.items.length > 0) {
      const items = searchRow.items as LiveAmazonItem[];
      return items.find((i) => isLiveInStockItem(i)) || items[0] || null;
    }
  } catch {
    // silent fallback
  }

  // 3. Call amazon-products Edge Function (action: "search", country: "ES") with 2200ms timeout
  if (!SUPABASE_URL) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AMAZON_SEARCH_TIMEOUT_MS);
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/amazon-products`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(SUPABASE_SERVICE_ROLE_KEY
          ? { Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` }
          : {}),
      },
      body: JSON.stringify({
        action: "search",
        country: "ES",
        partner_tag: AMAZON_TAG_ES,
        keywords: cleanKeywords,
        limit: 2,
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (data?.live && Array.isArray(data.results) && data.results.length > 0) {
      const results = data.results as LiveAmazonItem[];
      return results.find((i) => isLiveInStockItem(i)) || results[0] || null;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function buildRecommendedProducts(
  selected: CuratedMirrorProduct[],
  region: "ES" | "US"
): Promise<RecommendedProductPayload[]> {
  if (selected.length === 0) return [];
  const storeLabel = region === "ES" ? "Amazon.es" : "Amazon.com";

  return await Promise.all(
    selected.map(async (prod): Promise<RecommendedProductPayload> => {
      const fallbackUrl = buildFallbackAmazonUrl(prod, region);

      if (region !== "ES") {
        return {
          id: prod.id,
          badge: prod.badge,
          title: prod.title,
          subtitle: prod.subtitle,
          url: fallbackUrl,
          image_url: null,
          price_display: null,
          list_price_display: null,
          savings_percentage: null,
          in_stock: false,
          is_out_of_stock: false,
          live: false,
          region: "US",
          store_label: storeLabel,
          cta_label: prod.ctaLabel,
          asin: prod.asinUS || null,
          fetched_at: null,
        };
      }

      const liveItem = await lookupLiveProductES(prod);
      if (liveItem && (liveItem.price_display || liveItem.image_large_url || liveItem.image_medium_url)) {
        const avail = String(liveItem.availability_type || "").toUpperCase();
        const isOut =
          liveItem.is_out_of_stock === true ||
          avail === "OUT_OF_STOCK" ||
          avail === "UNAVAILABLE";
        const inStock = !isOut && Boolean(liveItem.in_stock || liveItem.price_display);

        return {
          id: prod.id,
          badge: prod.badge,
          title: prod.title,
          subtitle: prod.subtitle,
          url: liveItem.detail_page_url || fallbackUrl,
          image_url: liveItem.image_large_url || liveItem.image_medium_url || null,
          price_display: liveItem.price_display || null,
          list_price_display: liveItem.list_price_display || null,
          savings_percentage:
            typeof liveItem.savings_percentage === "number" && liveItem.savings_percentage > 0
              ? liveItem.savings_percentage
              : null,
          in_stock: inStock,
          is_out_of_stock: isOut,
          live: true,
          region: "ES",
          store_label: storeLabel,
          cta_label: prod.ctaLabel,
          asin: liveItem.asin || prod.asinES || null,
          fetched_at: liveItem.fetched_at || null,
        };
      }

      return {
        id: prod.id,
        badge: prod.badge,
        title: prod.title,
        subtitle: prod.subtitle,
        url: fallbackUrl,
        image_url: null,
        price_display: null,
        list_price_display: null,
        savings_percentage: null,
        in_stock: false,
        is_out_of_stock: false,
        live: false,
        region: "ES",
        store_label: storeLabel,
        cta_label: prod.ctaLabel,
        asin: prod.asinES || null,
        fetched_at: null,
      };
    })
  );
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const json = (b: unknown, status = 200) =>
    new Response(JSON.stringify(b), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const mode = body.mode || (req.method === "GET" ? "config" : "chat");

    if (mode === "sync_articles") {
      if ((req.headers.get("x-sync-key") || "") !== SYNC_KEY) {
        return json({ error: "unauthorized" }, 401);
      }
      const rows = Array.isArray(body.articles) ? body.articles : [];
      if (rows.length > 0) {
        await supabase.from("espejodemano_articles").upsert(rows, { onConflict: "slug" });
        cache = null;
      }
      return json({ ok: true, count: rows.length });
    }

    const { data: cfgRow } = await supabase
      .from("espejodemano_chat_config")
      .select("*")
      .eq("id", "default")
      .maybeSingle();

    const config = cfgRow || {
      is_enabled: true,
      ai_model: "gpt-4o-mini",
      temperature: 0.4,
      max_messages_per_session: 25,
      daily_budget_usd: 5.0,
      welcome_message:
        "¡Hola! Soy el Asesor Óptico y de Tocador IA de EspejoDeMano.com. Pregúntame sobre aumentos 5x–20x, luz LED CRI/Kelvin, espejos de bolsillo, barbería o maquillaje.",
      custom_instructions: "",
    };

    const activeModel = ALLOWED_MODELS.includes(config.ai_model) ? config.ai_model : "gpt-4o-mini";

    if (mode === "config" || req.method === "GET") {
      return json({
        is_enabled: config.is_enabled,
        welcome_message: config.welcome_message,
        ai_model: activeModel,
        max_messages_per_session: config.max_messages_per_session,
      });
    }

    if (mode === "track_click") {
      const { session_id, visitor_id, article_slug, article_title, category, target_url, page_url } = body;
      if (target_url) {
        await supabase.from("espejodemano_chat_clicks").insert({
          session_id: session_id || null,
          visitor_id: String(visitor_id || "anon").slice(0, 80),
          article_slug: article_slug ? String(article_slug).slice(0, 180) : null,
          article_title: article_title ? String(article_title).slice(0, 240) : null,
          category: category ? String(category).slice(0, 80) : null,
          target_url: String(target_url).slice(0, 500),
          page_url: page_url ? String(page_url).slice(0, 500) : null,
        });
        if (session_id) {
          const { data: sess } = await supabase
            .from("espejodemano_chat_sessions")
            .select("clicks_count, clicked_urls")
            .eq("id", session_id)
            .maybeSingle();
          if (sess) {
            const urls = Array.isArray(sess.clicked_urls) ? sess.clicked_urls : [];
            if (!urls.includes(target_url)) urls.push(target_url);
            await supabase
              .from("espejodemano_chat_sessions")
              .update({ clicks_count: (sess.clicks_count || 0) + 1, clicked_urls: urls })
              .eq("id", session_id);
          }
        }
      }
      return json({ success: true });
    }

    if (!config.is_enabled) {
      return json({
        reply: `El Asesor IA está en mantenimiento breve. Explora nuestras guías en [EspejoDeMano.com](${SITE}/).`,
        recommended_articles: [],
        recommended_products: [],
        suggested_options: ["Ver Espejos con Luz LED"],
        disabled: true,
      });
    }

    const userMessage = String(body.message || "").trim().slice(0, 1000);
    if (!userMessage) return json({ error: "Mensaje vacío" }, 400);

    const region: "ES" | "US" =
      String(body.region || "ES").trim().toUpperCase() === "US" ? "US" : "ES";
    const visitorId = String(body.visitor_id || "edm-" + crypto.randomUUID().slice(0, 8)).slice(0, 80);
    const pageUrl = String(body.page_url || `${SITE}/`).slice(0, 500);
    const userAgent = String(body.user_agent || req.headers.get("user-agent") || "").slice(0, 300);
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
    let sessionId: string | null = body.session_id || null;

    let existingSession: Record<string, unknown> | null = null;
    if (sessionId) {
      const { data: s } = await supabase
        .from("espejodemano_chat_sessions")
        .select("*")
        .eq("id", sessionId)
        .maybeSingle();
      existingSession = s;
    }

    if (!existingSession) {
      const { data: created } = await supabase
        .from("espejodemano_chat_sessions")
        .insert({
          visitor_id: visitorId,
          page_url: pageUrl,
          user_agent: userAgent,
          first_user_message: userMessage.slice(0, 250),
          last_user_message: userMessage.slice(0, 250),
          messages_count: 1,
          model_used: activeModel,
        })
        .select("*")
        .single();
      if (created) {
        existingSession = created;
        sessionId = created.id;
      }
    }

    if (sessionId) {
      await supabase.from("espejodemano_chat_messages").insert({
        session_id: sessionId,
        role: "user",
        content: userMessage,
      });
    }

    const catalog = await loadCatalog();
    const candidates = searchArticles(catalog.rows, userMessage, 12);
    const candText = candidates
      .map((r) => `- SLUG: "${r.slug}" | TÍTULO: "${r.title}" | URL: ${SITE}${r.url_path}`)
      .join("\n");

    const productsCatalogText = CURATED_MIRROR_CATALOG.map(
      (p) => `- ID: "${p.id}" | ${p.badge} | ${p.title}`
    ).join("\n");

    const systemPrompt = `Eres el Asesor Óptico y de Tocador IA oficial de EspejoDeMano.com (${SITE}), experto en espejos de mano, aumentos ópticos (3x, 5x, 10x, 15x, 20x), distancia focal segura para evitar mareo e inversión, iluminación LED (3000K/4500K/6000K e índice CRI >90), espejos de bolsillo, barbería, piel madura/presbicia y rutinas de maquillaje en español.
Reglas:
1. Responde siempre en español claro, preciso y práctico (máximo 3 párrafos cortos o viñetas). Da parámetros concretos (aumento X, distancia focal en cm, Kelvin, CRI, diámetro en cm, peso en g).
2. Recomienda entre 1 y 3 artículos del listado de abajo cuando sean relevantes, usando SOLO sus slugs exactos en "recommended_slugs" y enlaces Markdown exactos de ${SITE}/.
3. Cuando el usuario pida recomendaciones de compra o hable de tipos de espejos (LED, aumento 5x/10x/15x/20x, bolsillo, barbería, maquillaje), selecciona entre 1 y 3 IDs exactos del CATÁLOGO DE PRODUCTOS AMAZON en "recommended_product_ids". NUNCA inventes precios ni enlaces de Amazon en el texto; las tarjetas visuales se mostrarán debajo automáticamente.
4. Nunca inventes URLs ni des diagnósticos médicos oftalmológicos o dermatológicos graves.
5. Página actual del visitante: ${pageUrl}. Tienda regional detectada: ${region === "ES" ? "Amazon.es" : "Amazon.com"}.
${config.custom_instructions ? "6. Instrucción del administrador: " + config.custom_instructions : ""}

ARTÍCULOS ACTIVOS EN ESPEJODEMANO.COM:
${candText || "Sin coincidencias directas; responde con rigor óptico y recomienda explorar las categorías."}

CATÁLOGO DE PRODUCTOS AMAZON:
${productsCatalogText}

Responde ÚNICAMENTE con un JSON válido:
{
  "reply": "Tu respuesta en español",
  "recommended_slugs": ["slug-exacto-1"],
  "recommended_product_ids": ["led-rechargeable"],
  "suggested_options": ["Pregunta corta 1", "Pregunta corta 2", "Pregunta corta 3"]
}`;

    const chatMessages: Array<{ role: string; content: string }> = [{ role: "system", content: systemPrompt }];
    for (const h of history) {
      if (h && (h.role === "user" || h.role === "assistant") && typeof h.content === "string") {
        chatMessages.push({ role: h.role, content: h.content.slice(0, 1200) });
      }
    }
    chatMessages.push({ role: "user", content: userMessage });

    const openaiRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: activeModel,
        messages: chatMessages,
        temperature: Number(config.temperature) || 0.4,
        max_tokens: 800,
        response_format: { type: "json_object" },
      }),
    });

    if (!openaiRes.ok) throw new Error(`OpenAI HTTP ${openaiRes.status}`);
    const openaiData = await openaiRes.json();
    const rawContent = openaiData.choices?.[0]?.message?.content || "{}";
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(rawContent);
    } catch {
      parsed = { reply: rawContent, recommended_slugs: [], recommended_product_ids: [], suggested_options: [] };
    }

    const slugs: string[] = Array.isArray(parsed.recommended_slugs)
      ? (parsed.recommended_slugs as string[]).slice(0, 3)
      : [];
    const recommendedArticles = slugs
      .map((s) => catalog.bySlug.get(s))
      .filter((r): r is ArticleRow => Boolean(r))
      .map((r) => ({
        slug: r.slug,
        title: r.title,
        category: r.category,
        categoryName: r.category_name,
        url: `${SITE}${r.url_path}`,
        readTime: r.read_time || "6 min",
        excerpt: (r.excerpt || "").slice(0, 140),
      }));

    const suggestedOptions: string[] = Array.isArray(parsed.suggested_options)
      ? (parsed.suggested_options as unknown[]).slice(0, 3).map((s) => String(s).slice(0, 72))
      : [];

    const replyText: string =
      (parsed.reply as string) || `Puedes explorar nuestras guías técnicas en [EspejoDeMano.com](${SITE}/).`;

    const aiProductIds: string[] = Array.isArray(parsed.recommended_product_ids)
      ? (parsed.recommended_product_ids as unknown[]).map((id) => String(id)).slice(0, 3)
      : [];

    const selectedCurated = selectCuratedProducts(userMessage, replyText, aiProductIds, 3);
    const recommendedProducts = await buildRecommendedProducts(selectedCurated, region);

    const promptTokens = openaiData.usage?.prompt_tokens || 0;
    const completionTokens = openaiData.usage?.completion_tokens || 0;
    const totalTokens = openaiData.usage?.total_tokens || promptTokens + completionTokens;
    const costUsd = calculateCostUsd(activeModel, promptTokens, completionTokens);

    if (sessionId && existingSession) {
      await supabase.from("espejodemano_chat_messages").insert({
        session_id: sessionId,
        role: "assistant",
        content: replyText,
        recommended_articles: recommendedArticles,
        recommended_products: recommendedProducts,
        suggested_options: suggestedOptions,
        model: activeModel,
        prompt_tokens: promptTokens,
        completion_tokens: completionTokens,
        total_tokens: totalTokens,
        cost_usd: costUsd,
      });

      await supabase
        .from("espejodemano_chat_sessions")
        .update({
          last_user_message: userMessage.slice(0, 250),
          messages_count: Number(existingSession.messages_count || 1) + 2,
          prompt_tokens: Number(existingSession.prompt_tokens || 0) + promptTokens,
          completion_tokens: Number(existingSession.completion_tokens || 0) + completionTokens,
          total_tokens: Number(existingSession.total_tokens || 0) + totalTokens,
          estimated_cost_usd: Number((Number(existingSession.estimated_cost_usd || 0) + costUsd).toFixed(6)),
          model_used: activeModel,
          last_message_at: new Date().toISOString(),
        })
        .eq("id", sessionId);
    }

    await supabase.from("token_usage").insert({
      source: "espejodemano.com",
      content_type: "ai_chat",
      model: activeModel,
      prompt_tokens: promptTokens,
      completion_tokens: completionTokens,
      total_tokens: totalTokens,
      images_generated: 0,
      estimated_cost_usd: costUsd,
      slug: sessionId || visitorId,
    });

    return json({
      session_id: sessionId,
      reply: replyText,
      recommended_articles: recommendedArticles,
      recommended_products: recommendedProducts,
      suggested_options: suggestedOptions,
      model: activeModel,
    });
  } catch (err: unknown) {
    return json(
      {
        error: String((err as Error)?.message || err),
        reply: `Tuvimos un inconveniente momentáneo. Explora nuestras guías en [EspejoDeMano.com](${SITE}/).`,
        recommended_articles: [],
        recommended_products: [],
        suggested_options: ["Intentar de nuevo"],
      },
      500
    );
  }
});
