-- =====================================================================
-- Orçamento com itens e lucro desejado pelo dono.
-- custo_total (no item) é INTERNO. preco_total (no item) é o VALOR DE
-- VENDA que aparece no PDF do cliente. Idempotente.
-- =====================================================================

CREATE TABLE IF NOT EXISTS orcamento_item (
    id            SERIAL PRIMARY KEY,
    orcamento_id  INTEGER NOT NULL REFERENCES orcamento(id) ON DELETE CASCADE,
    ordem         INTEGER NOT NULL DEFAULT 1,
    descricao     VARCHAR(200) NOT NULL,
    quantidade    NUMERIC(10,2) NOT NULL,
    custo_total   NUMERIC(12,2) NOT NULL,
    preco_total   NUMERIC(12,2) NOT NULL,
    CONSTRAINT chk_orcamento_item_quantidade CHECK (quantidade > 0),
    CONSTRAINT chk_orcamento_item_custo CHECK (custo_total >= 0),
    CONSTRAINT chk_orcamento_item_preco CHECK (preco_total >= 0),
    CONSTRAINT uq_orcamento_item_ordem UNIQUE (orcamento_id, ordem)
);

CREATE INDEX IF NOT EXISTS idx_orcamento_item_orcamento ON orcamento_item(orcamento_id);

ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS lucro NUMERIC(12,2) NOT NULL DEFAULT 0;
ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS chk_orcamento_lucro_nao_negativo;
ALTER TABLE orcamento ADD CONSTRAINT chk_orcamento_lucro_nao_negativo CHECK (lucro >= 0);

ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS valor_venda NUMERIC(12,2);