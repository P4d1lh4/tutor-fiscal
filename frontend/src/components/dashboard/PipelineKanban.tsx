import { Ban, Check, Clock, Package, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ROTULO_PRIORIDADE } from "@/lib/solicitacoes";
import { cn, formatarData } from "@/lib/utils";
import type {
  Prioridade,
  SolicitacaoResumo,
  StatusSolicitacao,
} from "@/types";

export type EstagioPipeline = "pendente" | "aprovada" | "rejeitada";

interface ColunaConfig {
  estagio: EstagioPipeline;
  rotulo: string;
  descricao: string;
  /** Cor do ponto / faixa superior do card. */
  cor: string;
  /** Cor da borda lateral do card. */
  borda: string;
  /** Cor do badge de contagem. */
  badge: string;
  status: StatusSolicitacao;
}

const COLUNAS: ColunaConfig[] = [
  {
    estagio: "pendente",
    rotulo: "Pendente",
    descricao: "Aguarda decisão",
    cor: "bg-status-pendente",
    borda: "border-l-status-pendente",
    badge: "bg-status-pendente/15 text-status-pendente",
    status: "pendente",
  },
  {
    estagio: "aprovada",
    rotulo: "Aprovadas",
    descricao: "Liberadas p/ compra",
    cor: "bg-status-aprovada",
    borda: "border-l-status-aprovada",
    badge: "bg-status-aprovada/15 text-status-aprovada",
    status: "aprovada",
  },
  {
    estagio: "rejeitada",
    rotulo: "Rejeitadas",
    descricao: "Devolvidas",
    cor: "bg-status-rejeitada",
    borda: "border-l-status-rejeitada",
    badge: "bg-status-rejeitada/15 text-status-rejeitada",
    status: "rejeitada",
  },
];

const COR_PRIORIDADE: Record<Prioridade, string> = {
  baixa: "bg-muted text-muted-foreground",
  media: "bg-primary/10 text-primary",
  alta: "bg-status-rejeitada/15 text-status-rejeitada",
};

const COR_AVATAR_POR_SETOR: Record<string, string> = {
  rh: "bg-emerald-100 text-emerald-700",
  ti: "bg-sky-100 text-sky-700",
  facilities: "bg-amber-100 text-amber-700",
  marketing: "bg-fuchsia-100 text-fuchsia-700",
  eventos: "bg-rose-100 text-rose-700",
  fiscal: "bg-indigo-100 text-indigo-700",
  diretoria: "bg-violet-100 text-violet-700",
};

export interface DadosColuna {
  itens: SolicitacaoResumo[];
  total: number;
  /** Soma de valor estimado da coluna (somatório do agregado financeiro). */
  valor: number;
}

interface Props {
  dados: Partial<Record<EstagioPipeline, DadosColuna>> | null;
  carregando: boolean;
  erro: boolean;
  onAbrir: (id: number) => void;
  onDecidir: (id: number, acao: "aprovar" | "rejeitar") => void;
  onTentar: () => void;
}

export function PipelineKanban({
  dados,
  carregando,
  erro,
  onAbrir,
  onDecidir,
  onTentar,
}: Props) {
  if (erro) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card py-12 text-center">
        <p className="text-sm text-muted-foreground">
          Não foi possível carregar o quadro.
        </p>
        <Button variant="outline" size="sm" onClick={onTentar}>
          Tentar novamente
        </Button>
      </div>
    );
  }

  return (
    // Mobile: carrossel horizontal com snap (mantém o conceito Kanban
    // sem espremer demais os cards). Em md+ volta ao grid de 3 colunas.
    <div
      className={cn(
        "-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2",
        "sm:-mx-6 sm:px-6",
        "md:mx-0 md:grid md:snap-none md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0",
      )}
    >
      {COLUNAS.map((coluna) => (
        <Coluna
          key={coluna.estagio}
          config={coluna}
          dados={dados?.[coluna.estagio] ?? null}
          carregando={carregando}
          onAbrir={onAbrir}
          onDecidir={onDecidir}
        />
      ))}
    </div>
  );
}

interface ColunaProps {
  config: ColunaConfig;
  dados: DadosColuna | null;
  carregando: boolean;
  onAbrir: (id: number) => void;
  onDecidir: (id: number, acao: "aprovar" | "rejeitar") => void;
}

