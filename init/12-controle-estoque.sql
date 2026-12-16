-- =====================================================================
-- Controle de Estoque de Materiais (Issue #125)
-- Adiciona saldo atual, estoque mínimo e histórico de movimentações.
-- Idempotente.
-- =====================================================================

ALTER TABLE material ADD COLUMN IF NOT EXISTS quantidade_estoque NUMERIC(12,3) NOT NULL DEFAULT 0;
ALTER TABLE material ADD COLUMN IF NOT EXISTS estoque_minimo NUMERIC(12,3) NOT NULL DEFAULT 0;

ALTER TABLE material DROP CONSTRAINT IF EXISTS chk_material_estoque_nao_negativo;
ALTER TABLE material ADD CONSTRAINT chk_material_estoque_nao_negativo CHECK (quantidade_estoque >= 0);

ALTER TABLE material DROP CONSTRAINT IF EXISTS chk_material_estoque_minimo_nao_negativo;
ALTER TABLE material ADD CONSTRAINT chk_material_estoque_minimo_nao_negativo CHECK (estoque_minimo >= 0);

CREATE TABLE IF NOT EXISTS movimentacao_estoque (
    id              SERIAL PRIMARY KEY,
    material_id     INTEGER NOT NULL REFERENCES material(id) ON DELETE CASCADE,
    tipo            VARCHAR(15) NOT NULL,
    quantidade      NUMERIC(12,3) NOT NULL,
    saldo_anterior  NUMERIC(12,3) NOT NULL,
    saldo_atual     NUMERIC(12,3) NOT NULL,
    motivo          VARCHAR(200),
    funcionario_id  INTEGER REFERENCES funcionario(id) ON DELETE SET NULL,
    criado_em       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_mov_tipo CHECK (tipo IN ('ENTRADA', 'SAIDA', 'AJUSTE')),
    CONSTRAINT chk_mov_quantidade CHECK (quantidade >= 0),
    CONSTRAINT chk_mov_saldo_anterior CHECK (saldo_anterior >= 0),
    CONSTRAINT chk_mov_saldo_atual CHECK (saldo_atual >= 0)
);

CREATE INDEX IF NOT EXISTS idx_movimentacao_estoque_material
    ON movimentacao_estoque(material_id, criado_em DESC);
