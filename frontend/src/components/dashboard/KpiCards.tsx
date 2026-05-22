import { CheckCircle2, Clock, ListChecks, XCircle } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ResumoKpis } from "@/types";

interface CardConfig {
  // Apenas as chaves de contagem (numéricas) — exclui o sub-objeto financeiro.
  chave: "total" | "pendente" | "aprovada" | "rejeitada";
  rotulo: string;
  icone: LucideIcon;
  // Classes de cor (texto/fundo do ícone) por status corporativo.
  cor: string;
  fundo: string;
}

const CARDS: CardConfig[] = [
  { chave: "total", rotulo: "Total", icone: ListChecks, cor: "text-primary", fundo: "bg-primary/10" },
  { chave: "pendente", rotulo: "Pendentes", icone: Clock, cor: "text-status-pendente", fundo: "bg-status-pendente/10" },
  { chave: "aprovada", rotulo: "Aprovadas", icone: CheckCircle2, cor: "text-status-aprovada", fundo: "bg-status-aprovada/10" },
  { chave: "rejeitada", rotulo: "Rejeitadas", icone: XCircle, cor: "text-status-rejeitada", fundo: "bg-status-rejeitada/10" },
];

interface Props {
  resumo: ResumoKpis | null;
  carregando: boolean;
}

export function KpiCards({ resumo, carregando }: Props) {
  return (
    // Responsividade: 1 col (mobile) -> 2x2 (sm) -> 4 (lg).
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {CARDS.map((card) => (
        <Card
          key={card.chave}
          className="transition-shadow duration-200 hover:shadow-md"
        >
          <CardContent className="flex items-center gap-4 p-5">
            <div
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl",
                card.fundo,
              )}
            >
              <card.icone className={cn("h-6 w-6", card.cor)} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">
                {card.rotulo}
              </p>
              {carregando || !resumo ? (
                <Skeleton className="h-8 w-12" />
              ) : (
                <p className={cn("text-3xl font-bold leading-none tabular-nums", card.cor)}>
                  {resumo[card.chave]}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
