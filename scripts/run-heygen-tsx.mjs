import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const caPath = path.join(repoRoot, "certs", "kaspersky-root.pem");
const tsxCli = path.join(repoRoot, "node_modules", "tsx", "dist", "cli.mjs");

const result = spawnSync(process.execPath, ["--use-system-ca", tsxCli, ...process.argv.slice(2)], {
  cwd: repoRoot,
  env: {
    ...process.env,
    NODE_EXTRA_CA_CERTS: process.env.NODE_EXTRA_CA_CERTS || caPath,
  },
  stdio: "inherit",
});

if (result.error) throw result.error;
process.exit(result.status ?? 1);
