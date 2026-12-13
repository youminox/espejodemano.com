#!/usr/bin/env node
/**
 * Generates public/img/og-default.webp (1200x675, <60 KB) for OpenGraph,
 * Twitter summary_large_image, and Google Discover fallback metadata.
 * Kept strictly outside public/img/articulos/ so the 20 AI article images cap stays untouched.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT = path.join(process.cwd(), "public", "img", "og-default.webp");

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fffdf9" />
      <stop offset="55%" stop-color="#f8efe6" />
      <stop offset="100%" stop-color="#efe0d2" />
    </linearGradient>
    <radialGradient id="glow" cx="78%" cy="32%" r="42%">
      <stop offset="0%" stop-color="#d4a585" stop-opacity="0.28" />
      <stop offset="100%" stop-color="#d4a585" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#c9956d" />
      <stop offset="100%" stop-color="#8c5a3c" />
    </linearGradient>
  </defs>

  <rect width="1200" height="675" fill="url(#bg)" />
  <rect width="1200" height="675" fill="url(#glow)" />

  <!-- Subtle outer editorial frame -->
  <rect x="34" y="34" width="1132" height="607" rx="28" fill="none" stroke="#e2d1c1" stroke-width="2" />

  <!-- Decorative minimalist hand mirror illustration on the right -->
  <g transform="translate(935, 315)">
    <circle cx="0" cy="-42" r="142" fill="#fffdf9" stroke="url(#gold)" stroke-width="10" />
    <circle cx="0" cy="-42" r="122" fill="#f9f3ec" stroke="#e8d8c8" stroke-width="2" />
    <line x1="-58" y1="-98" x2="26" y2="-182" stroke="#ffffff" stroke-width="14" stroke-linecap="round" opacity="0.7" />
    <line x1="-30" y1="-44" x2="72" y2="-146" stroke="#ffffff" stroke-width="8" stroke-linecap="round" opacity="0.55" />
    <rect x="-15" y="98" width="30" height="148" rx="15" fill="url(#gold)" />
    <circle cx="0" cy="218" r="6" fill="#fcfaf7" />
  </g>

  <!-- Editorial badge -->
  <rect x="86" y="102" width="398" height="44" rx="22" fill="#1c1917" />
  <text x="114" y="130" font-family="Helvetica, Arial, sans-serif" font-size="16" font-weight="700" letter-spacing="2.5" fill="#f4e4d7">
    ÓPTICA · LUZ LED CRI &gt;90 · TOCADOR
  </text>

  <!-- Brand headline -->
  <text x="86" y="252" font-family="Georgia, Times New Roman, serif" font-size="78" font-weight="700" fill="#1c1917">
    EspejoDeMano<tspan fill="#b67f5e">.com</tspan>
  </text>

  <!-- Subtitle lines -->
  <text x="86" y="330" font-family="Helvetica, Arial, sans-serif" font-size="30" font-weight="600" fill="#44403c">
    Guías Técnicas y Comparativas Reales
  </text>
  <text x="86" y="378" font-family="Helvetica, Arial, sans-serif" font-size="24" font-weight="400" fill="#6b625b">
    Espejos de mano · Aumentos 5x / 10x / 20x · Luz LED 3000K–6000K
  </text>
  <text x="86" y="416" font-family="Helvetica, Arial, sans-serif" font-size="24" font-weight="400" fill="#6b625b">
    Bolsillo · Viaje · Barbería Profesional · Cuidado del Cristal
  </text>

  <!-- Bottom feature pills -->
  <g transform="translate(86, 488)">
    <rect x="0" y="0" width="215" height="52" rx="14" fill="#ffffff" stroke="#e4d4c5" stroke-width="1.5" />
    <text x="24" y="32" font-family="Helvetica, Arial, sans-serif" font-size="18" font-weight="700" fill="#8c5a3c">✦ Análisis Óptico</text>

    <rect x="234" y="0" width="210" height="52" rx="14" fill="#ffffff" stroke="#e4d4c5" stroke-width="1.5" />
    <text x="258" y="32" font-family="Helvetica, Arial, sans-serif" font-size="18" font-weight="700" fill="#8c5a3c">✦ Tablas Técnicas</text>

    <rect x="463" y="0" width="225" height="52" rx="14" fill="#ffffff" stroke="#e4d4c5" stroke-width="1.5" />
    <text x="487" y="32" font-family="Helvetica, Arial, sans-serif" font-size="18" font-weight="700" fill="#8c5a3c">✦ Selector Interactivo</text>
  </g>
</svg>
`;

await sharp(Buffer.from(svg))
  .resize(1200, 675)
  .webp({ quality: 82 })
  .toFile(OUT);

const stat = fs.statSync(OUT);
console.log(`Generated ${OUT} (${(stat.size / 1024).toFixed(1)} KB)`);
if (stat.size >= 60 * 1024) {
  throw new Error(`OG image too large: ${stat.size} bytes`);
}
