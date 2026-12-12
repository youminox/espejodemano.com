"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { type AmazonStoreRegion, buildAmazonUrl, detectUserAmazonRegion } from "@/lib/amazon";

type UsageKey = "delineado" | "presbicia" | "diario" | "noche" | "viaje" | "barberia";

interface Recommendation {
  title: string;
  magnification: string;
  focalDistance: string;
  kelvin: string;
  cri: string;
  diameter: string;
  why: string;
  guideHref: string;
  guideLabel: string;
  queryES: string;
  queryUS: string;
}

const RECOMMENDATIONS: Record<UsageKey, Recommendation> = {
  delineado: {
    title: "Espejo de Mano Doble Cara 1x/5x o 1x/10x con Luz Neutra",
    magnification: "5x (cómodo) o 10x (precisión)",
    focalDistance: "18–22 cm en 5x · 9–12 cm en 10x",
    kelvin: "4500K – 5000K (Luz día neutra)",
    cri: "CRI ≥ 90",
    diameter: "14 – 16 cm",
    why: "Sostenerlo inclinado 45° bajo el mentón relaja el párpado y evita trazos temblorosos en eyeliner y depilación de cejas.",
    guideHref: "/espejos-de-aumento/mejores-espejos-de-maquillaje-con-aumento/",
    guideLabel: "Ver comparativa de espejos con aumento",
    queryES: "espejo de mano aumento 10x doble cara luz led maquillaje",
    queryUS: "10x magnifying handheld makeup mirror led daylight",
  },
  presbicia: {
    title: "Espejo Óptico 10x / 15x con Halo LED Homogéneo Sin Distorsión",
    magnification: "10x (presbicia leve) · 15x–20x (sin gafas)",
    focalDistance: "6–10 cm (acercar para evitar inversión)",
    kelvin: "4500K frontal uniforme sin sombras",
    cri: "CRI ≥ 95",
    diameter: "15 – 17 cm",
    why: "Permite maquillar ojos, pestañas y líneas finas en piel madura sin forzar la vista ni usar gafas de lectura.",
    guideHref: "/maquillaje-piel-madura/maquillaje-para-piel-madura-60-anos/",
    guideLabel: "Guía de maquillaje y espejo para piel madura",
    queryES: "espejo maquillaje aumento 15x luz led presbicia",
    queryUS: "15x magnifying lighted makeup mirror presbyopia distortion free",
  },
  diario: {
    title: "Espejo de Mano Ergonómico 1x/3x o Tocador LED CRI >92",
    magnification: "1x real + 3x suave",
    focalDistance: "25 – 35 cm (campo completo)",
    kelvin: "4500K (Luz natural diurna)",
    cri: "CRI ≥ 92",
    diameter: "16 – 20 cm",
    why: "Muestra rostro y cuello en una sola mirada para fundir base y corrector sin cortes de color al salir a la calle.",
    guideHref: "/espejos-de-mano/mejores-espejos-de-mano-para-maquillaje/",
    guideLabel: "Ver mejores espejos de mano para maquillaje",
    queryES: "espejo de mano maquillaje doble cara cristal hd ligero",
    queryUS: "handheld makeup mirror distortion free crystal lightweight",
  },
  noche: {
    title: "Espejo LED 3 Temperaturas (3000K / 4500K / 6000K) Recargable USB-C",
    magnification: "1x panorámico + lupa 10x imantada",
    focalDistance: "20 – 30 cm",
    kelvin: "3000K (Simulación interior/cena) + 4500K",
    cri: "CRI ≥ 92",
    diameter: "17 – 22 cm",
    why: "Cambiar a 3000K antes de salir anticipa cómo reaccionan iluminadores, polvos y sombras metálicas en restaurantes y bodas.",
    guideHref: "/espejos-con-luz-led/mejores-espejos-de-tocador-con-luz-led/",
    guideLabel: "Ver mejores espejos con luz LED regulable",
    queryES: "espejo maquillaje luz led 3 temperaturas 3000k 6000k usb",
    queryUS: "led makeup mirror 3 color lighting modes rechargeable usb-c",
  },
  viaje: {
    title: "Espejo Compacto de Bolsillo LED 1x/10x o Plegable Ultrafino",
    magnification: "1x + 10x en bolso · 1x plano en maleta",
    focalDistance: "10 – 20 cm",
    kelvin: "4500K LED portátil USB-C",
    cri: "CRI ≥ 90",
    diameter: "8 – 9 cm (bolso) · 16 cm (viaje)",
    why: "Carcasa rígida con cierre magnético que protege el cristal en cabina de avión y resuelve baños de hotel con mala luz.",
    guideHref: "/espejos-con-luz-led/mejores-espejos-de-bolsillo-con-luz-led/",
    guideLabel: "Ver mejores espejos de bolsillo y viaje LED",
    queryES: "espejo bolsillo compacto luz led recargable usb viaje",
    queryUS: "compact rechargeable led travel pocket mirror 1x 10x",
  },
  barberia: {
    title: "Espejo de Mano Profesional Grande con Agarre Antideslizante",
    magnification: "1x plano gran angular (sin distorsión)",
    focalDistance: "30 – 50 cm (nuca y perfil)",
    kelvin: "5000K – 5500K en puesto de salón",
    cri: "CRI ≥ 90",
    diameter: "22 × 16 cm o superior (< 310 g)",
    why: "Amplio campo visual para mostrar degradados, nuca y simetría de patillas sin cansar la muñeca del barbero o cliente.",
    guideHref: "/espejos-barberia-peluqueria/",
    guideLabel: "Explorar espejos de barbería y peluquería",
    queryES: "espejo de mano grande barberia peluqueria profesional ligero",
    queryUS: "large barber salon handheld paddle mirror lightweight grip",
  },
};

