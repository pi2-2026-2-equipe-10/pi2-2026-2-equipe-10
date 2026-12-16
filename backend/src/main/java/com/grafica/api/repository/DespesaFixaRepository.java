package com.grafica.api.repository;

import com.grafica.api.model.DespesaFixa;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

@Repository
public class DespesaFixaRepository {

    private final JdbcClient jdbc;

    public DespesaFixaRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    private static DespesaFixa mapear(ResultSet rs, int i) throws SQLException {
        return new DespesaFixa(
                rs.getInt("id"),
                rs.getString("nome"),
                rs.getBigDecimal("custo_hora").doubleValue(),
                rs.getBoolean("ativo"));
    }

    public List<DespesaFixa> listarTodos() {
        return jdbc.sql("SELECT id, nome, custo_hora, ativo FROM despesa_fixa ORDER BY nome")
                .query(DespesaFixaRepository::mapear)
                .list();
    }

    public List<DespesaFixa> listarAtivos() {
        return jdbc.sql("SELECT id, nome, custo_hora, ativo FROM despesa_fixa WHERE ativo = TRUE ORDER BY nome")
                .query(DespesaFixaRepository::mapear)
                .list();
    }

    public Optional<DespesaFixa> buscarPorId(int id) {
        return jdbc.sql("SELECT id, nome, custo_hora, ativo FROM despesa_fixa WHERE id = :id")
                .param("id", id)
                .query(DespesaFixaRepository::mapear)
                .optional();
    }

    public int cadastrar(String nome, BigDecimal custoHora, boolean ativo) {
        return jdbc.sql("""
                INSERT INTO despesa_fixa (nome, custo_hora, ativo)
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
                UPDATE despesa_fixa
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
        return jdbc.sql("DELETE FROM despesa_fixa WHERE id = :id")
                .param("id", id)
                .update() > 0;
    }
}
