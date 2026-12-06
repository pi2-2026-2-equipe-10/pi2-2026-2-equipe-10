-- =====================================================================
-- Status comercial e de produção do orçamento (issue Backend 2).
-- Substitui os status da migração 08 pelos da issue:
--   RASCUNHO, AGUARDANDO, APROVADO, EM_PRODUCAO, FINALIZADO, CANCELADO
-- Dados existentes:
--   rascunho = TRUE            -> RASCUNHO
--   EM_ELABORACAO / ENVIADO    -> AGUARDANDO
--   RECUSADO                   -> CANCELADO
--   APROVADO                   -> APROVADO (sem mudança)
-- Regra: status = 'RASCUNHO' se e somente se rascunho = TRUE.
-- Idempotente: pode rodar mais de uma vez.
-- =====================================================================

ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS orcamento_status_chk;
ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS orcamento_rascunho_status_chk;

UPDATE orcamento SET status = 'RASCUNHO'
WHERE rascunho = TRUE AND status <> 'RASCUNHO';

UPDATE orcamento SET status = 'AGUARDANDO'
WHERE rascunho = FALSE AND status IN ('EM_ELABORACAO', 'ENVIADO');

UPDATE orcamento SET status = 'CANCELADO'
WHERE rascunho = FALSE AND status = 'RECUSADO';

ALTER TABLE orcamento ALTER COLUMN status SET DEFAULT 'AGUARDANDO';

ALTER TABLE orcamento ADD CONSTRAINT orcamento_status_chk
    CHECK (status IN ('RASCUNHO', 'AGUARDANDO', 'APROVADO', 'EM_PRODUCAO', 'FINALIZADO', 'CANCELADO'));

ALTER TABLE orcamento ADD CONSTRAINT orcamento_rascunho_status_chk
    CHECK ((rascunho = TRUE) = (status = 'RASCUNHO'));