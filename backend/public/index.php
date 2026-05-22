<?php

declare(strict_types=1);

/**
 * Front controller — ponto único de entrada da API.
 *
 * Responsabilidades de bootstrap:
 *  - Autoloader PSR-4 nativo (sem Composer).
 *  - Carregamento das variáveis de ambiente (.env).
 *  - Cabeçalhos CORS (frontend Vite em origem separada durante o dev).
 *  - Início seguro da sessão.
 *  - Registro de rotas e despacho.
 */

use App\Controllers\AuthController;
use App\Controllers\SolicitacaoController;
use App\Core\Env;
use App\Core\Request;
use App\Core\Response;
use App\Core\Router;
use App\Core\Session;

// ---------------------------------------------------------------------------
// Autoload PSR-4 (App\ => ../src)
// ---------------------------------------------------------------------------
spl_autoload_register(static function (string $class): void {
    $prefix = 'App\\';
    if (!str_starts_with($class, $prefix)) {
        return;
    }
    $relative = substr($class, strlen($prefix));
    $file = __DIR__ . '/../src/' . str_replace('\\', '/', $relative) . '.php';
    if (is_file($file)) {
        require $file;
    }
});

// ---------------------------------------------------------------------------
// Ambiente
// ---------------------------------------------------------------------------
Env::load(__DIR__ . '/../.env');

$isProd = Env::get('APP_ENV', 'development') === 'production';
error_reporting(E_ALL);
ini_set('display_errors', $isProd ? '0' : '1');
ini_set('log_errors', '1');

// ---------------------------------------------------------------------------
// CORS — necessário porque, em desenvolvimento, o frontend (Vite, porta 5173)
// roda em origem diferente da API. `credentials` é habilitado para que o
// cookie de sessão trafegue nas requisições cross-origin.
// ---------------------------------------------------------------------------
$origin = Env::get('CORS_ORIGIN', 'http://localhost:5173');
header('Access-Control-Allow-Origin: ' . $origin);
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Requested-With');
header('Vary: Origin');

// Pré-flight: responde imediatamente.
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// ---------------------------------------------------------------------------
// Sessão + tratamento global de exceções
// ---------------------------------------------------------------------------
Session::start();

set_exception_handler(static function (Throwable $e): void {
    error_log('[Uncaught] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    Response::erro('Erro interno do servidor.', 500);
});

// ---------------------------------------------------------------------------
// Rotas (todas POST; `auth: false` desliga a barreira de autenticação)
// ---------------------------------------------------------------------------
$router = new Router();

// Autenticação
$router->post('/auth/login',  [AuthController::class, 'login'],  auth: false);
$router->post('/auth/logout', [AuthController::class, 'logout'], auth: false);
$router->post('/auth/me',     [AuthController::class, 'me'],     auth: false);

// Solicitações de compra (protegidas)
$router->post('/solicitacao/resumo', [SolicitacaoController::class, 'resumo']);
$router->post('/solicitacao/listar', [SolicitacaoController::class, 'listar']);
$router->post('/solicitacao/obter',  [SolicitacaoController::class, 'obter']);
$router->post('/solicitacao/criar',  [SolicitacaoController::class, 'criar']);
$router->post('/solicitacao/decidir',[SolicitacaoController::class, 'decidir']);

$router->dispatch(new Request());
