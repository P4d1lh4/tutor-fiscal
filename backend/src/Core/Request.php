<?php

declare(strict_types=1);

namespace App\Core;

/**
 * Abstração da requisição HTTP recebida.
 *
 * A comunicação interna do projeto é feita via POST com FormData. Esta classe
 * normaliza o acesso aos campos de $_POST e também aceita corpos JSON (útil
 * para o array de itens enviado na criação de solicitações, que é serializado
 * como JSON dentro de um campo do FormData).
 */
final class Request
{
    /** @var array<string,mixed> */
    private array $body;

    public function __construct()
    {
        $this->body = $_POST;

        // Se o corpo veio como JSON puro (Content-Type: application/json),
        // mesclamos no array de dados.
        $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
        if (str_contains($contentType, 'application/json')) {
            $raw = file_get_contents('php://input') ?: '';
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) {
                $this->body = array_merge($this->body, $decoded);
            }
        }
    }

    public function method(): string
    {
        return $_SERVER['REQUEST_METHOD'] ?? 'GET';
    }

    public function path(): string
    {
        $uri = $_SERVER['REQUEST_URI'] ?? '/';
        $path = parse_url($uri, PHP_URL_PATH) ?: '/';
        // Remove o prefixo do diretório base caso a app não esteja na raiz do host.
        $base = $_SERVER['SCRIPT_NAME'] ?? '';
        $base = str_replace('\\', '/', dirname($base));
        if ($base !== '/' && $base !== '' && str_starts_with($path, $base)) {
            $path = substr($path, strlen($base));
        }
        return '/' . trim($path, '/');
    }

    /** Retorna um campo como string (ou default), já com trim. */
    public function string(string $key, string $default = ''): string
    {
        $value = $this->body[$key] ?? $default;
        return is_string($value) ? trim($value) : $default;
    }

    public function input(string $key, mixed $default = null): mixed
    {
        return $this->body[$key] ?? $default;
    }

    public function int(string $key, int $default = 0): int
    {
        $value = $this->body[$key] ?? $default;
        return is_numeric($value) ? (int) $value : $default;
    }

    public function has(string $key): bool
    {
        return array_key_exists($key, $this->body);
    }

    /**
     * Decodifica um campo que contém JSON (ex.: a lista de "itens" enviada
     * dentro do FormData). Retorna array vazio se ausente/ inválido.
     *
     * @return array<int,mixed>
     */
    public function jsonArray(string $key): array
    {
        $value = $this->body[$key] ?? null;

        if (is_array($value)) {
            return $value;
        }
        if (is_string($value) && $value !== '') {
            $decoded = json_decode($value, true);
            if (is_array($decoded)) {
                return $decoded;
            }
        }
        return [];
    }
}
