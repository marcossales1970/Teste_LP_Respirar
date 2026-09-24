import type { ReactNode } from "react";

type Props = { children: ReactNode; open?: boolean };

export function ScriptReviewCard({ children, open = true }: Props) {
  return <details className="ops-card ops-stage ops-script-card" open={open}><summary className="ops-card-toggle"><span>Revisão do roteiro</span><small>Texto, cenas e aprovação</small></summary><div className="ops-card-toggle-content">{children}</div></details>;
}