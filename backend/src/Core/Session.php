<?php

declare(strict_types=1);

namespace App\Core;

/**
 * Gerenciamento da sessão nativa do PHP.
 *
 * Optamos pela sessão nativa (cookie de sessão httpOnly + dados no servidor)
 * por ser a abordagem mais simples e segura para um app de página única que
 * conversa com um backend no mesmo domínio/origem controlada. O cookie nunca
 * carrega dados sensíveis — apenas o identificador de sessão.
 */
final class Session
{
    public static function start(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }

        $lifetime = Env::int('SESSION_LIFETIME', 7200);
        $name = Env::get('SESSION_NAME', 'tutorfiscal_sid');
        $isProd = Env::get('APP_ENV', 'development') === 'production';

        session_name($name);
        session_set_cookie_params([
            'lifetime' => $lifetime,
            'path'     => '/',
            'httponly' => true,                       // bloqueia acesso via JS (mitiga XSS)
            'secure'   => $isProd,                     // exige HTTPS em produção
            // 'Lax' permite o cookie em navegação same-site; suficiente porque
            // o frontend e a API compartilham origem controlada (ver CORS).
            'samesite' => $isProd ? 'Strict' : 'Lax',
        ]);

        session_start();
    }

    public static function setUser(int $id): void
    {
        // Regenera o ID ao autenticar, prevenindo session fixation.
        session_regenerate_id(true);
        $_SESSION['usuario_id'] = $id;
    }

    public static function userId(): ?int
    {
        $id = $_SESSION['usuario_id'] ?? null;
        return is_int($id) ? $id : null;
    }

    public static function check(): bool
    {
        return self::userId() !== null;
    }

    public static function destroy(): void
    {
        $_SESSION = [];

        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(
                session_name(),
                '',
                [
                    'expires'  => time() - 42000,
                    'path'     => $params['path'],
                    'domain'   => $params['domain'],
                    'secure'   => $params['secure'],
                    'httponly' => $params['httponly'],
                    'samesite' => $params['samesite'],
                ]
            );
        }

        session_destroy();
    }
}
