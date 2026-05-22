import { api } from "@/lib/api";
import type {
  AcaoDecisao,
  ListagemPaginada,
  ResumoKpis,
  SolicitacaoDetalhe,
  SolicitacaoResumo,
  StatusSolicitacao,
} from "@/types";
import type { CriarSolicitacaoForm } from "@/schemas/solicitacao";

/** Funções de acesso ao domínio "solicitações". */
export const solicitacoesApi = {
  resumo: () => api.post<ResumoKpis>("/solicitacao/resumo"),

  recentes: () =>
    api.post<{ itens: SolicitacaoResumo[] }>("/solicitacao/listar", {
      recentes: 1,
    }),

  listar: (params: { pagina: number; busca?: string; status?: StatusSolicitacao | "" }) =>
    api.post<ListagemPaginada>("/solicitacao/listar", {
      pagina: params.pagina,
      busca: params.busca || undefined,
      status: params.status || undefined,
    }),

  obter: (id: number) =>
    api.post<SolicitacaoDetalhe>("/solicitacao/obter", { id }),

  criar: (dados: CriarSolicitacaoForm) =>
    api.post<SolicitacaoDetalhe>("/solicitacao/criar", {
      titulo: dados.titulo,
      setor: dados.setor,
      prioridade: dados.prioridade,
      // O array de itens é serializado como JSON dentro do FormData.
      itens: JSON.stringify(dados.itens),
    }),

  decidir: (id: number, acao: AcaoDecisao, justificativa?: string) =>
    api.post<SolicitacaoDetalhe>("/solicitacao/decidir", {
      id,
      acao,
      justificativa: justificativa || undefined,
    }),
};

export const ROTULO_PRIORIDADE: Record<string, string> = {
  baixa: "Baixa",
  media: "Média",
  alta: "Alta",
};
