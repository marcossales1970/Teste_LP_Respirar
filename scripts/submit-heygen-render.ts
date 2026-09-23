import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createHeyGenVideo, getHeyGenConfig, runHeyGenRenderPreflight } from "../lib/heygen";
import { assertActiveAvatarId } from "../lib/production/target-catalog";
import { lintScriptHealth } from "../lib/production/health-lint";
import { assertPortugueseTextQuality } from "../lib/production/text-quality";
import { readEditorialCalendar, updateEditorialStatus } from "../lib/production/editorial-queue";
import { checkHeyGenGate } from "../lib/production/render-gate";
import { readRenderJob, readRenderPreflight, renderIdempotencyKey, writeRenderJob, writeRenderPreflight } from "../lib/production/render-job";
import type { ScriptPack } from "../lib/production/script-pack";

type Options = {
  all: boolean;
  only?: string;
};

const scriptRoot = path.resolve("Avatar_videos/piloto-metodo3r/producao/roteiros");

function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    if (!existsSync(file)) continue;
    for (const raw of readFileSync(file, "utf8").split(/\r?\n/)) {
      const line = raw.trim();
      const index = line.indexOf("=");
      if (!line || line.startsWith("#") || index < 1) continue;
      const name = line.slice(0, index).trim();
      const value = line.slice(index + 1).trim().replace(/^(['"])(.*)\1$/, "$2");
      if (!process.env[name]) process.env[name] = value;
    }
  }
}

function parseArgs(): Options {
  const options: Options = { all: false };

  for (let index = 2; index < process.argv.length; index++) {
    const arg = process.argv[index];
    if (arg === "--all") options.all = true;
    else if (arg === "--only") options.only = process.argv[++index];
    else throw new Error(`Unknown option: ${arg}`);
  }

  if (options.all && options.only) throw new Error("Use --all or --only, not both.");
  if (!options.all && !options.only) throw new Error("Use --all or --only <itemId>.");

  return options;
}

function readScript(filePath: string): ScriptPack {
  return JSON.parse(readFileSync(filePath, "utf8")) as ScriptPack;
}

function selectedScripts(options: Options): ScriptPack[] {
  if (options.only) {
    const filePath = path.join(scriptRoot, `${options.only}.json`);
    if (!existsSync(filePath)) throw new Error(`Roteiro nao encontrado: ${options.only}`);
    return [readScript(filePath)];
  }

  return readdirSync(scriptRoot)
    .filter((fileName) => fileName.endsWith(".json"))
    .map((fileName) => path.join(scriptRoot, fileName))
    .map(readScript)
    .filter((script) => script.status === "approved");
}

loadEnv();

const options = parseArgs();
const scripts = selectedScripts(options);
if (!scripts.length) throw new Error("Nenhum roteiro aprovado encontrado para render.");

const config = getHeyGenConfig();

for (const script of scripts) {
  if (script.status !== "approved") {
    console.log(`skip ${script.id}: roteiro ${script.status}`);
    continue;
  }

  const existingRender = await readRenderJob(script.id);
  if (existingRender && existingRender.status !== "failed") {
    console.log(`skip ${script.id}: render ${existingRender.status} (${existingRender.heygenVideoId})`);
    continue;
  }

  const calendar = await readEditorialCalendar();
  const item = calendar.items.find((entry) => entry.id === script.id);
  const gate = checkHeyGenGate({
    type: item?.type ?? script.type,
    productionMode: item?.production_mode,
    productionModeSource: item?.production_mode_source,
    productionModeLocked: item?.production_mode_locked,
    scriptStructureKind: script.structureKind,
  });
  if (!gate.ok) {
    console.log(`FORA DO PADRAO ${script.id}: ${gate.reason}`);
    continue;
  }

  assertPortugueseTextQuality(script.fullText, script.id);

  const healthLint = lintScriptHealth(script);
  if (!healthLint.ok) {
    const details = healthLint.findings.map((finding) => `${finding.code}: ${finding.message}`).join("; ");
    throw new Error(`Health lint bloqueado para ${script.id}: ${details}`);
  }

  const avatarId = script.avatarId ?? config.avatarId;
  assertActiveAvatarId(avatarId);
  let preflight = await readRenderPreflight(script.id);
  if (!preflight || preflight.revision !== script.revision || preflight.status !== "passed" || preflight.avatarId !== avatarId) {
    const freshPreflight = await runHeyGenRenderPreflight({ avatarId, config });
    await writeRenderPreflight(script, freshPreflight);
    preflight = await readRenderPreflight(script.id);
  }

  if (!preflight || preflight.status !== "passed" || preflight.avatarId !== avatarId) {
    throw new Error(`Preflight HeyGen bloqueado para ${script.id}: ${preflight?.reason ?? "sem detalhe"}`);
  }

  const render = await createHeyGenVideo({
    title: `Metodo 3R - ${script.id} - v${script.revision}`,
    script: script.fullText,
    config: { ...config, avatarId },
  });
  await writeRenderJob(script, render.videoId, renderIdempotencyKey(script));
  await updateEditorialStatus(script.id, "render_submitted");
  console.log(`submitted ${script.id}: ${render.videoId}`);
}
