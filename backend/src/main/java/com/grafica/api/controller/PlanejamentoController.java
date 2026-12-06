package com.grafica.api.controller;

import com.grafica.api.exception.ApiException;
import com.grafica.api.model.Atividade;
import com.grafica.api.util.Validacao;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;

import java.sql.Date;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.time.temporal.TemporalAdjusters;
import java.util.*;

@RestController
@Tag(name = "Planejamento e Atividades", description = "Agenda semanal de produção e tarefas de confecção (RF010 e RF011)")
public class PlanejamentoController {

    private static final Set<String> STATUS_VALIDOS = Set.of("PENDENTE", "EM_ANDAMENTO", "CONCLUIDA");
    private static final Set<String> CORES_VALIDAS = Set.of("AZUL", "ROXO", "LARANJA", "VERMELHO", "VERDE", "ROSA");

    private final JdbcClient jdbc;

    public PlanejamentoController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public record DiaPlanejamento(String dia, List<Atividade> atividades) {}

    // GET /planejamento?inicio=AAAA-MM-DD (RF010)
    @GetMapping("/planejamento")
    @Operation(summary = "Visualizar planejamento semanal (RF010)", description = "Retorna a grade semanal de produção (7 dias, segunda a domingo) agrupada por dia, com status e cor de cada atividade.")
    @ApiResponse(responseCode = "200", description = "Grade semanal retornada com sucesso")
    public List<DiaPlanejamento> obterSemana(@RequestParam(required = false) String inicio) {
        LocalDate dataBase;
        if (inicio != null && !inicio.isBlank()) {
            try {
                dataBase = LocalDate.parse(inicio.trim());
            } catch (DateTimeParseException e) {
                throw new ApiException(400, "Formato de data inválido para 'inicio'. Use AAAA-MM-DD.");
            }
        } else {
            dataBase = LocalDate.now();
        }

        LocalDate segunda = dataBase.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate domingo = segunda.plusDays(6);

        List<Atividade> todas = jdbc.sql("""
                SELECT id, titulo, descricao, data, status, cor
                FROM atividade
                WHERE data >= :inicio AND data <= :fim
                ORDER BY data,
                         CASE status WHEN 'EM_ANDAMENTO' THEN 1 WHEN 'PENDENTE' THEN 2 ELSE 3 END,
                         id
                """)
                .param("inicio", Date.valueOf(segunda))
                .param("fim", Date.valueOf(domingo))
                .query((rs, i) -> new Atividade(
                        rs.getInt("id"),
                        rs.getString("titulo"),
                        rs.getString("descricao"),
                        rs.getDate("data").toLocalDate().toString(),
                        rs.getString("status"),
                        rs.getString("cor")
                ))
                .list();

        Map<String, List<Atividade>> porDia = new LinkedHashMap<>();
        for (int i = 0; i < 7; i++) {
            String diaStr = segunda.plusDays(i).toString();
            porDia.put(diaStr, new ArrayList<>());
        }

        for (Atividade atv : todas) {
            if (porDia.containsKey(atv.data())) {
                porDia.get(atv.data()).add(atv);
            }
        }

        List<DiaPlanejamento> resposta = new ArrayList<>();
        for (Map.Entry<String, List<Atividade>> entry : porDia.entrySet()) {
            resposta.add(new DiaPlanejamento(entry.getKey(), entry.getValue()));
        }

        return resposta;
    }

