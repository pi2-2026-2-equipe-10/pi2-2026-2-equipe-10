package com.grafica.api.repository;

import com.grafica.api.model.Equipamento;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

@Repository
public class EquipamentoRepository {

    private final JdbcClient jdbc;

    public EquipamentoRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    private static Equipamento mapear(ResultSet rs, int i) throws SQLException {
        return new Equipamento(
                rs.getInt("id"),
                rs.getString("nome"),
                rs.getBigDecimal("custo_hora").doubleValue(),
                rs.getBoolean("ativo"));
    }

    public List<Equipamento> listarTodos() {
        return jdbc.sql("SELECT id, nome, custo_hora, ativo FROM equipamento ORDER BY nome")
                .query(EquipamentoRepository::mapear)
                .list();
    }

    public List<Equipamento> listarAtivos() {
        return jdbc.sql("SELECT id, nome, custo_hora, ativo FROM equipamento WHERE ativo = TRUE ORDER BY nome")
                .query(EquipamentoRepository::mapear)
                .list();
    }

    public Optional<Equipamento> buscarPorId(int id) {
        return jdbc.sql("SELECT id, nome, custo_hora, ativo FROM equipamento WHERE id = :id")
                .param("id", id)
                .query(EquipamentoRepository::mapear)
                .optional();
    }

    public int cadastrar(String nome, BigDecimal custoHora, boolean ativo) {
        return jdbc.sql("""
                INSERT INTO equipamento (nome, custo_hora, ativo)
                VALUES (:nome, :custoHora, :ativo) RETURNING id
                """)
                .param("nome", nome)
                .param("custoHora", custoHora)
                .param("ativo", ativo)
                .query(Integer.class)
                .single();
    }

    public boolean atualizar(int id, String nome, BigDecimal custoHora, boolean ativo) {
        int linhas = jdbc.sql("""
                UPDATE equipamento
                SET nome = :nome, custo_hora = :custoHora, ativo = :ativo
                WHERE id = :id
                """)
                .param("nome", nome)
                .param("custoHora", custoHora)
                .param("ativo", ativo)
                .param("id", id)
                .update();
        return linhas > 0;
    }

    public boolean excluir(int id) {
        return jdbc.sql("DELETE FROM equipamento WHERE id = :id")
                .param("id", id)
                .update() > 0;
    }
}
