// Renders design/index.html (or the page given as argv[2]) with the system Edge and saves each block to assets/.
// Aborts if the Newsreader font did not load or any image is broken.
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

// Blocks with photographs export as JPEG (PNG of a print weighs >1 MB); text blocks stay PNG.
const BLOCKS = [
  { id: "header", file: "assets/header.jpg" },
  { id: "work", file: "assets/work.jpg" },
  { id: "tools", file: "assets/tools.png" },
  { id: "end", file: "assets/end.png" },
];

const source = process.argv[2] ?? "design/index.html";

const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 1200 }, deviceScaleFactor: 2 });
  await page.goto(pathToFileURL(resolve(source)).href, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  // fonts.check() returns true when no Newsreader face exists at all, so require real loaded faces:
  // the upright and the italic both appear in the design.
  const styles = await page.evaluate(() =>
    [...document.fonts].filter((f) => f.family.replace(/"/g, "") === "Newsreader" && f.status === "loaded").map((f) => f.style));
  if (!styles.includes("normal") || !styles.includes("italic")) {
    throw new Error("Newsreader did not load (upright and italic required); refusing to export with a fallback font");
  }

  const broken = await page.evaluate(() =>
    [...document.images].filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.getAttribute("src")));
  if (broken.length) throw new Error(`broken images: ${broken.join(", ")}`);

  mkdirSync("assets", { recursive: true });
  for (const { id, file } of BLOCKS) {
    const jpeg = file.endsWith(".jpg");
    await page.locator(`#${id}`).screenshot({ path: file, ...(jpeg && { type: "jpeg", quality: 88 }) });
    console.log(`exported ${file}`);
  }
} finally {
  await browser.close();
}
