import Link from "next/link";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getHeyGenConfig, maskIdentifier, missingHeyGenConfig } from "../../lib/heygen";
import { approveContextPack, type CalendarItem, writeContextPack } from "../../lib/production/context-pack";
import { writeScriptPack } from "../../lib/production/script-pack";

type Calendar = {
  campaign: string;
  batch_size: number;
  distribution: Record<string, number>;
  items: CalendarItem[];
};

type ApprovedManifest = {
  items?: Array<{
    id: string;
    title: string;
    selectedImage?: string;
    video?: string;
    qaNotes?: string[];
  }>;
};

const contentRoot = path.join(process.cwd(), "Avatar_videos", "piloto-metodo3r", "conteudo-cassia");
const productionRoot = path.join(process.cwd(), "Avatar_videos", "piloto-metodo3r", "producao");
const contextPackRoot = path.join(productionRoot, "context-packs");
const scriptRoot = path.join(productionRoot, "roteiros");

function readJson<T>(filePath: string, fallback: T): T {
  if (!existsSync(filePath)) return fallback;
  return JSON.parse(readFileSync(filePath, "utf8")) as T;
}

function excerptBaseFile(fileName: string) {
  const filePath = path.join(contentRoot, fileName);
  if (!existsSync(filePath)) return "Arquivo de base nao encontrado.";

  return readFileSync(filePath, "utf8")
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.startsWith("#"))
    .slice(0, 4)
    .join(" ");
}

function statusLabel(item: CalendarItem, approved: ApprovedManifest) {
  if (approved.items?.some((approvedItem) => approvedItem.id === "metodo3r-alc")) {
    if (item.target === "autopercepcao-alc") return "piloto empacotado";
  }

  return item.status;
}

function typeName(type: CalendarItem["type"]) {
  const names = { alc: "Alcance", aut: "Autoridade", pro: "Promocional" };
  return names[type];
}

function nextGate(item: CalendarItem) {
  if (existsSync(path.join(scriptRoot, `${item.id}.json`))) return "Revisao humana do roteiro";
  if (existsSync(path.join(contextPackRoot, `${item.id}.json`))) return "Aprovar Context Pack e gerar roteiro";
  if (item.status === "planned") return "Gerar Context Pack";
  if (item.status === "context_ready") return "Enviar para promoavatar3";
  if (item.status === "script_ready") return "Revisao humana";
  if (item.status === "approved") return "HeyGen + Agnes";
  return "Revisar status";
}

function readScriptStatus(itemId: string) {
  const scriptPath = path.join(scriptRoot, `${itemId}.json`);
  if (!existsSync(scriptPath)) return null;
  return readJson<{ status: string; nextGate: string }>(scriptPath, { status: "", nextGate: "" });
}

async function generateContextPack(formData: FormData) {
  "use server";

  const itemId = String(formData.get("itemId") ?? "");
  const calendar = readJson<Calendar>(path.join(contentRoot, "13-calendario-lancamento-30-dias.json"), {
    campaign: "lancamento-metodo3r-30-dias",
    batch_size: 14,
    distribution: { alc: 0, aut: 0, pro: 0, total: 0 },
    items: [],
  });
  const item = calendar.items.find((entry) => entry.id === itemId);

  if (!item) throw new Error(`Item de calendario nao encontrado: ${itemId}`);

  await writeContextPack(item);
  revalidatePath("/producao");
  redirect(`/producao?item=${item.id}&context=generated`);
}

async function approveAndGenerateScript(formData: FormData) {
  "use server";

  const itemId = String(formData.get("itemId") ?? "");
  const contextPackPath = path.join(contextPackRoot, `${itemId}.json`);
  if (!existsSync(contextPackPath)) throw new Error(`Context Pack nao encontrado: ${itemId}`);

  const approvedPack = await approveContextPack(contextPackPath);
  await writeScriptPack(approvedPack);
  revalidatePath("/producao");
  redirect(`/producao?item=${itemId}&script=generated`);
}

