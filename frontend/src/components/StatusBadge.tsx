import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { StatusSolicitacao } from "@/types";

const ROTULOS: Record<StatusSolicitacao, string> = {
  pendente: "Pendente",
  aprovada: "Aprovada",
  rejeitada: "Rejeitada",
};

const COR_PONTO: Record<StatusSolicitacao, string> = {
  pendente: "bg-status-pendente",
  aprovada: "bg-status-aprovada",
  rejeitada: "bg-status-rejeitada",
};

/** Badge colorido de status seguindo a paleta corporativa. */
export function StatusBadge({ status }: { status: StatusSolicitacao }) {
  return (
    <Badge variant={status}>
      <span className={cn("h-1.5 w-1.5 rounded-full", COR_PONTO[status])} />
      {ROTULOS[status]}
    </Badge>
  );
}
