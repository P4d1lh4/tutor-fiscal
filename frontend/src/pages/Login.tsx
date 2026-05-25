import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";

const loginSchema = z.object({
  email: z.string().min(1, "Informe seu e-mail.").email("E-mail inválido."),
  senha: z.string().min(1, "Informe sua senha."),
});

type LoginForm = z.infer<typeof loginSchema>;

/** Marca Tutor Fiscal — quadrado recortado + acento limão + ícone de upload. */
function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden>
      <path
        d="M 12 4 H 88 A 8 8 0 0 1 96 12 V 88 A 8 8 0 0 1 88 96 H 56 A 4 4 0 0 1 52 92 V 56 A 4 4 0 0 1 56 52 H 12 A 8 8 0 0 1 4 44 V 12 A 8 8 0 0 1 12 4 Z"
        fill="#024019"
      />
      <rect x="6" y="58" width="38" height="38" fill="#B3EF3F" />
      <path d="M 17 84 L 33 68 M 21 68 H 33 V 80" stroke="#0B1410" strokeWidth="4.5" />
    </svg>
  );
}

const STATS = [
  { valor: "1.2k+", rotulo: "solicitações/mês" },
  { valor: "38min", rotulo: "tempo médio decisão" },
  { valor: "99.97%", rotulo: "uptime" },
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
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;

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
        <div className="relative flex items-center gap-3">
          <LogoMark className="h-[42px] w-[42px]" />
          <div className="flex flex-col leading-none">
            <span className="text-[17px] font-semibold tracking-[-0.255px]">
              Tutor Fiscal
            </span>
            <span className="mt-[3px] text-[11.5px] uppercase tracking-[0.575px] opacity-65">
              Cursos e Sistemas
            </span>
          </div>
        </div>

        {/* Mensagem central */}
        <div className="relative flex max-w-[460px] flex-1 flex-col justify-center">
          <div className="mb-7 flex h-[30px] w-fit items-center gap-[10px] border border-white/10 bg-white/[0.07] py-[5px] pl-[6px] pr-[10px] text-[12px] text-white/85">
            <span className="bg-accent px-2 py-[2px] text-[10.5px] font-semibold tracking-[0.42px] text-accent-foreground">
              NOVO
            </span>
            Módulo de Compras v2 · integração com NFe
          </div>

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

          <div className="mt-11 grid grid-cols-3 gap-px border border-white/[0.08] bg-white/[0.08]">
            {STATS.map((s) => (
              <div key={s.rotulo} className="bg-[rgba(2,24,13,0.4)] px-4 py-[14px]">
                <div className="text-[22px] font-[580] tracking-[-0.44px]">
                  {s.valor}
                </div>
                <div className="mt-[2px] text-[11.5px] text-white/55">
                  {s.rotulo}
                </div>
              </div>
            ))}
          </div>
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
          <div className="mb-6 flex items-center gap-3 sm:mb-8 lg:hidden">
            <LogoMark className="h-10 w-10" />
            <span className="text-[17px] font-semibold tracking-[-0.255px] text-[#02180D]">
              Tutor Fiscal
            </span>
          </div>

          <h2 className="mb-[6px] text-2xl font-semibold tracking-[-0.75px] text-[#02180D] sm:text-[30px]">
            Acessar painel
          </h2>
          <p className="mb-6 text-sm text-muted-foreground sm:mb-[30px] sm:text-[14.5px]">
            Entre com suas credenciais corporativas para continuar.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            {/* E-mail */}
            <label className="mb-4 block">
              <span className="mb-[6px] block text-[13px] font-[540] tracking-[-0.065px] text-secondary-foreground">
                E-mail corporativo
              </span>
              <span className="flex h-[46px] items-center border border-input bg-card transition-colors focus-within:border-primary/60 focus-within:ring-1 focus-within:ring-primary/20">
                <Mail className="ml-3 h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                <input
                  type="email"
                  autoComplete="email"
                  autoFocus
                  placeholder="voce@tutorfiscal.com.br"
                  className="h-full flex-1 bg-transparent px-[10px] pr-[14px] text-[14px] tracking-[-0.07px] outline-none placeholder:text-muted-foreground"
                  {...register("email")}
                />
              </span>
              {errors.email && (
                <span className="mt-[6px] block text-[12px] text-destructive">
                  {errors.email.message}
                </span>
              )}
            </label>

            {/* Senha */}
            <label className="mb-7 block">
              <span className="mb-[6px] block text-[13px] font-[540] tracking-[-0.065px] text-secondary-foreground">
                Senha
              </span>
              <span className="flex h-[46px] items-center border border-input bg-card transition-colors focus-within:border-primary/60 focus-within:ring-1 focus-within:ring-primary/20">
                <Lock className="ml-3 h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                <input
                  type={mostrarSenha ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Digite sua senha"
                  className="h-full flex-1 bg-transparent px-[10px] pr-1 text-[14px] tracking-[-0.07px] outline-none placeholder:text-muted-foreground"
                  {...register("senha")}
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha((v) => !v)}
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                  className="mr-[6px] flex h-6 w-7 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                >
                  {mostrarSenha ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </span>
              {errors.senha && (
                <span className="mt-[6px] block text-[12px] text-destructive">
                  {errors.senha.message}
                </span>
              )}
            </label>

            {/* CTA */}
            <button
              type="submit"
              disabled={enviando}
              className="flex h-[46px] w-full items-center justify-center gap-2 bg-primary px-5 text-[15px] font-[540] tracking-[-0.075px] text-primary-foreground transition-opacity hover:opacity-95 disabled:opacity-70"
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
            </button>
          </form>

          {/* Selo de segurança */}
          <div className="mt-7 flex items-center gap-2 border-t border-border pt-[22px] text-[12.5px] text-muted-foreground">
            <Lock className="h-[13px] w-[13px] shrink-0" strokeWidth={1.75} />
            Conexão criptografada · sessão PHP segura · Auditoria LGPD
          </div>
        </div>
      </main>
    </div>
  );
}
