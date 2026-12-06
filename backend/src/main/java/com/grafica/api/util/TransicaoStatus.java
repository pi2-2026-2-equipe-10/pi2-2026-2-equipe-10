package com.grafica.api.util;

import com.grafica.api.exception.ApiException;

import java.util.Map;
import java.util.Set;

public final class TransicaoStatus {

    public static final String RASCUNHO = "RASCUNHO";
    public static final String AGUARDANDO = "AGUARDANDO";
    public static final String APROVADO = "APROVADO";
    public static final String EM_PRODUCAO = "EM_PRODUCAO";
    public static final String FINALIZADO = "FINALIZADO";
    public static final String CANCELADO = "CANCELADO";

    private static final Set<String> VALIDOS = Set.of(
            RASCUNHO, AGUARDANDO, APROVADO, EM_PRODUCAO, FINALIZADO, CANCELADO);

    // Etapas alcançadas por PATCH a partir de cada status.
    // RASCUNHO não muda por PATCH: é finalizado pelo PUT, que o passa para AGUARDANDO.
    private static final Map<String, Set<String>> PERMITIDAS = Map.of(
            RASCUNHO, Set.of(),
            AGUARDANDO, Set.of(APROVADO, CANCELADO),
            APROVADO, Set.of(EM_PRODUCAO, CANCELADO),
            EM_PRODUCAO, Set.of(FINALIZADO, CANCELADO),
            FINALIZADO, Set.of(),
            CANCELADO, Set.of()
    );

    // A partir de AGUARDANDO o orçamento já foi para o cliente e não pode mais ser editado.
    private static final Set<String> BLOQUEIA_EDICAO = Set.of(
            AGUARDANDO, APROVADO, EM_PRODUCAO, FINALIZADO, CANCELADO);

    private TransicaoStatus() {}

    // Status de um orçamento recém-gravado ou finalizado pelo PUT.
    public static String statusInicial(boolean rascunho) {
        return rascunho ? RASCUNHO : AGUARDANDO;
    }

    public static boolean bloqueiaEdicao(String status) {
        return BLOQUEIA_EDICAO.contains(status);
    }

    public static String validarTransicao(String atual, String novo) {
        if (novo == null || !VALIDOS.contains(novo)) {
            throw new ApiException(400,
                    "Status inválido. Use RASCUNHO, AGUARDANDO, APROVADO, EM_PRODUCAO, FINALIZADO ou CANCELADO.");
        }
        if (!PERMITIDAS.getOrDefault(atual, Set.of()).contains(novo)) {
            throw new ApiException(409, "Transição de " + atual + " para " + novo + " não é permitida.");
        }
        return novo;
    }
}