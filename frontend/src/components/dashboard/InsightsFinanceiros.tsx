import {
  CircleDollarSign,
  Clock4,
  Layers,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { formatarMoeda, formatarNumero } from "@/lib/utils";
import type { ResumoFinanceiro, ResumoKpis } from "@/types";

interface CardFinanceiro {
  chave: keyof ResumoFinanceiro;
  rotulo: string;
  descricao: string;
  icone: LucideIcon;
  cor: string;
  fundo: string;
  /** Como o valor é formatado (moeda BRL ou número de unidades). */
  formato: "moeda" | "numero";
}

const CARDS: CardFinanceiro[] = [
  {
    chave: "valor_aprovado",
    rotulo: "Valor aprovado",
    descricao: "Compras já aprovadas",
    icone: CircleDollarSign,
    cor: "text-status-aprovada",
    fundo: "bg-status-aprovada/10",
    formato: "moeda",
  },
  {
    chave: "valor_pendente",
    rotulo: "Valor pendente",
    descricao: "Aguardando decisão",
    icone: Clock4,
    cor: "text-status-pendente",
    fundo: "bg-status-pendente/10",
    formato: "moeda",
  },
  {
    chave: "valor_total",
    rotulo: "Valor total estimado",
    descricao: "Todas as solicitações",
    icone: Wallet,
    cor: "text-primary",
    fundo: "bg-primary/10",
    formato: "moeda",
  },
  {
    chave: "volume_itens",
    rotulo: "Volume de itens",
    descricao: "Unidades solicitadas",
    icone: Layers,
    cor: "text-accent-foreground",
    fundo: "bg-accent/15",
    formato: "numero",
  },
];

interface Props {
  resumo: ResumoKpis | null;
  carregando: boolean;
}

/**
 * Segunda linha do Dashboard — "Insights Financeiros".
 * Consome o sub-objeto `financeiro` do mesmo endpoint /solicitacao/resumo.
 */
export function InsightsFinanceiros({ resumo, carregando }: Props) {
  const financeiro = resumo?.financeiro ?? null;

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Insights financeiros
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CARDS.map((card) => {
          const valorBruto = financeiro?.[card.chave] ?? 0;
          const valor =
            card.formato === "moeda"
              ? formatarMoeda(valorBruto)
              : formatarNumero(valorBruto);

          return (
            <Card
              key={card.chave}
              className="transition-shadow duration-200 hover:shadow-md"
            >
              <CardContent className="flex items-start gap-4 p-5">
                <div
                  className={cn(
                    "flex h-12 w-12 shrink-0 items-center justify-center rounded-lg",
                    card.fundo,
                  )}
                >
                  <card.icone className={cn("h-6 w-6", card.cor)} />
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="text-sm text-muted-foreground">{card.rotulo}</p>
                  {carregando || !financeiro ? (
                    <Skeleton className="h-7 w-28" />
                  ) : (
                    <p
                      className="truncate text-xl font-bold tabular-nums"
                      title={valor}
                    >
                      {valor}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground/80">
                    {card.descricao}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
