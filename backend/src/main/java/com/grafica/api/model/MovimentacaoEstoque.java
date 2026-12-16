package com.grafica.api.model;

public record MovimentacaoEstoque(
    int id,
    int materialId,
    String tipo,
    double quantidade,
    double saldoAnterior,
    double saldoAtual,
    String motivo,
    Integer funcionarioId,
    String funcionarioNome,
    String criadoEm
) {}
