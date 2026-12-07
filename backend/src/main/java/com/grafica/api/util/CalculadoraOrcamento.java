package com.grafica.api.util;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

public final class CalculadoraOrcamento {

    private static final int ESCALA = 2;

    private CalculadoraOrcamento() {}

    // Uma linha de custo: quantidade (ou horas) × valor unitário.
    public record Linha(BigDecimal quantidade, BigDecimal valorUnitario) {

        public Linha {
            if (quantidade == null || quantidade.signum() < 0) {
                throw new IllegalArgumentException("Quantidade inválida.");
            }
            if (valorUnitario == null || valorUnitario.signum() < 0) {
                throw new IllegalArgumentException("Valor unitário inválido.");
            }
        }

        public BigDecimal total() {
            return quantidade.multiply(valorUnitario).setScale(ESCALA, RoundingMode.HALF_UP);
        }
    }

    public record Resumo(
            BigDecimal totalMaterial,
            BigDecimal totalPessoal,
            BigDecimal totalEquipamentosFixas,
            BigDecimal margemBase,
            BigDecimal desconto,
            BigDecimal margemLiquida,
            BigDecimal valorFinal) {}

    // valorFinal = totalMaterial + totalPessoal + totalEquipamentosFixas + (margemBase - desconto)
    public static Resumo calcular(List<Linha> materiais, List<Linha> pessoal, List<Linha> equipamentosFixas,
                                  BigDecimal margemBase, BigDecimal desconto) {
        BigDecimal mb = margemBase == null ? BigDecimal.ZERO : margemBase;
        BigDecimal ds = desconto == null ? BigDecimal.ZERO : desconto;

        if (mb.signum() < 0) {
            throw new IllegalArgumentException("A margem base não pode ser negativa.");
        }
        if (ds.signum() < 0) {
            throw new IllegalArgumentException("O desconto não pode ser negativo.");
        }
        if (ds.compareTo(mb) > 0) {
            throw new IllegalArgumentException("O desconto não pode ser maior que a margem base.");
        }

        BigDecimal totalMaterial = somar(materiais);
        BigDecimal totalPessoal = somar(pessoal);
        BigDecimal totalEquipamentos = somar(equipamentosFixas);
        BigDecimal margemLiquida = mb.subtract(ds).setScale(ESCALA, RoundingMode.HALF_UP);
        BigDecimal valorFinal = totalMaterial.add(totalPessoal).add(totalEquipamentos).add(margemLiquida);

        return new Resumo(
                totalMaterial,
                totalPessoal,
                totalEquipamentos,
                mb.setScale(ESCALA, RoundingMode.HALF_UP),
                ds.setScale(ESCALA, RoundingMode.HALF_UP),
                margemLiquida,
                valorFinal);
    }

    private static BigDecimal somar(List<Linha> linhas) {
        BigDecimal zero = BigDecimal.ZERO.setScale(ESCALA);
        if (linhas == null) return zero;
        return linhas.stream().map(Linha::total).reduce(zero, BigDecimal::add);
    }
}