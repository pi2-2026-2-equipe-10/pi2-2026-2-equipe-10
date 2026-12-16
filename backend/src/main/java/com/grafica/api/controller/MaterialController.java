package com.grafica.api.controller;

import com.grafica.api.exception.ApiException;
import com.grafica.api.model.Material;
import com.grafica.api.model.MovimentacaoEstoque;
import com.grafica.api.util.Validacao;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/materiais")
@Tag(name = "Materiais", description = "Gestão de insumos, custos unitários e controle de estoque (RF001, RF002 e Issue #125)")
public class MaterialController {

    private static final BigDecimal CUSTO_MAXIMO = new BigDecimal("9999999999.99");
    private static final BigDecimal ESTOQUE_MAXIMO = new BigDecimal("999999999.999");

    private final JdbcClient jdbc;

    public MaterialController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public record RespostaMovimentacao(Material material, MovimentacaoEstoque movimentacao) {}

    private static Material mapear(ResultSet rs, int i) throws SQLException {
        return new Material(
                rs.getInt("id"),
                rs.getString("nome"),
                rs.getString("unidade_medida"),
                rs.getBigDecimal("custo").doubleValue(),
                rs.getBigDecimal("quantidade_estoque").doubleValue(),
                rs.getBigDecimal("estoque_minimo").doubleValue());
    }

    private static BigDecimal validarCusto(Object custo) {
        Double custoNumerico = Validacao.numeroPositivo(custo);
        if (custoNumerico == null) {
            throw new ApiException(400, "O campo 'custo' é obrigatório e deve ser maior que zero.");
        }
        BigDecimal custoDb = BigDecimal.valueOf(custoNumerico).setScale(2, RoundingMode.HALF_UP);
        if (custoDb.signum() <= 0) {
            throw new ApiException(400, "O campo 'custo' mínimo é 0,01.");
        }
        if (custoDb.compareTo(CUSTO_MAXIMO) > 0) {
            throw new ApiException(400, "O campo 'custo' excede o valor máximo permitido.");
        }
        return custoDb;
    }

    private static BigDecimal validarEstoqueOpcional(Object valor, BigDecimal padrao, String campo) {
        if (valor == null || (valor instanceof String s && s.isBlank())) {
            return padrao;
        }
        Double num = Validacao.numero(valor);
        if (num == null || num < 0) {
            throw new ApiException(400, "O campo '" + campo + "' deve ser um número maior ou igual a zero.");
        }
        BigDecimal bd = BigDecimal.valueOf(num).setScale(3, RoundingMode.HALF_UP);
        if (bd.compareTo(ESTOQUE_MAXIMO) > 0) {
            throw new ApiException(400, "O campo '" + campo + "' excede o limite máximo permitido.");
        }
        return bd;
    }

    // GET /materiais
    @GetMapping
    @Operation(summary = "Listar materiais (RF002)", description = "Retorna todos os materiais cadastrados em ordem alfabética incluindo saldo e estoque mínimo.")
    @ApiResponse(responseCode = "200", description = "Lista retornada com sucesso")
    public List<Material> listar() {
        return jdbc.sql("SELECT id, nome, unidade_medida, custo, quantidade_estoque, estoque_minimo FROM material ORDER BY nome")
                .query(MaterialController::mapear)
                .list();
    }

