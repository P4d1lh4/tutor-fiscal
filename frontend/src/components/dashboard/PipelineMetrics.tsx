import { TrendingUp } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatarNumero } from "@/lib/utils";
import type { ResumoKpis } from "@/types";

interface Props {
  resumo: ResumoKpis | null;
  carregando: boolean;
}

/**
 * Faixa de métricas operacionais do pipeline.
 *
 * Reais (derivadas do `/solicitacao/resumo`):
 *  - EM FLUXO: pendente.
 *  - TAXA APROVAÇÃO: aprovada / (aprovada + rejeitada).
 *
 * Placeholders (precisam de histórico/SLA no backend para serem reais):
 *  - WIP MÉDIO, TEMPO DE CICLO, EM RISCO (SLA), THROUGHPUT DIÁRIO.
 *  Por ora exibem valores ilustrativos para preservar o layout do mockup.
 */
export function PipelineMetrics({ resumo, carregando }: Props) {
  const decididas = (resumo?.aprovada ?? 0) + (resumo?.rejeitada ?? 0);
  const taxaAprovacao =
    decididas === 0 ? null : ((resumo?.aprovada ?? 0) / decididas) * 100;

  const taxaTexto =
    taxaAprovacao === null ? "—" : `${Math.round(taxaAprovacao)}%`;

  return (
    <section className="grid grid-cols-2 gap-3 rounded-2xl border border-border/60 bg-card p-3 shadow-sm md:grid-cols-3 xl:grid-cols-7">
      <Celula
        rotulo="Em fluxo"
        valor={
          carregando || !resumo ? null : formatarNumero(resumo.pendente)
        }
        complemento="ativas agora"
      />
      <Celula
        rotulo="WIP médio"
        valor="12,4"
        complemento="últimas 4 semanas"
        placeholder
      />
      <Celula
        rotulo="Tempo de ciclo"
        valor="2,3d"
        complemento="criação → decisão"
        cor="text-status-aprovada"
        placeholder
      />
      <Celula
        rotulo="Taxa aprovação"
        valor={carregando || !resumo ? null : taxaTexto}
        complemento={
          taxaAprovacao === null ? "sem decisões" : "+4 pts vs. abr"
        }
        cor="text-status-aprovada"
      />
      <Celula
        rotulo="Em risco (SLA)"
        valor="1"
        complemento="> 48h aguardando"
        cor="text-status-pendente"
        placeholder
      />
      <ThroughputCard />
    </section>
  );
}

interface CelulaProps {
  rotulo: string;
  valor: string | null;
  complemento: string;
  cor?: string;
  /** Marca visualmente células com dado ainda não disponível no backend. */
  placeholder?: boolean;
}

function Celula({ rotulo, valor, complemento, cor, placeholder }: CelulaProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 border-r border-border/50 px-4 py-2 last:border-r-0",
        "min-w-0",
      )}
    >
      <p
        className={cn(
          "text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground",
          placeholder && "after:ml-1 after:content-['·']",
        )}
        title={placeholder ? "Dado ilustrativo — depende de backend" : undefined}
      >
        {rotulo}
      </p>
      {valor === null ? (
        <Skeleton className="h-8 w-16" />
      ) : (
        <p
          className={cn(
            "text-[26px] font-bold leading-none tabular-nums",
            cor ?? "text-foreground",
          )}
        >
          {valor}
        </p>
      )}
      <p className="truncate text-[11px] text-muted-foreground">{complemento}</p>
    </div>
  );
}

/**
 * Sparkline ilustrativa de throughput diário.
 * Placeholder visual — sem endpoint de séries temporais.
 */
function ThroughputCard() {
  // Pontos sintéticos de uma curva levemente ascendente.
  const pontos = [10, 12, 9, 14, 11, 16, 13, 18, 15, 20, 18, 22];
  const max = Math.max(...pontos);
  const min = Math.min(...pontos);
  const intervalo = max - min || 1;
  const w = 120;
  const h = 40;
  const passo = w / (pontos.length - 1);
  const path = pontos
    .map((p, i) => {
      const x = i * passo;
      const y = h - ((p - min) / intervalo) * h;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const area = `${path} L${w},${h} L0,${h} Z`;

  return (
    <div className="col-span-2 flex flex-col gap-1 px-4 py-2 xl:col-span-2">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Throughput diário
        </p>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-status-aprovada">
          <TrendingUp className="h-3.5 w-3.5" />
          8,3%
        </span>
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        preserveAspectRatio="none"
        className="mt-1 h-10 w-full"
        aria-hidden
      >
        <path d={area} className="fill-status-aprovada/15" />
        <path
          d={path}
          className="fill-none stroke-status-aprovada"
          strokeWidth="1.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
