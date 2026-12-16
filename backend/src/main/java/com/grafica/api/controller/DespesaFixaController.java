package com.grafica.api.controller;

import com.grafica.api.exception.ApiException;
import com.grafica.api.model.DespesaFixa;
import com.grafica.api.repository.DespesaFixaRepository;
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
@RequestMapping("/despesas-fixas")
@Tag(name = "Despesas Fixas", description = "Cadastro de despesas fixas rateadas por hora (Bloco 3 — Planilhas Dsilk)")
public class DespesaFixaController {

    private static final BigDecimal CUSTO_MAXIMO = new BigDecimal("9999999999.99");

    private final DespesaFixaRepository despesas;

    public DespesaFixaController(DespesaFixaRepository despesas) {
        this.despesas = despesas;
    }

    @GetMapping
    @Operation(summary = "Listar despesas fixas", description = "Retorna todas as despesas fixas em ordem alfabética. Use ?apenasAtivos=true para filtrar somente as ativas.")
    @ApiResponse(responseCode = "200", description = "Lista retornada com sucesso")
    public List<DespesaFixa> listar(@RequestParam(required = false, defaultValue = "false") boolean apenasAtivos) {
        return apenasAtivos ? despesas.listarAtivos() : despesas.listarTodos();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consultar despesa fixa por ID", description = "Retorna os detalhes de uma despesa fixa específica.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Despesa fixa encontrada"),
            @ApiResponse(responseCode = "400", description = "ID inválido"),
            @ApiResponse(responseCode = "404", description = "Despesa fixa não encontrada")
    })
    public DespesaFixa buscar(@PathVariable String id) {
        Double idNum = Validacao.numeroPositivo(id);
        if (idNum == null || idNum != Math.floor(idNum)) {
            throw new ApiException(400, "O id informado na URL é inválido.");
        }
        return despesas.buscarPorId(idNum.intValue())
                .orElseThrow(() -> new ApiException(404, "Despesa fixa não encontrada."));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cadastrar despesa fixa", description = "Cadastra uma nova despesa fixa com nome único e taxa por hora (>= 0).")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Despesa fixa criada com sucesso"),
            @ApiResponse(responseCode = "400", description = "Dados ausentes ou inválidos"),
            @ApiResponse(responseCode = "409", description = "Despesa fixa com o mesmo nome já cadastrada")
    })
    public DespesaFixa cadastrar(@RequestBody(required = false) Map<String, Object> corpo) {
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

        int novoId = despesas.cadastrar(nomeLimpo, custoDb, ativo);
        return new DespesaFixa(novoId, nomeLimpo, custoDb.doubleValue(), ativo);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Editar despesa fixa", description = "Atualiza nome, taxa por hora e status ativo de uma despesa fixa.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Despesa fixa atualizada com sucesso"),
            @ApiResponse(responseCode = "400", description = "Dados inválidos"),
            @ApiResponse(responseCode = "404", description = "Despesa fixa não encontrada"),
            @ApiResponse(responseCode = "409", description = "Já existe outra despesa fixa com este nome")
    })
    public DespesaFixa atualizar(@PathVariable String id, @RequestBody(required = false) Map<String, Object> corpo) {
        DespesaFixa existente = buscar(id);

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

        despesas.atualizar(existente.id(), nomeLimpo, custoDb, ativo);
        return new DespesaFixa(existente.id(), nomeLimpo, custoDb.doubleValue(), ativo);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Excluir despesa fixa", description = "Exclui permanentemente uma despesa fixa cadastrada (exclusivo ADMINISTRADOR).")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Despesa fixa excluída com sucesso"),
            @ApiResponse(responseCode = "400", description = "ID inválido"),
            @ApiResponse(responseCode = "403", description = "Acesso negado: exige perfil ADMINISTRADOR"),
            @ApiResponse(responseCode = "404", description = "Despesa fixa não encontrada")
    })
    public void excluir(@PathVariable String id) {
        DespesaFixa existente = buscar(id);
        despesas.excluir(existente.id());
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
