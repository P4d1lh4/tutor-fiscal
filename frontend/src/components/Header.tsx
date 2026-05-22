import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { ClipboardList, LayoutDashboard, LogOut } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";

import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

interface ItemNav {
  to: string;
  label: string;
  icone: LucideIcon;
}

const NAV: ItemNav[] = [
  { to: "/dashboard", label: "Dashboard", icone: LayoutDashboard },
  { to: "/solicitacoes", label: "Solicitações", icone: ClipboardList },
];

/** Links de navegação primária (reutilizado no desktop e na barra mobile). */
function NavLinks() {
  return (
    <nav className="flex items-center gap-1">
      {NAV.map(({ to, label, icone: Icone }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )
          }
        >
          <Icone className="h-4 w-4" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

/** Cabeçalho principal: marca, navegação, usuário ativo e ação de saída. */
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

  const primeiroNome = usuario?.nome.split(" ")[0] ?? "";
  const iniciais =
    usuario?.nome
      .split(" ")
      .map((parte) => parte[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() ?? "";

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="container flex h-16 items-center gap-4 px-4">
        <Logo />

        <div className="mx-1 hidden h-6 w-px bg-border md:block" aria-hidden />
        <div className="hidden md:block">
          <NavLinks />
        </div>

        <div className="ml-auto flex items-center gap-3">
          <div className="hidden items-center gap-2.5 sm:flex">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
              {iniciais}
            </span>
            <div className="leading-tight">
              <span className="block text-sm font-medium text-foreground">
                {primeiroNome}
              </span>
              <span className="block max-w-[12rem] truncate text-xs text-muted-foreground">
                {usuario?.email}
              </span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            disabled={saindo}
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sair</span>
          </Button>
        </div>
      </div>

      {/* Navegação em barra própria no mobile */}
      <div className="border-t border-border/70 px-3 py-2 md:hidden">
        <NavLinks />
      </div>
    </header>
  );
}
