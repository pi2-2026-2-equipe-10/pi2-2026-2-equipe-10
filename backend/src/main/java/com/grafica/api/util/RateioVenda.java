package com.grafica.api.util;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

public final class RateioVenda {

    private RateioVenda() {}

    // Valor de venda = custo total + lucro digitado pelo dono.
    public static BigDecimal valorVenda(BigDecimal custoGeral, BigDecimal lucro) {
        return custoGeral.add(lucro).setScale(2, RoundingMode.HALF_UP);
    }

    // Reparte o valor de venda entre os itens, proporcional ao custo de cada um.
    // A soma dos preços totais é exatamente igual a valorVenda.
    public static List<BigDecimal> precosTotais(List<BigDecimal> custosTotais, BigDecimal valorVenda) {
        if (custosTotais.isEmpty()) {
            throw new IllegalArgumentException("Orçamento sem itens.");
        }

        BigDecimal custoGeral = custosTotais.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        if (custoGeral.signum() <= 0) {
            throw new IllegalArgumentException("Itens sem custo não podem ser rateados.");
        }

        List<BigDecimal> resultado = new ArrayList<>();
        BigDecimal acumulado = BigDecimal.ZERO;

        for (int i = 0; i < custosTotais.size() - 1; i++) {
            BigDecimal parte = valorVenda
                    .multiply(custosTotais.get(i))
                    .divide(custoGeral, 2, RoundingMode.HALF_UP);
            resultado.add(parte);
            acumulado = acumulado.add(parte);
        }

        resultado.add(valorVenda.subtract(acumulado));
        return resultado;
    }
}