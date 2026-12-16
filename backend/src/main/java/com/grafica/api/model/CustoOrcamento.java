package com.grafica.api.model;

public record CustoOrcamento(
    int id,
    String tipo,
    Integer referenciaId,
    String descricao,
    double quantidadeHoras,
    double valorUnitario,
    double valorTotal
) {}
