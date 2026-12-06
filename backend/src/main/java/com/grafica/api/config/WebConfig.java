package com.grafica.api.config;

import com.grafica.api.security.AuthInterceptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.Arrays;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final String[] allowedOrigins;

    public WebConfig(
            @Value("${cors.allowed-origins:${CORS_ALLOWED_ORIGINS:http://localhost:5173,http://localhost:8080,http://localhost:80,http://localhost,https://dsilk-frontend.vercel.app}}")
            String originsCsv) {
        this.allowedOrigins = Arrays.stream(originsCsv.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toArray(String[]::new);
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/**")
                .allowedOrigins(allowedOrigins)
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS", "HEAD", "PATCH")
                .allowedHeaders("*")
                .allowCredentials(true);
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new AuthInterceptor())
                .addPathPatterns(
                        "/materiais", "/materiais/**",
                        "/clientes", "/clientes/**",
                        "/servicos", "/servicos/**",
                        "/orcamentos", "/orcamentos/**",
                        "/planejamento", "/planejamento/**",
                        "/atividades", "/atividades/**",
                        "/funcionarios", "/funcionarios/**",
                        "/equipamentos", "/equipamentos/**",
                        "/despesas-fixas", "/despesas-fixas/**"
                )
                .excludePathPatterns(
                        "/v3/api-docs/**",
                        "/swagger-ui/**",
                        "/swagger-ui.html"
                );
    }
}
