import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ChevronRight, Plus, AlertTriangle } from "lucide-react";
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
import { StatusBadge } from "@/components/StatusBadge";
import { CriarSolicitacaoDialog } from "@/components/solicitacao/CriarSolicitacaoDialog";
import { DetalheSolicitacaoDialog } from "@/components/solicitacao/DetalheSolicitacaoDialog";
import { solicitacoesApi } from "@/lib/solicitacoes";
import { ApiError } from "@/lib/api";
import { formatarData } from "@/lib/utils";
import type { ResumoKpis, SolicitacaoResumo } from "@/types";

export function Dashboard() {
  const navigate = useNavigate();
  const [resumo, setResumo] = useState<ResumoKpis | null>(null);
  const [recentes, setRecentes] = useState<SolicitacaoResumo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);

  const [criarAberto, setCriarAberto] = useState(false);
  const [detalheId, setDetalheId] = useState<number | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(false);
    try {
      const [resumoDados, recentesDados] = await Promise.all([
        solicitacoesApi.resumo(),
        solicitacoesApi.recentes(),
      ]);
      setResumo(resumoDados);
      setRecentes(recentesDados.itens);
    } catch (e) {
      setErro(true);
      toast.error(
        e instanceof ApiError ? e.message : "Falha ao carregar o dashboard.",
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            Dashboard
          </h1>
          <p className="text-muted-foreground">
            Visão gerencial das solicitações de compra.
          </p>
        </div>
        <Button variant="accent" onClick={() => setCriarAberto(true)}>
          <Plus className="h-4 w-4" />
          Nova solicitação
        </Button>
      </div>

      <KpiCards resumo={resumo} carregando={carregando} />

      {/* Bônus analítico: segunda linha de cards financeiros */}
      {!erro && <InsightsFinanceiros resumo={resumo} carregando={carregando} />}

      <Card className="overflow-hidden">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-border/60">
          <div className="space-y-0.5">
            <CardTitle>Últimas solicitações</CardTitle>
            <p className="text-sm text-muted-foreground">
              Os 5 registros mais recentes.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/solicitacoes")}
          >
            Ver todas
            <ArrowRight className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {erro ? (
            <EstadoErro onTentar={() => void carregar()} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-6">Título</TableHead>
                  <TableHead>Setor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Data</TableHead>
                  <TableHead className="w-10 pr-6" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {carregando ? (
                  <LinhasSkeleton />
                ) : recentes.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell
                      colSpan={5}
                      className="py-12 text-center text-muted-foreground"
                    >
                      Nenhuma solicitação cadastrada ainda.
                    </TableCell>
                  </TableRow>
                ) : (
                  recentes.map((s) => (
                    <TableRow
                      key={s.id}
                      className="group cursor-pointer"
                      onClick={() => setDetalheId(s.id)}
                    >
                      <TableCell className="pl-6 font-medium">
                        {s.titulo}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {s.setor}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={s.status} />
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {formatarData(s.criado_em)}
                      </TableCell>
                      <TableCell className="pr-6 text-right">
                        <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground/40 transition-all group-hover:translate-x-0.5 group-hover:text-foreground" />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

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

function LinhasSkeleton() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <TableRow key={i} className="hover:bg-transparent">
          <TableCell className="pl-6"><Skeleton className="h-4 w-40" /></TableCell>
          <TableCell><Skeleton className="h-4 w-20" /></TableCell>
          <TableCell><Skeleton className="h-5 w-24 rounded-full" /></TableCell>
          <TableCell className="text-right"><Skeleton className="ml-auto h-4 w-20" /></TableCell>
          <TableCell className="pr-6" />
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
