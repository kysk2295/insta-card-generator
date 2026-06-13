#!/usr/bin/env node
// build-pptx.mjs — build an EDITABLE .pptx from a content JSON, for Canva import.
//
//   node build-pptx.mjs <content.json> <output-dir>
//
// Golden path (from the tutorial): bake the scrim into each background image,
// then lay editable text boxes on top. Import the .pptx into Canva to edit.
// Output: <output-dir>/deck.pptx  (+ assets/baked-NN.png)
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromePath, shoot, slideHtml } from "./template.mjs";
import { fetchBackground } from "./images.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const skillDir = path.resolve(__dirname, "..");

function loadPptxgen() {
  const require = createRequire(import.meta.url);
  try { return require("pptxgenjs"); } catch {}
  console.log("  installing pptxgenjs (one-time)…");
  execFileSync("npm", ["install", "pptxgenjs@3", "--prefix", skillDir], { stdio: "inherit" });
  // node_modules now lives under skillDir; resolve from this script's location
  return require("pptxgenjs");
}

const PX = (px) => px / 96; // px → inches at 96dpi

async function main() {
  const [, , contentFile, outDirArg] = process.argv;
  if (!contentFile) { console.error("usage: node build-pptx.mjs <content.json> <output-dir>"); process.exit(1); }
  const chrome = chromePath();
  const ctx = JSON.parse(await readFile(contentFile, "utf8"));
  const outDir = path.resolve(outDirArg || path.join(path.dirname(contentFile), "output"));
  const assets = path.join(outDir, "assets");
  const tmp = path.join(outDir, ".tmp-pptx");
  await mkdir(assets, { recursive: true });
  await mkdir(tmp, { recursive: true });

  const slides = ctx.slides || [];
  const accent = ctx.accent || "#C6F24E";
  const accentHex = accent.replace("#", "");

  // resolve / source backgrounds (reuse assets/bg-NN.jpg if render.mjs already ran)
  for (let i = 0; i < slides.length; i++) {
    const s = slides[i];
    const cached = path.join(assets, `bg-${String(i + 1).padStart(2, "0")}.jpg`);
    if (s.image && existsSync(s.image)) s._image = path.resolve(s.image);
    else if (existsSync(cached)) s._image = cached;
    else if (!(s.role === "closing" && !s.imageQuery)) {
      const r = await fetchBackground(s.imageQuery, cached, { prefer: ctx.imageSource });
      if (r.path) s._image = r.path;
    }
  }

  // bake textless backgrounds (bg + scrim + grain + frame, no copy)
  const baked = [];
  for (let i = 0; i < slides.length; i++) {
    const hp = path.join(tmp, `bake-${i + 1}.html`);
    const png = path.join(assets, `baked-${String(i + 1).padStart(2, "0")}.png`);
    await writeFile(hp, slideHtml(slides[i], ctx, i, slides.length, { textless: true }));
    await shoot(chrome, hp, png);
    baked.push(png);
  }

  const PptxGenJS = loadPptxgen();
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: "IG45", width: PX(1080), height: PX(1350) });
  pptx.layout = "IG45";
  const FONT = "Pretendard";

  slides.forEach((s, i) => {
    const slide = pptx.addSlide();
    slide.background = { color: "0A0A0B" };
    slide.addImage({ path: baked[i], x: 0, y: 0, w: PX(1080), h: PX(1350) });
    const role = s.role || "content";
    const byline = s.byline ?? ctx.handle ?? ctx.byline ?? "";
    const L = PX(84), boxW = PX(912);

    if (role === "cover") {
      slide.addText(s.kicker || ctx.topic || "", { x: L, y: PX(84), w: boxW, h: PX(50), fontFace: FONT, fontSize: 16, bold: true, color: accentHex, charSpacing: 3 });
      slide.addText(s.title || "", { x: L, y: PX(900), w: boxW, h: PX(280), fontFace: FONT, fontSize: 52, bold: true, color: "FFFFFF", lineSpacingMultiple: 1.05 });
      if (byline) slide.addText(byline, { x: L, y: PX(1200), w: boxW, h: PX(40), fontFace: FONT, fontSize: 13, bold: true, color: "FFFFFF", transparency: 40, charSpacing: 6 });
    } else if (role === "closing") {
      slide.addText(s.title || "", { x: L, y: PX(520), w: boxW, h: PX(320), fontFace: FONT, fontSize: 46, bold: true, color: "FFFFFF", lineSpacingMultiple: 1.05 });
      if (byline) slide.addText(byline, { x: L, y: PX(860), w: boxW, h: PX(40), fontFace: FONT, fontSize: 13, bold: true, color: accentHex, charSpacing: 6 });
    } else {
      slide.addText(s.kicker || "", { x: L, y: PX(84), w: boxW, h: PX(50), fontFace: FONT, fontSize: 16, bold: true, color: accentHex, charSpacing: 3 });
      let y = 820;
      if (s.stat) { slide.addText(s.stat, { x: L, y: PX(y), w: boxW, h: PX(170), fontFace: FONT, fontSize: 80, bold: true, color: accentHex }); y += 180; if (s.statLabel) { slide.addText(s.statLabel, { x: L, y: PX(y), w: boxW, h: PX(90), fontFace: FONT, fontSize: 18, color: "FFFFFF", transparency: 15 }); y += 95; } }
      slide.addText(s.title || "", { x: L, y: PX(y), w: boxW, h: PX(220), fontFace: FONT, fontSize: s.stat ? 32 : 42, bold: true, color: "FFFFFF", lineSpacingMultiple: 1.08 });
      if (s.sub) slide.addText(s.sub, { x: L, y: PX(y + 200), w: boxW, h: PX(90), fontFace: FONT, fontSize: 20, color: "FFFFFF", transparency: 16 });
    }
  });

  const outPptx = path.join(outDir, "deck.pptx");
  await pptx.writeFile({ fileName: outPptx });
  console.log(`\n✓ editable deck → ${outPptx}`);
  console.log("  Import into Canva: Create design → Import file → deck.pptx");
  console.log("  (or host via catbox — see reference/canva-editable-export.md)");
}

main().catch((e) => { console.error(e); process.exit(1); });
