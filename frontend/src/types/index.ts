/**
 * Contratos de tipos da API (TypeScript estrito, sem uso de `any`).
 * Espelham exatamente o envelope e os modelos retornados pelo backend PHP.
 */

export type Prioridade = "baixa" | "media" | "alta";
export type StatusSolicitacao = "pendente" | "aprovada" | "rejeitada";
export type AcaoDecisao = "aprovar" | "rejeitar";

/** Envelope de resposta padronizado da API. */
export type ApiResposta<T> =
  | { ok: true; dados: T }
  | { ok: false; erro: string; campos?: Record<string, string> };

export interface Usuario {
  id: number;
  nome: string;
  email: string;
}

/** Linha resumida (listagens e dashboard). */
export interface SolicitacaoResumo {
  id: number;
  titulo: string;
  setor: string;
  prioridade: Prioridade;
  status: StatusSolicitacao;
  criado_em: string;
  /** Justificativa preenchida na rejeição (null nos demais status). */
  justificativa_decisao?: string | null;
  /** Quantidade de itens vinculados à solicitação. */
  total_itens?: number;
  /** Descrição do primeiro item (resumo curto para o card do Kanban). */
  primeiro_item?: string | null;
}

export interface SolicitacaoItem {
  id: number;
  descricao: string;
  quantidade: number;
  preco_estimado: number;
}

/** Modelo completo (detalhe), incluindo itens vinculados. */
export interface SolicitacaoDetalhe extends SolicitacaoResumo {
  justificativa_decisao: string | null;
  criado_por: number;
  itens: SolicitacaoItem[];
}

/** Insights financeiros agregados (bônus analítico do Dashboard). */
export interface ResumoFinanceiro {
  valor_aprovado: number;
  valor_pendente: number;
  valor_rejeitada: number;
  valor_total: number;
  volume_itens: number;
}

export interface ResumoKpis {
  total: number;
  pendente: number;
  aprovada: number;
  rejeitada: number;
  financeiro: ResumoFinanceiro;
}

export interface ListagemPaginada {
  itens: SolicitacaoResumo[];
  total: number;
  pagina: number;
  porPagina: number;
  totalPaginas: number;
}
