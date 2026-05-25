import { Outlet } from "react-router-dom";

import { Header } from "@/components/Header";

/** Layout das telas autenticadas: cabeçalho fixo + conteúdo. */
export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="container flex-1 py-4 sm:py-6 md:py-8">
        <div className="animate-fade-up">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