    // GET /materiais/{id}
    @GetMapping("/{id}")
    @Operation(summary = "Consultar material por ID (RF002)", description = "Retorna os detalhes e saldo de estoque de um material específico.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Material encontrado"),
            @ApiResponse(responseCode = "400", description = "ID inválido"),
            @ApiResponse(responseCode = "404", description = "Material não encontrado")
    })
    public Material buscar(@PathVariable String id) {
        Double idNumerico = Validacao.numeroPositivo(id);
        if (idNumerico == null || idNumerico != Math.floor(idNumerico)) {
            throw new ApiException(400, "O id informado na URL é inválido.");
        }

        return jdbc.sql("SELECT id, nome, unidade_medida, custo, quantidade_estoque, estoque_minimo FROM material WHERE id = :id")
                .param("id", idNumerico.intValue())
                .query(MaterialController::mapear)
                .optional()
                .orElseThrow(() -> new ApiException(404, "Material não encontrado."));
    }

    // POST /materiais
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    @Operation(summary = "Cadastrar material (RF001)", description = "Cadastra um novo material com nome único, unidade de medida, custo positivo e estoque inicial/mínimo opcionais.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Material criado com sucesso"),
            @ApiResponse(responseCode = "400", description = "Dados ausentes ou inválidos"),
            @ApiResponse(responseCode = "409", description = "Material com o mesmo nome já cadastrado")
    })
    public Material cadastrar(@RequestBody(required = false) Map<String, Object> corpo, HttpServletRequest request) {
        Object nome = corpo == null ? null : corpo.get("nome");
        Object unidade = corpo == null ? null : corpo.get("unidadeMedida");
        Object custo = corpo == null ? null : corpo.get("custo");
        Object estoqueObj = corpo == null ? null : corpo.get("quantidadeEstoque");
        Object minimoObj = corpo == null ? null : corpo.get("estoqueMinimo");

        if (!Validacao.textoObrigatorio(nome)) {
            throw new ApiException(400, "O campo 'nome' é obrigatório.");
        }
        if (!Validacao.textoObrigatorio(unidade)) {
            throw new ApiException(400, "O campo 'unidadeMedida' é obrigatório.");
        }

        String nomeLimpo = ((String) nome).trim();
        String unidadeLimpa = ((String) unidade).trim();
        if (nomeLimpo.length() > 150) {
            throw new ApiException(400, "O campo 'nome' pode ter no máximo 150 caracteres.");
        }
        if (unidadeLimpa.length() > 20) {
            throw new ApiException(400, "O campo 'unidadeMedida' pode ter no máximo 20 caracteres.");
        }

        BigDecimal custoDb = validarCusto(custo);
        BigDecimal estoqueDb = validarEstoqueOpcional(estoqueObj, BigDecimal.ZERO.setScale(3), "quantidadeEstoque");
        BigDecimal minimoDb = validarEstoqueOpcional(minimoObj, BigDecimal.ZERO.setScale(3), "estoqueMinimo");

        int novoId = jdbc.sql("""
                INSERT INTO material (nome, unidade_medida, custo, quantidade_estoque, estoque_minimo)
                VALUES (:nome, :unidade, :custo, :estoque, :minimo) RETURNING id
                """)
                .param("nome", nomeLimpo)
                .param("unidade", unidadeLimpa)
                .param("custo", custoDb)
                .param("estoque", estoqueDb)
                .param("minimo", minimoDb)
                .query(Integer.class)
                .single();

        if (estoqueDb.signum() > 0) {
            Integer funcId = request != null ? (Integer) request.getAttribute("funcionarioId") : null;
            jdbc.sql("""
                    INSERT INTO movimentacao_estoque (material_id, tipo, quantidade, saldo_anterior, saldo_atual, motivo, funcionario_id)
                    VALUES (:mid, 'ENTRADA', :qtd, 0, :saldoAtual, 'Saldo inicial no cadastro', :fid)
                    """)
                    .param("mid", novoId)
                    .param("qtd", estoqueDb)
                    .param("saldoAtual", estoqueDb)
                    .param("fid", funcId)
                    .update();
        }

        return new Material(novoId, nomeLimpo, unidadeLimpa, custoDb.doubleValue(),
                estoqueDb.doubleValue(), minimoDb.doubleValue());
    }

    // PUT /materiais/{id}
    @PutMapping("/{id}")
    @Transactional
    @Operation(summary = "Editar material (RF002)", description = "Atualiza dados, custo unitário, saldo e estoque mínimo de um material existente.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Material atualizado com sucesso"),
            @ApiResponse(responseCode = "400", description = "Dados ausentes ou inválidos"),
            @ApiResponse(responseCode = "404", description = "Material não encontrado"),
            @ApiResponse(responseCode = "409", description = "Nome já utilizado por outro material")
    })
    public Material atualizar(@PathVariable String id,
                              @RequestBody(required = false) Map<String, Object> corpo,
                              HttpServletRequest request) {
        Material existente = buscar(id);

        Object nome = corpo == null ? null : corpo.get("nome");
        Object unidade = corpo == null ? null : corpo.get("unidadeMedida");
        Object custo = corpo == null ? null : corpo.get("custo");
        Object estoqueObj = corpo == null ? null : corpo.get("quantidadeEstoque");
        Object minimoObj = corpo == null ? null : corpo.get("estoqueMinimo");

        if (!Validacao.textoObrigatorio(nome)) {
            throw new ApiException(400, "O campo 'nome' é obrigatório.");
        }
        if (!Validacao.textoObrigatorio(unidade)) {
            throw new ApiException(400, "O campo 'unidadeMedida' é obrigatório.");
        }

        String nomeLimpo = ((String) nome).trim();
        String unidadeLimpa = ((String) unidade).trim();
        if (nomeLimpo.length() > 150) {
            throw new ApiException(400, "O campo 'nome' pode ter no máximo 150 caracteres.");
        }
        if (unidadeLimpa.length() > 20) {
            throw new ApiException(400, "O campo 'unidadeMedida' pode ter no máximo 20 caracteres.");
        }

        BigDecimal custoDb = validarCusto(custo);
        BigDecimal estoqueAnterior = BigDecimal.valueOf(existente.quantidadeEstoque()).setScale(3, RoundingMode.HALF_UP);
        BigDecimal minimoAnterior = BigDecimal.valueOf(existente.estoqueMinimo()).setScale(3, RoundingMode.HALF_UP);
        BigDecimal estoqueDb = validarEstoqueOpcional(estoqueObj, estoqueAnterior, "quantidadeEstoque");
        BigDecimal minimoDb = validarEstoqueOpcional(minimoObj, minimoAnterior, "estoqueMinimo");

        jdbc.sql("""
                UPDATE material
                SET nome = :nome, unidade_medida = :unidade, custo = :custo,
                    quantidade_estoque = :estoque, estoque_minimo = :minimo
                WHERE id = :id
                """)
                .param("nome", nomeLimpo)
                .param("unidade", unidadeLimpa)
                .param("custo", custoDb)
                .param("estoque", estoqueDb)
                .param("minimo", minimoDb)
                .param("id", existente.id())
                .update();

        if (estoqueDb.compareTo(estoqueAnterior) != 0) {
            Integer funcId = request != null ? (Integer) request.getAttribute("funcionarioId") : null;
            jdbc.sql("""
                    INSERT INTO movimentacao_estoque (material_id, tipo, quantidade, saldo_anterior, saldo_atual, motivo, funcionario_id)
                    VALUES (:mid, 'AJUSTE', :qtd, :saldoAnt, :saldoAtual, 'Ajuste direto na edição do material', :fid)
                    """)
                    .param("mid", existente.id())
                    .param("qtd", estoqueDb)
                    .param("saldoAnt", estoqueAnterior)
                    .param("saldoAtual", estoqueDb)
                    .param("fid", funcId)
                    .update();
        }

        return new Material(existente.id(), nomeLimpo, unidadeLimpa, custoDb.doubleValue(),
                estoqueDb.doubleValue(), minimoDb.doubleValue());
    }

    // POST /materiais/{id}/movimentacoes
    @PostMapping("/{id}/movimentacoes")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    @Operation(summary = "Registrar movimentação de estoque", description = "Registra ENTRADA (soma ao saldo), SAIDA (subtrai do saldo, bloqueando estoque negativo) ou AJUSTE (define novo saldo exato).")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Movimentação registrada com sucesso"),
            @ApiResponse(responseCode = "400", description = "Tipo ou quantidade inválidos"),
            @ApiResponse(responseCode = "404", description = "Material não encontrado"),
            @ApiResponse(responseCode = "409", description = "Estoque insuficiente para a saída solicitada")
    })
    public RespostaMovimentacao registrarMovimentacao(@PathVariable String id,
                                                      @RequestBody(required = false) Map<String, Object> corpo,
                                                      HttpServletRequest request) {
        Material existente = buscar(id);

        Object tipoObj = corpo == null ? null : corpo.get("tipo");
        Object qtdObj = corpo == null ? null : corpo.get("quantidade");
        Object motivoObj = corpo == null ? null : corpo.get("motivo");

        if (!Validacao.textoObrigatorio(tipoObj)) {
            throw new ApiException(400, "O campo 'tipo' é obrigatório ('ENTRADA', 'SAIDA' ou 'AJUSTE').");
        }
        String tipo = ((String) tipoObj).trim().toUpperCase();
        if (!"ENTRADA".equals(tipo) && !"SAIDA".equals(tipo) && !"AJUSTE".equals(tipo)) {
            throw new ApiException(400, "Tipo de movimentação inválido. Use 'ENTRADA', 'SAIDA' ou 'AJUSTE'.");
        }

        Double qtdNum = Validacao.numero(qtdObj);
        if (qtdNum == null) {
            throw new ApiException(400, "O campo 'quantidade' é obrigatório e deve ser numérico.");
        }
        BigDecimal qtdDb = BigDecimal.valueOf(qtdNum).setScale(3, RoundingMode.HALF_UP);
        if ("AJUSTE".equals(tipo)) {
            if (qtdDb.signum() < 0) {
                throw new ApiException(400, "O novo saldo de estoque não pode ser negativo.");
            }
        } else {
            if (qtdDb.signum() <= 0) {
                throw new ApiException(400, "A quantidade da movimentação deve ser maior que zero (mínimo 0,001).");
            }
        }
        if (qtdDb.compareTo(ESTOQUE_MAXIMO) > 0) {
            throw new ApiException(400, "A quantidade excede o limite máximo permitido.");
        }

        String motivo = null;
        if (motivoObj != null) {
            if (!(motivoObj instanceof String s)) {
                throw new ApiException(400, "O campo 'motivo' deve ser texto.");
            }
            motivo = s.trim().isEmpty() ? null : s.trim();
            if (motivo != null && motivo.length() > 200) {
                throw new ApiException(400, "O campo 'motivo' pode ter no máximo 200 caracteres.");
            }
        }

        BigDecimal saldoAnterior = BigDecimal.valueOf(existente.quantidadeEstoque()).setScale(3, RoundingMode.HALF_UP);
        BigDecimal saldoAtual;
        if ("ENTRADA".equals(tipo)) {
            saldoAtual = saldoAnterior.add(qtdDb);
            if (saldoAtual.compareTo(ESTOQUE_MAXIMO) > 0) {
                throw new ApiException(400, "O saldo resultante excede o limite máximo permitido.");
            }
        } else if ("SAIDA".equals(tipo)) {
            saldoAtual = saldoAnterior.subtract(qtdDb);
            if (saldoAtual.signum() < 0) {
                throw new ApiException(409,
                        "Estoque insuficiente para esta baixa. Saldo disponível: " + saldoAnterior.stripTrailingZeros().toPlainString()
                                + " " + existente.unidadeMedida() + ".");
            }
        } else {
            saldoAtual = qtdDb;
        }

        Integer funcId = request != null ? (Integer) request.getAttribute("funcionarioId") : null;
        String funcNome = request != null ? (String) request.getAttribute("funcionarioNome") : null;

        final String motivoFinal = motivo;
        final BigDecimal saldoFinal = saldoAtual;

        jdbc.sql("UPDATE material SET quantidade_estoque = :saldo WHERE id = :id")
                .param("saldo", saldoFinal)
                .param("id", existente.id())
                .update();

        MovimentacaoEstoque mov = jdbc.sql("""
                INSERT INTO movimentacao_estoque (material_id, tipo, quantidade, saldo_anterior, saldo_atual, motivo, funcionario_id)
                VALUES (:mid, :tipo, :qtd, :saldoAnt, :saldoAtual, :motivo, :fid)
                RETURNING id, criado_em
                """)
                .param("mid", existente.id())
                .param("tipo", tipo)
                .param("qtd", qtdDb)
                .param("saldoAnt", saldoAnterior)
                .param("saldoAtual", saldoFinal)
                .param("motivo", motivoFinal)
                .param("fid", funcId)
                .query((rs, i) -> new MovimentacaoEstoque(
                        rs.getInt("id"),
                        existente.id(),
                        tipo,
                        qtdDb.doubleValue(),
                        saldoAnterior.doubleValue(),
                        saldoFinal.doubleValue(),
                        motivoFinal,
                        funcId,
                        funcNome,
                        rs.getTimestamp("criado_em").toInstant().toString()))
                .single();

        Material atualizado = new Material(
                existente.id(),
                existente.nome(),
                existente.unidadeMedida(),
                existente.custo(),
                saldoAtual.doubleValue(),
                existente.estoqueMinimo());

        return new RespostaMovimentacao(atualizado, mov);
    }

    // GET /materiais/{id}/movimentacoes
    @GetMapping("/{id}/movimentacoes")
    @Operation(summary = "Listar histórico de movimentações do material", description = "Retorna até as 50 movimentações mais recentes de estoque do material informado.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Histórico retornado com sucesso"),
            @ApiResponse(responseCode = "400", description = "ID inválido"),
            @ApiResponse(responseCode = "404", description = "Material não encontrado")
    })
    public List<MovimentacaoEstoque> listarMovimentacoes(@PathVariable String id) {
        Material existente = buscar(id);
        return jdbc.sql("""
                SELECT m.id, m.material_id, m.tipo, m.quantidade, m.saldo_anterior, m.saldo_atual,
                       m.motivo, m.funcionario_id, f.nome AS funcionario_nome, m.criado_em
                FROM movimentacao_estoque m
                LEFT JOIN funcionario f ON f.id = m.funcionario_id
                WHERE m.material_id = :mid
                ORDER BY m.criado_em DESC, m.id DESC
                LIMIT 50
                """)
                .param("mid", existente.id())
                .query((rs, i) -> new MovimentacaoEstoque(
                        rs.getInt("id"),
                        rs.getInt("material_id"),
                        rs.getString("tipo"),
                        rs.getBigDecimal("quantidade").doubleValue(),
                        rs.getBigDecimal("saldo_anterior").doubleValue(),
                        rs.getBigDecimal("saldo_atual").doubleValue(),
                        rs.getString("motivo"),
                        rs.getObject("funcionario_id") != null ? rs.getInt("funcionario_id") : null,
                        rs.getString("funcionario_nome"),
                        rs.getTimestamp("criado_em").toInstant().toString()))
                .list();
    }

    // DELETE /materiais/{id}
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    @Operation(summary = "Excluir material (RF002)", description = "Exclui um material pelo ID, desde que não esteja vinculado a serviços ou composições.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Material excluído com sucesso"),
            @ApiResponse(responseCode = "400", description = "ID inválido"),
            @ApiResponse(responseCode = "404", description = "Material não encontrado"),
            @ApiResponse(responseCode = "409", description = "Material em uso por serviços ou composições")
    })
    public void excluir(@PathVariable String id) {
        Material existente = buscar(id);

        int emServicos = jdbc.sql("SELECT COUNT(*) FROM servico WHERE material_id = :id")
                .param("id", existente.id())
                .query(Integer.class)
                .single();
        int emComposicoes = jdbc.sql("SELECT COUNT(*) FROM item_composicao WHERE material_id = :id")
                .param("id", existente.id())
                .query(Integer.class)
                .single();
        if (emServicos > 0 || emComposicoes > 0) {
            throw new ApiException(409,
                    "Não é possível excluir este material pois ele está vinculado a serviços ou composições.");
        }

        jdbc.sql("DELETE FROM material WHERE id = :id")
                .param("id", existente.id())
                .update();
    }
}
