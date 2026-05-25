import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/StatusBadge";
import { ConfirmarDecisao } from "@/components/solicitacao/ConfirmarDecisao";
import { ROTULO_PRIORIDADE, solicitacoesApi } from "@/lib/solicitacoes";
import { ApiError } from "@/lib/api";
import { cn, formatarData, formatarMoeda } from "@/lib/utils";
import type { AcaoDecisao, SolicitacaoDetalhe } from "@/types";

interface Props {
  id: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDecidido: () => void;
}

export function DetalheSolicitacaoDialog({
  id,
  open,
  onOpenChange,
  onDecidido,
}: Props) {
  const [carregando, setCarregando] = useState(false);
  const [solicitacao, setSolicitacao] = useState<SolicitacaoDetalhe | null>(null);
  const [decidindo, setDecidindo] = useState(false);

  useEffect(() => {
    if (!open || id === null) {
      return;
    }
    let ativo = true;
    setCarregando(true);
    setSolicitacao(null);
    solicitacoesApi
      .obter(id)
      .then((dados) => {
        if (ativo) setSolicitacao(dados);
      })
      .catch((erro) => {
        toast.error(
          erro instanceof ApiError ? erro.message : "Falha ao carregar detalhes.",
        );
        onOpenChange(false);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [id, open, onOpenChange]);

  async function decidir(acao: AcaoDecisao, justificativa?: string) {
    if (id === null) return;
    setDecidindo(true);
    try {
      const atualizada = await solicitacoesApi.decidir(id, acao, justificativa);
      setSolicitacao(atualizada);
      toast.success(
        acao === "aprovar" ? "Solicitação aprovada." : "Solicitação rejeitada.",
      );
      onDecidido();
    } catch (erro) {
      toast.error(
        erro instanceof ApiError ? erro.message : "Falha ao registrar a decisão.",
      );
    } finally {
      setDecidindo(false);
    }
  }

  const total =
    solicitacao?.itens.reduce(
      (soma, item) => soma + item.quantidade * item.preco_estimado,
      0,
    ) ?? 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Detalhes da solicitação</DialogTitle>
          <DialogDescription>
            Panorama geral e itens vinculados.
          </DialogDescription>
        </DialogHeader>

        {carregando || !solicitacao ? (
          <DetalheSkeleton />
        ) : (
          <div className="space-y-5">
            <div className="space-y-3">
              <div className="flex flex-col-reverse items-start gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                <h3 className="text-base font-semibold leading-snug sm:text-lg">
                  {solicitacao.titulo}
                </h3>
                <StatusBadge status={solicitacao.status} />
              </div>
              <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border text-sm sm:grid-cols-4">
                <Campo rotulo="Setor" valor={solicitacao.setor} />
                <Campo
                  rotulo="Prioridade"
                  valor={ROTULO_PRIORIDADE[solicitacao.prioridade]}
                />
                <Campo
                  rotulo="Criada em"
                  valor={formatarData(solicitacao.criado_em)}
                />
                <Campo
                  rotulo="Total estimado"
                  valor={formatarMoeda(total)}
                  destaque
                />
              </dl>
              {solicitacao.status === "rejeitada" &&
                solicitacao.justificativa_decisao && (
                  <div className="rounded-lg border border-status-rejeitada/30 bg-status-rejeitada/5 p-3 text-sm">
                    <span className="font-medium text-status-rejeitada">
                      Justificativa da rejeição:{" "}
                    </span>
                    {solicitacao.justificativa_decisao}
                  </div>
                )}
            </div>

            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-3 sm:pl-4">Descrição</TableHead>
                    <TableHead className="text-right">Qtd.</TableHead>
                    <TableHead className="hidden text-right sm:table-cell">
                      Preço unit.
                    </TableHead>
                    <TableHead className="pr-3 text-right sm:pr-4">
                      Subtotal
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {solicitacao.itens.map((item) => (
                    <TableRow key={item.id} className="hover:bg-transparent">
                      <TableCell className="pl-3 font-medium sm:pl-4">
                        <div>{item.descricao}</div>
                        {/* Preço unitário inline no mobile */}
                        <div className="mt-0.5 text-xs tabular-nums text-muted-foreground sm:hidden">
                          un. {formatarMoeda(item.preco_estimado)}
                        </div>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {item.quantidade}
                      </TableCell>
                      <TableCell className="hidden text-right tabular-nums text-muted-foreground sm:table-cell">
                        {formatarMoeda(item.preco_estimado)}
                      </TableCell>
                      <TableCell className="pr-3 text-right tabular-nums sm:pr-4">
                        {formatarMoeda(item.quantidade * item.preco_estimado)}
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="border-t-2 bg-muted/40 hover:bg-muted/40">
                    <TableCell
                      colSpan={3}
                      className="pl-3 text-right font-medium text-muted-foreground sm:pl-4"
                    >
                      Total estimado
                    </TableCell>
                    <TableCell className="pr-3 text-right font-bold tabular-nums sm:pr-4">
                      {formatarMoeda(total)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>

            {/* Gatilhos de decisão expostos apenas se status = pendente */}
            {solicitacao.status === "pendente" && (
              <DialogFooter className="gap-2">
                <ConfirmarDecisao
                  acao="rejeitar"
                  enviando={decidindo}
                  onConfirmar={(justificativa) => decidir("rejeitar", justificativa)}
                >
                  <Button
                    variant="destructive"
                    disabled={decidindo}
                    className="w-full sm:w-auto"
                  >
                    <X className="h-4 w-4" />
                    Rejeitar
                  </Button>
                </ConfirmarDecisao>
                <ConfirmarDecisao
                  acao="aprovar"
                  enviando={decidindo}
                  onConfirmar={() => decidir("aprovar")}
                >
                  <Button
                    variant="default"
                    disabled={decidindo}
                    className="w-full sm:w-auto"
                  >
                    <Check className="h-4 w-4" />
                    Aprovar
                  </Button>
                </ConfirmarDecisao>
              </DialogFooter>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Campo({
  rotulo,
  valor,
  destaque,
}: {
  rotulo: string;
  valor: string;
  destaque?: boolean;
}) {
  return (
    <div className="bg-card p-3">
      <dt className="text-xs text-muted-foreground">{rotulo}</dt>
      <dd
        className={cn(
          "mt-0.5 font-semibold tabular-nums",
          destaque && "text-primary",
        )}
      >
        {valor}
      </dd>
    </div>
  );
}

function DetalheSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-6 w-2/3" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
      </div>
      <Skeleton className="h-32 w-full" />
    </div>
  );
}
