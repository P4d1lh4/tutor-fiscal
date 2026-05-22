import { z } from "zod";

/**
 * Schema de criação de solicitação (client-side). É revalidado no servidor.
 * Os campos numéricos chegam como string dos inputs e são coeridos.
 */
export const itemSchema = z.object({
  descricao: z
    .string()
    .trim()
    .min(1, "Descrição obrigatória.")
    .max(120, "Máximo de 120 caracteres."),
  quantidade: z.coerce
    .number({ invalid_type_error: "Informe um número." })
    .positive("Deve ser maior que zero."),
  preco_estimado: z.coerce
    .number({ invalid_type_error: "Informe um número." })
    .min(0, "Não pode ser negativo."),
});

export const criarSolicitacaoSchema = z.object({
  titulo: z
    .string()
    .trim()
    .min(1, "Título obrigatório.")
    .max(120, "Máximo de 120 caracteres."),
  setor: z
    .string()
    .trim()
    .min(1, "Setor obrigatório.")
    .max(60, "Máximo de 60 caracteres."),
  prioridade: z.enum(["baixa", "media", "alta"], {
    errorMap: () => ({ message: "Selecione a prioridade." }),
  }),
  itens: z.array(itemSchema).min(1, "Inclua ao menos 1 item."),
});

export type CriarSolicitacaoForm = z.infer<typeof criarSolicitacaoSchema>;
