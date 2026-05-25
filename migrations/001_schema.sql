-- =============================================================================
-- Tutor Fiscal — Módulo de Compras
-- Migration 001 — Schema completo + dados de exemplo (seed)
--
-- Banco: MySQL 8.0+
-- Engine: InnoDB (suporte a Foreign Keys e transações ACID)
-- Charset: utf8mb4 (suporte completo a Unicode, incluindo acentuação PT-BR)
--
-- Execução:
--   mysql -u root -p < migrations/001_schema.sql
-- =============================================================================

CREATE DATABASE IF NOT EXISTS tutor_fiscal
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE tutor_fiscal;

-- Garante que a sessão do cliente interprete os bytes do arquivo como UTF-8.
-- Sem isto, em Windows o cliente abre a conexão em latin1/cp1252 e os
-- caracteres acentuados dos INSERTs abaixo viram double-encoded ("ç" → "Ã§").
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Recriação idempotente (ordem inversa por causa das FKs)
DROP TABLE IF EXISTS solicitacao_item;
DROP TABLE IF EXISTS solicitacao;
DROP TABLE IF EXISTS usuario;

-- -----------------------------------------------------------------------------
-- Tabela: usuario
-- -----------------------------------------------------------------------------
CREATE TABLE usuario (
  id          INT          NOT NULL AUTO_INCREMENT,
  nome        VARCHAR(80)  NOT NULL,
  email       VARCHAR(120) NOT NULL,
  senha_hash  VARCHAR(255) NOT NULL,
  criado_em   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuario_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Tabela: solicitacao
-- -----------------------------------------------------------------------------
CREATE TABLE solicitacao (
  id                    INT                                       NOT NULL AUTO_INCREMENT,
  titulo                VARCHAR(120)                              NOT NULL,
  setor                 VARCHAR(60)                               NOT NULL,
  prioridade            ENUM('baixa','media','alta')              NOT NULL,
  status                ENUM('pendente','aprovada','rejeitada')   NOT NULL DEFAULT 'pendente',
  -- Obrigatória apenas quando status = 'rejeitada' (regra garantida na camada de aplicação).
  justificativa_decisao VARCHAR(255)                              NULL,
  criado_por            INT                                       NOT NULL,
  criado_em             DATETIME                                  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_solicitacao_status (status),
  KEY idx_solicitacao_criado_em (criado_em),
  KEY idx_solicitacao_titulo (titulo),
  CONSTRAINT fk_solicitacao_usuario
    FOREIGN KEY (criado_por) REFERENCES usuario (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Tabela: solicitacao_item
-- -----------------------------------------------------------------------------
CREATE TABLE solicitacao_item (
  id              INT           NOT NULL AUTO_INCREMENT,
  solicitacao_id  INT           NOT NULL,
  descricao       VARCHAR(120)  NOT NULL,
  quantidade      DECIMAL(10,2) NOT NULL,
  preco_estimado  DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_item_solicitacao (solicitacao_id),
  -- Reforço de integridade no banco, além da validação na aplicação.
  CONSTRAINT chk_item_quantidade CHECK (quantidade > 0),
  CONSTRAINT chk_item_preco CHECK (preco_estimado >= 0),
  CONSTRAINT fk_item_solicitacao
    FOREIGN KEY (solicitacao_id) REFERENCES solicitacao (id)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- SEED — Dados operacionais de exemplo para testes
-- =============================================================================

-- Usuário seed.
-- Credenciais de acesso:  email: maria@tutorfiscal.com.br  |  senha: senha123
-- O hash abaixo foi gerado com password_hash('senha123', PASSWORD_BCRYPT) (custo 12).
INSERT INTO usuario (nome, email, senha_hash) VALUES
  ('Arthur Padilha', 'arthur@tutorfiscal.com.br', '$2y$12$VtG1xH2nzbFZUnWlaX/zSeaqEDcSEFiQKnFpk9n7oPzB9qJTTGoS.');

SET @uid = LAST_INSERT_ID();

-- Solicitações de exemplo (variando status para alimentar os KPIs do Dashboard).
INSERT INTO solicitacao (titulo, setor, prioridade, status, justificativa_decisao, criado_por, criado_em) VALUES
  ('Compra de toner para impressoras', 'TI',          'media', 'pendente',  NULL,                                          @uid, NOW() - INTERVAL 1 DAY),
  ('Aquisição de cadeiras ergonômicas', 'Facilities', 'baixa', 'aprovada',  NULL,                                          @uid, NOW() - INTERVAL 2 DAY),
  ('Licenças de software de design',    'Marketing',  'alta',  'pendente',  NULL,                                          @uid, NOW() - INTERVAL 3 DAY),
  ('Notebooks para novos colaboradores','TI',         'alta',  'aprovada',  NULL,                                          @uid, NOW() - INTERVAL 4 DAY),
  ('Material de escritório (resma A4)',  'Administrativo','baixa','rejeitada','Estoque atual suficiente para o trimestre.', @uid, NOW() - INTERVAL 5 DAY),
  ('Serviço de limpeza terceirizado',   'Facilities', 'media', 'pendente',  NULL,                                          @uid, NOW() - INTERVAL 6 DAY);

-- Itens vinculados às solicitações acima.
INSERT INTO solicitacao_item (solicitacao_id, descricao, quantidade, preco_estimado) VALUES
  (1, 'Toner preto HP 26A',                 4.00, 289.90),
  (1, 'Toner colorido HP 201A (kit)',       2.00, 540.00),
  (2, 'Cadeira ergonômica presidente',     10.00, 1290.00),
  (3, 'Licença anual Adobe Creative Cloud', 3.00, 4200.00),
  (4, 'Notebook 16GB RAM / SSD 512GB',      5.00, 5800.00),
  (4, 'Mochila para notebook',              5.00, 180.00),
  (5, 'Resma de papel A4 (caixa c/ 10)',   20.00, 240.00),
  (6, 'Contrato mensal de limpeza',         1.00, 3500.00);
