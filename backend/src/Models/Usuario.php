<?php

declare(strict_types=1);

namespace App\Models;

use App\Core\Database;
use PDO;

/**
 * Model de abstração da tabela `usuario`.
 *
 * Toda consulta usa prepared statements via PDO. O campo senha_hash nunca é
 * exposto para fora desta camada além do estritamente necessário (verificação).
 */
final class Usuario
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::connection();
    }

    /**
     * Busca por e-mail (inclui senha_hash, usado apenas no login).
     *
     * @return array{id:int,nome:string,email:string,senha_hash:string}|null
     */
    public function buscarPorEmail(string $email): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT id, nome, email, senha_hash FROM usuario WHERE email = :email LIMIT 1'
        );
        $stmt->execute([':email' => $email]);
        $row = $stmt->fetch();

        if ($row === false) {
            return null;
        }

        /** @var array{id:int,nome:string,email:string,senha_hash:string} $row */
        $row['id'] = (int) $row['id'];
        return $row;
    }

    /**
     * Retorna os dados públicos do usuário (sem o hash de senha).
     *
     * @return array{id:int,nome:string,email:string}|null
     */
    public function buscarPublicoPorId(int $id): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT id, nome, email FROM usuario WHERE id = :id LIMIT 1'
        );
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();

        if ($row === false) {
            return null;
        }

        return [
            'id'    => (int) $row['id'],
            'nome'  => (string) $row['nome'],
            'email' => (string) $row['email'],
        ];
    }
}
