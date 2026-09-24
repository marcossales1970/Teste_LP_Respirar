import type { ReactNode } from "react";

type Props = { children: ReactNode; open?: boolean };

export function PublicationCard({ children, open = false }: Props) {
  return <details className="ops-card ops-stage ops-publication-card" open={open}><summary className="ops-card-toggle"><span>Publicação</span><small>Agendamento e envio</small></summary><div className="ops-card-toggle-content">{children}</div></details>;
}