import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  criarSolicitacaoSchema,
  type CriarSolicitacaoForm,
} from "@/schemas/solicitacao";
import { solicitacoesApi } from "@/lib/solicitacoes";
import { ApiError } from "@/lib/api";
import { formatarMoeda } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCriado: () => void;
}

const ITEM_VAZIO = { descricao: "", quantidade: 1, preco_estimado: 0 };

export function CriarSolicitacaoDialog({ open, onOpenChange, onCriado }: Props) {
  const [enviando, setEnviando] = useState(false);

  const form = useForm<CriarSolicitacaoForm>({
    resolver: zodResolver(criarSolicitacaoSchema),
    defaultValues: {
      titulo: "",
      setor: "",
      prioridade: "media",
      itens: [{ ...ITEM_VAZIO }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "itens",
  });

  // Prévia do total estimado, recalculada conforme o usuário digita.
  const itensObservados = form.watch("itens");
  const totalEstimado = (itensObservados ?? []).reduce((soma, item) => {
    const quantidade = Number(item?.quantidade) || 0;
    const preco = Number(item?.preco_estimado) || 0;
    return soma + quantidade * preco;
  }, 0);

  function fechar(aberto: boolean) {
    if (!aberto) form.reset();
    onOpenChange(aberto);
  }

  async function onSubmit(valores: CriarSolicitacaoForm) {
    setEnviando(true);
    try {
      await solicitacoesApi.criar(valores);
      toast.success("Solicitação criada com sucesso!");
      form.reset();
      onOpenChange(false);
      onCriado();
    } catch (erro) {
      if (erro instanceof ApiError && erro.campos) {
        // Mapeia erros de campo do servidor para o formulário (ex.: itens.0.descricao).
        for (const [campo, mensagem] of Object.entries(erro.campos)) {
          form.setError(campo as keyof CriarSolicitacaoForm, { message: mensagem });
        }
      }
      toast.error(
        erro instanceof ApiError ? erro.message : "Falha ao criar solicitação.",
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={fechar}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Nova solicitação de compra</DialogTitle>
          <DialogDescription>
            Preencha os dados e adicione ao menos um item.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="titulo"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Título</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex.: Compra de toner" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="setor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Setor</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex.: TI" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="prioridade"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prioridade</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="baixa">Baixa</SelectItem>
                        <SelectItem value="media">Média</SelectItem>
                        <SelectItem value="alta">Alta</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Malha dinâmica de itens */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <FormLabel>Itens</FormLabel>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append({ ...ITEM_VAZIO })}
                >
                  <Plus className="h-4 w-4" />
                  Adicionar item
                </Button>
              </div>

              {form.formState.errors.itens?.root && (
                <p className="text-sm font-medium text-destructive">
                  {form.formState.errors.itens.root.message}
                </p>
              )}

              <div className="space-y-3">
                {fields.map((item, index) => (
                  <div
                    key={item.id}
                    className="space-y-3 rounded-lg border bg-muted/30 p-3"
                  >
                    {/* Cabeçalho do item: rótulo + remover (visível em mobile) */}
                    <div className="flex items-center justify-between sm:hidden">
                      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Item {index + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-destructive hover:bg-destructive/10"
                        onClick={() => remove(index)}
                        disabled={fields.length === 1}
                        aria-label="Remover item"
                      >
                        <Trash2 className="h-4 w-4" />
                        Remover
                      </Button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-[1fr_6rem_7rem_auto]">
                      <FormField
                        control={form.control}
                        name={`itens.${index}.descricao`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">Descrição</FormLabel>
                            <FormControl>
                              <Input placeholder="Descrição do item" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`itens.${index}.quantidade`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">Qtd.</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                inputMode="decimal"
                                step="0.01"
                                min="0"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`itens.${index}.preco_estimado`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">Preço (R$)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                inputMode="decimal"
                                step="0.01"
                                min="0"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      {/* Botão "remover" em sm+ continua ao lado dos inputs */}
                      <div className="hidden items-end sm:flex">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:bg-destructive/10"
                          onClick={() => remove(index)}
                          disabled={fields.length === 1}
                          aria-label="Remover item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Prévia do total estimado */}
              <div className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-3 text-sm">
                <span className="text-muted-foreground">Total estimado</span>
                <span className="font-bold tabular-nums">
                  {formatarMoeda(totalEstimado)}
                </span>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => fechar(false)}
                disabled={enviando}
                className="w-full sm:w-auto"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={enviando}
                className="w-full sm:w-auto"
              >
                {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
                {enviando ? "Salvando..." : "Criar solicitação"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
