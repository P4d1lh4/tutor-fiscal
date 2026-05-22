import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { api, ApiError } from "@/lib/api";
import type { Usuario } from "@/types";

interface AuthContextValor {
  usuario: Usuario | null;
  carregando: boolean; // verificação inicial de sessão em andamento
  login: (email: string, senha: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValor | undefined>(undefined);

/**
 * Provê o estado de autenticação para toda a árvore.
 *
 * Optamos por Context API + useState (sem Redux/Zustand): o estado global do
 * app resume-se ao usuário logado, o que não justifica uma lib de estado.
 * Ao montar, consultamos /auth/me para reidratar a sessão (o cookie httpOnly
 * é a fonte da verdade — o frontend não persiste credenciais).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const dados = await api.post<Usuario>("/auth/me");
        if (ativo) setUsuario(dados);
      } catch {
        // Sem sessão válida: segue como não autenticado.
        if (ativo) setUsuario(null);
      } finally {
        if (ativo) setCarregando(false);
      }
    })();
    return () => {
      ativo = false;
    };
  }, []);

  const login = useCallback(async (email: string, senha: string) => {
    // Deixa o ApiError propagar para a tela de login tratar a mensagem.
    const dados = await api.post<Usuario>("/auth/login", { email, senha });
    setUsuario(dados);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch (erro) {
      // Mesmo que a chamada falhe, limpamos o estado local.
      if (!(erro instanceof ApiError)) throw erro;
    } finally {
      setUsuario(null);
    }
  }, []);

  const valor = useMemo(
    () => ({ usuario, carregando, login, logout }),
    [usuario, carregando, login, logout],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValor {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth deve ser usado dentro de <AuthProvider>");
  }
  return ctx;
}
