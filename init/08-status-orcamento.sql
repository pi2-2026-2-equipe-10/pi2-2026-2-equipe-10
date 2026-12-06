-- =====================================================================
-- Status do orçamento (etapas: em elaboração, enviado, aprovado, recusado)
-- Idempotente: pode ser aplicada num banco existente sem perder dados.
-- Orçamentos já existentes entram como EM_ELABORACAO.
-- =====================================================================

ALTER TABLE orcamento
    ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'EM_ELABORACAO';

ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS orcamento_status_chk;
ALTER TABLE orcamento ADD CONSTRAINT orcamento_status_chk
    CHECK (status IN ('EM_ELABORACAO', 'ENVIADO', 'APROVADO', 'RECUSADO'));

CREATE INDEX IF NOT EXISTS idx_orcamento_status ON orcamento(status);