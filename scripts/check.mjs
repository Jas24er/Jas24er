// Validates the exported README images and the README itself.
// Exit code 0 when everything is fine, 1 otherwise (one line per failure).
import { existsSync, readFileSync, statSync } from "node:fs";

// Blocks with photographs are JPEG (PNG of a print weighs >1 MB); text blocks stay PNG.
const ASSETS = ["assets/header.jpg", "assets/work.jpg", "assets/tools.png", "assets/end.png"];
const WIDTH = 1800;
const MAX_BYTES = 600 * 1024;
const failures = [];

function imageWidth(path) {
  const buf = readFileSync(path);
  if (buf.subarray(1, 4).toString("ascii") === "PNG") return buf.readUInt32BE(16);
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    // Walk JPEG segments until a start-of-frame marker (C0..CF except C4, C8, CC).
    let i = 2;
    while (i < buf.length) {
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return buf.readUInt16BE(i + 7);
      i += 2 + len;
    }
  }
  return null;
}

for (const path of ASSETS) {
  if (!existsSync(path)) { failures.push(`missing ${path}`); continue; }
  const width = imageWidth(path);
  if (width !== WIDTH) failures.push(`${path}: width ${width}, expected ${WIDTH}`);
  const size = statSync(path).size;
  if (size >= MAX_BYTES) failures.push(`${path}: ${Math.round(size / 1024)} KB, limit 600 KB`);
}

if (existsSync("README.md")) {
  const readme = readFileSync("README.md", "utf8");
  for (const ref of readme.matchAll(/assets\/[\w.-]+\.(?:png|jpg|svg)/g)) {
    if (!existsSync(ref[0])) failures.push(`README references missing ${ref[0]}`);
  }
  for (const path of ASSETS) {
    if (!readme.includes(path)) failures.push(`README does not show ${path}`);
  }
  for (const needed of ["https://github.com/Jas24er/Lp2-final-project", "mailto:edgarjaser1790@gmail.com"]) {
    if (!readme.includes(needed)) failures.push(`README is missing ${needed}`);
  }
  // work.jpg holds both plates; linking the image would send Kiozci clicks to stoNcksWeb.
  if (/<a\b[^>]*>\s*<img[^>]*assets\/work\.jpg/.test(readme)) failures.push("README links the whole work.jpg (Kiozci would open stoNcksWeb)");
  for (const banned of ["MetaSkill", "Nova"]) {
    if (readme.includes(banned)) failures.push(`README mentions ${banned}`);
  }
}

for (const f of failures) console.log(f);
console.log(failures.length ? `check: ${failures.length} failure(s)` : "check: ok");
process.exit(failures.length ? 1 : 0);