export default async function ProductionDashboard({
  searchParams,
}: {
  searchParams?: Promise<{ item?: string }>;
}) {
  const params = await searchParams;
  const calendar = readJson<Calendar>(path.join(contentRoot, "13-calendario-lancamento-30-dias.json"), {
    campaign: "lancamento-metodo3r-30-dias",
    batch_size: 14,
    distribution: { alc: 0, aut: 0, pro: 0, total: 0 },
    items: [],
  });
  const approved = readJson<ApprovedManifest>(path.join(productionRoot, "aprovados", "manifest.json"), {});
  const selected = calendar.items.find((item) => item.id === params?.item) ?? calendar.items[0];
  const firstBatch = calendar.items.slice(0, calendar.batch_size);
  const approvedPilot = approved.items?.[0];
  const heygenConfig = getHeyGenConfig();
  const missingHeyGen = missingHeyGenConfig(heygenConfig);
  const selectedContextPackPath = selected ? path.join(contextPackRoot, `${selected.id}.json`) : "";
  const hasContextPack = Boolean(selected && existsSync(selectedContextPackPath));
  const selectedScript = selected ? readScriptStatus(selected.id) : null;

  return (
    <main className="ops-shell">
      <header className="ops-topbar">
        <Link href="/" className="ops-brand">Método 3R</Link>
        <nav aria-label="Fluxo de producao">
          <a href="#fila">Fila</a>
          <a href="#context-pack">Context Pack</a>
          <a href="#publicacao">Publicacao</a>
        </nav>
      </header>

      <section className="ops-hero">
        <div>
          <p className="ops-kicker">Dashboard de producao</p>
          <h1>Comece pela pauta. Avance por gates.</h1>
          <p>
            Esta tela organiza o piloto do Método 3R do jeito que o manual descreve:
            calendário, base, Context Pack, promoavatar3, revisão, render, pacote aprovado e publicacao.
          </p>
        </div>
        <div className="ops-status-panel" aria-label="Resumo do fluxo">
          <div><span>{calendar.items.length}</span><small>itens no calendario</small></div>
          <div><span>{calendar.batch_size}</span><small>itens no primeiro lote</small></div>
          <div><span>{approved.items?.length ?? 0}</span><small>pacotes aprovados</small></div>
        </div>
      </section>

      <section className="ops-grid" id="fila">
        <aside className="ops-queue" aria-label="Fila editorial">
          <div className="ops-section-head">
            <h2>Fila editorial</h2>
            <span>{calendar.campaign}</span>
          </div>
          <div className="ops-list">
            {firstBatch.map((item) => (
              <Link
                key={item.id}
                href={`/producao?item=${item.id}`}
                className={`ops-row${selected?.id === item.id ? " is-active" : ""}`}
              >
                <span>D{item.day} / V{item.slot}</span>
                <strong>{item.pauta}</strong>
                <small>{typeName(item.type)} · {statusLabel(item, approved)}</small>
              </Link>
            ))}
          </div>
        </aside>

        {selected ? (
          <section className="ops-workspace">
            <div className="ops-card ops-selected">
              <div>
                <p className="ops-kicker">{selected.target}</p>
                <h2>{selected.pauta}</h2>
                <p>{selected.objetivo}</p>
              </div>
              <dl className="ops-meta">
                <div><dt>Tipo</dt><dd>{typeName(selected.type)}</dd></div>
                <div><dt>CTA</dt><dd>{selected.cta}</dd></div>
                <div><dt>Gate</dt><dd>{nextGate(selected)}</dd></div>
              </dl>
            </div>

            <div className="ops-card" id="context-pack">
              <div className="ops-section-head">
                <h2>Context Pack</h2>
                <span>{selectedScript ? "aprovado · roteiro gerado" : hasContextPack ? "gerado" : "pre-producao"}</span>
              </div>
              {selectedScript ? (
                <div className="ops-action-bar ops-action-success">
                  <strong>Roteiro gerado e aguardando sua revisao.</strong>
                  <code>producao/roteiros/{selected.id}.json</code>
                </div>
              ) : hasContextPack ? (
                <>
                  <form action={approveAndGenerateScript} className="ops-action-bar">
                    <input type="hidden" name="itemId" value={selected.id} />
                    <button className="ops-button" type="submit">Aprovar Context Pack e gerar roteiro</button>
                    <code>producao/context-packs/{selected.id}.json</code>
                  </form>
                  <form action={generateContextPack} className="ops-action-bar ops-action-secondary">
                    <input type="hidden" name="itemId" value={selected.id} />
                    <button className="ops-button ops-button-secondary" type="submit">Regenerar Context Pack</button>
                  </form>
                </>
              ) : (
                <form action={generateContextPack} className="ops-action-bar">
                  <input type="hidden" name="itemId" value={selected.id} />
                  <button className="ops-button" type="submit">Gerar Context Pack</button>
                  <code>aguardando arquivo</code>
                </form>
              )}
              <div className="ops-context-grid">
                <section>
                  <h3>Entrada editorial</h3>
                  <dl className="ops-definition">
                    <div><dt>Target</dt><dd>{selected.target}</dd></div>
                    <div><dt>Publico</dt><dd>{selected.publico}</dd></div>
                    <div><dt>Fase</dt><dd>{selected.phase}</dd></div>
                    <div><dt>Politica de CTA</dt><dd>{selected.cta_policy}</dd></div>
                  </dl>
                </section>
                <section>
                  <h3>Limites</h3>
                  <ul className="ops-tags">
                    {selected.restricoes.map((rule) => <li key={rule}>{rule}</li>)}
                  </ul>
                </section>
              </div>
              <section className="ops-sources">
                <h3>Fontes recuperadas</h3>
                {selected.source_base_files.map((fileName) => (
                  <details key={fileName}>
                    <summary>{fileName}</summary>
                    <p>{excerptBaseFile(fileName)}</p>
                  </details>
                ))}
              </section>
            </div>

            <div className="ops-card" id="publicacao">
              <div className="ops-section-head">
                <h2>Contrato para Social Content AI</h2>
                <span>somente apos aprovacao final</span>
              </div>
              {approvedPilot ? (
                <div className="ops-export">
                  <p>
                    O pacote piloto atual pode ser transportado automaticamente por manifesto,
                    mas ainda nao deve ser publicado sem substituir ou completar o video.
                  </p>
                  <code>Avatar_videos/piloto-metodo3r/producao/aprovados/manifest.json</code>
                  <ul>
                    <li>Item: {approvedPilot.title}</li>
                    <li>Imagem: {approvedPilot.selectedImage}</li>
                    <li>Video: {approvedPilot.video}</li>
                  </ul>
                </div>
              ) : (
                <p>Nenhum pacote aprovado encontrado para exportacao.</p>
              )}
            </div>

            <div className="ops-card">
              <div className="ops-section-head">
                <h2>HeyGen</h2>
                <span>{missingHeyGen.length ? "config incompleta" : "configurado"}</span>
              </div>
              <dl className="ops-definition">
                <div><dt>Avatar</dt><dd>{maskIdentifier(heygenConfig.avatarId)}</dd></div>
                <div><dt>Voz</dt><dd>{maskIdentifier(heygenConfig.voiceId)}</dd></div>
                <div><dt>Template</dt><dd>{maskIdentifier(heygenConfig.templateId)}</dd></div>
                <div><dt>API</dt><dd>{missingHeyGen.length ? missingHeyGen.join(", ") : "pronta para teste"}</dd></div>
              </dl>
            </div>
          </section>
        ) : (
          <section className="ops-card">
            <h2>Nenhum item de calendario encontrado</h2>
            <p>Confira o arquivo JSON do calendario editorial.</p>
          </section>
        )}
      </section>
    </main>
  );
}