    // POST /atividades (RF011)
    @PostMapping("/atividades")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Registrar atividade na agenda (RF011)", description = "Agenda um serviço ou atividade em uma data específica, com status e cor/categoria opcionais.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Atividade registrada com sucesso"),
            @ApiResponse(responseCode = "400", description = "Título, data, status ou cor inválidos")
    })
    public Atividade criarAtividade(@RequestBody(required = false) Map<String, Object> corpo) {
        Object tituloObj = corpo == null ? null : corpo.get("titulo");
        Object dataObj = corpo == null ? null : corpo.get("data");
        Object descObj = corpo == null ? null : corpo.get("descricao");
        Object statusObj = corpo == null ? null : corpo.get("status");
        Object corObj = corpo == null ? null : corpo.get("cor");

        if (!Validacao.textoObrigatorio(tituloObj)) {
            throw new ApiException(400, "O campo 'titulo' é obrigatório.");
        }
        if (!Validacao.textoObrigatorio(dataObj)) {
            throw new ApiException(400, "O campo 'data' é obrigatório (AAAA-MM-DD).");
        }

        LocalDate dataParsed;
        try {
            dataParsed = LocalDate.parse(((String) dataObj).trim());
        } catch (DateTimeParseException e) {
            throw new ApiException(400, "Formato de data inválido. Use AAAA-MM-DD.");
        }

        String titulo = ((String) tituloObj).trim();
        String descricao = textoOpcional(descObj);
        String status = validarStatus(statusObj, "PENDENTE");
        String cor = validarCor(corObj, "AZUL");

        int novoId = jdbc.sql("""
                INSERT INTO atividade (titulo, descricao, data, status, cor)
                VALUES (:titulo, :descricao, :data, :status, :cor)
                RETURNING id
                """)
                .param("titulo", titulo)
                .param("descricao", descricao)
                .param("data", Date.valueOf(dataParsed))
                .param("status", status)
                .param("cor", cor)
                .query(Integer.class)
                .single();

        return new Atividade(novoId, titulo, descricao, dataParsed.toString(), status, cor);
    }

    // PUT /atividades/{id} (RF011)
    @PutMapping("/atividades/{id}")
    @Operation(summary = "Editar atividade do planejamento (RF011)", description = "Atualiza título, descrição, data, status e cor de uma atividade da semana.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Atividade atualizada com sucesso"),
            @ApiResponse(responseCode = "400", description = "Dados inválidos"),
            @ApiResponse(responseCode = "404", description = "Atividade não encontrada")
    })
    public Atividade atualizarAtividade(@PathVariable String id, @RequestBody(required = false) Map<String, Object> corpo) {
        Atividade existente = buscarPorId(id);

        Object tituloObj = corpo == null ? null : corpo.get("titulo");
        Object dataObj = corpo == null ? null : corpo.get("data");
        Object descObj = corpo == null ? null : corpo.get("descricao");
        Object statusObj = corpo == null ? null : corpo.get("status");
        Object corObj = corpo == null ? null : corpo.get("cor");

        if (!Validacao.textoObrigatorio(tituloObj)) {
            throw new ApiException(400, "O campo 'titulo' é obrigatório.");
        }
        if (!Validacao.textoObrigatorio(dataObj)) {
            throw new ApiException(400, "O campo 'data' é obrigatório (AAAA-MM-DD).");
        }

        LocalDate dataParsed;
        try {
            dataParsed = LocalDate.parse(((String) dataObj).trim());
        } catch (DateTimeParseException e) {
            throw new ApiException(400, "Formato de data inválido. Use AAAA-MM-DD.");
        }

        String titulo = ((String) tituloObj).trim();
        String descricao = textoOpcional(descObj);
        String status = validarStatus(statusObj, existente.status());
        String cor = validarCor(corObj, existente.cor());

        jdbc.sql("""
                UPDATE atividade
                SET titulo = :titulo, descricao = :descricao, data = :data, status = :status, cor = :cor
                WHERE id = :id
                """)
                .param("titulo", titulo)
                .param("descricao", descricao)
                .param("data", Date.valueOf(dataParsed))
                .param("status", status)
                .param("cor", cor)
                .param("id", existente.id())
                .update();

        return new Atividade(existente.id(), titulo, descricao, dataParsed.toString(), status, cor);
    }

    // PATCH /atividades/{id}/status (RF011 — conclusão / transição rápida de etapa)
    @PatchMapping("/atividades/{id}/status")
    @Operation(summary = "Alterar status da atividade (RF011)", description = "Atualiza rapidamente o status de uma atividade (PENDENTE, EM_ANDAMENTO ou CONCLUIDA).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Status atualizado com sucesso"),
            @ApiResponse(responseCode = "400", description = "ID ou status inválido"),
            @ApiResponse(responseCode = "404", description = "Atividade não encontrada")
    })
    public Atividade atualizarStatus(@PathVariable String id, @RequestBody(required = false) Map<String, Object> corpo) {
        Atividade existente = buscarPorId(id);

        Object statusObj = corpo == null ? null : corpo.get("status");
        if (!Validacao.textoObrigatorio(statusObj)) {
            throw new ApiException(400, "O campo 'status' é obrigatório ('PENDENTE', 'EM_ANDAMENTO' ou 'CONCLUIDA').");
        }
        String novoStatus = validarStatus(statusObj, null);

        jdbc.sql("UPDATE atividade SET status = :status WHERE id = :id")
                .param("status", novoStatus)
                .param("id", existente.id())
                .update();

        return new Atividade(
                existente.id(),
                existente.titulo(),
                existente.descricao(),
                existente.data(),
                novoStatus,
                existente.cor()
        );
    }

    // DELETE /atividades/{id} (RF011)
    @DeleteMapping("/atividades/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Excluir atividade do planejamento (RF011)", description = "Remove uma atividade agendada na semana pelo seu ID.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Atividade removida com sucesso"),
            @ApiResponse(responseCode = "400", description = "ID inválido"),
            @ApiResponse(responseCode = "404", description = "Atividade não encontrada")
    })
    public void excluirAtividade(@PathVariable String id) {
        Double idNum = Validacao.numeroPositivo(id);
        if (idNum == null || idNum != Math.floor(idNum)) {
            throw new ApiException(400, "O id informado na URL é inválido.");
        }

        int linhas = jdbc.sql("DELETE FROM atividade WHERE id = :id")
                .param("id", idNum.intValue())
                .update();

        if (linhas == 0) {
            throw new ApiException(404, "Atividade não encontrada.");
        }
    }

    private Atividade buscarPorId(String id) {
        Double idNum = Validacao.numeroPositivo(id);
        if (idNum == null || idNum != Math.floor(idNum)) {
            throw new ApiException(400, "O id informado na URL é inválido.");
        }
        return jdbc.sql("SELECT id, titulo, descricao, data, status, cor FROM atividade WHERE id = :id")
                .param("id", idNum.intValue())
                .query((rs, i) -> new Atividade(
                        rs.getInt("id"),
                        rs.getString("titulo"),
                        rs.getString("descricao"),
                        rs.getDate("data").toLocalDate().toString(),
                        rs.getString("status"),
                        rs.getString("cor")
                ))
                .optional()
                .orElseThrow(() -> new ApiException(404, "Atividade não encontrada."));
    }

    private static String validarStatus(Object valor, String padrao) {
        if (valor == null) {
            if (padrao != null) return padrao;
            throw new ApiException(400, "O campo 'status' é obrigatório.");
        }
        if (!(valor instanceof String s)) {
            throw new ApiException(400, "O campo 'status' deve ser um texto.");
        }
        String limpo = s.trim().toUpperCase();
        if (limpo.isEmpty() && padrao != null) return padrao;
        if (!STATUS_VALIDOS.contains(limpo)) {
            throw new ApiException(400, "Status inválido. Utilize 'PENDENTE', 'EM_ANDAMENTO' ou 'CONCLUIDA'.");
        }
        return limpo;
    }

    private static String validarCor(Object valor, String padrao) {
        if (valor == null) {
            return padrao;
        }
        if (!(valor instanceof String s)) {
            throw new ApiException(400, "O campo 'cor' deve ser um texto.");
        }
        String limpo = s.trim().toUpperCase();
        if (limpo.isEmpty()) return padrao;
        if (!CORES_VALIDAS.contains(limpo)) {
            throw new ApiException(400, "Cor inválida. Utilize 'AZUL', 'ROXO', 'LARANJA', 'VERMELHO', 'VERDE' ou 'ROSA'.");
        }
        return limpo;
    }

    private static String textoOpcional(Object valor) {
        if (valor == null) return null;
        if (!(valor instanceof String s)) {
            throw new ApiException(400, "O campo 'descricao' deve ser um texto.");
        }
        String limpo = s.trim();
        return limpo.isEmpty() ? null : limpo;
    }
}
