// Export must refuse a page where Newsreader never loaded (plan attention point 1).
import { spawnSync } from "node:child_process";

const run = spawnSync(process.execPath, ["scripts/export.mjs", "tests/fixtures/no-font.html"], { encoding: "utf8", timeout: 90000 });
const output = `${run.stdout}${run.stderr}`;
const ok = run.status !== 0 && output.includes("Newsreader did not load");
console.log(ok ? "font-guard: ok" : `font-guard: FAIL (exit ${run.status})\n${output.slice(0, 400)}`);
process.exit(ok ? 0 : 1);
