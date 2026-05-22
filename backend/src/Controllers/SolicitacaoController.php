<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Core\Response;
use App\Core\Session;
use App\Core\Validator;
use App\Models\Solicitacao;
use Throwable;

/**
 * Controller do fluxo de Solicitações de Compra.
 *
 * Endpoints: resumo, listar, obter, criar (atômico) e decidir.
 * Toda a validação client-side (Zod) é reexecutada aqui (dupla camada).
 */
final class SolicitacaoController
{
    private const PRIORIDADES = ['baixa', 'media', 'alta'];

    private Solicitacao $model;

    public function __construct()
    {
        $this->model = new Solicitacao();
    }

    /**
     * POST /solicitacao/resumo
     * Somatório por status para os cards do Dashboard.
     */
    public function resumo(Request $request): void
    {
        Response::ok($this->model->resumo());
    }

    /**
     * POST /solicitacao/listar
     * Listagem paginada com filtros `pagina`, `busca` e `status`.
     * Suporta também `recentes=1` para os 5 registros mais recentes (Dashboard).
     */
    public function listar(Request $request): void
    {
        // Atalho usado pelo Dashboard para a lista "Últimas solicitações".
        if ($request->int('recentes') === 1) {
            Response::ok(['itens' => $this->model->recentes(5)]);
        }

        $pagina = $request->int('pagina', 1);
        $busca = $request->string('busca');
        $status = $request->string('status');

        // Normaliza status inválido para "sem filtro".
        if (!in_array($status, ['pendente', 'aprovada', 'rejeitada'], true)) {
            $status = '';
        }

        Response::ok($this->model->listar($pagina, $busca, $status));
    }

    /**
     * POST /solicitacao/obter
     * Recebe `id` e devolve a solicitação completa com itens.
     */
    public function obter(Request $request): void
    {
        $id = $request->int('id');
        if ($id <= 0) {
            Response::erro('Identificador inválido.', 422);
        }

        $solicitacao = $this->model->obter($id);
        if ($solicitacao === null) {
            Response::erro('Solicitação não encontrada.', 404);
        }

        Response::ok($solicitacao);
    }

    /**
     * POST /solicitacao/criar
     * Cria a solicitação + itens atomicamente. Exige ao menos 1 item.
     */
    public function criar(Request $request): void
    {
        $titulo = $request->string('titulo');
        $setor = $request->string('setor');
        $prioridade = $request->string('prioridade');
        $itensBrutos = $request->jsonArray('itens');

        $v = new Validator();
        $v->obrigatorio('titulo', $titulo, 'Título')
          ->tamanhoMax('titulo', $titulo, 120, 'Título')
          ->obrigatorio('setor', $setor, 'Setor')
          ->tamanhoMax('setor', $setor, 60, 'Setor')
          ->emLista('prioridade', $prioridade, self::PRIORIDADES, 'Prioridade');

        if ($itensBrutos === []) {
            $v->add('itens', 'Inclua ao menos 1 item na solicitação.');
        }

        // Valida cada item da malha interna.
        $itens = [];
        foreach ($itensBrutos as $indice => $item) {
            if (!is_array($item)) {
                $v->add("itens.{$indice}", 'Item inválido.');
                continue;
            }

            $descricao = isset($item['descricao']) && is_string($item['descricao'])
                ? trim($item['descricao'])
                : '';
            $quantidade = isset($item['quantidade']) && is_numeric($item['quantidade'])
                ? (float) $item['quantidade']
                : null;
            $preco = isset($item['preco_estimado']) && is_numeric($item['preco_estimado'])
                ? (float) $item['preco_estimado']
                : null;

            if ($descricao === '') {
                $v->add("itens.{$indice}.descricao", 'Descrição do item é obrigatória.');
            } elseif (mb_strlen($descricao) > 120) {
                $v->add("itens.{$indice}.descricao", 'Descrição deve ter no máximo 120 caracteres.');
            }
            if ($quantidade === null || $quantidade <= 0) {
                $v->add("itens.{$indice}.quantidade", 'Quantidade deve ser maior que zero.');
            }
            if ($preco === null || $preco < 0) {
                $v->add("itens.{$indice}.preco_estimado", 'Preço estimado deve ser maior ou igual a zero.');
            }

            // Só é efetivamente usado quando a validação passa por completo
            // (caso contrário, retornamos 422 antes de persistir).
            $itens[] = [
                'descricao'      => $descricao,
                'quantidade'     => (float) $quantidade,
                'preco_estimado' => (float) $preco,
            ];
        }

        if ($v->falhou()) {
            Response::erro('Há campos inválidos na solicitação.', 422, $v->erros());
        }

        try {
            $id = $this->model->criar(
                ['titulo' => $titulo, 'setor' => $setor, 'prioridade' => $prioridade],
                $itens,
                (int) Session::userId()
            );
        } catch (Throwable) {
            Response::erro('Não foi possível registrar a solicitação. Tente novamente.', 500);
        }

        Response::ok($this->model->obter($id), 201);
    }

    /**
     * POST /solicitacao/decidir
     * Recebe `id` e `acao` (aprovar|rejeitar). Em rejeição, exige justificativa.
     * Só age sobre solicitações com status atual 'pendente'.
     */
    public function decidir(Request $request): void
    {
        $id = $request->int('id');
        $acao = $request->string('acao');
        $justificativa = $request->string('justificativa');

        if ($id <= 0) {
            Response::erro('Identificador inválido.', 422);
        }
        if (!in_array($acao, ['aprovar', 'rejeitar'], true)) {
            Response::erro('Ação inválida.', 422, ['acao' => 'Use "aprovar" ou "rejeitar".']);
        }

        if (!$this->model->existe($id)) {
            Response::erro('Solicitação não encontrada.', 404);
        }

        $novoStatus = $acao === 'aprovar' ? 'aprovada' : 'rejeitada';
        $justificativaFinal = null;

        if ($acao === 'rejeitar') {
            if ($justificativa === '') {
                Response::erro('A justificativa é obrigatória na rejeição.', 422, [
                    'justificativa' => 'Informe o motivo da rejeição.',
                ]);
            }
            if (mb_strlen($justificativa) > 255) {
                Response::erro('Justificativa muito longa.', 422, [
                    'justificativa' => 'Máximo de 255 caracteres.',
                ]);
            }
            $justificativaFinal = $justificativa;
        }

        $alterou = $this->model->decidir($id, $novoStatus, $justificativaFinal);

        if (!$alterou) {
            // Status já não era 'pendente' (decisão concorrente / já decidida).
            Response::erro('Esta solicitação já foi decidida anteriormente.', 409);
        }

        Response::ok($this->model->obter($id));
    }
}
