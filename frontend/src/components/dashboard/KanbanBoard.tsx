import { AlertTriangle, CheckCircle2, Clock, XCircle } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ROTULO_PRIORIDADE } from "@/lib/solicitacoes";
import { cn, formatarData } from "@/lib/utils";
import type {
  Prioridade,
  SolicitacaoResumo,
  StatusSolicitacao,
} from "@/types";

interface ColunaConfig {
  status: StatusSolicitacao;
  rotulo: string;
  descricao: string;
  icone: LucideIcon;
  /** Cor da faixa superior + ícone (token corporativo de status). */
  cor: string;
  fundo: string;
}

const COLUNAS: ColunaConfig[] = [
  {
    status: "pendente",
    rotulo: "Pendentes",
    descricao: "Aguardando decisão",
    icone: Clock,
    cor: "text-status-pendente",
    fundo: "bg-status-pendente",
  },
  {
    status: "aprovada",
    rotulo: "Aprovadas",
    descricao: "Liberadas para compra",
    icone: CheckCircle2,
    cor: "text-status-aprovada",
    fundo: "bg-status-aprovada",
  },
  {
    status: "rejeitada",
    rotulo: "Rejeitadas",
    descricao: "Negadas com justificativa",
    icone: XCircle,
    cor: "text-status-rejeitada",
    fundo: "bg-status-rejeitada",
  },
];

const COR_PRIORIDADE: Record<Prioridade, string> = {
  baixa: "bg-muted text-muted-foreground",
  media: "bg-primary/10 text-primary",
  alta: "bg-status-rejeitada/15 text-status-rejeitada",
};

export interface ColunaDados {
  itens: SolicitacaoResumo[];
  total: number;
}

interface Props {
  /** Dados por status — `null` enquanto carrega. */
  colunas: Record<StatusSolicitacao, ColunaDados> | null;
  carregando: boolean;
  erro: boolean;
  onAbrir: (id: number) => void;
  onTentar: () => void;
  onVerTodos: (status: StatusSolicitacao) => void;
}

export function KanbanBoard({
  colunas,
  carregando,
  erro,
  onAbrir,
  onTentar,
  onVerTodos,
}: Props) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Fluxo de aprovações
          </h2>
          <p className="text-sm text-muted-foreground/80">
            Acompanhe cada solicitação pelo estágio do fluxo.
          </p>
        </div>
      </div>

      {erro ? (
        <EstadoErro onTentar={onTentar} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {COLUNAS.map((coluna) => {
            const dados = colunas?.[coluna.status] ?? null;
            return (
              <KanbanColuna
                key={coluna.status}
                config={coluna}
                dados={dados}
                carregando={carregando}
                onAbrir={onAbrir}
                onVerTodos={() => onVerTodos(coluna.status)}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}

interface ColunaProps {
  config: ColunaConfig;
  dados: ColunaDados | null;
  carregando: boolean;
  onAbrir: (id: number) => void;
  onVerTodos: () => void;
}

function KanbanColuna({
  config,
  dados,
  carregando,
  onAbrir,
  onVerTodos,
}: ColunaProps) {
  const Icone = config.icone;
  const total = dados?.total ?? 0;
  const itens = dados?.itens ?? [];
  const restante = Math.max(0, total - itens.length);

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <div className={cn("h-1 w-full", config.fundo)} />
      <header className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg bg-muted/60",
              config.cor,
            )}
          >
            <Icone className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold">{config.rotulo}</p>
            <p className="text-xs text-muted-foreground">{config.descricao}</p>
          </div>
        </div>
        {carregando || !dados ? (
          <Skeleton className="h-6 w-8 rounded-full" />
        ) : (
          <Badge variant="secondary" className="rounded-full tabular-nums">
            {total}
          </Badge>
        )}
      </header>

      <div className="flex max-h-[460px] flex-col gap-2 overflow-y-auto border-t border-border/60 bg-muted/30 p-3">
        {carregando || !dados ? (
          <CartoesSkeleton />
        ) : itens.length === 0 ? (
          <ColunaVazia rotulo={config.rotulo.toLowerCase()} />
        ) : (
          <>
            {itens.map((item) => (
              <KanbanCard
                key={item.id}
                item={item}
                onAbrir={() => onAbrir(item.id)}
              />
            ))}
            {restante > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="mt-1 w-full justify-center text-xs text-muted-foreground hover:text-foreground"
                onClick={onVerTodos}
              >
                +{restante} {restante === 1 ? "outra" : "outras"} — ver todas
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

interface CardProps {
  item: SolicitacaoResumo;
  onAbrir: () => void;
}

function KanbanCard({ item, onAbrir }: CardProps) {
  return (
    <button
      type="button"
      onClick={onAbrir}
      className={cn(
        "group flex flex-col gap-2 rounded-lg border border-border/60 bg-card p-3 text-left shadow-sm",
        "transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      <p className="line-clamp-2 text-sm font-medium leading-snug">
        {item.titulo}
      </p>
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="truncate">{item.setor}</span>
        <span className="tabular-nums">{formatarData(item.criado_em)}</span>
      </div>
      <div className="flex items-center justify-between">
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
            COR_PRIORIDADE[item.prioridade],
          )}
        >
          {ROTULO_PRIORIDADE[item.prioridade]}
        </span>
      </div>
    </button>
  );
}

function CartoesSkeleton() {
  return (
    <>
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="space-y-2 rounded-lg border border-border/60 bg-card p-3 shadow-sm"
        >
          <Skeleton className="h-4 w-3/4" />
          <div className="flex items-center justify-between">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-14" />
          </div>
          <Skeleton className="h-4 w-16 rounded-full" />
        </div>
      ))}
    </>
  );
}

function ColunaVazia({ rotulo }: { rotulo: string }) {
  return (
    <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border/70 bg-card/40 py-8 text-center">
      <p className="text-xs text-muted-foreground">
        Nenhuma solicitação {rotulo}.
      </p>
    </div>
  );
}

function EstadoErro({ onTentar }: { onTentar: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card py-10 text-center">
      <AlertTriangle className="h-8 w-8 text-status-pendente" />
      <p className="text-sm text-muted-foreground">
        Não foi possível carregar o quadro.
      </p>
      <Button variant="outline" size="sm" onClick={onTentar}>
        Tentar novamente
      </Button>
    </div>
  );
}
