package com.grafica.api.controller;

import com.grafica.api.exception.ApiException;
import com.grafica.api.model.Cliente;
import com.grafica.api.util.Validacao;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/clientes")
@Tag(name = "Clientes", description = "Gestão de cadastro e consulta de clientes (RF003)")
public class ClienteController {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private final JdbcClient jdbc;

    public ClienteController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    private static Cliente mapear(ResultSet rs, int i) throws SQLException {
        return new Cliente(
                rs.getInt("id"),
                rs.getString("nome"),
                rs.getString("telefone"),
                rs.getString("email"),
                rs.getString("observacoes"));
    }

    private static String textoOpcional(Object valor) {
        if (valor == null) return null;
        if (!(valor instanceof String s)) {
            throw new ApiException(400, "Campos de texto opcionais devem ser enviados como texto.");
        }
        String limpo = s.trim();
        return limpo.isEmpty() ? null : limpo;
    }

    @GetMapping
    @Operation(summary = "Listar clientes (RF003)", description = "Retorna todos os clientes cadastrados em ordem alfabética.")
    @ApiResponse(responseCode = "200", description = "Lista retornada com sucesso")
    public List<Cliente> listar() {
        return jdbc.sql("SELECT id, nome, telefone, email, observacoes FROM cliente ORDER BY nome")
                .query(ClienteController::mapear)
                .list();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consultar cliente por ID (RF003)", description = "Retorna os detalhes de um cliente específico.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Cliente encontrado"),
            @ApiResponse(responseCode = "400", description = "ID inválido"),
            @ApiResponse(responseCode = "404", description = "Cliente não encontrado")
    })
    public Cliente buscar(@PathVariable String id) {
        Double idNumerico = Validacao.numeroPositivo(id);
        if (idNumerico == null || idNumerico != Math.floor(idNumerico)) {
            throw new ApiException(400, "O id informado na URL é inválido.");
        }

        return jdbc.sql("SELECT id, nome, telefone, email, observacoes FROM cliente WHERE id = :id")
                .param("id", idNumerico.intValue())
                .query(ClienteController::mapear)
                .optional()
                .orElseThrow(() -> new ApiException(404, "Cliente não encontrado."));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cadastrar cliente (RF003)", description = "Cadastra um novo cliente com nome obrigatório e e-mail único.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Cliente cadastrado com sucesso"),
            @ApiResponse(responseCode = "400", description = "Nome obrigatório ausente"),
            @ApiResponse(responseCode = "409", description = "E-mail já utilizado por outro cliente")
    })
    public Cliente cadastrar(@RequestBody(required = false) Map<String, Object> corpo) {
        Object nome = corpo == null ? null : corpo.get("nome");
        Object telefone = corpo == null ? null : corpo.get("telefone");
        Object email = corpo == null ? null : corpo.get("email");
        Object observacoes = corpo == null ? null : corpo.get("observacoes");

        if (!Validacao.textoObrigatorio(nome)) {
            throw new ApiException(400, "O campo 'nome' é obrigatório.");
        }

        String nomeLimpo = ((String) nome).trim();
        String telLimpo = textoOpcional(telefone);
        String emailLimpo = validarENormalizarEmail(email);
        String obsLimpa = textoOpcional(observacoes);
        validarTamanhos(nomeLimpo, telLimpo, emailLimpo);

        if (emailLimpo != null && emailJaExiste(emailLimpo, null)) {
            throw new ApiException(409, "Já existe um cliente com este e-mail.");
        }

        int novoId = jdbc.sql("""
                INSERT INTO cliente (nome, telefone, email, observacoes)
                VALUES (:nome, :telefone, :email, :obs) RETURNING id
                """)
                .param("nome", nomeLimpo)
                .param("telefone", telLimpo)
                .param("email", emailLimpo)
                .param("obs", obsLimpa)
                .query(Integer.class)
                .single();

        return new Cliente(novoId, nomeLimpo, telLimpo, emailLimpo, obsLimpa);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Editar cliente (RF003)", description = "Atualiza os dados de um cliente existente mantendo validação de nome obrigatório e e-mail único.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Cliente atualizado com sucesso"),
            @ApiResponse(responseCode = "400", description = "ID ou dados inválidos"),
            @ApiResponse(responseCode = "404", description = "Cliente não encontrado"),
            @ApiResponse(responseCode = "409", description = "E-mail já utilizado por outro cliente")
    })
    public Cliente atualizar(@PathVariable String id, @RequestBody(required = false) Map<String, Object> corpo) {
        Cliente existente = buscar(id);

        Object nome = corpo == null ? null : corpo.get("nome");
        Object telefone = corpo == null ? null : corpo.get("telefone");
        Object email = corpo == null ? null : corpo.get("email");
        Object observacoes = corpo == null ? null : corpo.get("observacoes");

        if (!Validacao.textoObrigatorio(nome)) {
            throw new ApiException(400, "O campo 'nome' é obrigatório.");
        }

        String nomeLimpo = ((String) nome).trim();
        String telLimpo = textoOpcional(telefone);
        String emailLimpo = validarENormalizarEmail(email);
        String obsLimpa = textoOpcional(observacoes);
        validarTamanhos(nomeLimpo, telLimpo, emailLimpo);

        if (emailLimpo != null && emailJaExiste(emailLimpo, existente.id())) {
            throw new ApiException(409, "Já existe um cliente com este e-mail.");
        }

        jdbc.sql("""
                UPDATE cliente
                SET nome = :nome, telefone = :telefone, email = :email, observacoes = :obs
                WHERE id = :id
                """)
                .param("nome", nomeLimpo)
                .param("telefone", telLimpo)
                .param("email", emailLimpo)
                .param("obs", obsLimpa)
                .param("id", existente.id())
                .update();

        return new Cliente(existente.id(), nomeLimpo, telLimpo, emailLimpo, obsLimpa);
    }

    private static String validarENormalizarEmail(Object email) {
        String limpo = textoOpcional(email);
        if (limpo == null) return null;
        String normalizado = limpo.toLowerCase();
        if (!EMAIL_PATTERN.matcher(normalizado).matches()) {
            throw new ApiException(400, "O campo 'email' informado não possui um formato válido.");
        }
        return normalizado;
    }

    private static void validarTamanhos(String nome, String telefone, String email) {
        if (nome.length() > 150) {
            throw new ApiException(400, "O campo 'nome' pode ter no máximo 150 caracteres.");
        }
        if (telefone != null && telefone.length() > 20) {
            throw new ApiException(400, "O campo 'telefone' pode ter no máximo 20 caracteres.");
        }
        if (email != null && email.length() > 150) {
            throw new ApiException(400, "O campo 'email' pode ter no máximo 150 caracteres.");
        }
    }

    private boolean emailJaExiste(String emailLower, Integer ignorarId) {
        if (ignorarId == null) {
            return jdbc.sql("SELECT COUNT(*) FROM cliente WHERE LOWER(email) = :email")
                    .param("email", emailLower)
                    .query(Integer.class)
                    .single() > 0;
        }
        return jdbc.sql("SELECT COUNT(*) FROM cliente WHERE LOWER(email) = :email AND id <> :id")
                .param("email", emailLower)
                .param("id", ignorarId)
                .query(Integer.class)
                .single() > 0;
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    @Operation(summary = "Excluir cliente (RF003)", description = "Exclui um cliente pelo ID, desde que não possua orçamentos vinculados.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Cliente excluído com sucesso"),
            @ApiResponse(responseCode = "400", description = "ID inválido"),
            @ApiResponse(responseCode = "404", description = "Cliente não encontrado"),
            @ApiResponse(responseCode = "409", description = "Cliente possui orçamentos vinculados")
    })
    public void excluir(@PathVariable String id) {
        Cliente existente = buscar(id);

        int qtdOrcamentos = jdbc.sql("SELECT COUNT(*) FROM orcamento WHERE cliente_id = :id")
                .param("id", existente.id())
                .query(Integer.class)
                .single();
        if (qtdOrcamentos > 0) {
            throw new ApiException(409,
                    "Não é possível excluir este cliente pois existem " + qtdOrcamentos + " orçamento(s) vinculado(s) a ele.");
        }

        jdbc.sql("DELETE FROM cliente WHERE id = :id")
                .param("id", existente.id())
                .update();
    }

    // Histórico de orçamentos do cliente (sem rascunhos e sem custos internos)
    public record OrcamentoHistorico(
            int id,
            String status,
            String criadoEm,
            String servicoNome,
            Double largura,
            Double altura) {}

    @GetMapping("/{id}/orcamentos")
    @Operation(summary = "Histórico de orçamentos do cliente", description = "Lista os orçamentos registrados para o cliente, com status atual. Rascunhos não entram e custos internos não são exibidos.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Histórico retornado com sucesso"),
            @ApiResponse(responseCode = "400", description = "ID inválido"),
            @ApiResponse(responseCode = "404", description = "Cliente não encontrado")
    })
    public List<OrcamentoHistorico> historicoOrcamentos(@PathVariable String id) {
        Cliente cliente = buscar(id);

        return jdbc.sql("""
                SELECT o.id, o.status, o.criado_em, s.nome AS servico_nome, o.largura, o.altura
                FROM orcamento o
                LEFT JOIN servico s ON o.servico_id = s.id
                WHERE o.cliente_id = :clienteId AND o.rascunho = FALSE
                ORDER BY o.criado_em DESC, o.id DESC
                """)
                .param("clienteId", cliente.id())
                .query((rs, i) -> new OrcamentoHistorico(
                        rs.getInt("id"),
                        rs.getString("status"),
                        rs.getTimestamp("criado_em") != null
                                ? rs.getTimestamp("criado_em").toInstant().toString()
                                : null,
                        rs.getString("servico_nome"),
                        rs.getObject("largura") != null ? rs.getBigDecimal("largura").doubleValue() : null,
                        rs.getObject("altura") != null ? rs.getBigDecimal("altura").doubleValue() : null))
                .list();
    }
}