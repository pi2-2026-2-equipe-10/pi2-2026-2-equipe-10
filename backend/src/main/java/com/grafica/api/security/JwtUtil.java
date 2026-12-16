package com.grafica.api.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

public final class JwtUtil {

    private JwtUtil() {}

    // Fallback exclusivo para desenvolvimento local; em produção configure a variável de ambiente JWT_SECRET (>= 32 bytes).
    private static final String SEGREDO_DEV = "segredo-de-desenvolvimento-com-pelo-menos-32-caracteres";
    private static final SecretKey CHAVE = inicializarChave();
    private static final long DOZE_HORAS = 12L * 60 * 60 * 1000;

    private static SecretKey inicializarChave() {
        String env = System.getenv("JWT_SECRET");
        if (env == null || env.isBlank()) {
            env = System.getProperty("JWT_SECRET");
        }
        String profiles = System.getenv("SPRING_PROFILES_ACTIVE");
        if (profiles == null || profiles.isBlank()) {
            profiles = System.getProperty("spring.profiles.active", "");
        }
        boolean ehProducao = profiles != null && profiles.toLowerCase().contains("prod");

        if (env == null || env.getBytes(StandardCharsets.UTF_8).length < 32) {
            if (ehProducao) {
                throw new IllegalStateException(
                        "JWT_SECRET é obrigatório em produção e deve ter pelo menos 32 bytes.");
            }
            return Keys.hmacShaKeyFor(SEGREDO_DEV.getBytes(StandardCharsets.UTF_8));
        }
        return Keys.hmacShaKeyFor(env.getBytes(StandardCharsets.UTF_8));
    }

    public static String gerar(int id, String nome, String perfil) {
        Date agora = new Date();
        return Jwts.builder()
                .claim("id", id)
                .claim("nome", nome)
                .claim("perfil", perfil != null ? perfil : "FUNCIONARIO")
                .issuedAt(agora)
                .expiration(new Date(agora.getTime() + DOZE_HORAS))
                .signWith(CHAVE)
                .compact();
    }

    public static String gerar(int id, String nome) {
        return gerar(id, nome, "FUNCIONARIO");
    }

    public static Claims validar(String token) {
        return Jwts.parser()
                .verifyWith(CHAVE)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