function Coluna({
  config,
  dados,
  carregando,
  onAbrir,
  onDecidir,
}: ColunaProps) {
  const total = dados?.total ?? 0;
  const valor = dados?.valor ?? 0;
  const itens = dados?.itens ?? [];

  return (
    <section className="flex w-[85vw] shrink-0 snap-start flex-col sm:w-[60vw] md:w-auto md:min-w-0">
      <header className="space-y-1 px-1 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className={cn("h-2.5 w-2.5 rounded-sm", config.cor)} />
            <span className="text-sm font-semibold">{config.rotulo}</span>
          </div>
          {carregando ? (
            <Skeleton className="h-5 w-7 rounded-full" />
          ) : (
            <span
              className={cn(
                "inline-flex h-5 min-w-[1.5rem] items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums",
                config.badge,
              )}
            >
              {total}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{config.descricao}</span>
          {carregando ? (
            <Skeleton className="h-3 w-12" />
          ) : (
            <span className="tabular-nums">{formatarValorAbrev(valor)}</span>
          )}
        </div>
      </header>

      <div className="flex flex-col gap-2">
        {carregando ? (
          <CartoesSkeleton />
        ) : itens.length === 0 ? (
          <ColunaVazia />
        ) : (
          itens.map((item) => (
            <KanbanCard
              key={item.id}
              item={item}
              borda={config.borda}
              comAcoes={config.estagio === "pendente"}
              onAbrir={() => onAbrir(item.id)}
              onAprovar={() => onDecidir(item.id, "aprovar")}
              onRejeitar={() => onDecidir(item.id, "rejeitar")}
            />
          ))
        )}
      </div>
    </section>
  );
}

interface CardProps {
  item: SolicitacaoResumo;
  borda: string;
  comAcoes: boolean;
  onAbrir: () => void;
  onAprovar: () => void;
  onRejeitar: () => void;
}

function KanbanCard({
  item,
  borda,
  comAcoes,
  onAbrir,
  onAprovar,
  onRejeitar,
}: CardProps) {
  const corSetor =
    COR_AVATAR_POR_SETOR[item.setor.toLowerCase()] ??
    "bg-muted text-foreground/80";

  return (
    <article
      className={cn(
        "group relative rounded-lg border border-border/60 border-l-[3px] bg-card p-2.5 text-sm shadow-sm",
        "transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md",
        borda,
      )}
    >
      <button
        type="button"
        onClick={onAbrir}
        className="flex w-full flex-col items-stretch gap-1.5 text-left focus-visible:outline-none"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <span className="tabular-nums">#{item.id}</span>
            <span
              className={cn(
                "truncate rounded-md px-1.5 py-0.5 font-semibold",
                corSetor,
              )}
            >
              {item.setor}
            </span>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
              COR_PRIORIDADE[item.prioridade],
            )}
          >
            {ROTULO_PRIORIDADE[item.prioridade]}
          </span>
        </div>

        <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug">
          {item.titulo}
        </h3>

        {resumoItens(item) && (
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Package className="h-3 w-3 shrink-0" />
            <span className="truncate">{resumoItens(item)}</span>
          </p>
        )}

        {item.status === "rejeitada" && item.justificativa_decisao && (
          <div className="flex gap-1.5 rounded-md border border-status-rejeitada/20 bg-status-rejeitada/5 px-2 py-1.5">
            <Ban className="mt-0.5 h-3 w-3 shrink-0 text-status-rejeitada" />
            <p className="line-clamp-3 text-[11px] leading-snug text-foreground/85">
              {item.justificativa_decisao}
            </p>
          </div>
        )}

        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Clock className="h-3 w-3 shrink-0" />
          <span className="tabular-nums">{tempoRelativo(item.criado_em)}</span>
          <span aria-hidden>·</span>
          <span className="tabular-nums">{formatarData(item.criado_em)}</span>
        </div>
      </button>

      {comAcoes && (
        <div className="mt-2 flex gap-1.5 border-t border-border/60 pt-2">
          <Button
            variant="outline"
            size="sm"
            className="h-7 flex-1 px-2 text-xs text-status-rejeitada hover:bg-status-rejeitada/10 hover:text-status-rejeitada"
            onClick={(e) => {
              e.stopPropagation();
              onRejeitar();
            }}
          >
            <X className="h-3.5 w-3.5" />
            Rejeitar
          </Button>
          <Button
            size="sm"
            className="h-7 flex-1 px-2 text-xs"
            onClick={(e) => {
              e.stopPropagation();
              onAprovar();
            }}
          >
            <Check className="h-3.5 w-3.5" />
            Aprovar
          </Button>
        </div>
      )}
    </article>
  );
}

function CartoesSkeleton() {
  return (
    <>
      {Array.from({ length: 2 }).map((_, i) => (
        <div
          key={i}
          className="space-y-2 rounded-lg border border-border/60 bg-card p-3 shadow-sm"
        >
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </>
  );
}

function ColunaVazia() {
  return (
    <div className="rounded-lg border border-dashed border-border/70 bg-card/40 px-3 py-6 text-center">
      <p className="text-[11px] text-muted-foreground">
        Sem solicitações neste estágio.
      </p>
    </div>
  );
}

/** "agora" / "Nh" / "Nd" — bem curto, estilo Kanban. */
function tempoRelativo(iso: string): string {
  const data = new Date(iso.replace(" ", "T"));
  if (Number.isNaN(data.getTime())) return "—";
  const diffMs = Date.now() - data.getTime();
  const min = Math.floor(diffMs / 60_000);
  if (min < 1) return "agora";
  if (min < 60) return `${min}min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  return `${d}d`;
}

/**
 * "3 itens · Cadeira ergonômica..." — preview curto do conteúdo da
 * solicitação, mostrado no card abaixo do título. Retorna `null` quando
 * o backend não enviou os campos opcionais (compatibilidade reversa).
 */
function resumoItens(item: SolicitacaoResumo): string | null {
  const total = item.total_itens;
  const primeiro = item.primeiro_item;
  if (total === undefined || total === 0) return null;
  const rotulo = total === 1 ? "1 item" : `${total} itens`;
  return primeiro ? `${rotulo} · ${primeiro}` : rotulo;
}

/** "R$ 16k" / "R$ 1,2M" — compacto para o header da coluna. */
function formatarValorAbrev(valor: number): string {
  if (valor <= 0) return "R$ 0";
  if (valor >= 1_000_000) return `R$ ${(valor / 1_000_000).toFixed(1)}M`;
  if (valor >= 1_000) return `R$ ${Math.round(valor / 1_000)}k`;
  return `R$ ${valor.toFixed(0)}`;
}
