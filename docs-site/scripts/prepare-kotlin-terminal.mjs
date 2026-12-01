import { execFileSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, rename, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { prepareAsset } from "./prepare-browser-terminal.mjs";

const java = {
  name: "OpenJDK21U-jre_aarch64_linux_hotspot_21.0.13.1_2.tar.gz",
  url: "https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.13.1%2B2/OpenJDK21U-jre_aarch64_linux_hotspot_21.0.13.1_2.tar.gz",
  sha256: "52bc58323d9266538a6361a3cf8365fc1186dd9510d7f33f623681c4aabb7e72",
};
const kotlin = "org.jetbrains.kotlin";
const kotlinVersion = "2.4.21";
const kotlinx = "org.jetbrains.kotlinx";

function jar(group, artifact, version, sha256) {
  const name = `${artifact}-${version}.jar`;
  return { name, url: `https://repo.maven.apache.org/maven2/${group.replaceAll(".", "/")}/${artifact}/${version}/${name}`, sha256 };
}

const stdlib = jar(kotlin, "kotlin-stdlib", kotlinVersion, "bd8250210584cb659847dce9cda660f8e9906e5def7fbebcea93dc6dcb6a88a3");
const annotations = jar("org.jetbrains", "annotations", "23.0.0", "7b0f19724082cbfcbc66e5abea2b9bc92cf08a1ea11e191933ed43801eb3cd05");
const compiler = [
  jar(kotlin, "kotlin-compiler-embeddable", kotlinVersion, "ef19419c765e7ac8404465fa026ca8fc4dbb8a822de0fc79aa53c8dce29f1d02"),
  jar(kotlin, "kotlin-build-tools-api", kotlinVersion, "c5cd6a49bd072b529ae10809111c16a7aa0f92147e95d288354017fd65799461"),
  jar(kotlin, "kotlin-daemon-embeddable", kotlinVersion, "7b3ef24674e5bcffcadfc4e43202ea314194939ecbcdd90a4770b2f1b04e0d07"),
  jar(kotlin, "kotlin-reflect", "1.6.10", "3277ac102ae17aad10a55abec75ff5696c8d109790396434b496e75087854203"),
  jar(kotlin, "kotlin-script-runtime", kotlinVersion, "a658cf5902a1525a06c264a5e42b437e97a6679ddeef8ca641246f270cf6a013"),
  jar(kotlinx, "kotlinx-coroutines-core-jvm", "1.8.0", "9860906a1937490bf5f3b06d2f0e10ef451e65b95b269f22daf68a3d1f5065c5"),
  stdlib,
  annotations,
];
const runtime = [
  jar("codes.draeger", "ktserve-jvm", "0.4.0", "62472b5f8dac6ceaa6221c7b081957f2b02a7bab0a49b194e31209fe018d7b40"),
  jar(kotlinx, "kotlinx-coroutines-core-jvm", "1.11.0", "d1d75aa01dffbb4d1c520e67e4c4e7f5f6174718e7cb4632412503f2f0e604fa"),
  jar(kotlinx, "kotlinx-serialization-core-jvm", "1.11.0", "f4a801c647d4351327cd9e1ac4113e2be9ea37a64ab0abae269c25a52e28f35d"),
  jar(kotlinx, "kotlinx-serialization-json-jvm", "1.11.0", "563a25b4eb5c9128ae9c2479f3d1a5c44dcd176112b91cf03682e906eba5c935"),
  stdlib,
  annotations,
];

export async function prepareKotlinTerminal(publicDir) {
  const directory = join(publicDir, "browser-terminal");
  const cache = join(dirname(publicDir), ".next", "cache", "browser-terminal-kotlin");
  const assets = [...new Set([java, ...compiler, ...runtime])];
  await Promise.all([
    mkdir(directory, { recursive: true }),
    mkdir(cache, { recursive: true }),
  ]);
  await Promise.all(assets.map(asset => prepareAsset(cache, asset)));

  const staging = await mkdtemp(join(cache, "runtime-"));
  try {
    const bundle = join(staging, "kotlin-runtime");
    const javaDir = join(bundle, "java");
    const compilerDir = join(bundle, "compiler");
    const runtimeDir = join(bundle, "lib");
    await Promise.all([javaDir, compilerDir, runtimeDir].map(dir => mkdir(dir, { recursive: true })));
    execFileSync("tar", ["-xzf", join(cache, java.name), "--strip-components", "1", "-C", javaDir], { stdio: "inherit" });
    await Promise.all([
      ...compiler.map(asset => copyFile(join(cache, asset.name), join(compilerDir, asset.name))),
      ...runtime.map(asset => copyFile(join(cache, asset.name), join(runtimeDir, asset.name))),
    ]);
    const archive = join(staging, "kotlin-runtime.tar.gz");
    execFileSync("tar", ["-czf", archive, "-C", staging, "kotlin-runtime"], {
      env: { ...process.env, COPYFILE_DISABLE: "1" },
      stdio: "inherit",
    });
    await rename(archive, join(directory, "kotlin-runtime.tar.gz"));
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}
