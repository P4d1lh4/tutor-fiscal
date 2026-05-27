import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

const loginSchema = z.object({
  email: z.string().min(1, "Informe seu e-mail.").email("E-mail inválido."),
  senha: z.string().min(1, "Informe sua senha."),
});

type LoginForm = z.infer<typeof loginSchema>;

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [enviando, setEnviando] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", senha: "" },
  });

  async function onSubmit(valores: LoginForm) {
    setEnviando(true);
    try {
      await login(valores.email, valores.senha);
      toast.success("Bem-vindo(a) de volta!");
      navigate("/dashboard", { replace: true });
    } catch (erro) {
      const mensagem =
        erro instanceof ApiError
          ? erro.message
          : "Não foi possível entrar. Tente novamente.";
      toast.error(mensagem);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-screen font-sans lg:grid lg:grid-cols-[52fr_48fr]">
      {/* ───────────────── Painel de marca ───────────────── */}
      <aside
        className="relative hidden flex-col justify-between overflow-hidden px-14 py-[52px] text-white lg:flex"
        style={{
          backgroundImage:
            "radial-gradient(at 100% 0%, #0A5028 0%, #024019 35%, #02180D 100%)",
        }}
      >
        {/* Malha sutil */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        {/* Brilho limão */}
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-48 -left-44 h-[520px] w-[520px]"
          style={{
            backgroundImage:
              "radial-gradient(circle, rgba(179,239,63,0.13) 0%, rgba(0,0,0,0) 60%)",
          }}
        />

        {/* Logo */}
        <div className="relative">
          <Logo tone="inverse" />
        </div>

        {/* Mensagem central */}
        <div className="relative flex max-w-[460px] flex-1 flex-col justify-center">
          <h1 className="mb-[18px] text-[46px] font-[580] leading-[47.84px] tracking-[-1.15px]">
            Compras com
            <br />
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage:
                  "linear-gradient(120deg, #B3EF3F 0%, #DAFF9E 100%)",
              }}
            >
              fluxo decisório
            </span>{" "}
            auditável.
          </h1>

          <p className="max-w-[420px] text-[16px] leading-[24.8px] text-white/70">
            Centralize solicitações, aprovações e relatórios fiscais em um único
            painel pensado para gestores que prezam por governança.
          </p>
        </div>

        {/* Rodapé */}
        <div className="relative text-[12px] text-white/50">
          © 2026 Tutor Fiscal · Todos os direitos reservados
        </div>
      </aside>

      {/* ───────────────── Painel do formulário ───────────────── */}
      <main className="relative flex min-h-screen items-center justify-center bg-card px-4 py-8 sm:p-6 lg:p-14">
        <div className="w-full max-w-[380px] animate-fade-up">
          {/* Logo no topo (mobile) */}
          <div className="mb-6 sm:mb-8 lg:hidden">
            <Logo />
          </div>

          <h2 className="mb-[6px] text-2xl font-semibold tracking-[-0.75px] text-[#02180D] sm:text-[30px]">
            Acessar painel
          </h2>
          <p className="mb-6 text-sm text-muted-foreground sm:mb-[30px] sm:text-[14.5px]">
            Entre com suas credenciais corporativas para continuar.
          </p>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-5">
              {/* E-mail */}
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>E-mail corporativo</FormLabel>
                    <div className="relative">
                      <Mail
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                        strokeWidth={1.75}
                      />
                      <FormControl>
                        <Input
                          type="email"
                          autoComplete="email"
                          autoFocus
                          placeholder="voce@tutorfiscal.com.br"
                          className="h-[46px] pl-10"
                          {...field}
                        />
                      </FormControl>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Senha */}
              <FormField
                control={form.control}
                name="senha"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Senha</FormLabel>
                    <div className="relative">
                      <Lock
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                        strokeWidth={1.75}
                      />
                      <FormControl>
                        <Input
                          type={mostrarSenha ? "text" : "password"}
                          autoComplete="current-password"
                          placeholder="Digite sua senha"
                          className="h-[46px] pl-10 pr-10"
                          {...field}
                        />
                      </FormControl>
                      <button
                        type="button"
                        onClick={() => setMostrarSenha((v) => !v)}
                        aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                        className="absolute right-2 top-1/2 flex h-6 w-7 -translate-y-1/2 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {mostrarSenha ? (
                          <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                        ) : (
                          <Eye className="h-4 w-4" strokeWidth={1.75} />
                        )}
                      </button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* CTA */}
              <Button
                type="submit"
                disabled={enviando}
                className="h-[46px] w-full text-[15px]"
              >
                {enviando ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Entrando...
                  </>
                ) : (
                  <>
                    Entrar no painel
                    <ArrowRight className="h-[17px] w-[17px]" strokeWidth={1.75} />
                  </>
                )}
              </Button>
            </form>
          </Form>

          {/* Selo de segurança */}
          <div className="mt-7 flex items-center gap-2 border-t border-border pt-[22px] text-[12.5px] text-muted-foreground">
            <Lock className="h-[13px] w-[13px] shrink-0" strokeWidth={1.75} />
            Sessão protegida por cookie httpOnly · regeneração de ID no login
          </div>
        </div>
      </main>
    </div>
  );
}
