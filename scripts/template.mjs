// template.mjs — shared editorial card template + Chrome headless helpers.
import { existsSync } from "node:fs";
import { execFile, execFileSync } from "node:child_process";
import { promisify } from "node:util";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

export const run = promisify(execFile);
export const W = 1080, H = 1350; // Instagram portrait 4:5

// Fonts: prefer the copy bundled with the skill (portable), then the OS font dir.
const BUNDLED_FONTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "assets", "fonts");
function fontDir(file) {
  for (const d of [BUNDLED_FONTS, path.join(homedir(), "Library/Fonts"), "/usr/share/fonts", path.join(homedir(), ".fonts")]) {
    if (existsSync(path.join(d, file))) return path.join(d, file);
  }
  return null;
}

export function chromePath() {
  // 1) explicit override (works on Hermes / CI / Linux)
  const env = process.env.CHROME_PATH || process.env.PUPPETEER_EXECUTABLE_PATH || process.env.CHROMIUM_PATH;
  if (env && existsSync(env)) return env;
  // 2) common install locations
  const cands = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium", "/usr/bin/chromium-browser",
    "/snap/bin/chromium",
  ].find((c) => existsSync(c));
  if (cands) return cands;
  // 3) anything on PATH
  for (const bin of ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome"]) {
    try { const p = execFileSync("/bin/sh", ["-c", `command -v ${bin}`], { encoding: "utf8" }).trim(); if (p) return p; } catch {}
  }
  return undefined;
}

export const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const nl2br = (s = "") => esc(s).replace(/\n/g, "<br>");
export function seedHue(s) {
  return createHash("md5").update(s || "x").digest()[0] % 360;
}

function fontFaces() {
  const face = (w, file) => {
    const p = fontDir(file);
    return p ? `@font-face{font-family:Pretendard;font-weight:${w};src:url("file://${p}")}` : "";
  };
  return [
    [400, "Pretendard-Regular.otf"], [500, "Pretendard-Medium.otf"],
    [600, "Pretendard-SemiBold.otf"], [700, "Pretendard-Bold.otf"],
    [800, "Pretendard-ExtraBold.otf"], [900, "Pretendard-Black.otf"],
  ].map(([w, f]) => face(w, f)).join("\n");
}

function baseCss(accent) {
  return `
${fontFaces()}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px}
body{font-family:Pretendard,-apple-system,sans-serif;background:#0a0a0b;overflow:hidden}
.card{position:relative;width:${W}px;height:${H}px;overflow:hidden;background:#0a0a0b;color:#fff}
.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:saturate(1.05) brightness(.92)}
.scrim{position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,10,11,.55) 0%,rgba(10,10,11,0) 28%,rgba(10,10,11,0) 42%,rgba(10,10,11,.72) 74%,rgba(10,10,11,.96) 100%)}
.grain{position:absolute;inset:0;opacity:.05;mix-blend-mode:overlay;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence baseFrequency='.9' numOctaves='2'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>")}
.frame{position:absolute;inset:48px;border:2px solid rgba(255,255,255,.16);pointer-events:none}
.pad{position:absolute;inset:0;padding:96px 84px;display:flex;flex-direction:column;height:100%}
.top{display:flex;align-items:center;gap:14px}
.kicker{font-weight:800;font-size:30px;letter-spacing:.12em;text-transform:uppercase;color:${accent}}
.bar{height:3px;width:64px;background:${accent}}
.spacer{flex:1}
.title{font-weight:800;font-size:78px;line-height:1.08;letter-spacing:-.02em;text-shadow:0 2px 30px rgba(0,0,0,.5)}
.sub{margin-top:26px;font-weight:500;font-size:38px;line-height:1.4;color:rgba(255,255,255,.84);max-width:760px}
.stat{font-weight:900;font-size:150px;line-height:.92;letter-spacing:-.04em;color:${accent}}
.statlabel{margin-top:10px;font-weight:600;font-size:34px;color:rgba(255,255,255,.82);max-width:680px}
.byline{margin-top:40px;font-weight:600;font-size:26px;letter-spacing:.34em;text-transform:uppercase;color:rgba(255,255,255,.62)}
.page{position:absolute;top:96px;right:84px;font-weight:700;font-size:28px;letter-spacing:.1em;color:rgba(255,255,255,.55)}
.cover .title{font-size:104px}
.cover .pad{justify-content:flex-end}
.closing{background:#0a0a0b}
.closing .pad{justify-content:center;align-items:flex-start}
.closing .title{font-size:88px}
.closing .quote{font-weight:900;font-size:120px;line-height:.6;color:${accent};margin-bottom:24px}`;
}

function bgLayer(slide, ctx) {
  if (slide.role === "closing" && !slide._image) return "";
  const img = slide._image
    ? `<img class="bg" src="file://${slide._image}">`
    : `<div class="bg" style="background:radial-gradient(120% 90% at 70% 0%, hsl(${seedHue(
        slide.title || ctx.topic
      )} 70% 22%) 0%, #0a0a0b 70%)"></div>`;
  return `${img}<div class="scrim"></div>`;
}

// textless=true → background + scrim + grain + frame only (for editable PPTX export)
export function slideHtml(slide, ctx, idx, total, { textless = false } = {}) {
  const accent = ctx.accent || "#C6F24E";
  const role = slide.role || "content";
  const page = `${String(idx + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
  const byline = slide.byline ?? ctx.handle ?? ctx.byline ?? "";

  let body = "";
  if (!textless) {
    if (role === "cover") {
      body = `<div class="top"><span class="kicker">${esc(slide.kicker || ctx.topic || "")}</span></div>
        <div class="spacer"></div><div class="title">${nl2br(slide.title)}</div>
        ${slide.sub ? `<div class="sub">${nl2br(slide.sub)}</div>` : ""}
        ${byline ? `<div class="byline">${esc(byline)}</div>` : ""}`;
    } else if (role === "closing") {
      body = `<div class="quote">&ldquo;</div><div class="title">${nl2br(slide.title)}</div>
        ${slide.sub ? `<div class="sub">${nl2br(slide.sub)}</div>` : ""}
        ${byline ? `<div class="byline">${esc(byline)}</div>` : ""}`;
    } else {
      body = `<div class="top"><span class="bar"></span><span class="kicker">${esc(slide.kicker || "")}</span></div>
        <div class="spacer"></div>
        ${slide.stat ? `<div class="stat">${esc(slide.stat)}</div>${slide.statLabel ? `<div class="statlabel">${nl2br(slide.statLabel)}</div>` : ""}` : ""}
        <div class="title"${slide.stat ? ' style="font-size:60px;margin-top:24px"' : ""}>${nl2br(slide.title)}</div>
        ${slide.sub ? `<div class="sub">${nl2br(slide.sub)}</div>` : ""}`;
    }
  }
  const pageEl = !textless && role !== "cover" && role !== "closing" ? `<div class="page">${esc(page)}</div>` : "";
  return `<!doctype html><html><head><meta charset="utf-8"><style>${baseCss(accent)}</style></head>
<body><div class="card ${role}">${bgLayer(slide, ctx)}<div class="grain"></div><div class="frame"></div>${pageEl}<div class="pad">${body}</div></div></body></html>`;
}

export async function shoot(chrome, htmlPath, outPng, w = W, h = H) {
  await run(chrome, [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-sandbox",
    "--force-device-scale-factor=1", `--window-size=${w},${h}`,
    "--default-background-color=00000000", `--screenshot=${outPng}`, `file://${htmlPath}`,
  ]);
}
