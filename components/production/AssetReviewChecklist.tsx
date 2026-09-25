import type { AssetReview } from "../../lib/production/asset-review";

type Action = (formData: FormData) => void | Promise<void>;
type Props = { itemId: string; review: AssetReview | null; complete: boolean; action: Action; regenerationAction: Action; generationAction: Action };

export function AssetReviewChecklist({ itemId, review, complete, action, regenerationAction, generationAction }: Props) {
  if (complete && review) return <div className="ops-card ops-action-bar ops-action-success">
    <strong>Assets aprovados para publicação</strong>
    <code>Revisado por {review.reviewer} em {new Date(review.reviewedAt).toLocaleString("pt-BR")}</code>
    <form action={regenerationAction} className="ops-review-form">
      <input type="hidden" name="itemId" value={itemId} />
      <input type="hidden" name="reviewer" value={review.reviewer} />
      <textarea name="notes" rows={3} placeholder="Descreva o ajuste necessário para uma nova geração" required />
      <button className="ops-button ops-button-secondary" type="submit">Solicitar nova geração com feedback</button>
    </form>
  </div>;
  if (review?.status === "changes_requested") return <div className="ops-card ops-action-bar ops-action-danger">
    <strong>Ajustes solicitados para os assets</strong>
    <p>{review.notes}</p>
    <form action={generationAction}>
      <input type="hidden" name="itemId" value={itemId} />
      <input type="hidden" name="reviewer" value={review.reviewer} />
      <input type="hidden" name="notes" value={review.notes} />
      <button className="ops-button" type="submit">Gerar nova versão com feedback</button>
    </form>
  </div>;
  return <details className="ops-card ops-stage" open>
    <summary className="ops-card-toggle"><span>Revisão humana dos assets</span><small>Obrigatória antes da publicação</small></summary>
    <div className="ops-card-toggle-content">
      <form action={action} className="ops-review-form">
        <input type="hidden" name="itemId" value={itemId} />
        <label htmlFor="asset-reviewer">Nome de quem revisou</label>
        <input id="asset-reviewer" name="reviewer" placeholder="Ex.: Cássia Saito" required />
        <fieldset><legend>Confirme todos os itens</legend>
          <label><input type="checkbox" name="allScenesReviewed" required /> Revisei todas as cenas</label>
          <label><input type="checkbox" name="noTextArtifacts" required /> Não há textos, logos ou marcas indevidas</label>
          <label><input type="checkbox" name="visualContinuity" required /> Existe continuidade visual entre as cenas</label>
          <label><input type="checkbox" name="scriptAlignment" required /> Os visuais correspondem ao roteiro</label>
          <label><input type="checkbox" name="claimsSafe" required /> Não há promessa ou alegação indevida</label>
        </fieldset>
        <textarea name="notes" rows={3} placeholder="Observações opcionais" />
        <button className="ops-button" type="submit">Aprovar assets revisados</button>
      </form>
    </div>
  </details>;
}
