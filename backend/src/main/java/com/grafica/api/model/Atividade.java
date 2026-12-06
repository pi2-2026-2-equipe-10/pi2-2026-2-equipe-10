package com.grafica.api.model;

public record Atividade(
    int id,
    String titulo,
    String descricao,
    String data,
    String status,
    String cor
) {}
