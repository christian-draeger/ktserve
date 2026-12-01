import { createHash, randomUUID } from "node:crypto";
import { copyFile, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const assets = [
  {
    name: "debian.erofs",
    url: "https://github.com/pithings/unkernel/releases/download/v0.3.0-261130-3ef745b/debian.erofs",
    sha256: "3287d779063081d036e1e616ef0b41c601736ad46ad778ad048644a26eaa7450",
  },
  {
    name: "ktserve-linux-aarch64",
    url: "https://github.com/christian-draeger/ktserve/releases/download/cli-preview-0.1.7/ktserve-cli-preview-0.1.7-linux-aarch64",
    sha256: "801f5709199ff7676ee541a2d102e2f918bc0630bf387f15eb488ca809bd0879",
  },
];

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

export async function prepareAsset(dir, { name, url, sha256: checksum }) {
  const destination = join(dir, name);
  try {
    if (sha256(await readFile(destination)) === checksum) return;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  const response = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  if (!response.ok) throw new Error(`Downloading ${name} returned HTTP ${response.status}.`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (sha256(bytes) !== checksum) throw new Error(`SHA-256 mismatch for ${name}.`);

  const temporary = `${destination}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, bytes, { flag: "wx" });
    await rename(temporary, destination);
  } finally {
    await rm(temporary, { force: true });
  }
}

export async function prepareBrowserTerminal(publicDir) {
  const dir = join(publicDir, "browser-terminal");
  const sdk = dirname(require.resolve("unkernel/package.json"));
  await mkdir(dir, { recursive: true });
  await Promise.all([
    copyFile(require.resolve("unkernel/unkernel.wasm"), join(dir, "unkernel.wasm")),
    ...["LICENSE", "LICENSE-MIT", "THIRD-PARTY.md"].map(name => copyFile(join(sdk, name), join(dir, name))),
    ...assets.map(asset => prepareAsset(dir, asset)),
  ]);
}
