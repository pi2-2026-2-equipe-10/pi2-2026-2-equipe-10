package com.grafica.api.controller;

import com.grafica.api.exception.ApiException;
import com.grafica.api.model.Equipamento;
import com.grafica.api.repository.EquipamentoRepository;
import com.grafica.api.util.Validacao;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/equipamentos")
@Tag(name = "Equipamentos", description = "Cadastro de máquinas e recursos produtivos com custo/hora (Bloco 3 — Planilhas Dsilk)")
public class EquipamentoController {

    private static final BigDecimal CUSTO_MAXIMO = new BigDecimal("9999999999.99");

    private final EquipamentoRepository equipamentos;

    public EquipamentoController(EquipamentoRepository equipamentos) {
        this.equipamentos = equipamentos;
    }

    @GetMapping
    @Operation(summary = "Listar equipamentos", description = "Retorna todos os equipamentos em ordem alfabética. Use ?apenasAtivos=true para filtrar somente os ativos.")
    @ApiResponse(responseCode = "200", description = "Lista retornada com sucesso")
    public List<Equipamento> listar(@RequestParam(required = false, defaultValue = "false") boolean apenasAtivos) {
        return apenasAtivos ? equipamentos.listarAtivos() : equipamentos.listarTodos();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consultar equipamento por ID", description = "Retorna os detalhes de um equipamento específico.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Equipamento encontrado"),
            @ApiResponse(responseCode = "400", description = "ID inválido"),
            @ApiResponse(responseCode = "404", description = "Equipamento não encontrado")
    })
    public Equipamento buscar(@PathVariable String id) {
        Double idNum = Validacao.numeroPositivo(id);
        if (idNum == null || idNum != Math.floor(idNum)) {
            throw new ApiException(400, "O id informado na URL é inválido.");
        }
        return equipamentos.buscarPorId(idNum.intValue())
                .orElseThrow(() -> new ApiException(404, "Equipamento não encontrado."));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cadastrar equipamento", description = "Cadastra um novo equipamento com nome único e custo por hora (>= 0).")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Equipamento criado com sucesso"),
            @ApiResponse(responseCode = "400", description = "Dados ausentes ou inválidos"),
            @ApiResponse(responseCode = "409", description = "Equipamento com o mesmo nome já cadastrado")
    })
    public Equipamento cadastrar(@RequestBody(required = false) Map<String, Object> corpo) {
        Object nomeObj = corpo == null ? null : corpo.get("nome");
        Object custoHoraObj = corpo == null ? null : corpo.get("custoHora");
        Object ativoObj = corpo == null ? null : corpo.get("ativo");

        if (!Validacao.textoObrigatorio(nomeObj)) {
            throw new ApiException(400, "O campo 'nome' é obrigatório.");
        }
        String nomeLimpo = ((String) nomeObj).trim();
        if (nomeLimpo.length() > 150) {
            throw new ApiException(400, "O campo 'nome' pode ter no máximo 150 caracteres.");
        }
        BigDecimal custoDb = validarCustoHora(custoHoraObj);
        boolean ativo = validarBooleanoOpcional(ativoObj, true);

        int novoId = equipamentos.cadastrar(nomeLimpo, custoDb, ativo);
        return new Equipamento(novoId, nomeLimpo, custoDb.doubleValue(), ativo);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Editar equipamento", description = "Atualiza nome, custo por hora e status ativo de um equipamento.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Equipamento atualizado com sucesso"),
            @ApiResponse(responseCode = "400", description = "Dados inválidos"),
            @ApiResponse(responseCode = "404", description = "Equipamento não encontrado"),
            @ApiResponse(responseCode = "409", description = "Já existe outro equipamento com este nome")
    })
    public Equipamento atualizar(@PathVariable String id, @RequestBody(required = false) Map<String, Object> corpo) {
        Equipamento existente = buscar(id);

        Object nomeObj = corpo == null ? null : corpo.get("nome");
        Object custoHoraObj = corpo == null ? null : corpo.get("custoHora");
        Object ativoObj = corpo == null ? null : corpo.get("ativo");

        if (!Validacao.textoObrigatorio(nomeObj)) {
            throw new ApiException(400, "O campo 'nome' é obrigatório.");
        }
        String nomeLimpo = ((String) nomeObj).trim();
        if (nomeLimpo.length() > 150) {
            throw new ApiException(400, "O campo 'nome' pode ter no máximo 150 caracteres.");
        }
        BigDecimal custoDb = validarCustoHora(custoHoraObj);
        boolean ativo = validarBooleanoOpcional(ativoObj, existente.ativo());

        equipamentos.atualizar(existente.id(), nomeLimpo, custoDb, ativo);
        return new Equipamento(existente.id(), nomeLimpo, custoDb.doubleValue(), ativo);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Excluir equipamento", description = "Exclui permanentemente um equipamento cadastrado (exclusivo ADMINISTRADOR).")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Equipamento excluído com sucesso"),
            @ApiResponse(responseCode = "400", description = "ID inválido"),
            @ApiResponse(responseCode = "403", description = "Acesso negado: exige perfil ADMINISTRADOR"),
            @ApiResponse(responseCode = "404", description = "Equipamento não encontrado")
    })
    public void excluir(@PathVariable String id) {
        Equipamento existente = buscar(id);
        equipamentos.excluir(existente.id());
    }

    private static boolean validarBooleanoOpcional(Object valor, boolean padrao) {
        if (valor == null) {
            return padrao;
        }
        if (valor instanceof Boolean b) {
            return b;
        }
        throw new ApiException(400, "O campo 'ativo' deve ser booleano (true ou false).");
    }

    private static BigDecimal validarCustoHora(Object valor) {
        Double n = Validacao.numero(valor);
        if (n == null || n < 0) {
            throw new ApiException(400, "O campo 'custoHora' é obrigatório e deve ser um número maior ou igual a zero.");
        }
        BigDecimal custoDb = BigDecimal.valueOf(n).setScale(2, RoundingMode.HALF_UP);
        if (custoDb.compareTo(CUSTO_MAXIMO) > 0) {
            throw new ApiException(400, "O campo 'custoHora' excede o valor máximo permitido.");
        }
        return custoDb;
    }
}
