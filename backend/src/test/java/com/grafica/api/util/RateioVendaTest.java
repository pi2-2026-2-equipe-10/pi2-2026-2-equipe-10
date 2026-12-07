package com.grafica.api.util;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class RateioVendaTest {

    private static BigDecimal bd(String valor) {
        return new BigDecimal(valor);
    }

    @Test
    void valorVendaSomaOCustoAoLucro() {
        assertEquals(bd("150.00"), RateioVenda.valorVenda(bd("100"), bd("50")));
    }

    @Test
    void rateioProporcionalBateComOTotal() {
        List<BigDecimal> precos = RateioVenda.precosTotais(
                List.of(bd("100"), bd("200"), bd("300")), bd("1200.00"));

        assertEquals(List.of(bd("200.00"), bd("400.00"), bd("600.00")), precos);
    }

    @Test
    void diferencaDeCentavosVaiParaOUltimoItem() {
        List<BigDecimal> precos = RateioVenda.precosTotais(
                List.of(bd("1"), bd("1"), bd("1")), bd("100.00"));

        assertEquals(List.of(bd("33.33"), bd("33.33"), bd("33.34")), precos);
        assertEquals(bd("100.00"), precos.stream().reduce(BigDecimal.ZERO, BigDecimal::add));
    }

    @Test
    void custoZeroNaoPodeSerRateado() {
        assertThrows(IllegalArgumentException.class,
                () -> RateioVenda.precosTotais(List.of(bd("0"), bd("0")), bd("100")));
    }
}