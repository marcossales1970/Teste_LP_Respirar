import { cp, mkdir, rm, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const standalone = path.join(root, ".next", "standalone");
const runtime = path.join(root, "desktop-runtime");

if (!existsSync(path.join(standalone, "server.js"))) {
  throw new Error("Build standalone ausente. Execute `npm run build` antes de preparar o desktop.");
}

await rm(runtime, { recursive: true, force: true });
await mkdir(runtime, { recursive: true });

for (const entry of ["server.js", "package.json", "node_modules", ".next"]) {
  const source = path.join(standalone, entry);
  if (!existsSync(source)) throw new Error(`Entrada standalone ausente: ${entry}`);
  await cp(source, path.join(runtime, entry), { recursive: true });
}

const staticSource = path.join(root, ".next", "static");
const staticTarget = path.join(runtime, ".next", "static");
await mkdir(path.dirname(staticTarget), { recursive: true });
await cp(staticSource, staticTarget, { recursive: true });

for (const directory of ["public", path.join("Avatar_videos", "piloto-metodo3r")]) {
  const source = path.join(root, directory);
  if (existsSync(source)) await cp(source, path.join(runtime, directory), { recursive: true });
}

const nodeName = process.platform === "win32" ? "node.exe" : "node";
await copyFile(process.execPath, path.join(runtime, nodeName));

console.log(`Runtime desktop preparado em ${runtime}`);
