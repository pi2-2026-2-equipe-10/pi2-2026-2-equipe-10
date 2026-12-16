package com.grafica.api.controller;

import com.grafica.api.exception.ApiException;
import com.grafica.api.model.Funcionario;
import com.grafica.api.model.Perfil;
import com.grafica.api.repository.FuncionarioRepository;
import com.grafica.api.repository.PerfilRepository;
import com.grafica.api.security.JwtUtil;
import com.grafica.api.util.Validacao;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@Tag(name = "Funcionários e Autenticação", description = "Endpoints de autenticação, listagem e gestão de colaboradores com RBAC")
public class FuncionarioController {

    private static final BigDecimal CUSTO_MAXIMO = new BigDecimal("9999999999.99");

    public record FuncionarioResumo(int id, String nome, String perfil) {}

    public record FuncionarioRecurso(int id, String nome, String perfil, Double custoHora) {}

    public record FuncionarioCriado(int id, String nome, String perfil, boolean ativo, Double custoHora) {}

    public record LoginResposta(String token, FuncionarioResumo funcionario) {}

    private static final BCryptPasswordEncoder ENCODER = new BCryptPasswordEncoder();

    private final FuncionarioRepository funcionarios;
    private final PerfilRepository perfis;

    public FuncionarioController(FuncionarioRepository funcionarios, PerfilRepository perfis) {
        this.funcionarios = funcionarios;
        this.perfis = perfis;
    }

    // GET /funcionarios — rota pública: só ativos, sem expor senha nem custo-hora
    @GetMapping("/funcionarios")
    @Operation(summary = "Listar funcionários ativos (RF013)", description = "Retorna a lista pública de colaboradores ativos para seleção na tela de login (sem expor senha ou custo/hora).")
    @ApiResponse(responseCode = "200", description = "Lista retornada com sucesso")
    public List<FuncionarioResumo> listar() {
        return funcionarios.listarAtivos().stream()
                .map(f -> new FuncionarioResumo(f.id(), f.nome(), f.perfil()))
                .toList();
    }

