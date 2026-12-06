-- =====================================================================
-- Migração 08 — Estrutura Real de Custos da Dsilk (Milestone 6 - Backend 1)
-- Referência: docs/orcamentos-referencia/README.md e planilhas Excel
--
-- Script 100% idempotente: pode ser executado tanto em um banco novo
-- quanto em um volume PostgreSQL já existente sem duplicar registros.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Equipamentos de produção (Bloco 3 das planilhas Dsilk)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS equipamento (
    id          SERIAL PRIMARY KEY,
    nome        VARCHAR(150) NOT NULL UNIQUE,
    custo_hora  NUMERIC(12,2) NOT NULL CHECK (custo_hora >= 0),
    ativo       BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO equipamento (nome, custo_hora, ativo) VALUES
    ('COMPUTADORES', 10.00,  TRUE),
    ('PLOTERS',      120.00, TRUE),
    ('ROUTER',       120.00, TRUE),
    ('GRAV. LASER',  120.00, TRUE),
    ('SERRALHERIA',  20.00,  TRUE),
    ('SAVEIRO',      20.00,  TRUE)
ON CONFLICT (nome) DO NOTHING;

-- ---------------------------------------------------------------------
-- 2. Despesas Fixas rateadas por hora (Bloco 3 das planilhas Dsilk)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS despesa_fixa (
    id          SERIAL PRIMARY KEY,
    nome        VARCHAR(150) NOT NULL UNIQUE,
    custo_hora  NUMERIC(12,2) NOT NULL CHECK (custo_hora >= 0),
    ativo       BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO despesa_fixa (nome, custo_hora, ativo) VALUES
    ('ENERGIA',  10.00, TRUE),
    ('AGUA',     1.00,  TRUE),
    ('TELEFONE', 2.00,  TRUE),
    ('ALUGUEL',  10.00, TRUE),
    ('CONTADOR', 1.00,  TRUE),
    ('IMPOSTOS', 5.00,  TRUE)
ON CONFLICT (nome) DO NOTHING;

-- ---------------------------------------------------------------------
-- 3. Custo por hora do funcionário (Bloco 2 — Pessoal)
-- Mantém retrocompatibilidade (valor padrão R$ 15,00/h; Admin R$ 20,00/h)
-- ---------------------------------------------------------------------
ALTER TABLE funcionario ADD COLUMN IF NOT EXISTS custo_hora NUMERIC(12,2);

ALTER TABLE funcionario DROP CONSTRAINT IF EXISTS chk_funcionario_custo_hora_nao_negativo;
ALTER TABLE funcionario ADD CONSTRAINT chk_funcionario_custo_hora_nao_negativo
    CHECK (custo_hora IS NULL OR custo_hora >= 0);

UPDATE funcionario
SET custo_hora = CASE WHEN perfil = 'ADMINISTRADOR' THEN 20.00 ELSE 15.00 END
WHERE custo_hora IS NULL;

ALTER TABLE funcionario ALTER COLUMN custo_hora SET DEFAULT 15.00;
