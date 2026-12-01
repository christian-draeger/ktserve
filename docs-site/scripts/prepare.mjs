import { execFileSync } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { prepareBrowserTerminal } from "./prepare-browser-terminal.mjs";
import { prepareKotlinTerminal } from "./prepare-kotlin-terminal.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const publicDir = fileURLToPath(new URL("../public/", import.meta.url));
const staging = await mkdtemp(join(tmpdir(), "ktserve-benchmarks-"));
try {
  const args = ["scripts/build-dashboard.py", staging];
  if (process.env.DOCS_BENCHMARK_CHECKOUT) {
    args.push("--ci-checkout", process.env.DOCS_BENCHMARK_CHECKOUT);
  }
  execFileSync("python3", args, { cwd: root, stdio: "inherit" });

  const lab = await readFile(join(staging, "benchmarks.html"), "utf8");
  await writeFile(join(publicDir, "benchmarks.html"), lab
    .replaceAll('href="./index.html"', 'href="/"')
    .replaceAll('href="./docs.html"', 'href="/docs/"')
    .replaceAll('href="./extensions.html"', 'href="/docs/extensions/"')
    .replaceAll('href="./architecture.html"', 'href="/docs/architecture/"'));
  for (const name of ["assets", "app.js", "data.js", "styles.css", "cli-preview.js"]) {
    await cp(join(staging, name), join(publicDir, name), { recursive: true });
  }

  for (const [legacy, target] of Object.entries({
    docs: "/docs/",
    extensions: "/docs/extensions/",
    architecture: "/docs/architecture/",
  })) {
    await writeFile(join(publicDir, legacy + ".html"), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>ktServe Documentation</title>
<link rel="canonical" href="${target}"><script src="/legacy-redirect.js" defer></script></head>
<body><a href="${target}">Open ktServe documentation</a></body></html>\n`);
  }
} finally {
  await rm(staging, { recursive: true, force: true });
}

await Promise.all([prepareBrowserTerminal(publicDir), prepareKotlinTerminal(publicDir)]);
await cp(new URL("./browser-ktserve.sh", import.meta.url), join(publicDir, "browser-terminal", "ktserve-jvm.sh"));
