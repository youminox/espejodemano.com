"use client";

import { useState } from "react";

const MODES = [
  {
    kelvin: 3000,
    label: "3000K · Luz Cálida",
    scene: "Cenas, bodas de noche e interiores",
    bg: "from-[#fff3dc] via-[#fde6c1] to-[#f8d7a6]",
    ring: "ring-[#d99b52]/50",
    tip: "Suaviza contrastes pero atenúa los subtonos fríos: úsala como comprobación final antes de un evento nocturno para ajustar rubor e iluminador.",
  },
  {
    kelvin: 4500,
    label: "4500K · Luz Neutra Día",
    scene: "Maquillaje diario y control real de base",
    bg: "from-[#ffffff] via-[#faf7f2] to-[#f2ece4]",
    ring: "ring-[#b67f5e]/40",
    tip: "El estándar profesional con CRI >92: reproduce el color real de tu piel sin amarillear ni enfriar el subtono, evitando cortes visibles en mandíbula y cuello.",
  },
  {
    kelvin: 6000,
    label: "6000K · Luz Fría Precisión",
    scene: "Oficina, skincare, cejas y poros",
    bg: "from-[#f3f8ff] via-[#e9f2fe] to-[#dceafa]",
    ring: "ring-[#6a95cc]/40",
    tip: "Máximo contraste visual para depilación de precisión, delineado milimétrico, aplicación de sérums y revisión de detalles en cabinas estéticas.",
  },
];

export default function LightTempSlider() {
  const [idx, setIdx] = useState(1);
  const mode = MODES[idx];

  return (
    <section
      aria-label="Comparador visual de temperatura de luz LED"
      className="reveal-on-scroll rounded-3xl border border-[#e7dcd1] bg-white p-6 sm:p-8 shadow-xs"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#8c5a3c]">
            Simulador de Iluminación de Tocador
          </span>
          <h2 className="mt-1.5 font-serif-editorial text-2xl sm:text-3xl font-bold text-[#1c1917]">
            Por qué elegir un espejo LED con 3 temperaturas (3000K / 4500K / 6000K)
          </h2>
        </div>

        <div className="inline-flex rounded-full border border-[#e4d7ca] bg-[#faf5ef] p-1">
          {MODES.map((m, i) => (
            <button
              key={m.kelvin}
              type="button"
              onClick={() => setIdx(i)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                idx === i ? "bg-[#1c1917] text-white" : "text-[#57534e] hover:text-[#1c1917]"
              }`}
            >
              {m.kelvin}K
            </button>
          ))}
        </div>
      </div>

      <div
        className={`mt-6 rounded-2xl bg-gradient-to-br ${mode.bg} p-6 sm:p-8 ring-2 ${mode.ring} transition-all duration-500`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="rounded-full bg-[#1c1917] px-3.5 py-1 text-xs font-bold text-white">
            {mode.label}
          </span>
          <span className="text-xs font-bold uppercase tracking-wider text-[#57534e]">
            Entorno: {mode.scene}
          </span>
        </div>
        <p className="mt-4 max-w-3xl text-sm sm:text-base leading-relaxed font-medium text-[#1c1917]">
          {mode.tip}
        </p>
      </div>
    </section>
  );
}
