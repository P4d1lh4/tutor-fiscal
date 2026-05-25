import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ResumoKpis } from "@/types";

interface Props {
  resumo: ResumoKpis | null;
  carregando: boolean;
}

interface Estagio {
  rotulo: string;
  valor: number;
  /** Cor da barra — alinhada à coluna correspondente do Kanban. */
  cor: string;
}

/**
 * Funil de conversão derivado do `/solicitacao/resumo`.
 *
 * Mapeamento (com a limitação de só termos 3 status reais):
 *  - Rascunhos criados  → total (todas já passaram da criação)
 *  - Enviados p/ aprovação → total (não há estágio de rascunho real)
 *  - Em análise         → pendente
 *  - Aprovadas          → aprovada
 *
 * Conforme o backend evoluir (estágios reais de "rascunho" e
 * "em análise"), substitua a derivação aqui.
 */
export function PipelineFunil({ resumo, carregando }: Props) {
  const total = resumo?.total ?? 0;
  const pendente = resumo?.pendente ?? 0;
  const aprovada = resumo?.aprovada ?? 0;

  // Degradê verde — opacidade crescente do topo (entrada) até o destino
  // final do funil (aprovada). Mantém a leitura "quanto mais escuro, mais
  // perto da conversão".
  const estagios: Estagio[] = [
    { rotulo: "Rascunhos criados", valor: total, cor: "bg-status-aprovada/20" },
    { rotulo: "Enviados p/ aprovação", valor: total, cor: "bg-status-aprovada/40" },
    { rotulo: "Em análise", valor: pendente, cor: "bg-status-aprovada/60" },
    { rotulo: "Aprovadas", valor: aprovada, cor: "bg-status-aprovada/85" },
  ];

  const base = total || 1;
  const conversao = total === 0 ? 0 : Math.round((aprovada / total) * 100);

  const mes = new Date().toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });

  return (
    <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
      <header className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Funil de conversão</h2>
          <p className="text-xs text-muted-foreground">
            {capitalizar(mes)} · {total} → {aprovada}
          </p>
        </div>
        {carregando || !resumo ? (
          <Skeleton className="h-5 w-10" />
        ) : (
          <span className="rounded-full bg-status-aprovada/15 px-2 py-0.5 text-xs font-semibold text-status-aprovada">
            {conversao}%
          </span>
        )}
      </header>

      <div className="space-y-2">
        {estagios.map((estagio) => {
          const pct = Math.round((estagio.valor / base) * 100);
          return (
            <BarraEstagio
              key={estagio.rotulo}
              rotulo={estagio.rotulo}
              valor={estagio.valor}
              pct={pct}
              cor={estagio.cor}
              carregando={carregando || !resumo}
            />
          );
        })}
      </div>
    </section>
  );
}

interface BarraProps {
  rotulo: string;
  valor: number;
  pct: number;
  cor: string;
  carregando: boolean;
}

function BarraEstagio({ rotulo, valor, pct, cor, carregando }: BarraProps) {
  return (
    <div className="relative h-9 overflow-hidden rounded-md bg-muted/60">
      <div
        className={cn("h-full transition-[width] duration-500 ease-out", cor)}
        style={{ width: carregando ? "0%" : `${Math.max(pct, 6)}%` }}
        aria-hidden
      />
      <div className="absolute inset-0 flex items-center justify-between px-3 text-xs font-medium">
        <span className="truncate text-foreground">{rotulo}</span>
        <span className="flex items-center gap-2 tabular-nums">
          {carregando ? (
            <Skeleton className="h-3 w-8" />
          ) : (
            <>
              <span className="font-semibold text-foreground">{valor}</span>
              <span className="text-muted-foreground">{pct}%</span>
            </>
          )}
        </span>
      </div>
    </div>
  );
}

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
