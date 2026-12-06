package com.grafica.api.model;

public record ItemOrcamento(
    int id,
    Integer servicoId,
    String codigo,
    String descricao,
    Double largura,
    Double altura,
    Double quantidade,
    Double valorUnitario,
    Double valorTotal
) {}