    // GET /funcionarios/recursos — autenticado (qualquer perfil): colaboradores ativos com custoHora real para o Bloco 2 do orçamento
    @GetMapping("/funcionarios/recursos")
    @Operation(summary = "Listar colaboradores ativos com custo/hora para orçamentos", description = "Retorna colaboradores ativos com custoHora cadastrado no banco para composição do Bloco 2 (Pessoal) na calculadora de orçamentos.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Lista retornada com sucesso"),
            @ApiResponse(responseCode = "401", description = "Não autenticado")
    })
    public List<FuncionarioRecurso> listarRecursos() {
        return funcionarios.listarAtivos().stream()
                .map(f -> new FuncionarioRecurso(f.id(), f.nome(), f.perfil(), f.custoHora()))
                .toList();
    }

    // GET /funcionarios/todos — exclusivo para ADMINISTRADOR (ativos e inativos, com custoHora)
    @GetMapping("/funcionarios/todos")
    @Operation(summary = "Listar todos os funcionários (Gestão / Admin)", description = "Retorna colaboradores ativos e inativos incluindo custo/hora. Exclusivo para perfil ADMINISTRADOR (403 para FUNCIONARIO).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Lista completa retornada com sucesso"),
            @ApiResponse(responseCode = "401", description = "Não autenticado"),
            @ApiResponse(responseCode = "403", description = "Acesso negado: exige perfil ADMINISTRADOR")
    })
    public List<Funcionario> listarTodos() {
        return funcionarios.listarTodos();
    }

    // POST /login
    @PostMapping("/login")
    @Operation(summary = "Autenticar funcionário (RF013)", description = "Valida o funcionário e senha, retornando token JWT assinado válido por 12h contendo o perfil de acesso.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Autenticação realizada com sucesso"),
            @ApiResponse(responseCode = "400", description = "Campos obrigatórios ausentes"),
            @ApiResponse(responseCode = "401", description = "Credenciais inválidas ou funcionário inativo")
    })
    public LoginResposta login(@RequestBody(required = false) Map<String, Object> corpo) {
        Object idBruto = corpo == null ? null : corpo.get("funcionarioId");
        Object senhaBruta = corpo == null ? null : corpo.get("senha");

        if (idBruto == null || !Validacao.textoObrigatorio(senhaBruta)) {
            throw new ApiException(400, "Informe funcionarioId e senha.");
        }
        String senha = (String) senhaBruta;

        Double id = Validacao.numero(idBruto);
        if (id == null || id != Math.floor(id)) {
            throw new ApiException(401, "Funcionário não encontrado ou inativo.");
        }

        FuncionarioRepository.Credenciais f = funcionarios.buscarCredenciais(id.intValue()).orElse(null);

        if (f == null || !f.ativo()) {
            throw new ApiException(401, "Funcionário não encontrado ou inativo.");
        }
        if (!ENCODER.matches(senha, f.senhaHash())) {
            throw new ApiException(401, "Senha incorreta.");
        }

        String token = JwtUtil.gerar(f.id(), f.nome(), f.perfil());
        return new LoginResposta(token, new FuncionarioResumo(f.id(), f.nome(), f.perfil()));
    }

    // POST /funcionarios (RF012 - Cadastrar Funcionário)
    @PostMapping("/funcionarios")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cadastrar funcionário (RF012)", description = "Cadastra um novo colaborador no sistema. Exige autenticação com perfil ADMINISTRADOR (retorna 403 Forbidden para perfil FUNCIONARIO).")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Funcionário cadastrado com sucesso"),
            @ApiResponse(responseCode = "400", description = "Campos obrigatórios ausentes ou perfil/custo inválido"),
            @ApiResponse(responseCode = "401", description = "Não autenticado ou token inválido"),
            @ApiResponse(responseCode = "403", description = "Acesso negado: perfil não possui permissão")
    })
    public FuncionarioCriado cadastrar(@RequestBody(required = false) Map<String, Object> corpo) {
        Object nomeObj = corpo == null ? null : corpo.get("nome");
        Object senhaObj = corpo == null ? null : corpo.get("senha");
        Object perfilObj = corpo == null ? null : corpo.get("perfil");
        Object ativoObj = corpo == null ? null : corpo.get("ativo");
        Object custoHoraObj = corpo == null ? null : corpo.get("custoHora");

        if (!Validacao.textoObrigatorio(nomeObj)) {
            throw new ApiException(400, "O campo 'nome' é obrigatório.");
        }
        if (!Validacao.textoObrigatorio(senhaObj)) {
            throw new ApiException(400, "O campo 'senha' é obrigatório.");
        }

        String nome = ((String) nomeObj).trim();
        if (nome.length() > 150) {
            throw new ApiException(400, "O campo 'nome' pode ter no máximo 150 caracteres.");
        }
        if (funcionarios.existeOutroComMesmoNome(nome, null)) {
            throw new ApiException(409, "Já existe um colaborador cadastrado com este nome.");
        }

        String senha = (String) senhaObj;
        if (senha.length() < 6) {
            throw new ApiException(400, "A senha deve possuir pelo menos 6 caracteres.");
        }
        String perfil = resolverPerfil(perfilObj, "FUNCIONARIO");
        boolean ativo = validarBooleanoOpcional(ativoObj, true, "ativo");

        BigDecimal custoHoraPadrao = "ADMINISTRADOR".equals(perfil)
                ? new BigDecimal("20.00")
                : new BigDecimal("15.00");
        BigDecimal custoHora = validarCustoHoraOpcional(custoHoraObj, custoHoraPadrao);

        String hash = ENCODER.encode(senha);
        int novoId = funcionarios.cadastrar(nome, hash, ativo, perfil, custoHora);

        Funcionario criado = funcionarios.buscarPorId(novoId)
                .orElseThrow(() -> new ApiException(500, "Funcionário cadastrado, mas não encontrado em seguida."));
        return new FuncionarioCriado(criado.id(), criado.nome(), criado.perfil(), criado.ativo(), criado.custoHora());
    }

    // PUT /funcionarios/{id} — exclusivo para ADMINISTRADOR
    @PutMapping("/funcionarios/{id}")
    @Operation(summary = "Editar funcionário (Gestão / Admin)", description = "Atualiza nome, perfil, status ativo, custo/hora e opcionalmente a senha de um colaborador. Exclusivo para perfil ADMINISTRADOR.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Funcionário atualizado com sucesso"),
            @ApiResponse(responseCode = "400", description = "Dados inválidos"),
            @ApiResponse(responseCode = "401", description = "Não autenticado"),
            @ApiResponse(responseCode = "403", description = "Acesso negado: exige perfil ADMINISTRADOR"),
            @ApiResponse(responseCode = "404", description = "Funcionário não encontrado")
    })
    public Funcionario atualizar(@PathVariable String id,
                                 @RequestBody(required = false) Map<String, Object> corpo,
                                 HttpServletRequest request) {
        Double idNum = Validacao.numeroPositivo(id);
        if (idNum == null || idNum != Math.floor(idNum)) {
            throw new ApiException(400, "O id informado na URL é inválido.");
        }

        Funcionario existente = funcionarios.buscarPorId(idNum.intValue())
                .orElseThrow(() -> new ApiException(404, "Funcionário não encontrado."));

        Object nomeObj = corpo == null ? null : corpo.get("nome");
        Object perfilObj = corpo == null ? null : corpo.get("perfil");
        Object ativoObj = corpo == null ? null : corpo.get("ativo");
        Object custoHoraObj = corpo == null ? null : corpo.get("custoHora");
        Object senhaObj = corpo == null ? null : corpo.get("senha");

        if (!Validacao.textoObrigatorio(nomeObj)) {
            throw new ApiException(400, "O campo 'nome' é obrigatório.");
        }

        String nome = ((String) nomeObj).trim();
        if (nome.length() > 150) {
            throw new ApiException(400, "O campo 'nome' pode ter no máximo 150 caracteres.");
        }
        if (funcionarios.existeOutroComMesmoNome(nome, existente.id())) {
            throw new ApiException(409, "Já existe outro colaborador cadastrado com este nome.");
        }

        String perfil = resolverPerfil(perfilObj, existente.perfil());
        boolean ativo = validarBooleanoOpcional(ativoObj, existente.ativo(), "ativo");

        Integer authId = request != null ? (Integer) request.getAttribute("funcionarioId") : null;
        if (authId != null && authId.intValue() == existente.id()) {
            if (!ativo) {
                throw new ApiException(409, "Você não pode desativar o próprio usuário administrador.");
            }
            if (!"ADMINISTRADOR".equalsIgnoreCase(perfil)) {
                throw new ApiException(409, "Você não pode remover o próprio perfil de administrador.");
            }
        }

        boolean eraAdminAtivo = existente.ativo() && "ADMINISTRADOR".equalsIgnoreCase(existente.perfil());
        boolean continuaAdminAtivo = ativo && "ADMINISTRADOR".equalsIgnoreCase(perfil);
        if (eraAdminAtivo && !continuaAdminAtivo && funcionarios.contarAdminsAtivos() <= 1) {
            throw new ApiException(409, "Não é possível desativar ou rebaixar o último administrador ativo do sistema.");
        }

        BigDecimal custoAtual = existente.custoHora() != null
                ? BigDecimal.valueOf(existente.custoHora()).setScale(2, RoundingMode.HALF_UP)
                : new BigDecimal("15.00");
        BigDecimal custoHora = validarCustoHoraOpcional(custoHoraObj, custoAtual);

        if (senhaObj != null) {
            if (!(senhaObj instanceof String senhaStr)) {
                throw new ApiException(400, "O campo 'senha' deve ser um texto.");
            }
            if (!senhaStr.isBlank() && senhaStr.length() < 6) {
                throw new ApiException(400, "A nova senha deve possuir pelo menos 6 caracteres.");
            }
        }

        funcionarios.atualizar(existente.id(), nome, ativo, perfil, custoHora);

        if (senhaObj instanceof String senhaStr && !senhaStr.isBlank()) {
            funcionarios.atualizarSenha(existente.id(), ENCODER.encode(senhaStr));
        }

        return funcionarios.buscarPorId(existente.id())
                .orElseThrow(() -> new ApiException(500, "Funcionário atualizado, mas não encontrado em seguida."));
    }

    private static boolean validarBooleanoOpcional(Object valor, boolean padrao, String campo) {
        if (valor == null) {
            return padrao;
        }
        if (valor instanceof Boolean b) {
            return b;
        }
        throw new ApiException(400, "O campo '" + campo + "' deve ser booleano (true ou false).");
    }

    private String resolverPerfil(Object perfilObj, String padrao) {
        if (perfilObj == null) {
            return padrao;
        }
        if (!(perfilObj instanceof String texto)) {
            throw new ApiException(400, "O campo 'perfil' deve ser um texto.");
        }
        if (texto.isBlank()) {
            return padrao;
        }
        String codigo = texto.trim().toUpperCase();
        if (!perfis.existe(codigo)) {
            String validos = perfis.listar().stream().map(Perfil::codigo).collect(Collectors.joining(", "));
            throw new ApiException(400, "Perfil inválido. Utilize um dos perfis: " + validos + ".");
        }
        return codigo;
    }

    private static BigDecimal validarCustoHoraOpcional(Object valor, BigDecimal padrao) {
        if (valor == null || (valor instanceof String s && s.isBlank())) {
            return padrao;
        }
        Double n = Validacao.numero(valor);
        if (n == null || n < 0) {
            throw new ApiException(400, "O campo 'custoHora' deve ser um número maior ou igual a zero.");
        }
        BigDecimal custoDb = BigDecimal.valueOf(n).setScale(2, RoundingMode.HALF_UP);
        if (custoDb.compareTo(CUSTO_MAXIMO) > 0) {
            throw new ApiException(400, "O campo 'custoHora' excede o valor máximo permitido.");
        }
        return custoDb;
    }
}
