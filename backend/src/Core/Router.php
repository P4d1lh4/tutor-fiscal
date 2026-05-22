<?php

declare(strict_types=1);

namespace App\Core;

/**
 * Roteador minimalista.
 *
 * Mapeia método HTTP + caminho para um par [Controller, método]. Suporta um
 * middleware opcional por rota (usado para a barreira de autenticação).
 */
final class Router
{
    /** @var array<int,array{method:string,path:string,handler:array,auth:bool}> */
    private array $routes = [];

    public function post(string $path, array $handler, bool $auth = true): void
    {
        $this->routes[] = [
            'method'  => 'POST',
            'path'    => '/' . trim($path, '/'),
            'handler' => $handler,
            'auth'    => $auth,
        ];
    }

    public function dispatch(Request $request): void
    {
        $method = $request->method();
        $path = $request->path();

        foreach ($this->routes as $route) {
            if ($route['method'] === $method && $route['path'] === $path) {
                // Barreira de autenticação prévia (Segurança de Escopo).
                if ($route['auth'] && !Session::check()) {
                    Response::erro('Não autenticado.', 401);
                }

                [$class, $action] = $route['handler'];
                $controller = new $class();
                $controller->{$action}($request);
                return;
            }
        }

        Response::erro('Rota não encontrada.', 404);
    }
}
