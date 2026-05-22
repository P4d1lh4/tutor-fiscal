<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Core\Response;
use App\Core\Session;
use App\Models\Usuario;

/**
 * Controller de autenticação: login, logout e dados do usuário corrente.
 */
final class AuthController
{
    private ?Usuario $usuarios = null;

    /**
     * Acesso preguiçoso ao model: a conexão com o banco só é aberta quando
     * realmente necessária (ex.: logout e /me sem sessão não tocam o banco).
     */
    private function usuarios(): Usuario
    {
        return $this->usuarios ??= new Usuario();
    }

    /**
     * POST /auth/login
     * Recebe email + senha, valida contra a base e inicia a sessão.
     */
    public function login(Request $request): void
    {
        $email = $request->string('email');
        $senha = $request->string('senha');

        // Validação server-side básica.
        if ($email === '' || $senha === '') {
            Response::erro('Informe e-mail e senha.', 422);
        }

        $usuario = $this->usuarios()->buscarPorEmail($email);

        // Mensagem genérica em qualquer falha (usuário inexistente OU senha
        // incorreta), para não revelar quais e-mails existem na base.
        if ($usuario === null || !password_verify($senha, $usuario['senha_hash'])) {
            Response::erro('E-mail ou senha inválidos.', 401);
        }

        Session::setUser($usuario['id']);

        Response::ok([
            'id'    => $usuario['id'],
            'nome'  => $usuario['nome'],
            'email' => $usuario['email'],
        ]);
    }

    /**
     * POST /auth/logout
     * Encerra a sessão ativa.
     */
    public function logout(Request $request): void
    {
        Session::destroy();
        Response::ok(['mensagem' => 'Sessão encerrada.']);
    }

    /**
     * POST /auth/me
     * Retorna os dados do usuário autenticado ou 401 se não houver sessão.
     */
    public function me(Request $request): void
    {
        $id = Session::userId();
        if ($id === null) {
            Response::erro('Não autenticado.', 401);
        }

        $usuario = $this->usuarios()->buscarPublicoPorId($id);
        if ($usuario === null) {
            // Sessão aponta para um usuário que não existe mais: limpa e nega.
            Session::destroy();
            Response::erro('Não autenticado.', 401);
        }

        Response::ok($usuario);
    }
}
