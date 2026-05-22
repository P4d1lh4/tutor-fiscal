<?php

declare(strict_types=1);

namespace App\Core;

/**
 * Carregador minimalista de variáveis de ambiente a partir de um arquivo .env.
 *
 * Não usamos bibliotecas de terceiros (vlucas/phpdotenv) para manter a stack
 * enxuta e sem dependências de Composer, conforme o espírito do desafio
 * (MVC nativo, sem frameworks). O parser cobre o necessário: pares CHAVE=VALOR,
 * comentários iniciados por '#' e aspas opcionais.
 */
final class Env
{
    /** @var array<string,string> */
    private static array $data = [];
    private static bool $loaded = false;

    public static function load(string $path): void
    {
        if (self::$loaded) {
            return;
        }
        self::$loaded = true;

        if (!is_readable($path)) {
            return;
        }

        $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
        foreach ($lines as $line) {
            $line = trim($line);
            if ($line === '' || str_starts_with($line, '#')) {
                continue;
            }
            if (!str_contains($line, '=')) {
                continue;
            }
            [$key, $value] = explode('=', $line, 2);
            $key = trim($key);
            $value = trim($value);

            // Remove aspas envolventes, se houver.
            if (strlen($value) >= 2) {
                $first = $value[0];
                $last = $value[strlen($value) - 1];
                if (($first === '"' && $last === '"') || ($first === "'" && $last === "'")) {
                    $value = substr($value, 1, -1);
                }
            }

            self::$data[$key] = $value;
        }
    }

    public static function get(string $key, ?string $default = null): ?string
    {
        return self::$data[$key] ?? $default;
    }

    public static function int(string $key, int $default): int
    {
        $value = self::$data[$key] ?? null;
        return $value !== null && $value !== '' ? (int) $value : $default;
    }
}
