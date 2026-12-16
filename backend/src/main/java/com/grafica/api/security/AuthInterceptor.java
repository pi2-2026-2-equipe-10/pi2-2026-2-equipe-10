package com.grafica.api.security;

import com.grafica.api.exception.ApiException;
import com.grafica.api.model.Funcionario;
import com.grafica.api.repository.FuncionarioRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
public class AuthInterceptor implements HandlerInterceptor {

    private final FuncionarioRepository funcionarios;

    public AuthInterceptor(FuncionarioRepository funcionarios) {
        this.funcionarios = funcionarios;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        String method = request.getMethod();
        if ("OPTIONS".equalsIgnoreCase(method)) {
            return true;
        }

        // Apenas GET /funcionarios (exato) é rota pública (seleção inicial na tela de login)
        String uri = request.getRequestURI();
        if ("GET".equalsIgnoreCase(method) && uri.matches("^/funcionarios/?$")) {
            return true;
        }

        String cabecalho = request.getHeader("Authorization");

        if (cabecalho == null || !cabecalho.startsWith("Bearer ")) {
            throw new ApiException(401, "Não autenticado: envie o cabeçalho Authorization: Bearer <token>.");
        }

        String token = cabecalho.substring(7);

        try {
            Claims claims = JwtUtil.validar(token);
            Integer funcionarioId = claims.get("id", Integer.class);
            if (funcionarioId == null) {
                throw new ApiException(401, "Token inválido.");
            }

            // Valida no banco se o colaborador continua ativo e usa o perfil atual (revogação imediata)
            Funcionario atual = funcionarios.buscarPorId(funcionarioId).orElse(null);
            if (atual == null || !atual.ativo()) {
                throw new ApiException(401, "Usuário inativo ou sessão revogada. Faça login novamente.");
            }

            String perfilAtual = atual.perfil() != null ? atual.perfil() : "FUNCIONARIO";
            request.setAttribute("funcionario", claims);
            request.setAttribute("funcionarioId", atual.id());
            request.setAttribute("funcionarioNome", atual.nome());
            request.setAttribute("funcionarioPerfil", perfilAtual);

            boolean ehAdmin = "ADMINISTRADOR".equalsIgnoreCase(perfilAtual);

            // Gestão de funcionários exige ADMINISTRADOR (exceto GET /funcionarios/recursos para cálculo de orçamento)
            boolean ehRecursosOrcamento = "GET".equalsIgnoreCase(method)
                    && uri.matches("^/funcionarios/recursos/?$");
            if (uri.matches("^/funcionarios(/.*)?$") && !ehRecursosOrcamento && !ehAdmin) {
                throw new ApiException(403, "Acesso negado: seu perfil de usuário não tem permissão para gerenciar funcionários.");
            }

            // Mutações em Custos Operacionais (/equipamentos e /despesas-fixas) exigem ADMINISTRADOR; GET permanece autenticado
            boolean ehMutacaoCustos = !"GET".equalsIgnoreCase(method) && !"HEAD".equalsIgnoreCase(method)
                    && (uri.matches("^/equipamentos(/.*)?$") || uri.matches("^/despesas-fixas(/.*)?$"));
            if (ehMutacaoCustos && !ehAdmin) {
                throw new ApiException(403, "Acesso negado: apenas administradores podem alterar equipamentos ou despesas fixas.");
            }

            return true;
        } catch (ApiException e) {
            throw e;
        } catch (ExpiredJwtException e) {
            throw new ApiException(401, "Token expirado: faça login novamente.");
        } catch (JwtException | IllegalArgumentException e) {
            throw new ApiException(401, "Token inválido.");
        }
    }
}
