import type { ReactNode } from "react";

type Props = { children: ReactNode; open?: boolean };

export function ContextPackCard({ children, open = true }: Props) {
  return <details className="ops-card ops-stage ops-context-card" open={open}><summary className="ops-card-toggle"><span>Context Pack</span><small>Mostrar ou ocultar detalhes</small></summary><div className="ops-card-toggle-content">{children}</div></details>;
}