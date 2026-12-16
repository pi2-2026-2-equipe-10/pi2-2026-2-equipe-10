package com.grafica.api.model;

public record Material(
    int id,
    String nome,
    String unidadeMedida,
    double custo,
    double quantidadeEstoque,
    double estoqueMinimo
) {
    public Material(int id, String nome, String unidadeMedida, double custo) {
        this(id, nome, unidadeMedida, custo, 0.0, 0.0);
    }
}
