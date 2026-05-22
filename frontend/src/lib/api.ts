import type { ApiResposta } from "@/types";

const BASE_URL = import.meta.env.VITE_API_URL ?? "/api";

/**
 * Erro de API com mensagem amigável e, opcionalmente, erros por campo
 * (para destacar inputs específicos no formulário).
 */
export class ApiError extends Error {
  readonly status: number;
  readonly campos?: Record<string, string>;

  constructor(message: string, status: number, campos?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.campos = campos;
  }
}

/** Converte um objeto simples em FormData. */
function paraFormData(dados: Record<string, string | number | undefined>): FormData {
  const form = new FormData();
  for (const [chave, valor] of Object.entries(dados)) {
    if (valor !== undefined) {
      form.append(chave, String(valor));
    }
  }
  return form;
}

/**
 * Cliente HTTP central — usa exclusivamente a API nativa `fetch`.
 *
 * Toda comunicação é POST com FormData (mapeada para JSON no backend).
 * `credentials: "include"` garante o envio do cookie de sessão.
 */
async function post<T>(
  rota: string,
  dados: Record<string, string | number | undefined> = {},
): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(`${BASE_URL}${rota}`, {
      method: "POST",
      body: paraFormData(dados),
      credentials: "include",
      headers: { "X-Requested-With": "XMLHttpRequest" },
    });
  } catch {
    throw new ApiError("Falha de conexão com o servidor.", 0);
  }

  let corpo: ApiResposta<T>;
  try {
    corpo = (await resposta.json()) as ApiResposta<T>;
  } catch {
    throw new ApiError("Resposta inválida do servidor.", resposta.status);
  }

  if (!corpo.ok) {
    throw new ApiError(corpo.erro, resposta.status, corpo.campos);
  }

  return corpo.dados;
}

export const api = { post };
