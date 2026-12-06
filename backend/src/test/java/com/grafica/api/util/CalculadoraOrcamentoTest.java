package com.grafica.api.util;

import com.grafica.api.util.CalculadoraOrcamento.Linha;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class CalculadoraOrcamentoTest {

    private static BigDecimal bd(String valor) {
        return new BigDecimal(valor);
    }

    private static Linha bloco(String valor) {
        return new Linha(bd("1"), bd(valor));
    }

    @Test
    void reproduzPlacaTopFilm() {
        // 1.100 + 800 + 916 + (1.000 - 0) = 3.816
        var r = CalculadoraOrcamento.calcular(
                List.of(bloco("1100")), List.of(bloco("800")), List.of(bloco("916")),
                bd("1000"), bd("0"));

        assertEquals(bd("3816.00"), r.valorFinal());
        assertEquals(bd("1000.00"), r.margemLiquida());
    }

    @Test
    void reproduzAcaraucenario3() {
        // 3.200 + 1.420 + 1.810 + (1.500 - 430) = 7.500
        var r = CalculadoraOrcamento.calcular(
                List.of(bloco("3200")), List.of(bloco("1420")), List.of(bloco("1810")),
                bd("1500"), bd("430"));

        assertEquals(bd("7500.00"), r.valorFinal());
        assertEquals(bd("1070.00"), r.margemLiquida());
    }

    @Test
    void arredondaCadaLinhaComMeioParaCima() {
        // 3 × 33,335 = 100,005 → 100,01
        var r = CalculadoraOrcamento.calcular(
                List.of(new Linha(bd("3"), bd("33.335"))), null, null, bd("0"), bd("0"));

        assertEquals(bd("100.01"), r.totalMaterial());
    }

    @Test
    void recusaDescontoMaiorQueAMargem() {
        assertThrows(IllegalArgumentException.class,
                () -> CalculadoraOrcamento.calcular(null, null, null, bd("100"), bd("150")));
    }

    @Test
    void recusaQuantidadeNegativa() {
        assertThrows(IllegalArgumentException.class, () -> new Linha(bd("-1"), bd("10")));
    }
}