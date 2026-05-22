import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { toast } from "sonner";

import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

/** Cabeçalho principal: marca, nome do usuário ativo e ação de saída. */
export function Header() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const [saindo, setSaindo] = useState(false);

  async function handleLogout() {
    setSaindo(true);
    await logout();
    toast.success("Sessão encerrada.");
    navigate("/login", { replace: true });
  }

  // O primeiro nome deixa o cumprimento mais natural ("Olá, Maria").
  const primeiroNome = usuario?.nome.split(" ")[0] ?? "";

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="container flex h-16 items-center justify-between gap-4 px-4">
        <Logo />
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-muted-foreground sm:inline">
            Olá, <span className="font-medium text-foreground">{primeiroNome}</span>
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            disabled={saindo}
          >
            <LogOut className="h-4 w-4" />
            Sair
          </Button>
        </div>
      </div>
    </header>
  );
}
