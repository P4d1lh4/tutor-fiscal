<?php

declare(strict_types=1);

namespace App\Core;

use PDO;
use PDOException;
use RuntimeException;

/**
 * Conexão central com o banco via PDO (Singleton por requisição).
 *
 * Toda manipulação SQL na aplicação passa por esta instância e DEVE usar
 * prepared statements (placeholders), prevenindo injeção de SQL.
 */
final class Database
{
    private static ?PDO $instance = null;

    private function __construct()
    {
    }

    public static function connection(): PDO
    {
        if (self::$instance instanceof PDO) {
            return self::$instance;
        }

        $host = Env::get('DB_HOST', '127.0.0.1');
        $port = Env::get('DB_PORT', '3306');
        $name = Env::get('DB_NAME', 'tutor_fiscal');
        $user = Env::get('DB_USER', 'root');
        $pass = Env::get('DB_PASS', '');

        $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $host, $port, $name);

        try {
            self::$instance = new PDO($dsn, $user, $pass, [
                // Lança exceções em erros de SQL (evita falhas silenciosas).
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                // Retorna arrays associativos por padrão.
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                // Usa prepared statements reais do servidor (não emulados),
                // reforçando a proteção contra SQL injection.
                PDO::ATTR_EMULATE_PREPARES   => false,
            ]);
        } catch (PDOException $e) {
            // Não vazamos credenciais/detalhes para o cliente; apenas logamos.
            error_log('[DB] Falha de conexão: ' . $e->getMessage());
            throw new RuntimeException('Não foi possível conectar ao banco de dados.', 0, $e);
        }

        return self::$instance;
    }
}
