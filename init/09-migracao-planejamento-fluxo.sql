-- =====================================================================
-- Migração 09 — Fluxo Concreto do Planejamento Semanal
-- Adiciona status de conclusão (PENDENTE, EM_ANDAMENTO, CONCLUIDA)
-- e cor/categoria visual às atividades da agenda semanal.
-- Script 100% idempotente.
-- =====================================================================

ALTER TABLE atividade ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'PENDENTE';
ALTER TABLE atividade ADD COLUMN IF NOT EXISTS cor VARCHAR(20) NOT NULL DEFAULT 'AZUL';

ALTER TABLE atividade DROP CONSTRAINT IF EXISTS chk_atividade_status;
ALTER TABLE atividade ADD CONSTRAINT chk_atividade_status
    CHECK (status IN ('PENDENTE', 'EM_ANDAMENTO', 'CONCLUIDA'));

ALTER TABLE atividade DROP CONSTRAINT IF EXISTS chk_atividade_cor;
ALTER TABLE atividade ADD CONSTRAINT chk_atividade_cor
    CHECK (cor IN ('AZUL', 'ROXO', 'LARANJA', 'VERMELHO', 'VERDE', 'ROSA'));
