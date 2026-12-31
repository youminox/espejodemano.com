"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  type AmazonStoreRegion,
  detectUserAmazonRegion,
} from "@/lib/amazon";
import {
  CHAT_ANON_KEY,
  CHAT_DEFAULT_WELCOME,
  CHAT_ENDPOINT,
  CHAT_STARTER_OPTIONS,
} from "@/lib/chat-constants";

interface RecommendedArticle {
  slug: string;
  title: string;
  category: string;
  categoryName: string;
  url: string;
  readTime: string;
  excerpt: string;
}

interface RecommendedProduct {
  id: string;
  badge?: string;
  title: string;
  subtitle?: string;
  url: string;
  image_url?: string | null;
  price_display?: string | null;
  list_price_display?: string | null;
  savings_percentage?: number | null;
  in_stock?: boolean;
  is_out_of_stock?: boolean;
  live?: boolean;
  region?: AmazonStoreRegion;
  store_label?: string;
  cta_label?: string;
  asin?: string | null;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommended?: RecommendedArticle[];
  products?: RecommendedProduct[];
  options?: string[];
}

function renderMarkdownLinks(text: string) {
  const parts = text.split(/(\[[^\]]+\]\(https?:\/\/[^)]+\))/g);
  return parts.map((part, idx) => {
    const m = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (m) {
      return (
        <a
          key={idx}
          href={m[2]}
          className="font-bold text-[#8c5a3c] underline hover:text-[#5c3721]"
        >
          {m[1]}
        </a>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [visitorId, setVisitorId] = useState<string>("edm-visitor");
  const [region, setRegion] = useState<AmazonStoreRegion>("ES");
  const [brokenImgs, setBrokenImgs] = useState<Record<string, boolean>>({});
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: CHAT_DEFAULT_WELCOME,
      options: CHAT_STARTER_OPTIONS,
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setRegion(detectUserAmazonRegion());
    const stored = localStorage.getItem("edm_visitor_id");
    if (stored) {
      setVisitorId(stored);
    } else {
      const id = `edm-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem("edm_visitor_id", id);
      setVisitorId(id);
    }
    const handler = () => setOpen(true);
    window.addEventListener("edm-open-chat", handler);
    return () => window.removeEventListener("edm-open-chat", handler);
  }, []);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  async function sendMessage(text: string) {
    const clean = text.trim();
    if (!clean || loading) return;

    const detectedRegion = detectUserAmazonRegion();
    setRegion(detectedRegion);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: clean,
    };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(CHAT_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: CHAT_ANON_KEY,
          Authorization: `Bearer ${CHAT_ANON_KEY}`,
        },
        body: JSON.stringify({
          mode: "chat",
          message: clean,
          region: detectedRegion,
          session_id: sessionId,
          visitor_id: visitorId,
          page_url: window.location.href,
          history: nextMessages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      if (data.session_id) setSessionId(data.session_id);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content:
            data.reply ||
            "Puedes explorar nuestras guías de espejos de mano, aumentos 5x–20x e iluminación LED en EspejoDeMano.com.",
          recommended: Array.isArray(data.recommended_articles) ? data.recommended_articles : [],
          products: Array.isArray(data.recommended_products) ? data.recommended_products : [],
          options: Array.isArray(data.suggested_options) ? data.suggested_options : [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          content:
            "Ahora mismo no pudimos conectar con el Asesor IA. Intenta de nuevo en unos segundos o usa el Selector Óptico de la portada.",
          options: ["Intentar de nuevo"],
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function trackClick(rec: RecommendedArticle) {
    fetch(CHAT_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: CHAT_ANON_KEY,
        Authorization: `Bearer ${CHAT_ANON_KEY}`,
      },
      body: JSON.stringify({
        mode: "track_click",
        session_id: sessionId,
        visitor_id: visitorId,
        article_slug: rec.slug,
        article_title: rec.title,
        category: rec.category,
        target_url: rec.url,
        page_url: window.location.href,
      }),
    }).catch(() => {});
  }

  function trackProductClick(prod: RecommendedProduct) {
    fetch(CHAT_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: CHAT_ANON_KEY,
        Authorization: `Bearer ${CHAT_ANON_KEY}`,
      },
      body: JSON.stringify({
        mode: "track_click",
        session_id: sessionId,
        visitor_id: visitorId,
        article_slug: prod.asin || prod.id,
        article_title: prod.title,
        category: "amazon_product",
        target_url: prod.url,
        page_url: window.location.href,
      }),
    }).catch(() => {});
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    sendMessage(input);
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir Asesor IA de Espejos de Mano"
          className="flex items-center gap-2.5 rounded-full bg-[#1c1917] px-5 py-3 text-xs sm:text-sm font-bold text-[#fcfaf7] shadow-xl border border-[#b67f5e]/40 hover:bg-[#8c5a3c] transition cursor-pointer"
        >
          <span className="flex h-2.5 w-2.5 rounded-full bg-[#d4a585] animate-pulse" />
          <span>Asesor de Espejos IA</span>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label="Asesor Óptico y de Tocador IA"
          className="flex h-[560px] max-h-[84vh] w-[380px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[#e3d5c8] bg-[#fcfaf7] shadow-2xl"
        >
          <div className="flex items-center justify-between bg-[#1c1917] px-4 py-3.5 text-white">
            <div>
              <p className="text-sm font-bold leading-tight">Asesor EspejoDeMano IA</p>
              <p className="text-[11px] text-[#d4c4b6]">Aumentos 1x–20x · Luz LED CRI · Tocador</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar chat"
              className="rounded-lg p-1.5 text-[#d4c4b6] hover:bg-white/10 hover:text-white cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {messages.map((m) => (
              <div key={m.id} className={m.role === "user" ? "flex justify-end" : "space-y-2"}>
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    m.role === "user"
                      ? "bg-[#1c1917] text-white"
                      : "border border-[#eae0d7] bg-white text-[#292524]"
                  }`}
                >
                  <div className="whitespace-pre-wrap">{renderMarkdownLinks(m.content)}</div>
                </div>

                {m.products && m.products.length > 0 && (
                  <div className="space-y-2 pl-0.5">
                    {m.products.map((prod, idx) => {
                      const prodRegion = prod.region || region;
                      const storeLabel =
                        prod.store_label || (prodRegion === "ES" ? "Amazon.es" : "Amazon.com");
                      const isLiveEs =
                        prodRegion === "ES" && Boolean(prod.live) && Boolean(prod.price_display);
                      const imgKey = `${m.id}-${prod.id}-${idx}`;
                      const showImg = Boolean(prod.image_url && !brokenImgs[imgKey]);

                      return (
                        <div
                          key={`${prod.id}-${idx}`}
                          className="rounded-xl border border-[#e3d2c2] bg-gradient-to-br from-[#fffdf9] to-[#f8efe6] p-2.5 shadow-xs"
                        >
                          <div className="flex items-start gap-2.5">
                            {showImg && (
                              <div className="h-14 w-14 shrink-0 rounded-lg border border-[#eadfd5] bg-white p-1 flex items-center justify-center">
                                <img
                                  src={prod.image_url!}
                                  alt={prod.title}
                                  loading="lazy"
                                  onError={() =>
                                    setBrokenImgs((prev) => ({ ...prev, [imgKey]: true }))
                                  }
                                  className="h-full w-full object-contain"
                                />
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              {prod.badge && (
                                <span className="inline-block rounded-full bg-[#f4e6d8] px-2 py-0.5 text-[10px] font-bold text-[#7c4d31] border border-[#e6d1be]">
                                  {prod.badge}
                                </span>
                              )}
                              <p className="mt-1 text-xs font-bold leading-snug text-[#1c1917] line-clamp-2">
                                {prod.title}
                              </p>

                              {isLiveEs && (
                                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                  <span className="text-sm font-extrabold text-[#1c1917]">
                                    {prod.price_display}
                                  </span>
                                  {prod.list_price_display &&
                                    prod.list_price_display !== prod.price_display && (
                                      <span className="text-[11px] text-[#78716c] line-through">
                                        {prod.list_price_display}
                                      </span>
                                    )}
                                  {prod.savings_percentage && prod.savings_percentage > 0 && (
                                    <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                      -{prod.savings_percentage}%
                                    </span>
                                  )}
                                  {prod.is_out_of_stock ? (
                                    <span className="text-[10px] font-bold text-amber-800">
                                      Sin stock
                                    </span>
                                  ) : (
                                    prod.in_stock && (
                                      <span className="text-[10px] font-bold text-emerald-700">
                                        ✓ En stock
                                      </span>
                                    )
                                  )}
                                </div>
                              )}

                              <div className="mt-2">
                                <a
                                  href={prod.url}
                                  target="_blank"
                                  rel="nofollow sponsored noopener noreferrer"
                                  onClick={() => trackProductClick(prod)}
                                  className="inline-flex items-center gap-1 rounded-full bg-[#1c1917] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#8c5a3c] transition"
                                >
                                  <span>Ver en {storeLabel}</span>
                                  <span aria-hidden="true">↗</span>
                                </a>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {m.recommended && m.recommended.length > 0 && (
                  <div className="space-y-1.5 pl-1">
                    {m.recommended.map((rec) => (
                      <a
                        key={rec.url}
                        href={rec.url}
                        onClick={() => trackClick(rec)}
                        className="block rounded-xl border border-[#e6d8ca] bg-[#faf4ed] px-3 py-2 text-xs hover:border-[#b67f5e] transition"
                      >
                        <span className="font-bold text-[#8c5a3c] block">{rec.title}</span>
                        <span className="text-[11px] text-[#78716c]">
                          {rec.categoryName} · {rec.readTime}
                        </span>
                      </a>
                    ))}
                  </div>
                )}

                {m.options && m.options.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {m.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => sendMessage(opt)}
                        className="rounded-full border border-[#dfd0c2] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#57534e] hover:border-[#b67f5e] hover:text-[#8c5a3c] transition cursor-pointer"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="inline-block rounded-2xl border border-[#eae0d7] bg-white px-3.5 py-2 text-xs text-[#78716c]">
                Analizando parámetros ópticos…
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#eae0d7] bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pregunta sobre aumentos, LED o modelos…"
              className="flex-1 rounded-full border border-[#e2d6ca] bg-[#fcfaf7] px-3.5 py-2 text-xs text-[#1c1917] outline-none focus:border-[#b67f5e]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="rounded-full bg-[#1c1917] px-4 py-2 text-xs font-bold text-white hover:bg-[#8c5a3c] disabled:opacity-40 cursor-pointer"
            >
              Enviar
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
