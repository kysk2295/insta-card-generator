#!/usr/bin/env node
// render.mjs — turn a content JSON into editorial Instagram card-news PNGs.
//
//   node render.mjs <content.json> <output-dir>
//
// Output: output/slide-01..NN.png (1080x1350), deck.html, _montage.png, caption.md
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fetchBackground } from "./images.mjs";
import { chromePath, shoot, slideHtml, run, W, H, esc } from "./template.mjs";

async function main() {
  const [, , contentFile, outDirArg] = process.argv;
  if (!contentFile) {
    console.error("usage: node render.mjs <content.json> <output-dir>");
    process.exit(1);
  }
  const chrome = chromePath();
  if (!chrome) {
    console.error("Chrome/Chromium not found. Install Google Chrome to render PNGs.");
    process.exit(1);
  }
  const ctx = JSON.parse(await readFile(contentFile, "utf8"));
  const outDir = path.resolve(outDirArg || path.join(path.dirname(contentFile), "output"));
  const tmp = path.join(outDir, ".tmp");
  const assets = path.join(outDir, "assets");
  await mkdir(tmp, { recursive: true });
  await mkdir(assets, { recursive: true });

  const slides = ctx.slides || [];
  const used = [];

  // 1) source backgrounds
  for (let i = 0; i < slides.length; i++) {
    const s = slides[i];
    if (s.image && existsSync(s.image)) { s._image = path.resolve(s.image); used.push({ slide: i + 1, query: s.image, source: "local" }); continue; }
    if (s.role === "closing" && !s.imageQuery) { used.push({ slide: i + 1, query: "(solid)", source: "solid" }); continue; }
    const out = path.join(assets, `bg-${String(i + 1).padStart(2, "0")}.jpg`);
    const res = await fetchBackground(s.imageQuery, out, { prefer: ctx.imageSource });
    if (res.path) s._image = res.path;
    used.push({ slide: i + 1, query: s.imageQuery, source: res.source || "gradient-fallback" });
    process.stdout.write(`  bg ${i + 1}/${slides.length} (${res.source || "gradient"})\n`);
  }

  // 2) render slides
  const pngs = [];
  for (let i = 0; i < slides.length; i++) {
    const hp = path.join(tmp, `slide-${i + 1}.html`);
    const png = path.join(outDir, `slide-${String(i + 1).padStart(2, "0")}.png`);
    await writeFile(hp, slideHtml(slides[i], ctx, i, slides.length));
    await shoot(chrome, hp, png);
    pngs.push(png);
    process.stdout.write(`  rendered ${path.basename(png)}\n`);
  }

  // 3) deck.html preview
  await writeFile(path.join(outDir, "deck.html"),
    `<!doctype html><html><head><meta charset="utf-8"><title>${esc(ctx.topic || "deck")}</title>
<style>body{margin:0;background:#111;display:flex;flex-wrap:wrap;gap:24px;padding:24px;justify-content:center}
img{width:360px;height:450px;object-fit:cover;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.5)}</style></head>
<body>${pngs.map((p) => `<img src="./${path.basename(p)}">`).join("")}</body></html>`);

  // 4) montage png
  const cols = Math.min(4, pngs.length);
  const rows = Math.ceil(pngs.length / cols);
  const mhtml = path.join(tmp, "montage.html");
  await writeFile(mhtml,
    `<!doctype html><html><head><meta charset="utf-8"><style>*{margin:0;box-sizing:border-box}
body{background:#0a0a0b;padding:24px}.g{display:grid;grid-template-columns:repeat(${cols},1fr);gap:18px;width:${cols * 300 + (cols - 1) * 18 + 48}px}
img{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:8px}</style></head>
<body><div class="g">${pngs.map((p) => `<img src="file://${p}">`).join("")}</div></body></html>`);
  await shoot(chrome, mhtml, path.join(outDir, "_montage.png"),
    cols * 300 + (cols - 1) * 18 + 48, rows * 375 + (rows - 1) * 18 + 48);

  // 5) caption.md
  await writeFile(path.join(outDir, "caption.md"), [
    `# ${ctx.topic || "Card news"}`, "", "## Instagram caption", "", ctx.caption || "", "",
    ctx.hashtags || "", "", "## Sources", ...(ctx.sources || []).map((s) => `- ${s}`),
    "", "## Images used", ...used.map((u) => `- slide ${u.slide}: \`${u.query || "(solid)"}\` — ${u.source}`),
  ].join("\n"));

  await rm(tmp, { recursive: true, force: true });
  console.log(`\n✓ ${pngs.length} slides → ${outDir}`);
  console.log(`  slide-01..${String(pngs.length).padStart(2, "0")}.png · deck.html · _montage.png · caption.md`);
}

main().catch((e) => { console.error(e); process.exit(1); });
