import { Outlet } from "react-router-dom";

import { Header } from "@/components/Header";

/** Layout das telas autenticadas: cabeçalho fixo + conteúdo. */
export function AppLayout() {
  return (
    <div className="min-h-screen bg-secondary/30">
      <Header />
      <main className="container px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
