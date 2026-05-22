import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/StatusBadge";
import { CriarSolicitacaoDialog } from "@/components/solicitacao/CriarSolicitacaoDialog";
import { DetalheSolicitacaoDialog } from "@/components/solicitacao/DetalheSolicitacaoDialog";
import { useDebounce } from "@/hooks/useDebounce";
import { ROTULO_PRIORIDADE, solicitacoesApi } from "@/lib/solicitacoes";
import { ApiError } from "@/lib/api";
import { formatarData } from "@/lib/utils";
import type {
  ListagemPaginada,
  SolicitacaoResumo,
  StatusSolicitacao,
} from "@/types";

const TODOS = "todos";

export function Solicitacoes() {
  const [busca, setBusca] = useState("");
  const buscaDebounced = useDebounce(busca, 400);
  const [status, setStatus] = useState<StatusSolicitacao | typeof TODOS>(TODOS);
  const [pagina, setPagina] = useState(1);

  const [dados, setDados] = useState<ListagemPaginada | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);

  const [criarAberto, setCriarAberto] = useState(false);
  const [detalheId, setDetalheId] = useState<number | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(false);
    try {
      const resultado = await solicitacoesApi.listar({
        pagina,
        busca: buscaDebounced,
        status: status === TODOS ? "" : status,
      });
      setDados(resultado);
    } catch (e) {
      setErro(true);
      toast.error(
        e instanceof ApiError ? e.message : "Falha ao listar solicitações.",
      );
    } finally {
      setCarregando(false);
    }
  }, [pagina, buscaDebounced, status]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  // Volta para a primeira página sempre que os filtros mudam.
  useEffect(() => {
    setPagina(1);
  }, [buscaDebounced, status]);

  const itens: SolicitacaoResumo[] = dados?.itens ?? [];
  const totalPaginas = dados?.totalPaginas ?? 0;
  const total = dados?.total ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Solicitações</h1>
          <p className="text-muted-foreground">
            Listagem completa do fluxo de compras.
          </p>
        </div>
        <Button variant="accent" onClick={() => setCriarAberto(true)}>
          <Plus className="h-4 w-4" />
          Nova solicitação
        </Button>
      </div>

      <Card>
        <CardHeader className="space-y-4">
          <CardTitle className="sr-only">Filtros</CardTitle>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por título..."
                className="pl-9"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </div>
            <Select
              value={status}
              onValueChange={(v) =>
                setStatus(v as StatusSolicitacao | typeof TODOS)
              }
            >
              <SelectTrigger className="sm:w-48">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS}>Todos os status</SelectItem>
                <SelectItem value="pendente">Pendente</SelectItem>
                <SelectItem value="aprovada">Aprovada</SelectItem>
                <SelectItem value="rejeitada">Rejeitada</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {erro ? (
            <EstadoErro onTentar={() => void carregar()} />
          ) : (
            <>
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Título</TableHead>
                      <TableHead>Setor</TableHead>
                      <TableHead>Prioridade</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Data</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {carregando ? (
                      <LinhasSkeleton />
                    ) : itens.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="py-10 text-center text-muted-foreground"
                        >
                          Nenhuma solicitação encontrada para os filtros atuais.
                        </TableCell>
                      </TableRow>
                    ) : (
                      itens.map((s) => (
                        <TableRow
                          key={s.id}
                          className="cursor-pointer"
                          onClick={() => setDetalheId(s.id)}
                        >
                          <TableCell className="font-medium">{s.titulo}</TableCell>
                          <TableCell>{s.setor}</TableCell>
                          <TableCell>{ROTULO_PRIORIDADE[s.prioridade]}</TableCell>
                          <TableCell>
                            <StatusBadge status={s.status} />
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground">
                            {formatarData(s.criado_em)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">
                  {total} {total === 1 ? "registro" : "registros"}
                  {totalPaginas > 0 && ` · página ${pagina} de ${totalPaginas}`}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPagina((p) => Math.max(1, p - 1))}
                    disabled={carregando || pagina <= 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Anterior
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPagina((p) => p + 1)}
                    disabled={carregando || pagina >= totalPaginas}
                  >
                    Próxima
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <CriarSolicitacaoDialog
        open={criarAberto}
        onOpenChange={setCriarAberto}
        onCriado={() => void carregar()}
      />
      <DetalheSolicitacaoDialog
        id={detalheId}
        open={detalheId !== null}
        onOpenChange={(aberto) => !aberto && setDetalheId(null)}
        onDecidido={() => void carregar()}
      />
    </div>
  );
}

function LinhasSkeleton() {
  return (
    <>
      {Array.from({ length: 8 }).map((_, i) => (
        <TableRow key={i}>
          <TableCell><Skeleton className="h-4 w-44" /></TableCell>
          <TableCell><Skeleton className="h-4 w-20" /></TableCell>
          <TableCell><Skeleton className="h-4 w-16" /></TableCell>
          <TableCell><Skeleton className="h-5 w-24 rounded-full" /></TableCell>
          <TableCell className="text-right"><Skeleton className="ml-auto h-4 w-20" /></TableCell>
        </TableRow>
      ))}
    </>
  );
}

function EstadoErro({ onTentar }: { onTentar: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      <AlertTriangle className="h-8 w-8 text-status-pendente" />
      <p className="text-sm text-muted-foreground">
        Não foi possível carregar a listagem.
      </p>
      <Button variant="outline" size="sm" onClick={onTentar}>
        Tentar novamente
      </Button>
    </div>
  );
}
