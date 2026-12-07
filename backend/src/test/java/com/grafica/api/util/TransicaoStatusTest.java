package com.grafica.api.util;

import com.grafica.api.exception.ApiException;
import org.junit.jupiter.api.Test;

import static com.grafica.api.util.TransicaoStatus.*;
import static org.junit.jupiter.api.Assertions.*;

class TransicaoStatusTest {

    @Test
    void aguardandoPodeSerAprovadoOuCancelado() {
        assertEquals(APROVADO, validarTransicao(AGUARDANDO, APROVADO));
        assertEquals(CANCELADO, validarTransicao(AGUARDANDO, CANCELADO));
    }

    @Test
    void aprovadoVaiParaProducaoOuCancelado() {
        assertEquals(EM_PRODUCAO, validarTransicao(APROVADO, EM_PRODUCAO));
        assertEquals(CANCELADO, validarTransicao(APROVADO, CANCELADO));
    }

    @Test
    void emProducaoPodeSerFinalizado() {
        assertEquals(FINALIZADO, validarTransicao(EM_PRODUCAO, FINALIZADO));
    }

    @Test
    void finalizadoNaoMuda() {
        ApiException e = assertThrows(ApiException.class, () -> validarTransicao(FINALIZADO, CANCELADO));
        assertEquals(409, e.getStatus());
    }

    @Test
    void naoPodePularEtapa() {
        ApiException e = assertThrows(ApiException.class, () -> validarTransicao(AGUARDANDO, EM_PRODUCAO));
        assertEquals(409, e.getStatus());
    }

    @Test
    void rascunhoNaoMudaPorPatch() {
        ApiException e = assertThrows(ApiException.class, () -> validarTransicao(RASCUNHO, AGUARDANDO));
        assertEquals(409, e.getStatus());
    }

    @Test
    void statusDesconhecidoRetorna400() {
        ApiException e = assertThrows(ApiException.class, () -> validarTransicao(AGUARDANDO, "XPTO"));
        assertEquals(400, e.getStatus());
    }

    @Test
    void statusAntigoNaoEAceito() {
        ApiException e = assertThrows(ApiException.class, () -> validarTransicao(AGUARDANDO, "ENVIADO"));
        assertEquals(400, e.getStatus());
    }

    @Test
    void statusInicialDependeDoRascunho() {
        assertEquals(RASCUNHO, statusInicial(true));
        assertEquals(AGUARDANDO, statusInicial(false));
    }

    @Test
    void bloqueiaEdicaoAPartirDeAguardando() {
        assertFalse(bloqueiaEdicao(RASCUNHO));
        assertTrue(bloqueiaEdicao(AGUARDANDO));
        assertTrue(bloqueiaEdicao(CANCELADO));
    }
}