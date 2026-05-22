<?php

declare(strict_types=1);

namespace App\Core;

/**
 * Padronização do envelope de resposta da API.
 *
 * Sucesso:  { "ok": true,  "dados": <mixed> }
 * Falha:    { "ok": false, "erro": "<mensagem descritiva>" }
 *
 * Em falhas de validação, opcionalmente acompanha "campos" com os erros por
 * campo, permitindo ao frontend destacar inputs específicos.
 */
final class Response
{
    public static function json(array $payload, int $status = 200): never
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    public static function ok(mixed $dados = null, int $status = 200): never
    {
        self::json(['ok' => true, 'dados' => $dados], $status);
    }

    /**
     * @param array<string,string> $campos Erros por campo (validação).
     */
    public static function erro(string $mensagem, int $status = 400, array $campos = []): never
    {
        $payload = ['ok' => false, 'erro' => $mensagem];
        if ($campos !== []) {
            $payload['campos'] = $campos;
        }
        self::json($payload, $status);
    }
}