const OPTIONS: { key: UsageKey; label: string; short: string }[] = [
  { key: "delineado", label: "Delineado y cejas", short: "Precisión" },
  { key: "presbicia", label: "Presbicia / piel madura", short: "Sin gafas" },
  { key: "diario", label: "Maquillaje diario", short: "Natural" },
  { key: "noche", label: "Eventos y noche", short: "3000K" },
  { key: "viaje", label: "Bolso y viaje", short: "Portátil" },
  { key: "barberia", label: "Barbería y nuca", short: "Salón" },
];

export default function MirrorOpticalSelector() {
  const [selected, setSelected] = useState<UsageKey>("delineado");
  const [region, setRegion] = useState<AmazonStoreRegion>("ES");

  useEffect(() => {
    setRegion(detectUserAmazonRegion());
  }, []);

  const rec = RECOMMENDATIONS[selected];
  const amazonHref = buildAmazonUrl({ queryES: rec.queryES, queryUS: rec.queryUS }, region);

  return (
    <section
      id="selector-optico"
      aria-label="Selector interactivo del espejo de mano, aumento y luz LED ideal"
      className="reveal-on-scroll rounded-3xl border border-[#e6d8ca] bg-white p-6 sm:p-9 shadow-sm"
    >
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f6ece2] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#8c5a3c]">
          Herramienta Interactiva
        </span>
        <h2 className="mt-3 font-serif-editorial text-2xl sm:text-3xl font-bold text-[#1c1917]">
          Selector Óptico: calcula tu aumento (X), distancia focal y luz LED ideal
        </h2>
        <p className="mt-2 text-sm sm:text-base text-[#57534e]">
          Elige cómo vas a usar tu espejo y obtén al instante los parámetros exactos para evitar mareos,
          inversión óptica o errores de tono en la base.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {OPTIONS.map((opt) => {
          const active = opt.key === selected;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSelected(opt.key)}
              className={`rounded-full px-4 py-2 text-xs sm:text-sm font-bold transition cursor-pointer border ${
                active
                  ? "bg-[#1c1917] text-white border-[#1c1917] shadow-sm"
                  : "bg-[#faf5ef] text-[#44403c] border-[#e7dcd1] hover:border-[#b67f5e]"
              }`}
            >
              {opt.label}{" "}
              <span className={active ? "text-[#d4a585] ml-1 font-normal" : "text-[#8c7b6b] ml-1 font-normal"}>
                · {opt.short}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12 items-stretch rounded-2xl border border-[#eee2d6] bg-gradient-to-br from-[#fdfbf8] to-[#f6ece2]/70 p-5 sm:p-7">
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.15em] text-[#8c5a3c]">
              Configuración Óptica Recomendada
            </p>
            <h3 className="mt-1.5 font-serif-editorial text-xl sm:text-2xl font-bold text-[#1c1917]">
              {rec.title}
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#44403c]">{rec.why}</p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href={amazonHref}
              target="_blank"
              rel="nofollow sponsored noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#1c1917] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#8c5a3c] transition"
            >
              Ver opciones en {region === "ES" ? "Amazon.es" : "Amazon.com"} ↗
            </a>
            <Link
              href={rec.guideHref}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#d8c7b8] bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-[#44403c] hover:border-[#8c5a3c] hover:text-[#8c5a3c] transition"
            >
              {rec.guideLabel} →
            </Link>
          </div>
        </div>

        <dl className="lg:col-span-5 grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-white p-3.5 border border-[#ebe0d5]">
            <dt className="font-semibold text-[#78716c]">Aumento ideal</dt>
            <dd className="mt-1 text-sm font-extrabold text-[#1c1917]">{rec.magnification}</dd>
          </div>
          <div className="rounded-xl bg-white p-3.5 border border-[#ebe0d5]">
            <dt className="font-semibold text-[#78716c]">Distancia focal segura</dt>
            <dd className="mt-1 text-sm font-extrabold text-[#1c1917]">{rec.focalDistance}</dd>
          </div>
          <div className="rounded-xl bg-white p-3.5 border border-[#ebe0d5]">
            <dt className="font-semibold text-[#78716c]">Temperatura LED</dt>
            <dd className="mt-1 text-sm font-extrabold text-[#8c5a3c]">{rec.kelvin}</dd>
          </div>
          <div className="rounded-xl bg-white p-3.5 border border-[#ebe0d5]">
            <dt className="font-semibold text-[#78716c]">Diámetro y CRI</dt>
            <dd className="mt-1 text-sm font-extrabold text-[#1c1917]">
              {rec.diameter} · {rec.cri}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
