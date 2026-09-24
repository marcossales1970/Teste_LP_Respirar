import type { AssetReview } from "../../lib/production/asset-review";

type Props = { itemId: string; review: AssetReview | null; complete: boolean; action: (formData: FormData) => void | Promise<void> };

export function AssetReviewChecklist({ itemId, review, complete, action }: Props) {
  if (complete && review) return <div className="ops-card ops-action-bar ops-action-success"><strong>Assets aprovados para publicação</strong><code>Revisado por {review.reviewer} em {new Date(review.reviewedAt).toLocaleString("pt-BR")}</code></div>;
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