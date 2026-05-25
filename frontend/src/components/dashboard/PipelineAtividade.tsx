import { CheckCircle2, PlusCircle, XCircle } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { SolicitacaoResumo, StatusSolicitacao } from "@/types";

interface Props {
  itens: SolicitacaoResumo[];
  carregando: boolean;
  onAbrir: (id: number) => void;
}

interface IconeConfig {
  icone: LucideIcon;
  /** Cor do círculo (fundo + ícone). */
  cor: string;
  acao: string;
}

const ICONE_POR_STATUS: Record<StatusSolicitacao, IconeConfig> = {
  pendente: {
    icone: PlusCircle,
    cor: "bg-sky-100 text-sky-600 ring-sky-200",
    acao: "criou",
  },
  aprovada: {
    icone: CheckCircle2,
    cor: "bg-status-aprovada/15 text-status-aprovada ring-status-aprovada/30",
    acao: "aprovou",
  },
  rejeitada: {
    icone: XCircle,
    cor: "bg-status-rejeitada/15 text-status-rejeitada ring-status-rejeitada/30",
    acao: "rejeitou",
  },
};

const COR_SETOR: Record<string, string> = {
  rh: "bg-emerald-100 text-emerald-700",
  ti: "bg-sky-100 text-sky-700",
  facilities: "bg-amber-100 text-amber-700",
  marketing: "bg-fuchsia-100 text-fuchsia-700",
  eventos: "bg-rose-100 text-rose-700",
  fiscal: "bg-indigo-100 text-indigo-700",
  diretoria: "bg-violet-100 text-violet-700",
  administrativo: "bg-slate-200 text-slate-700",
};

const LIMITE = 6;

/**
 * Feed de atividade recente, derivado das últimas solicitações.
 * Como o backend ainda não expõe um log de auditoria, sintetizamos uma
 * entrada por solicitação, usando o status atual como proxy da última ação.
 */
export function PipelineAtividade({ itens, carregando, onAbrir }: Props) {
  const visiveis = itens.slice(0, LIMITE);

  return (
    <section className="flex flex-col rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
      <header className="mb-3">
        <h2 className="text-sm font-semibold">Atividade recente</h2>
        <p className="text-xs text-muted-foreground">
          Últimas atualizações no quadro
        </p>
      </header>

      {carregando ? (
        <ItensSkeleton />
      ) : visiveis.length === 0 ? (
        <EstadoVazio />
      ) : (
        // Container relativo pra ancorar a linha vertical da timeline.
        <ul className="relative space-y-3">
          <span
            aria-hidden
            className="absolute bottom-2 left-[15px] top-2 w-px bg-border/70"
          />
          {visiveis.map((item) => (
            <ItemAtividade
              key={item.id}
              item={item}
              onAbrir={() => onAbrir(item.id)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

interface ItemProps {
  item: SolicitacaoResumo;
  onAbrir: () => void;
}

function ItemAtividade({ item, onAbrir }: ItemProps) {
  const cfg = ICONE_POR_STATUS[item.status];
  const Icone = cfg.icone;
  const corSetor =
    COR_SETOR[item.setor.toLowerCase()] ?? "bg-muted text-foreground/80";

  return (
    <li className="relative">
      <button
        type="button"
        onClick={onAbrir}
        className={cn(
          "group flex w-full items-start gap-3 rounded-lg px-2 py-1.5 text-left transition-colors",
          "hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none",
        )}
      >
        <span
          className={cn(
            "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-4 ring-card",
            cfg.cor,
          )}
        >
          <Icone className="h-4 w-4" />
        </span>

        <div className="min-w-0 flex-1 space-y-0.5 pt-0.5">
          <div className="flex items-center gap-1.5 text-[11px]">
            <span
              className={cn(
                "rounded-md px-1.5 py-0.5 font-semibold",
                corSetor,
              )}
            >
              {item.setor}
            </span>
            <span className="text-muted-foreground">{cfg.acao}</span>
            <span className="font-medium tabular-nums text-foreground/80">
              #{item.id}
            </span>
            <span
              className="ml-auto shrink-0 tabular-nums text-muted-foreground"
              title={item.criado_em}
            >
              {tempoRelativo(item.criado_em)}
            </span>
          </div>
          <p className="line-clamp-2 text-sm leading-snug text-foreground group-hover:text-primary">
            {item.titulo}
          </p>
        </div>
      </button>
    </li>
  );
}

function ItensSkeleton() {
  return (
    <ul className="space-y-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <li key={i} className="flex items-start gap-3 px-2">
          <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-8" />
            </div>
            <Skeleton className="h-3 w-full" />
          </div>
        </li>
      ))}
    </ul>
  );
}

function EstadoVazio() {
  return (
    <div className="rounded-lg border border-dashed border-border/70 px-3 py-8 text-center">
      <p className="text-xs text-muted-foreground">
        Sem atividade recente para mostrar.
      </p>
    </div>
  );
}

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
  if (d < 7) return `${d}d`;
  const semanas = Math.floor(d / 7);
  return `${semanas}sem`;
}
