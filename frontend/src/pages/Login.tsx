import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  BarChart3,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import { toast } from "sonner";

import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";

const loginSchema = z.object({
  email: z.string().min(1, "Informe seu e-mail.").email("E-mail inválido."),
  senha: z.string().min(1, "Informe sua senha."),
});

type LoginForm = z.infer<typeof loginSchema>;

const DESTAQUES = [
  { icone: BarChart3, texto: "Dashboard analítico de compras em tempo real" },
  { icone: Workflow, texto: "Fluxo de aprovação e rejeição rastreável" },
  { icone: ShieldCheck, texto: "Sessões seguras e dados protegidos" },
];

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
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Painel de marca — visível em telas grandes */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-primary-foreground lg:flex">
        {/* Brilho decorativo sutil */}
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-accent/20 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-16 h-72 w-72 rounded-full bg-primary-foreground/5 blur-3xl"
          aria-hidden
        />

        <Logo tone="inverse" />

        <div className="relative space-y-8">
          <div className="space-y-3">
            <h1 className="text-4xl font-bold leading-tight tracking-tight">
              Gestão fiscal de
              <br />
              alta performance.
            </h1>
            <p className="max-w-md text-primary-foreground/70">
              Centralize, analise e decida sobre suas compras com clareza e
              segurança — tudo em um só lugar.
            </p>
          </div>

          <ul className="space-y-4">
            {DESTAQUES.map(({ icone: Icone, texto }) => (
              <li key={texto} className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-foreground/10">
                  <Icone className="h-4 w-4 text-accent" />
                </span>
                <span className="text-sm text-primary-foreground/90">{texto}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-primary-foreground/50">
          © {new Date().getFullYear()} Tutor Fiscal · Módulo de Compras
        </p>
      </aside>

      {/* Painel do formulário */}
      <main className="flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-md animate-fade-up">
          {/* Logo no topo para mobile (painel de marca fica oculto) */}
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo />
          </div>

          <Card className="border-border/60 shadow-sm">
            <CardHeader className="space-y-1.5">
              <CardTitle className="text-2xl">Acesse sua conta</CardTitle>
              <CardDescription>
                Entre com suas credenciais para continuar.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-4"
                  noValidate
                >
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>E-mail</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                              type="email"
                              placeholder="voce@empresa.com.br"
                              autoComplete="email"
                              autoFocus
                              className="pl-9"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="senha"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Senha</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                              type={mostrarSenha ? "text" : "password"}
                              placeholder="••••••••"
                              autoComplete="current-password"
                              className="px-9"
                              {...field}
                            />
                            <button
                              type="button"
                              onClick={() => setMostrarSenha((v) => !v)}
                              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              aria-label={
                                mostrarSenha ? "Ocultar senha" : "Mostrar senha"
                              }
                            >
                              {mostrarSenha ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" className="w-full" disabled={enviando}>
                    {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
                    {enviando ? "Entrando..." : "Entrar"}
                  </Button>
                </form>
              </Form>

              {/* Dica de acesso para avaliação (usuário seed) */}
              <div className="mt-6 rounded-lg border border-dashed border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">
                  Ambiente de demonstração
                </span>
                <br />
                maria@tutorfiscal.com.br · senha123
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
