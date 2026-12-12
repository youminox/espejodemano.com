#!/usr/bin/env node
/**
 * ISR Vault Manager CLI for espejodemano.com (Next.js ISR revalidate = 86400, $0 cost on Vercel)
 *
 * Usage:
 *   node scripts/manage_vault.mjs status
 *   node scripts/manage_vault.mjs release --count 10
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const NEW_DIR = path.join(ROOT, "content", "new");
const PLAN_PATH = path.join(ROOT, "data", "seo-plan.json");
const INDEX_PATH = path.join(ROOT, "data", "articles-index.json");

const cmd = process.argv[2] || "status";
const today = new Date().toISOString().slice(0, 10);

if (!fs.existsSync(INDEX_PATH)) {
  console.error("Falta data/articles-index.json. Ejecuta primero: node scripts/build-index.mjs");
  process.exit(1);
}

const index = JSON.parse(fs.readFileSync(INDEX_PATH, "utf8"));

if (cmd === "status") {
  const wpActive = index.filter((a) => a.source === "wp").length;
  const newIndexed = index.filter((a) => a.source === "new" && a.seoStatus === "indexed").length;
  const vaultDue = index.filter((a) => a.source === "new" && a.seoStatus === "vault" && a.releaseAt <= today).length;
  const vaultFuture = index.filter((a) => a.source === "new" && a.seoStatus === "vault" && a.releaseAt > today);

  const byMonth = {};
  const byDay = {};
  for (const a of vaultFuture) {
    const ym = a.releaseAt.slice(0, 7);
    byMonth[ym] = (byMonth[ym] || 0) + 1;
    byDay[a.releaseAt] = (byDay[a.releaseAt] || 0) + 1;
  }

  const dayCounts = Object.values(byDay);
  const minPerDay = dayCounts.length ? Math.min(...dayCounts) : 0;
  const maxPerDay = dayCounts.length ? Math.max(...dayCounts) : 0;

  console.log("=== ESTADO BÓVEDA ISR — ESPEJODEMANO.COM ===");
  console.log(`Fecha actual: ${today}`);
  console.log(`Total artículos en repositorio: ${index.length}`);
  console.log(`  - WordPress depurados activos (Día 1): ${wpActive}`);
  console.log(`  - Artículos nuevos Ola Inicial (indexed): ${newIndexed}`);
  console.log(`  - Bóveda ya desbloqueada (releaseAt <= hoy): ${vaultDue}`);
  console.log(`  - Bóveda futura pendiente (noindex, follow): ${vaultFuture.length}`);
  console.log(`  - Cuota diaria uniforme: ${minPerDay} a ${maxPerDay} artículos/día`);
  console.log("\nCalendario mensual de liberación:");
  for (const [ym, cnt] of Object.entries(byMonth).sort()) {
    console.log(`  ${ym}: ${cnt} artículos`);
  }
  process.exit(0);
}

if (cmd === "release") {
  const idx = process.argv.indexOf("--count");
  const count = idx > -1 ? parseInt(process.argv[idx + 1], 10) : 5;
  if (!Number.isFinite(count) || count <= 0) {
    console.error("Uso: node scripts/manage_vault.mjs release --count N");
    process.exit(1);
  }

  const candidates = index
    .filter((a) => a.source === "new" && a.seoStatus === "vault" && a.releaseAt > today)
    .sort((a, b) => a.releaseAt.localeCompare(b.releaseAt) || a.path.localeCompare(b.path))
    .slice(0, count);

  const releasedPaths = new Set();
  for (const c of candidates) {
    const abs = path.join(ROOT, c.file);
    if (!fs.existsSync(abs)) continue;
    const doc = JSON.parse(fs.readFileSync(abs, "utf8"));
    doc.seoStatus = "indexed";
    doc.releaseAt = today;
    doc.datePublished = today;
    doc.dateModified = today;
    fs.writeFileSync(abs, JSON.stringify(doc, null, 2));
    releasedPaths.add(c.path);
  }

  if (fs.existsSync(PLAN_PATH) && releasedPaths.size > 0) {
    const lines = fs
      .readFileSync(PLAN_PATH, "utf8")
      .trim()
      .split("\n")
      .filter(Boolean)
      .map((l) => {
        const obj = JSON.parse(l);
        if (releasedPaths.has(obj.path)) {
          obj.seoStatus = "indexed";
          obj.releaseAt = today;
        }
        return JSON.stringify(obj);
      });
    fs.writeFileSync(PLAN_PATH, lines.join("\n") + "\n");
  }

  console.log(`✓ Liberados manualmente ${releasedPaths.size} artículos con fecha ${today}. Ejecuta "node scripts/build-index.mjs" para regenerar el índice.`);
  process.exit(0);
}

console.log("Uso: node scripts/manage_vault.mjs status | release --count N");
