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

export interface ResumoKpis {
  total: number;
  pendente: number;
  aprovada: number;
  rejeitada: number;
}

export interface ListagemPaginada {
  itens: SolicitacaoResumo[];
  total: number;
  pagina: number;
  porPagina: number;
  totalPaginas: number;
}
