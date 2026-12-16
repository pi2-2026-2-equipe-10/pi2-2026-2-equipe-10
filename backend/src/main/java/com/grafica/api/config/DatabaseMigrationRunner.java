package com.grafica.api.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/**
 * Garante de forma idempotente na inicialização que colunas e tabelas de migrações recentes
 * (orçamento completo em 4 blocos e controle de estoque de materiais) existam em bancos já provisionados
 * (como ambientes de produção no Render ou volumes Docker existentes).
 */
@Component
public class DatabaseMigrationRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DatabaseMigrationRunner.class);

    private final JdbcClient jdbc;

    public DatabaseMigrationRunner(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            // 1. Controle de Estoque de Materiais (init/12-controle-estoque.sql)
            jdbc.sql("ALTER TABLE material ADD COLUMN IF NOT EXISTS quantidade_estoque NUMERIC(12,3) NOT NULL DEFAULT 0").update();
            jdbc.sql("ALTER TABLE material ADD COLUMN IF NOT EXISTS estoque_minimo NUMERIC(12,3) NOT NULL DEFAULT 0").update();
            jdbc.sql("""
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
                    )
                    """).update();
            jdbc.sql("""
                    CREATE INDEX IF NOT EXISTS idx_movimentacao_estoque_material
                        ON movimentacao_estoque(material_id, criado_em DESC)
                    """).update();

            // 2. Orçamento completo em 4 blocos (init/11-orcamento-completo.sql)
            jdbc.sql("ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS numero VARCHAR(30)").update();
            jdbc.sql("ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS validade_ate DATE").update();
            jdbc.sql("ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS condicao_pagamento TEXT").update();
            jdbc.sql("ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS prazo_entrega VARCHAR(120)").update();
            jdbc.sql("ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS observacoes TEXT").update();
            jdbc.sql("ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS custo_materiais NUMERIC(12,2)").update();
            jdbc.sql("ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS custo_pessoal NUMERIC(12,2)").update();
            jdbc.sql("ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS custo_equipamentos_fixas NUMERIC(12,2)").update();
            jdbc.sql("ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS margem_base NUMERIC(12,2) NOT NULL DEFAULT 0").update();
            jdbc.sql("ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS desconto NUMERIC(12,2) NOT NULL DEFAULT 0").update();
            jdbc.sql("ALTER TABLE orcamento ADD COLUMN IF NOT EXISTS valor_final NUMERIC(12,2)").update();
            jdbc.sql("ALTER TABLE orcamento DROP CONSTRAINT IF EXISTS chk_orcamento_servico_obrigatorio_se_nao_rascunho").update();

            jdbc.sql("""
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
                    )
                    """).update();
            jdbc.sql("CREATE INDEX IF NOT EXISTS idx_item_orcamento_orcamento ON item_orcamento(orcamento_id)").update();

            jdbc.sql("""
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
                    )
                    """).update();
            jdbc.sql("CREATE INDEX IF NOT EXISTS idx_custo_orcamento_orcamento ON custo_orcamento(orcamento_id)").update();

            log.info("Verificação idempotente de migrações de banco concluída.");
        } catch (Exception e) {
            log.warn("Aviso ao verificar migrações automáticas de banco: {}", e.getMessage());
        }
    }
}
