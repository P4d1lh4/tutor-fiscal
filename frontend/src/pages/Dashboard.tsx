import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { PipelineHeader } from "@/components/dashboard/PipelineHeader";
import { KpiCards } from "@/components/dashboard/KpiCards";
import {
  PipelineKanban,
  type DadosColuna,
  type EstagioPipeline,
} from "@/components/dashboard/PipelineKanban";
import { PipelineFunil } from "@/components/dashboard/PipelineFunil";
import { PipelineAtividade } from "@/components/dashboard/PipelineAtividade";
import { CriarSolicitacaoDialog } from "@/components/solicitacao/CriarSolicitacaoDialog";
import { DetalheSolicitacaoDialog } from "@/components/solicitacao/DetalheSolicitacaoDialog";
import { solicitacoesApi } from "@/lib/solicitacoes";
import { ApiError } from "@/lib/api";
import type {
  ResumoKpis,
  SolicitacaoResumo,
  StatusSolicitacao,
} from "@/types";

type ColunasKanban = Partial<Record<EstagioPipeline, DadosColuna>>;

const STATUS_KANBAN: StatusSolicitacao[] = ["pendente", "aprovada", "rejeitada"];

export function Dashboard() {
  const [resumo, setResumo] = useState<ResumoKpis | null>(null);
  const [colunas, setColunas] = useState<ColunasKanban | null>(null);
  const [recentes, setRecentes] = useState<SolicitacaoResumo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);

  const [criarAberto, setCriarAberto] = useState(false);
  const [detalheId, setDetalheId] = useState<number | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(false);
    try {
      const [resumoDados, recentesDados, ...paginas] = await Promise.all([
        solicitacoesApi.resumo(),
        solicitacoesApi.recentes(),
        ...STATUS_KANBAN.map((status) =>
          solicitacoesApi.listar({ pagina: 1, status }),
        ),
      ]);
      setResumo(resumoDados);
      setRecentes(recentesDados.itens);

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
    // Quebra do `container` do AppLayout (max 1400px) — o quadro com 5
    // colunas + sidebar precisa de mais respiro em telas largas. Mantém um
    // teto de 1600px no conteúdo para não esticar demais em ultrawide.
    // Em mobile, ficamos dentro do container (sem breakout) para evitar
    // overflow lateral em telas estreitas.
    <div className="md:mx-[calc(50%-50vw)] md:w-screen md:px-6 xl:px-8">
      <div className="mx-auto max-w-[1600px] space-y-5 sm:space-y-6">
        <PipelineHeader onNova={() => setCriarAberto(true)} />

        <KpiCards resumo={resumo} carregando={carregando} />

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
          <PipelineKanban
            dados={colunas}
            carregando={carregando}
            erro={erro}
            onAbrir={(id) => setDetalheId(id)}
            // Botões inline de Aprovar/Rejeitar abrem o detalhe — a
            // confirmação (com justificativa, quando aplicável) acontece lá.
            onDecidir={(id) => setDetalheId(id)}
            onTentar={() => void carregar()}
          />

          <aside className="flex flex-col gap-4">
            <PipelineFunil resumo={resumo} carregando={carregando} />
            <PipelineAtividade
              itens={recentes}
              carregando={carregando}
              onAbrir={(id) => setDetalheId(id)}
            />
          </aside>
        </div>
      </div>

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
