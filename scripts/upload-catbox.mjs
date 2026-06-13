#!/usr/bin/env node
// upload-catbox.mjs — host a file on catbox.moe and print a public URL.
//   node upload-catbox.mjs <file>
// Used in the Canva golden path: upload deck.pptx, then "import from URL" in Canva.
import { readFile } from "node:fs/promises";
import path from "node:path";

const file = process.argv[2];
if (!file) { console.error("usage: node upload-catbox.mjs <file>"); process.exit(1); }

const buf = await readFile(file);
const fd = new FormData();
fd.set("reqtype", "fileupload");
fd.set("fileToUpload", new Blob([buf]), path.basename(file));

const r = await fetch("https://catbox.moe/user/api.php", { method: "POST", body: fd });
const url = (await r.text()).trim();
if (!r.ok || !/^https?:\/\//.test(url)) { console.error("upload failed:", url); process.exit(1); }
console.log(url);
