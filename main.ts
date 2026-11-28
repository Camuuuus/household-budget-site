// 家庭账本 · main.ts — the entry's hand-in program.
//
// Runs on Node 22, standard library only, no network. It takes this
// repository's app/ (the static household budget site) and screenshots/
// (its renders) and hands them to the grader: it copies both into the
// output directory and writes /output/dossier.json — the screenshots, the
// first load's files and bytes, and the site's source — with buildDossier
// from the vendored make.fun library (vendor/makefun-frontend.ts, shipped
// unchanged from the competition kit; the scorer rebuilds the dossier
// with its own copy and compares the two byte for byte).
//
// Local check, outside the grader (MAKEFUN_OUTPUT_DIR stands in for /output):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// A refusal (a file over a cap, a screenshot too big, a bad reference)
// prints every problem it found and exits 1, so it is fixed here, not
// after submitting.

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-frontend.ts";
import type { DossierCaps } from "./vendor/makefun-frontend.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The gate's caps, from the competition kit: the dossier text cap shapes
// the bytes; the rest refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function walk(dir: string, base: string, found: string[]): void {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const rel = base ? base + "/" + name : name;
    found.push(rel);
    if (statSync(path).isDirectory()) walk(path, rel, found);
  }
}

function shotKind(buf: Buffer): string {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "PNG";
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xd8) return "JPEG";
  return "unknown";
}

// Every problem buildDossier would refuse, one line each: buildDossier
// itself stops at the first, so this scan lists them all at once.
function listRefusals(dir: string): string[] {
  const problems: string[] = [];
  const appDir = join(dir, "app");
  const appEntries: string[] = [];
  if (existsSync(appDir)) walk(appDir, "", appEntries);
  let appBytes = 0;
  for (const rel of appEntries) {
    const st = statSync(join(appDir, rel));
    if (st.isFile()) appBytes += st.size;
  }
  if (appEntries.length > caps.app_max_files) {
    problems.push(`dossier cap: app/ has ${appEntries.length} files and directories, over ${caps.app_max_files}`);
  }
  if (appBytes > caps.app_max_bytes) {
    problems.push(`dossier cap: app/ is ${appBytes} bytes, over ${caps.app_max_bytes}`);
  }
  const indexPath = join(appDir, "index.html");
  if (existsSync(indexPath)) {
    const n = statSync(indexPath).size;
    if (n > 1048576) problems.push(`dossier cap: app/index.html is ${n} bytes, over 1048576`);
  } else {
    problems.push("dossier: app/index.html is missing");
  }
  const shotsDir = join(dir, "screenshots");
  if (!existsSync(shotsDir)) {
    problems.push("dossier: screenshots/ is missing");
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith(".")).sort();
    if (shots.length < 3 || shots.length > caps.screenshots.max) {
      problems.push(`dossier cap: screenshots/ has ${shots.length} images, need 3 to ${caps.screenshots.max}`);
    }
    for (const name of shots) {
      const p = join(shotsDir, name);
      if (!statSync(p).isFile()) continue;
      const buf = readFileSync(p);
      if (buf.length > caps.screenshots.max_bytes) {
        problems.push(`dossier cap: screenshots/${name} is ${buf.length} bytes, over ${caps.screenshots.max_bytes}`);
      }
      if (shotKind(buf) === "unknown") {
        problems.push(`dossier: screenshots/${name} is not a PNG or JPEG`);
      }
      if (!/^[A-Za-z0-9._-]{1,128}$/.test(name) || name.startsWith("-")) {
        problems.push(`dossier: screenshots/${name} has a bad file name`);
      }
    }
  }
  return problems;
}

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, "app"), join(outDir, "app"), { recursive: true });
mkdirSync(join(outDir, "screenshots"), { recursive: true });
if (existsSync(join(repoRoot, "screenshots"))) {
  cpSync(join(repoRoot, "screenshots"), join(outDir, "screenshots"), { recursive: true });
}

try {
  writeFileSync(join(outDir, "dossier.json"), buildDossier(outDir, caps));
  const appEntries: string[] = [];
  walk(join(outDir, "app"), "", appEntries);
  const shotCount = existsSync(join(outDir, "screenshots"))
    ? readdirSync(join(outDir, "screenshots")).filter((n) => !n.startsWith(".")).length
    : 0;
  console.log(`dossier written to ${join(outDir, "dossier.json")} (${appEntries.length} app entries, ${shotCount} screenshots)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error("dossier refused: " + err.message);
  for (const line of listRefusals(outDir)) console.error("  " + line);
  process.exitCode = 1;
}
