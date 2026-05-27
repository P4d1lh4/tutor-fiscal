import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Plus,
  AlertTriangle,
  LayoutGrid,
  List,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { KpiCards } from "@/components/dashboard/KpiCards";
import { InsightsFinanceiros } from "@/components/dashboard/InsightsFinanceiros";
import {
  PipelineKanban,
  type DadosColuna,
  type EstagioPipeline,
} from "@/components/dashboard/PipelineKanban";
import { StatusBadge } from "@/components/StatusBadge";
import { CriarSolicitacaoDialog } from "@/components/solicitacao/CriarSolicitacaoDialog";
import { DetalheSolicitacaoDialog } from "@/components/solicitacao/DetalheSolicitacaoDialog";
import { solicitacoesApi } from "@/lib/solicitacoes";
import { ApiError } from "@/lib/api";
import { formatarData, cn } from "@/lib/utils";
import type {
  ResumoKpis,
  SolicitacaoResumo,
  StatusSolicitacao,
} from "@/types";

type ViewMode = "lista" | "kanban";
type ColunasKanban = Partial<Record<EstagioPipeline, DadosColuna>>;

const STATUS_KANBAN: StatusSolicitacao[] = ["pendente", "aprovada", "rejeitada"];

export function Dashboard() {
  const navigate = useNavigate();
  const [view, setView] = useState<ViewMode>("lista");

  const [resumo, setResumo] = useState<ResumoKpis | null>(null);
  const [recentes, setRecentes] = useState<SolicitacaoResumo[]>([]);
  const [colunas, setColunas] = useState<ColunasKanban | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);

  const [criarAberto, setCriarAberto] = useState(false);
  const [detalheId, setDetalheId] = useState<number | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(false);
    try {
      if (view === "lista") {
        const [resumoDados, recentesDados] = await Promise.all([
          solicitacoesApi.resumo(),
          solicitacoesApi.recentes(),
        ]);
        setResumo(resumoDados);
        setRecentes(recentesDados.itens);
      } else {
        const [resumoDados, ...paginas] = await Promise.all([
          solicitacoesApi.resumo(),
          ...STATUS_KANBAN.map((status) =>
            solicitacoesApi.listar({ pagina: 1, status }),
          ),
        ]);
        setResumo(resumoDados);

        const financeiroPorStatus: Record<StatusSolicitacao, number> = {
          pendente: resumoDados.financeiro.valor_pendente,
          aprovada: resumoDados.financeiro.valor_aprovado,
          rejeitada: resumoDados.financeiro.valor_rejeitada,
        };

        const novas: ColunasKanban = {};
        STATUS_KANBAN.forEach((status, idx) => {
          const pagina = paginas[idx];
          novas[status] = {
            itens: pagina.itens,
            total: pagina.total,
            valor: financeiroPorStatus[status],
          };
        });
        setColunas(novas);
      }
    } catch (e) {
      setErro(true);
      toast.error(
        e instanceof ApiError ? e.message : "Falha ao carregar o dashboard.",
      );
    } finally {
      setCarregando(false);
    }
  }, [view]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Visão gerencial das solicitações de compra.
          </p>
        </div>
        <ViewToggle value={view} onChange={setView} />
      </div>

      <KpiCards resumo={resumo} carregando={carregando} />

      <InsightsFinanceiros resumo={resumo} carregando={carregando} />

      {view === "lista" ? (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
            <CardTitle>Últimas solicitações</CardTitle>
            <div className="flex gap-2">
              <Button variant="accent" size="sm" onClick={() => setCriarAberto(true)}>
                <Plus className="h-4 w-4" />
                Nova
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/solicitacoes")}
              >
                Ver todas
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {erro ? (
              <EstadoErro onTentar={() => void carregar()} />
            ) : (
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Título</TableHead>
                      <TableHead>Setor</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Data</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {carregando ? (
                      <LinhasSkeleton />
                    ) : recentes.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="py-10 text-center text-muted-foreground"
                        >
                          Nenhuma solicitação cadastrada ainda.
                        </TableCell>
                      </TableRow>
                    ) : (
                      recentes.map((s) => (
                        <TableRow
                          key={s.id}
                          className="cursor-pointer"
                          onClick={() => setDetalheId(s.id)}
                        >
                          <TableCell className="font-medium">{s.titulo}</TableCell>
                          <TableCell>{s.setor}</TableCell>
                          <TableCell>
                            <StatusBadge status={s.status} />
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground">
                            {formatarData(s.criado_em)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
            <CardTitle>Pipeline de aprovação</CardTitle>
            <Button variant="accent" size="sm" onClick={() => setCriarAberto(true)}>
              <Plus className="h-4 w-4" />
              Nova
            </Button>
          </CardHeader>
          <CardContent>
            <PipelineKanban
              dados={colunas}
              carregando={carregando}
              erro={erro}
              onAbrir={(id) => setDetalheId(id)}
              onDecidir={(id) => setDetalheId(id)}
              onTentar={() => void carregar()}
            />
          </CardContent>
        </Card>
      )}

      <CriarSolicitacaoDialog
        open={criarAberto}
        onOpenChange={setCriarAberto}
        onCriado={() => void carregar()}
      />
      <DetalheSolicitacaoDialog
        id={detalheId}
        open={detalheId !== null}
        onOpenChange={(aberto) => !aberto && setDetalheId(null)}
        onDecidido={() => void carregar()}
      />
    </div>
  );
}

interface ViewToggleProps {
  value: ViewMode;
  onChange: (v: ViewMode) => void;
}

function ViewToggle({ value, onChange }: ViewToggleProps) {
  const opcoes: { id: ViewMode; rotulo: string; Icone: typeof List }[] = [
    { id: "lista", rotulo: "Lista", Icone: List },
    { id: "kanban", rotulo: "Kanban", Icone: LayoutGrid },
  ];

  return (
    <div
      role="group"
      aria-label="Alternar visualização"
      className="inline-flex rounded-lg border border-border bg-muted/40 p-1"
    >
      {opcoes.map(({ id, rotulo, Icone }) => {
        const ativo = value === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            aria-pressed={ativo}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors",
              ativo
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icone className="h-3.5 w-3.5" />
            {rotulo}
          </button>
        );
      })}
    </div>
  );
}

function LinhasSkeleton() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <TableRow key={i}>
          <TableCell><Skeleton className="h-4 w-40" /></TableCell>
          <TableCell><Skeleton className="h-4 w-20" /></TableCell>
          <TableCell><Skeleton className="h-5 w-24 rounded-full" /></TableCell>
          <TableCell className="text-right"><Skeleton className="ml-auto h-4 w-20" /></TableCell>
        </TableRow>
      ))}
    </>
  );
}

function EstadoErro({ onTentar }: { onTentar: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      <AlertTriangle className="h-8 w-8 text-status-pendente" />
      <p className="text-sm text-muted-foreground">
        Não foi possível carregar os dados.
      </p>
      <Button variant="outline" size="sm" onClick={onTentar}>
        Tentar novamente
      </Button>
    </div>
  );
}
