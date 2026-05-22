<?php

declare(strict_types=1);

namespace App\Core;

/**
 * Acumulador simples de erros de validação por campo.
 *
 * Implementa a "dupla camada de validação": tudo o que o frontend valida com
 * Zod é revalidado aqui no servidor antes de qualquer persistência.
 */
final class Validator
{
    /** @var array<string,string> */
    private array $erros = [];

    public function obrigatorio(string $campo, mixed $valor, string $rotulo): self
    {
        if (!is_string($valor) || trim($valor) === '') {
            $this->add($campo, "{$rotulo} é obrigatório.");
        }
        return $this;
    }

    public function tamanhoMax(string $campo, mixed $valor, int $max, string $rotulo): self
    {
        if (is_string($valor) && mb_strlen(trim($valor)) > $max) {
            $this->add($campo, "{$rotulo} deve ter no máximo {$max} caracteres.");
        }
        return $this;
    }

    /**
     * @param array<int,string> $opcoes
     */
    public function emLista(string $campo, mixed $valor, array $opcoes, string $rotulo): self
    {
        if (!is_string($valor) || !in_array($valor, $opcoes, true)) {
            $this->add($campo, "{$rotulo} inválido.");
        }
        return $this;
    }

    public function add(string $campo, string $mensagem): self
    {
        // Mantém a primeira mensagem por campo.
        $this->erros[$campo] ??= $mensagem;
        return $this;
    }

    public function falhou(): bool
    {
        return $this->erros !== [];
    }

    /** @return array<string,string> */
    public function erros(): array
    {
        return $this->erros;
    }

    public function primeiraMensagem(): string
    {
        return $this->erros === [] ? '' : (string) reset($this->erros);
    }
}
