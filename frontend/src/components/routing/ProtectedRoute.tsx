import { Navigate, Outlet } from "react-router-dom";
import { Loader2 } from "lucide-react";

import { useAuth } from "@/context/AuthContext";

/**
 * Barreira de rota autenticada. Enquanto a sessão é verificada, exibe um
 * carregando; sem usuário, redireciona para /login.
 */
export function ProtectedRoute() {
  const { usuario, carregando } = useAuth();

  if (carregando) {
    return <TelaCarregando />;
  }

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

/**
 * Rota pública para usuários NÃO autenticados (tela de login). Usuários já
 * logados são "blindados" e redirecionados ao Dashboard.
 */
export function PublicOnlyRoute() {
  const { usuario, carregando } = useAuth();

  if (carregando) {
    return <TelaCarregando />;
  }

  if (usuario) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

function TelaCarregando() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
    </div>
  );
}
