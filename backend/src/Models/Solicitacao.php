<?php

declare(strict_types=1);

namespace App\Models;

use App\Core\Database;
use PDO;
use Throwable;

/**
 * Model de abstração das tabelas `solicitacao` e `solicitacao_item`.
 *
 * Concentra as regras de persistência do fluxo de compras: resumo de KPIs,
 * listagem paginada com filtros, leitura detalhada, criação atômica
 * (transação ACID) e fluxo decisório (aprovar/rejeitar).
 */
final class Solicitacao
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::connection();
    }

    /**
     * Somatório agrupado por status para os cards do Dashboard.
     *
     * @return array{total:int,pendente:int,aprovada:int,rejeitada:int}
     */
    public function resumo(): array
    {
        $stmt = $this->db->query(
            'SELECT status, COUNT(*) AS qtd FROM solicitacao GROUP BY status'
        );
        $rows = $stmt->fetchAll();

        $resumo = ['total' => 0, 'pendente' => 0, 'aprovada' => 0, 'rejeitada' => 0];
        foreach ($rows as $row) {
            $status = (string) $row['status'];
            $qtd = (int) $row['qtd'];
            if (isset($resumo[$status])) {
                $resumo[$status] = $qtd;
            }
            $resumo['total'] += $qtd;
        }

        return $resumo;
    }

    /**
     * Lista as N solicitações mais recentes (sem itens) — usada no Dashboard.
     *
     * @return array<int,array<string,mixed>>
     */
    public function recentes(int $limite = 5): array
    {
        $limite = max(1, min($limite, 50));
        $stmt = $this->db->prepare(
            'SELECT id, titulo, setor, prioridade, status, criado_em
               FROM solicitacao
              ORDER BY criado_em DESC, id DESC
              LIMIT :limite'
        );
        $stmt->bindValue(':limite', $limite, PDO::PARAM_INT);
        $stmt->execute();

        return array_map([$this, 'normalizarLinha'], $stmt->fetchAll());
    }

    /**
     * Listagem paginada com filtros opcionais de busca (título) e status.
     *
     * @param 'pendente'|'aprovada'|'rejeitada'|'' $status
     * @return array{itens:array<int,array<string,mixed>>,total:int,pagina:int,porPagina:int,totalPaginas:int}
     */
    public function listar(int $pagina, string $busca, string $status, int $porPagina = 10): array
    {
        $pagina = max(1, $pagina);
        $porPagina = max(1, min($porPagina, 50));
        $offset = ($pagina - 1) * $porPagina;

        $where = [];
        $params = [];

        if ($busca !== '') {
            $where[] = 'titulo LIKE :busca';
            $params[':busca'] = '%' . $busca . '%';
        }
        if (in_array($status, ['pendente', 'aprovada', 'rejeitada'], true)) {
            $where[] = 'status = :status';
            $params[':status'] = $status;
        }

        $clausula = $where === [] ? '' : ' WHERE ' . implode(' AND ', $where);

        // Contagem total absoluta (respeitando os filtros).
        $stmtTotal = $this->db->prepare('SELECT COUNT(*) AS total FROM solicitacao' . $clausula);
        $stmtTotal->execute($params);
        $total = (int) $stmtTotal->fetchColumn();

        // Página de resultados.
        $sql = 'SELECT id, titulo, setor, prioridade, status, criado_em
                  FROM solicitacao'
            . $clausula
            . ' ORDER BY criado_em DESC, id DESC
                LIMIT :limite OFFSET :offset';

        $stmt = $this->db->prepare($sql);
        foreach ($params as $chave => $valor) {
            $stmt->bindValue($chave, $valor);
        }
        $stmt->bindValue(':limite', $porPagina, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();

        $itens = array_map([$this, 'normalizarLinha'], $stmt->fetchAll());

        return [
            'itens'        => $itens,
            'total'        => $total,
            'pagina'       => $pagina,
            'porPagina'    => $porPagina,
            'totalPaginas' => (int) ceil($total / $porPagina),
        ];
    }

    /**
     * Retorna a solicitação completa com seus itens vinculados.
     *
     * @return array<string,mixed>|null
     */
    public function obter(int $id): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT id, titulo, setor, prioridade, status, justificativa_decisao, criado_por, criado_em
               FROM solicitacao WHERE id = :id LIMIT 1'
        );
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();

        if ($row === false) {
            return null;
        }

        $solicitacao = $this->normalizarLinha($row);
        $solicitacao['justificativa_decisao'] = $row['justificativa_decisao'] !== null
            ? (string) $row['justificativa_decisao']
            : null;
        $solicitacao['criado_por'] = (int) $row['criado_por'];
        $solicitacao['itens'] = $this->itensDe($id);

        return $solicitacao;
    }

    /**
     * @return array<int,array{id:int,descricao:string,quantidade:float,preco_estimado:float}>
     */
    private function itensDe(int $solicitacaoId): array
    {
        $stmt = $this->db->prepare(
            'SELECT id, descricao, quantidade, preco_estimado
               FROM solicitacao_item WHERE solicitacao_id = :id ORDER BY id ASC'
        );
        $stmt->execute([':id' => $solicitacaoId]);

        return array_map(static function (array $item): array {
            return [
                'id'             => (int) $item['id'],
                'descricao'      => (string) $item['descricao'],
                'quantidade'     => (float) $item['quantidade'],
                'preco_estimado' => (float) $item['preco_estimado'],
            ];
        }, $stmt->fetchAll());
    }

    /**
     * Criação atômica: insere a solicitação e todos os itens em uma única
     * transação. Qualquer falha aborta a operação inteira (ROLLBACK).
     *
     * @param array{titulo:string,setor:string,prioridade:string} $dados
     * @param array<int,array{descricao:string,quantidade:float,preco_estimado:float}> $itens
     * @return int ID da solicitação criada.
     */
    public function criar(array $dados, array $itens, int $criadoPor): int
    {
        $this->db->beginTransaction();

        try {
            $stmt = $this->db->prepare(
                'INSERT INTO solicitacao (titulo, setor, prioridade, status, criado_por)
                 VALUES (:titulo, :setor, :prioridade, :status, :criado_por)'
            );
            $stmt->execute([
                ':titulo'     => $dados['titulo'],
                ':setor'      => $dados['setor'],
                ':prioridade' => $dados['prioridade'],
                ':status'     => 'pendente',
                ':criado_por' => $criadoPor,
            ]);

            $solicitacaoId = (int) $this->db->lastInsertId();

            $stmtItem = $this->db->prepare(
                'INSERT INTO solicitacao_item (solicitacao_id, descricao, quantidade, preco_estimado)
                 VALUES (:solicitacao_id, :descricao, :quantidade, :preco_estimado)'
            );

            foreach ($itens as $item) {
                $stmtItem->execute([
                    ':solicitacao_id' => $solicitacaoId,
                    ':descricao'      => $item['descricao'],
                    ':quantidade'     => $item['quantidade'],
                    ':preco_estimado' => $item['preco_estimado'],
                ]);
            }

            $this->db->commit();
            return $solicitacaoId;
        } catch (Throwable $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }
            error_log('[Solicitacao::criar] ' . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Aplica a decisão (aprovar/rejeitar) somente se o status atual for
     * estritamente 'pendente'. Usa UPDATE condicional para evitar corrida.
     *
     * @return bool true se a transição ocorreu; false se já não estava pendente.
     */
    public function decidir(int $id, string $novoStatus, ?string $justificativa): bool
    {
        $stmt = $this->db->prepare(
            "UPDATE solicitacao
                SET status = :novo_status,
                    justificativa_decisao = :justificativa
              WHERE id = :id AND status = 'pendente'"
        );
        $stmt->execute([
            ':novo_status'   => $novoStatus,
            ':justificativa' => $justificativa,
            ':id'            => $id,
        ]);

        return $stmt->rowCount() === 1;
    }

    public function existe(int $id): bool
    {
        $stmt = $this->db->prepare('SELECT 1 FROM solicitacao WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        return $stmt->fetchColumn() !== false;
    }

    /**
     * Normaliza uma linha "resumida" de solicitação para a resposta JSON.
     *
     * @param array<string,mixed> $row
     * @return array<string,mixed>
     */
    private function normalizarLinha(array $row): array
    {
        return [
            'id'         => (int) $row['id'],
            'titulo'     => (string) $row['titulo'],
            'setor'      => (string) $row['setor'],
            'prioridade' => (string) $row['prioridade'],
            'status'     => (string) $row['status'],
            'criado_em'  => (string) $row['criado_em'],
        ];
    }
}
