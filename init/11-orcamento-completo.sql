-- =====================================================================
-- Orçamento completo (issue Backend 2).
-- Substitui a migração 09 (orcamento_item e lucro), que já foi aplicada.
-- Idempotente.
-- =====================================================================

ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS numero VARCHAR(30);
ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS validade_ate DATE;
ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS condicao_pagamento TEXT;
ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS prazo_entrega VARCHAR(120);
ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS observacoes TEXT;
ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS custo_materiais NUMERIC(12,2);
ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS custo_pessoal NUMERIC(12,2);
ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS custo_equipamentos_fixas NUMERIC(12,2);
ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS margem_base NUMERIC(12,2) NOT NULL DEFAULT 0;
ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS desconto NUMERIC(12,2) NOT NULL DEFAULT 0;
ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS valor_final NUMERIC(12,2);

-- O lucro da migração 09 vira margem_base
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_name = 'orcamento' AND column_name = 'lucro') THEN
        UPDATE orcamento SET margem_base = lucro WHERE margem_base = 0 AND lucro <> 0;
    END IF;
END $$;

ALTER TABLE orcamento DROP COLUMN IF EXISTS lucro;
ALTER TABLE orcamento DROP COLUMN IF EXISTS valor_venda;

-- Os serviços agora ficam em item_orcamento, então o orçamento pode não ter servico_id
ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS chk_orcamento_servico_obrigatorio_se_nao_rascunho;

ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS chk_orcamento_margem_nao_negativa;
ALTER TABLE orcamento ADD CONSTRAINT chk_orcamento_margem_nao_negativa CHECK (margem_base >= 0);

ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS chk_orcamento_desconto_nao_negativo;
ALTER TABLE orcamento ADD CONSTRAINT chk_orcamento_desconto_nao_negativo CHECK (desconto >= 0);

-- orcamento_item (migração 09) só sai se estiver vazia
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'orcamento_item') THEN
        IF (SELECT COUNT(*) FROM orcamento_item) > 0 THEN
            RAISE EXCEPTION 'orcamento_item tem dados: migre antes de remover';
        END IF;
        DROP TABLE orcamento_item;
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS item_orcamento (
    id              SERIAL PRIMARY KEY,
    orcamento_id    INTEGER NOT NULL REFERENCES orcamento(id) ON DELETE CASCADE,
    servico_id      INTEGER REFERENCES servico(id) ON DELETE SET NULL,
    codigo          VARCHAR(30),
    descricao       VARCHAR(200) NOT NULL,
    largura         NUMERIC(10,2),
    altura          NUMERIC(10,2),
    quantidade      NUMERIC(12,3) NOT NULL DEFAULT 1,
    valor_unitario  NUMERIC(12,2) NOT NULL,
    valor_total     NUMERIC(12,2) NOT NULL,
    CONSTRAINT chk_item_quantidade CHECK (quantidade > 0),
    CONSTRAINT chk_item_valor_unitario CHECK (valor_unitario >= 0),
    CONSTRAINT chk_item_valor_total CHECK (valor_total >= 0)
);

CREATE INDEX IF NOT EXISTS idx_item_orcamento_orcamento ON item_orcamento(orcamento_id);

CREATE TABLE IF NOT EXISTS custo_orcamento (
    id                SERIAL PRIMARY KEY,
    orcamento_id      INTEGER NOT NULL REFERENCES orcamento(id) ON DELETE CASCADE,
    tipo              VARCHAR(20) NOT NULL,
    referencia_id     INTEGER,
    descricao         VARCHAR(150) NOT NULL,
    quantidade_horas  NUMERIC(12,3) NOT NULL,
    valor_unitario    NUMERIC(12,2) NOT NULL,
    valor_total       NUMERIC(12,2) NOT NULL,
    CONSTRAINT chk_custo_tipo CHECK (tipo IN ('MATERIAL', 'PESSOAL', 'EQUIPAMENTO', 'DESPESA_FIXA')),
    CONSTRAINT chk_custo_horas CHECK (quantidade_horas > 0),
    CONSTRAINT chk_custo_valor_unitario CHECK (valor_unitario >= 0),
    CONSTRAINT chk_custo_valor_total CHECK (valor_total >= 0)
);

CREATE INDEX IF NOT EXISTS idx_custo_orcamento_orcamento ON custo_orcamento(orcamento_id);