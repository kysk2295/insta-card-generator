// images.mjs — background image sourcing for card slides.
// Priority: Replicate (AI, if REPLICATE_API_TOKEN) > Pexels (if PEXELS_API_KEY)
//           > Openverse (keyless) > procedural gradient fallback (never fails).
import { writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const UA = "insta-card-generator/1.0";

async function download(url, outPath) {
  const r = await fetch(url, { headers: { "User-Agent": UA } });
  if (!r.ok) throw new Error(`download ${r.status} ${url}`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 1024) throw new Error("image too small / empty");
  await writeFile(outPath, buf);
  return outPath;
}

// --- Openverse: free, keyless, CC-licensed photos ---
async function openverse(query) {
  const u = new URL("https://api.openverse.org/v1/images/");
  u.searchParams.set("q", query);
  u.searchParams.set("page_size", "8");
  u.searchParams.set("mature", "false");
  const r = await fetch(u, { headers: { "User-Agent": UA } });
  if (!r.ok) return null;
  const j = await r.json();
  const hit = (j.results || []).find((x) => x.url && /\.(jpe?g|png|webp)/i.test(x.url));
  return hit?.url || null;
}

// --- Pexels: needs PEXELS_API_KEY, portrait-oriented stock ---
async function pexels(query) {
  const key = process.env.PEXELS_API_KEY;
  if (!key) return null;
  const u = new URL("https://api.pexels.com/v1/search");
  u.searchParams.set("query", query);
  u.searchParams.set("orientation", "portrait");
  u.searchParams.set("per_page", "5");
  const r = await fetch(u, { headers: { Authorization: key } });
  if (!r.ok) return null;
  const j = await r.json();
  return j.photos?.[0]?.src?.large2x || j.photos?.[0]?.src?.large || null;
}

// --- Replicate: AI image gen (FLUX schnell). Needs REPLICATE_API_TOKEN ---
async function replicate(prompt) {
  const token = process.env.REPLICATE_API_TOKEN;
  if (!token) return null;
  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    Prefer: "wait",
  };
  const body = {
    input: {
      prompt: `${prompt}, editorial photography, cinematic, high detail, vertical 4:5`,
      aspect_ratio: "4:5",
      output_format: "jpg",
      num_outputs: 1,
    },
  };
  const r = await fetch(
    "https://api.replicate.com/v1/models/black-forest-labs/flux-schnell/predictions",
    { method: "POST", headers, body: JSON.stringify(body) }
  );
  if (!r.ok) return null;
  let pred = await r.json();
  // poll if not finished
  for (let i = 0; i < 30 && pred.status && !["succeeded", "failed", "canceled"].includes(pred.status); i++) {
    await new Promise((res) => setTimeout(res, 1500));
    const p = await fetch(pred.urls.get, { headers });
    pred = await p.json();
  }
  if (pred.status !== "succeeded") return null;
  return Array.isArray(pred.output) ? pred.output[0] : pred.output;
}

// Resolve a background for one slide. Returns { path } or { gradient } never throws.
export async function fetchBackground(query, outPath, { prefer } = {}) {
  if (!query) return { gradient: true };
  const order = prefer === "ai"
    ? [replicate, pexels, openverse]
    : prefer === "stock"
    ? [pexels, openverse, replicate]
    : [openverse, pexels, replicate]; // keyless-first default
  for (const provider of order) {
    try {
      const url = await provider(query);
      if (url) {
        await download(url, outPath);
        return { path: outPath, source: provider.name };
      }
    } catch {
      /* try next provider */
    }
  }
  return { gradient: true };
}

// Deterministic accent gradient seed from a string (for procedural fallback)
export function seedHue(s) {
  const h = createHash("md5").update(s || "x").digest();
  return h[0] % 360;
}
