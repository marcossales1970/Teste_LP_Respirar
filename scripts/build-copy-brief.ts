import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getBrandCatalog, selectSceneVariant, structureKindFor } from "../lib/production/brand-profile";
import { buildContextPack, type CalendarItem } from "../lib/production/context-pack";
import { recommendedProductionModeForType } from "../lib/production/production-mode-strategy";

const productionRoot = path.join(process.cwd(), "Avatar_videos", "piloto-metodo3r", "producao");
const calendarPath = path.join(process.cwd(), "Avatar_videos", "piloto-metodo3r", "conteudo-cassia", "13-calendario-lancamento-30-dias.json");
const { profile } = getBrandCatalog();
const calendar = JSON.parse(readFileSync(calendarPath, "utf8")) as { items: CalendarItem[] };

const apenas = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : null;
const pendentes = process.argv.includes("--pending");
const briefRoot = path.join(productionRoot, "briefs");
mkdirSync(briefRoot, { recursive: true });

let gravados = 0;
calendar.items.forEach((item, index) => {
  const jaTemCopy = existsSync(path.join(productionRoot, "copias", `${item.id}.json`));
  if (apenas && item.id !== apenas) return;
  if (pendentes && jaTemCopy) return;
  if (!apenas && !pendentes) return;

  const pack = buildContextPack(item, index);
  const mode = item.production_mode ?? recommendedProductionModeForType(item.type).mode;
  const variant = selectSceneVariant(item.type, structureKindFor(mode), item);
  const beats = variant.beats;
  const linhas = [
    `# Brief de copy — ${item.id}`,
    "",
    `Dia ${item.day}, slot ${item.slot} · função editorial **${item.type.toUpperCase()}** · modo **${mode}** · alvo \`${item.target}\` · fase ${item.phase}`,
    "",
    "## O que esta peça precisa fazer",
    "",
    `- Pauta (o gancho, já definido no calendário): ${item.pauta}`,
    `- Objetivo: ${item.objetivo}`,
    `- Brief do alvo: ${pack.gatilho}`,
    `- Gancho sugerido pela revisão editorial: ${item.gancho_sugerido ?? "(não informado)"}`,
    `- Chamada curta revisada: ${item.cta_curto ?? item.cta}`,
    `- Política de CTA: ${item.cta_policy}`,
    ...(item.nota_revisao ? [`- ATENÇÃO, pendência da revisão nesta pauta: (${item.nota_revisao})`] : []),
    "",
    `## Estrutura obrigatória das cenas (variante \`${variant.id}\`)`,
    "",
    ...beats.map((beat, i) => `${i + 1}. \`${beat.purpose}\` (${beat.source === "copy" ? "a escrever" : beat.source === "pauta" ? "vem da pauta" : "apresentação da marca"}) — visual: ${profile.visual.sceneBriefs[beat.purpose]}`),
    "",
    `A ordem das cenas varia entre itens da fila: este item usa a variante \`${variant.id}\`. Escreva cada fala de forma que funcione em qualquer posicao, sem repetir a ideia de outra cena.`,
    "",
    "## Fatos autorizados (só o que está aqui pode virar afirmação)",
    "",
    ...pack.fatosAutorizados.map((fato) => `- \`${fato.source}\`: ${fato.excerpt.slice(0, 220)}`),
    "",
    "## Limites desta peça",
    "",
    ...item.restricoes.map((r) => `- ${r}`),
    ...profile.claims.blockers.map((b) => `- ${b.message}`),
    "",
  ];

  if (item.type === "pro") {
    linhas.push("## CTA obrigatório", "", `- ${profile.closings.pro.text}`, "");
  }

  linhas.push(
    "## Checklist antes de gravar",
    "",
    "- [ ] Nenhuma cena se apresenta como " + profile.presenter.name + " quando o modo é sem apresentador",
    "- [ ] O fechamento não repete a pauta",
    "- [ ] Nenhum pronome sem antecedente na própria cena",
    "- [ ] Toda afirmação sai dos fatos autorizados acima",
    "- [ ] A legenda carrega a pergunta de engajamento (ALC) ou o CTA da função",
    "",
    `## Onde gravar`,
    "",
    `\`producao/copias/${item.id}.json\` com \`{"pergunta": "...", "cenas": { "<papel>": "<fala>" }}\`.`,
    "O motor valida as guardas antes de aceitar: se algo violar, a geração falha e diz o motivo.",
    "",
  );

  writeFileSync(path.join(briefRoot, `${item.id}.md`), linhas.join("\n"), "utf8");
  gravados += 1;
});

console.log(`briefs gravados: ${gravados}`);
