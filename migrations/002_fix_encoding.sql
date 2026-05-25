-- =============================================================================
-- Migration 002 — Reparo de strings double-encoded (UTF-8 gravado como Latin-1)
--
-- Contexto: o seed em 001_schema.sql foi executado em uma sessão sem
-- `SET NAMES utf8mb4`, o que fez o cliente interpretar os bytes UTF-8 do
-- arquivo como Latin-1 e re-encodá-los para UTF-8 ao gravar. Resultado:
--   "Aquisição"  → "AquisiÃ§Ã£o"
--   "Licenças"   → "LicenÃ§as"
--   "escritório" → "escritÃ³rio"
--
-- O 001_schema.sql já recebeu `SET NAMES utf8mb4` — futuros seeds nasceriam
-- corretos. Esta migration repara as linhas legadas, preservando solicitações
-- criadas via app (que já estão corretas, pois o PDO usa charset=utf8mb4).
--
-- Execução (uma única vez):
--   mysql --default-character-set=utf8mb4 -u root -p < migrations/002_fix_encoding.sql
--
-- O filtro `LIKE BINARY '%Ã%'` garante que linhas já corretas não sejam
-- tocadas. ATENÇÃO: o `BINARY` é obrigatório — sem ele, a collation padrão
-- (`utf8mb4_unicode_ci`) é accent-insensitive e faz "Ã" matchear qualquer
-- "a/á/â/ã/A/...", o que bateria em quase todas as linhas e corromperia
-- as que já estavam ok.
-- =============================================================================

USE tutor_fiscal;
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

UPDATE solicitacao
   SET titulo = CONVERT(BINARY CONVERT(titulo USING latin1) USING utf8mb4)
 WHERE titulo LIKE BINARY '%Ã%';

UPDATE solicitacao
   SET justificativa_decisao = CONVERT(BINARY CONVERT(justificativa_decisao USING latin1) USING utf8mb4)
 WHERE justificativa_decisao LIKE BINARY '%Ã%';

UPDATE solicitacao_item
   SET descricao = CONVERT(BINARY CONVERT(descricao USING latin1) USING utf8mb4)
 WHERE descricao LIKE BINARY '%Ã%';

UPDATE usuario
   SET nome = CONVERT(BINARY CONVERT(nome USING latin1) USING utf8mb4)
 WHERE nome LIKE BINARY '%Ã%';
