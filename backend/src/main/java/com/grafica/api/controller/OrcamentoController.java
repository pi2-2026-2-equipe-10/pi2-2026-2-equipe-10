package com.grafica.api.controller;

import com.grafica.api.exception.ApiException;
import com.grafica.api.model.*;
import com.grafica.api.util.CalculadoraOrcamento;
import com.grafica.api.util.RateioVenda;
import com.grafica.api.util.TransicaoStatus;
import com.grafica.api.util.Validacao;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/orcamentos")
@Tag(name = "Orçamentos e Cálculos", description = "Cálculo de custos, orçamentos com itens, status comercial e proposta ao cliente (RF006 a RF009)")
public class OrcamentoController {

    private static final Set<String> CAMPOS_COMPLETOS = Set.of(
            "itens", "materiais", "pessoal", "equipamentos", "despesasFixas", "margemBase", "desconto");

    private static final String SELECT_ORCAMENTO = """
            SELECT o.id, o.numero, o.cliente_id, o.servico_id, o.largura, o.altura, o.custo_total,
                   o.custo_materiais, o.custo_pessoal, o.custo_equipamentos_fixas, o.margem_base, o.desconto, o.valor_final,
                   o.rascunho, o.status, o.validade_ate, o.condicao_pagamento, o.prazo_entrega, o.observacoes, o.criado_em,
                   c.id as c_id, c.nome as c_nome, c.telefone as c_telefone, c.email as c_email, c.observacoes as c_obs,
                   s.id as s_id, s.nome as s_nome, s.tipo_calculo as s_tipo, s.material_id as s_mat_id,
                   s.tempo_operacao_horas as s_tempo, s.custo_hora_operacao as s_custo_h
            FROM orcamento o
            LEFT JOIN cliente c ON o.cliente_id = c.id
            LEFT JOIN servico s ON o.servico_id = s.id
            """;

    private final JdbcClient jdbc;
    private final ServicoController servicoController;

    @Value("${empresa.nome:Deusimar Ferreira de Carvalho Ltda. (Dsilk)}")
    private String empresaNome;

    @Value("${empresa.cnpj:04.644.984/0001-02}")
    private String empresaCnpj;

    @Value("${empresa.telefone:(88) 9.9956-2910}")
    private String empresaTelefone;

    @Value("${empresa.email:deusimardsilk@gmail.com}")
    private String empresaEmail;

    @Value("${empresa.endereco:Avn. Dr. Edilberto Frota, nº. 1731 - Fátima II - Crateús/CE}")
    private String empresaEndereco;

    @Value("${empresa.responsavel:Deusimar Ferreira de Carvalho}")
    private String empresaResponsavel;

    @Value("${empresa.dados-bancarios:Banco Bradesco; Ag. 997; C/C: 14251-4; PIX: CNPJ 04.644.984/0001-02 — Deusimar Ferreira de Carvalho Ltda.}")
    private String empresaDadosBancarios;

    public OrcamentoController(JdbcClient jdbc, ServicoController servicoController) {
        this.jdbc = jdbc;
        this.servicoController = servicoController;
    }

    public record CustoCalculado(double custo) {}

    public record ResumoCalculo(double totalMaterial, double totalPessoal, double totalEquipamentosFixas,
                                double margemBase, double desconto, double margemLiquida, double valorFinal) {}

    public record EmpresaProposta(String nome, String cnpj, String telefone, String email, String endereco,
                                  String responsavel, String dadosBancarios) {}

    public record ClienteProposta(String nome, String telefone, String email, String observacoes) {}

    public record ItemProposta(String codigo, String descricao, Double largura, Double altura,
                               Double quantidade, Double valorUnitario, Double valorTotal) {}

    public record PropostaCliente(EmpresaProposta empresa, ClienteProposta cliente, String servico, String numero,
                                  String emissao, String validadeAte, List<ItemProposta> itens, Double total,
                                  String condicaoPagamento, String prazoEntrega, String observacoes) {}

    private record ItemCalc(Integer servicoId, String codigo, String descricao, BigDecimal largura, BigDecimal altura,
                            BigDecimal quantidade, BigDecimal custo, BigDecimal pesoRateio, BigDecimal valorUnitario,
                            BigDecimal valorTotal) {
        ItemCalc comPrecos(BigDecimal unitario, BigDecimal total) {
            return new ItemCalc(servicoId, codigo, descricao, largura, altura, quantidade, custo, pesoRateio, unitario, total);
        }
    }

    private record CustoLancado(String tipo, Integer referenciaId, String descricao, BigDecimal horas,
                                BigDecimal valorHora, BigDecimal total) {}

    private record Calculo(CalculadoraOrcamento.Resumo resumo, List<ItemCalc> itens, List<CustoLancado> custos) {}

    private record Cabecalho(String numero, Integer clienteId, Integer servicoId, BigDecimal largura, BigDecimal altura,
                             BigDecimal custoTotal, boolean rascunho, String status,
                             BigDecimal custoMat, BigDecimal custoPes, BigDecimal custoEquip,
                             BigDecimal margem, BigDecimal desconto, BigDecimal valorFinal,
                             LocalDate validade, String condicao, String prazo, String obs) {}

    // POST /orcamentos/calcular
    @PostMapping("/calcular")
    @Operation(summary = "Calcular custo (RF006/RF007) ou resumo em 4 blocos", description = "Sem os campos novos, retorna { custo } (formato antigo). Com 'itens', 'pessoal', 'equipamentos', 'margemBase' ou 'desconto', retorna o resumo em 4 blocos. Não grava nada.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Cálculo efetuado com sucesso"),
            @ApiResponse(responseCode = "400", description = "Dados inválidos ou serviço sem composição"),
            @ApiResponse(responseCode = "404", description = "Serviço não encontrado")
    })
    public Object calcular(@RequestBody(required = false) Map<String, Object> corpo) {
        if (corpo != null && corpo.keySet().stream().anyMatch(CAMPOS_COMPLETOS::contains)) {
            CalculadoraOrcamento.Resumo r = calcularCompleto(corpo, false).resumo();
            return new ResumoCalculo(
                    r.totalMaterial().doubleValue(),
                    r.totalPessoal().doubleValue(),
                    r.totalEquipamentosFixas().doubleValue(),
                    r.margemBase().doubleValue(),
                    r.desconto().doubleValue(),
                    r.margemLiquida().doubleValue(),
                    r.valorFinal().doubleValue());
        }

        Object servicoIdObj = corpo == null ? null : corpo.get("servicoId");
        Double servicoIdNum = Validacao.numeroPositivo(servicoIdObj);
        if (servicoIdNum == null || servicoIdNum != Math.floor(servicoIdNum)) {
            throw new ApiException(400, "O campo 'servicoId' é obrigatório.");
        }

        Servico servico = servicoController.buscar(String.valueOf(servicoIdNum.intValue()));
        Double larg = corpo == null ? null : Validacao.numeroPositivo(corpo.get("largura"));
        Double alt = corpo == null ? null : Validacao.numeroPositivo(corpo.get("altura"));
        return new CustoCalculado(custoDoServico(servico, larg, alt).doubleValue());
    }

    // Custo unitário de um serviço (metragem ou composição), sem quantidade
    private BigDecimal custoDoServico(Servico servico, Double larg, Double alt) {
        if ("METRAGEM".equalsIgnoreCase(servico.tipoCalculo())) {
            if (larg == null || alt == null) {
                throw new ApiException(400, "Para cálculo por metragem, informe 'largura' e 'altura' maiores que zero.");
            }
            if (servico.material() == null) {
                throw new ApiException(400, "O serviço de metragem não possui material associado.");
            }
            double custo = larg * alt * servico.material().custo();
            return BigDecimal.valueOf(custo).setScale(2, RoundingMode.HALF_UP);
        }

        List<ItemComposicao> itens = servico.itens();
        if (itens == null || itens.isEmpty()) {
            throw new ApiException(400, "O serviço configurado para cálculo por composição não possui composição cadastrada.");
        }

        double custoTotal = 0;
        for (ItemComposicao item : itens) {
            custoTotal += item.quantidade() * item.material().custo();
        }
        if (servico.tempoOperacaoHoras() != null && servico.custoHoraOperacao() != null) {
            custoTotal += servico.tempoOperacaoHoras() * servico.custoHoraOperacao();
        }
        return BigDecimal.valueOf(custoTotal).setScale(2, RoundingMode.HALF_UP);
    }

    // Itens, custos lançados (4 blocos completos) sem rateio
    private Calculo calcularCompleto(Map<String, Object> corpo, boolean toleranteRascunho) {
        List<ItemCalc> itens = lerItens(corpo, toleranteRascunho);
        List<CustoLancado> materiaisExtras = lerCustos(corpo, "materiais", "MATERIAL");
        List<CustoLancado> pessoal = lerCustos(corpo, "pessoal", "PESSOAL");
        List<CustoLancado> equipamentos = lerCustos(corpo, "equipamentos", "EQUIPAMENTO");
        List<CustoLancado> despesasFixas = lerCustos(corpo, "despesasFixas", "DESPESA_FIXA");
        BigDecimal margemBase = valorOpcional(corpo, "margemBase");
        BigDecimal desconto = valorOpcional(corpo, "desconto");

        List<CalculadoraOrcamento.Linha> materiais = new ArrayList<>();
        for (ItemCalc i : itens) {
            if (i.custo().signum() > 0) {
                materiais.add(new CalculadoraOrcamento.Linha(BigDecimal.ONE, i.custo()));
            }
        }
        materiais.addAll(linhas(materiaisExtras));

        List<CalculadoraOrcamento.Linha> equipFixas = new ArrayList<>();
        equipFixas.addAll(linhas(equipamentos));
        equipFixas.addAll(linhas(despesasFixas));

        CalculadoraOrcamento.Resumo resumo;
        try {
            resumo = CalculadoraOrcamento.calcular(materiais, linhas(pessoal), equipFixas, margemBase, desconto);
        } catch (IllegalArgumentException e) {
            throw new ApiException(400, e.getMessage());
        }

        List<CustoLancado> custos = new ArrayList<>();
        custos.addAll(materiaisExtras);
        custos.addAll(pessoal);
        custos.addAll(equipamentos);
        custos.addAll(despesasFixas);
        return new Calculo(resumo, itens, custos);
    }

    // Reparte o valor final entre os itens, proporcional ao peso de cada um (ou igualmente se itens tiverem peso zero)
    private static List<ItemCalc> precificar(List<ItemCalc> itens, BigDecimal valorFinal) {
        if (itens.isEmpty()) {
            return List.of();
        }
        List<BigDecimal> pesosInformados = itens.stream().map(ItemCalc::pesoRateio).toList();
        BigDecimal somaPesos = pesosInformados.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        List<BigDecimal> pesos = somaPesos.signum() > 0
                ? pesosInformados
                : itens.stream().map(i -> BigDecimal.ONE).toList();

        List<BigDecimal> precos;
        try {
            precos = RateioVenda.precosTotais(pesos, valorFinal);
        } catch (IllegalArgumentException e) {
            throw new ApiException(400, e.getMessage());
        }

        List<ItemCalc> saida = new ArrayList<>();
        for (int k = 0; k < itens.size(); k++) {
            ItemCalc i = itens.get(k);
            BigDecimal total = precos.get(k);
            BigDecimal unitario = total.divide(i.quantidade(), 2, RoundingMode.HALF_UP);
            saida.add(i.comPrecos(unitario, total));
        }
        return saida;
    }

    private List<ItemCalc> lerItens(Map<String, Object> corpo, boolean toleranteRascunho) {
        List<Map<String, Object>> entradas = new ArrayList<>();
        Object bruto = corpo == null ? null : corpo.get("itens");

        if (bruto == null) {
            // Formato antigo: o próprio corpo é o único item
            if (corpo != null && corpo.get("servicoId") != null) {
                entradas.add(corpo);
            }
        } else if (bruto instanceof List<?> lista) {
            for (Object o : lista) {
                if (!(o instanceof Map<?, ?> m)) {
                    throw new ApiException(400, "Cada item de 'itens' deve ser um objeto.");
                }
                entradas.add(castMap(m));
            }
        } else {
            throw new ApiException(400, "O campo 'itens' deve ser uma lista.");
        }

        List<ItemCalc> itens = new ArrayList<>();
        for (Map<String, Object> m : entradas) {
            Object sidObj = m.get("servicoId");
            Integer servicoId = null;
            BigDecimal custo;
            BigDecimal pesoRateio;
            BigDecimal vuInicial;
            BigDecimal vtInicial;
            Double larg = Validacao.numeroPositivo(m.get("largura"));
            Double alt = Validacao.numeroPositivo(m.get("altura"));
            BigDecimal qtd = quantidadeItem(m.get("quantidade"));
            String codigo = m.get("codigo") instanceof String c && !c.isBlank() ? c.trim() : null;
            String descricaoInformada = m.get("descricao") instanceof String d && !d.isBlank() ? d.trim() : null;
            String descricao;

            if (!vazio(sidObj)) {
                Double sid = Validacao.numeroPositivo(sidObj);
                if (sid == null || sid != Math.floor(sid)) {
                    throw new ApiException(400, "O campo 'servicoId' do item deve ser um número inteiro maior que zero.");
                }
                servicoId = sid.intValue();
                Servico servico = servicoController.buscar(String.valueOf(servicoId));
                descricao = descricaoInformada != null ? descricaoInformada : servico.nome();

                if (toleranteRascunho) {
                    try {
                        custo = custoDoServico(servico, larg, alt).multiply(qtd).setScale(2, RoundingMode.HALF_UP);
                    } catch (ApiException e) {
                        Double vu = Validacao.numero(m.get("valorUnitario"));
                        BigDecimal vuBd = (vu != null && vu >= 0)
                                ? BigDecimal.valueOf(vu).setScale(2, RoundingMode.HALF_UP)
                                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
                        custo = vuBd.multiply(qtd).setScale(2, RoundingMode.HALF_UP);
                    }
                } else {
                    custo = custoDoServico(servico, larg, alt).multiply(qtd).setScale(2, RoundingMode.HALF_UP);
                }
                pesoRateio = custo;
                vuInicial = custo.divide(qtd, 2, RoundingMode.HALF_UP);
                vtInicial = custo;
            } else {
                // Item livre / personalizado (sem serviço de catálogo vinculado)
                if (descricaoInformada == null) {
                    if (toleranteRascunho) {
                        descricaoInformada = "Item em rascunho";
                    } else {
                        throw new ApiException(400, "Cada item livre da proposta precisa de 'descricao'.");
                    }
                }
                descricao = descricaoInformada;
                Object vuObj = m.get("valorUnitario");
                BigDecimal vuBd = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
                if (!vazio(vuObj)) {
                    Double vu = Validacao.numero(vuObj);
                    if (vu == null || vu < 0) {
                        throw new ApiException(400, "O campo 'valorUnitario' do item deve ser um número não negativo.");
                    }
                    vuBd = BigDecimal.valueOf(vu).setScale(2, RoundingMode.HALF_UP);
                }
                BigDecimal totalInformado = vuBd.multiply(qtd).setScale(2, RoundingMode.HALF_UP);
                boolean origemPlanilha = Boolean.TRUE.equals(m.get("origemPlanilha4Blocos"));
                // Quando o item recebeu o valor diretamente da planilha interna de 4 blocos, não somamos de novo no Bloco 1
                custo = origemPlanilha ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP) : totalInformado;
                pesoRateio = totalInformado;
                vuInicial = vuBd;
                vtInicial = totalInformado;
            }

            itens.add(new ItemCalc(
                    servicoId,
                    codigo,
                    descricao,
                    larg == null ? null : BigDecimal.valueOf(larg).setScale(2, RoundingMode.HALF_UP),
                    alt == null ? null : BigDecimal.valueOf(alt).setScale(2, RoundingMode.HALF_UP),
                    qtd,
                    custo,
                    pesoRateio,
                    vuInicial,
                    vtInicial));
        }
        return itens;
    }

    private static List<CustoLancado> lerCustos(Map<String, Object> corpo, String campo, String tipo) {
        List<CustoLancado> saida = new ArrayList<>();
        Object bruto = corpo == null ? null : corpo.get(campo);
        if (bruto == null) return saida;
        if (!(bruto instanceof List<?> lista)) {
            throw new ApiException(400, "O campo '" + campo + "' deve ser uma lista.");
        }

        for (Object o : lista) {
            if (!(o instanceof Map<?, ?> m)) {
                throw new ApiException(400, "Cada item de '" + campo + "' deve ser um objeto.");
            }
            String descricao = m.get("descricao") instanceof String s && !s.isBlank() ? s.trim() : null;
            if (descricao == null) {
                throw new ApiException(400, "Cada custo de '" + campo + "' precisa de 'descricao'.");
            }
            Object horasRaw = m.get("horas") != null ? m.get("horas")
                    : (m.get("quantidadeHoras") != null ? m.get("quantidadeHoras") : m.get("quantidade"));
            Double horas = Validacao.numeroPositivo(horasRaw);
            if (horas == null) {
                throw new ApiException(400, "Cada custo de '" + campo + "' precisa de 'horas'/'quantidadeHoras' maior que zero.");
            }
            Object valorRaw = m.get("valorHora") != null ? m.get("valorHora") : m.get("valorUnitario");
            Double valorHora = Validacao.numero(valorRaw);
            if (valorHora == null || valorHora < 0) {
                throw new ApiException(400, "Cada custo de '" + campo + "' precisa de 'valorHora'/'valorUnitario' não negativo.");
            }
            Integer refId = idOpcional(m.get("referenciaId"), "referenciaId");

            BigDecimal h = BigDecimal.valueOf(horas).setScale(3, RoundingMode.HALF_UP);
            BigDecimal v = BigDecimal.valueOf(valorHora).setScale(2, RoundingMode.HALF_UP);
            saida.add(new CustoLancado(tipo, refId, descricao, h, v, h.multiply(v).setScale(2, RoundingMode.HALF_UP)));
        }
        return saida;
    }

    private static List<CalculadoraOrcamento.Linha> linhas(List<CustoLancado> custos) {
        return custos.stream()
                .map(c -> new CalculadoraOrcamento.Linha(c.horas(), c.valorHora()))
                .toList();
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> castMap(Map<?, ?> m) {
        return (Map<String, Object>) m;
    }

    private static BigDecimal quantidadeItem(Object valor) {
        if (vazio(valor)) return BigDecimal.ONE.setScale(3);
        Double n = Validacao.numeroPositivo(valor);
        if (n == null) {
            throw new ApiException(400, "O campo 'quantidade' deve ser um número maior que zero.");
        }
        return BigDecimal.valueOf(n).setScale(3, RoundingMode.HALF_UP);
    }

    private static BigDecimal valorOpcional(Map<String, Object> corpo, String campo) {
        Object v = corpo == null ? null : corpo.get(campo);
        if (vazio(v)) return BigDecimal.ZERO;
        Double n = Validacao.numero(v);
        if (n == null) {
            throw new ApiException(400, "O campo '" + campo + "' deve ser numérico.");
        }
        return BigDecimal.valueOf(n).setScale(2, RoundingMode.HALF_UP);
    }

    private static String textoOpcional(Map<String, Object> corpo, String campo) {
        Object v = corpo == null ? null : corpo.get(campo);
        if (vazio(v)) return null;
        return v.toString().trim();
    }

    private static LocalDate dataOpcional(String texto, String campo) {
        if (texto == null) return null;
        try {
            return LocalDate.parse(texto);
        } catch (DateTimeParseException e) {
            throw new ApiException(400, "O campo '" + campo + "' deve estar no formato AAAA-MM-DD.");
        }
    }

    private boolean existe(String tabela, int id) {
        return jdbc.sql("SELECT COUNT(*) FROM " + tabela + " WHERE id = :id")
                .param("id", id)
                .query(Integer.class)
                .single() > 0;
    }

    private static JdbcClient.StatementSpec aplicar(JdbcClient.StatementSpec s, Cabecalho c) {
        return s.param("numero", c.numero())
                .param("clienteId", c.clienteId())
                .param("servicoId", c.servicoId())
                .param("largura", c.largura())
                .param("altura", c.altura())
                .param("custoTotal", c.custoTotal())
                .param("rascunho", c.rascunho())
                .param("status", c.status())
                .param("custoMat", c.custoMat())
                .param("custoPes", c.custoPes())
                .param("custoEquip", c.custoEquip())
                .param("margem", c.margem())
                .param("desconto", c.desconto())
                .param("valorFinal", c.valorFinal())
                .param("validade", c.validade())
                .param("condicao", c.condicao())
                .param("prazo", c.prazo())
                .param("obs", c.obs());
    }

    private Orcamento gravar(Integer idExistente, Map<String, Object> corpo) {
        boolean rascunho = corpo != null && Boolean.TRUE.equals(corpo.get("rascunho"));

        String numeroInformado = textoOpcional(corpo, "numero");
        if (numeroInformado != null && numeroInformado.length() > 30) {
            throw new ApiException(400, "O campo 'numero' pode ter no máximo 30 caracteres.");
        }

        Integer clienteId = idOpcional(corpo == null ? null : corpo.get("clienteId"), "clienteId");
        if (clienteId != null && !existe("cliente", clienteId)) {
            throw new ApiException(404, "Cliente não encontrado.");
        }

        LocalDate validade = dataOpcional(textoOpcional(corpo, "validadeAte"), "validadeAte");
        String condicao = textoOpcional(corpo, "condicaoPagamento");
        String prazo = textoOpcional(corpo, "prazoEntrega");
        String obs = textoOpcional(corpo, "observacoes");

        Calculo calc = null;
        List<ItemCalc> itens = List.of();
        Integer servicoCabecalho = null;
        BigDecimal largura = null;
        BigDecimal altura = null;

        if (!rascunho) {
            calc = calcularCompleto(corpo, false);
            if (calc.itens().isEmpty() && calc.resumo().valorFinal().signum() <= 0) {
                throw new ApiException(400, "Informe 'servicoId', a lista 'itens' ou preencha a planilha de 4 blocos para registrar o orçamento.");
            }
            if (calc.itens().isEmpty()) {
                BigDecimal vf = calc.resumo().valorFinal();
                itens = List.of(new ItemCalc(
                        null,
                        "01",
                        "Projeto personalizado Dsilk",
                        null,
                        null,
                        BigDecimal.ONE.setScale(3, RoundingMode.HALF_UP),
                        vf,
                        vf,
                        vf,
                        vf));
            } else {
                itens = precificar(calc.itens(), calc.resumo().valorFinal());
            }
            ItemCalc primeiro = itens.get(0);
            servicoCabecalho = primeiro.servicoId();
            if (itens.size() == 1) {
                largura = primeiro.largura();
                altura = primeiro.altura();
            }
        } else {
            // Rascunho: preserva itens, custos internos e valores parciais para reabertura fiel
            calc = calcularCompleto(corpo, true);
            itens = calc.itens();
            if (!itens.isEmpty()) {
                ItemCalc primeiro = itens.get(0);
                servicoCabecalho = primeiro.servicoId();
                if (itens.size() == 1) {
                    largura = primeiro.largura();
                    altura = primeiro.altura();
                }
            } else {
                servicoCabecalho = idOpcional(corpo == null ? null : corpo.get("servicoId"), "servicoId");
                if (servicoCabecalho != null && !existe("servico", servicoCabecalho)) {
                    throw new ApiException(404, "Serviço não encontrado.");
                }
                largura = dimensaoOpcional(corpo == null ? null : corpo.get("largura"), "largura");
                altura = dimensaoOpcional(corpo == null ? null : corpo.get("altura"), "altura");
            }
        }

        BigDecimal custoTotal = null;
        BigDecimal custoMat = null;
        BigDecimal custoPes = null;
        BigDecimal custoEquip = null;
        BigDecimal margem = BigDecimal.ZERO;
        BigDecimal desconto = BigDecimal.ZERO;
        BigDecimal valorFinal = null;

        if (calc != null) {
            CalculadoraOrcamento.Resumo r = calc.resumo();
            boolean temAlgumValor = !itens.isEmpty() || !calc.custos().isEmpty()
                    || r.margemBase().signum() > 0 || r.desconto().signum() > 0;
            if (!rascunho || temAlgumValor) {
                custoMat = r.totalMaterial();
                custoPes = r.totalPessoal();
                custoEquip = r.totalEquipamentosFixas();
                custoTotal = custoMat.add(custoPes).add(custoEquip);
                margem = r.margemBase();
                desconto = r.desconto();
                valorFinal = r.valorFinal();
            }
        }

        Cabecalho cab = new Cabecalho(numeroInformado, clienteId, servicoCabecalho, largura, altura, custoTotal, rascunho,
                TransicaoStatus.statusInicial(rascunho), custoMat, custoPes, custoEquip,
                margem, desconto, valorFinal, validade, condicao, prazo, obs);

        int id;
        if (idExistente == null) {
            id = aplicar(jdbc.sql("""
                    INSERT INTO orcamento (numero, cliente_id, servico_id, largura, altura, custo_total, rascunho, criado_em, status,
                        custo_materiais, custo_pessoal, custo_equipamentos_fixas, margem_base, desconto, valor_final,
                        validade_ate, condicao_pagamento, prazo_entrega, observacoes)
                    VALUES (:numero, :clienteId, :servicoId, :largura, :altura, :custoTotal, :rascunho, NOW(), :status,
                        :custoMat, :custoPes, :custoEquip, :margem, :desconto, :valorFinal,
                        :validade, :condicao, :prazo, :obs)
                    RETURNING id
                    """), cab)
                    .query(Integer.class)
                    .single();
        } else {
            id = idExistente;
            aplicar(jdbc.sql("""
                    UPDATE orcamento SET numero = COALESCE(:numero, numero), cliente_id = :clienteId, servico_id = :servicoId, largura = :largura,
                        altura = :altura, custo_total = :custoTotal, rascunho = :rascunho, status = :status,
                        custo_materiais = :custoMat, custo_pessoal = :custoPes, custo_equipamentos_fixas = :custoEquip,
                        margem_base = :margem, desconto = :desconto, valor_final = :valorFinal,
                        validade_ate = :validade, condicao_pagamento = :condicao, prazo_entrega = :prazo,
                        observacoes = :obs
                    WHERE id = :id
                    """), cab)
                    .param("id", id)
                    .update();
            jdbc.sql("DELETE FROM item_orcamento WHERE orcamento_id = :id").param("id", id).update();
            jdbc.sql("DELETE FROM custo_orcamento WHERE orcamento_id = :id").param("id", id).update();
        }

        if (!rascunho) {
            jdbc.sql("UPDATE orcamento SET numero = CAST(id AS VARCHAR(20)) || '/1' WHERE id = :id AND numero IS NULL")
                    .param("id", id)
                    .update();
        }

        for (ItemCalc i : itens) {
            jdbc.sql("""
                    INSERT INTO item_orcamento (orcamento_id, servico_id, codigo, descricao, largura, altura,
                        quantidade, valor_unitario, valor_total)
                    VALUES (:oid, :sid, :codigo, :descricao, :largura, :altura, :quantidade, :vu, :vt)
                    """)
                    .param("oid", id)
                    .param("sid", i.servicoId())
                    .param("codigo", i.codigo())
                    .param("descricao", i.descricao())
                    .param("largura", i.largura())
                    .param("altura", i.altura())
                    .param("quantidade", i.quantidade())
                    .param("vu", i.valorUnitario())
                    .param("vt", i.valorTotal())
                    .update();
        }

        if (calc != null) {
            for (CustoLancado c : calc.custos()) {
                jdbc.sql("""
                        INSERT INTO custo_orcamento (orcamento_id, tipo, referencia_id, descricao, quantidade_horas, valor_unitario, valor_total)
                        VALUES (:oid, :tipo, :refId, :descricao, :horas, :valor, :total)
                        """)
                        .param("oid", id)
                        .param("tipo", c.tipo())
                        .param("refId", c.referenciaId())
                        .param("descricao", c.descricao())
                        .param("horas", c.horas())
                        .param("valor", c.valorHora())
                        .param("total", c.total())
                        .update();
            }
        }

        return buscar(String.valueOf(id));
    }

    private static Orcamento mapearOrcamento(ResultSet rs, int i) throws SQLException {
        Integer clienteId = rs.getObject("cliente_id") != null ? rs.getInt("cliente_id") : null;
        Integer servicoId = rs.getObject("servico_id") != null ? rs.getInt("servico_id") : null;
        String validade = rs.getDate("validade_ate") != null ? rs.getDate("validade_ate").toLocalDate().toString() : null;
        String criadoEm = rs.getTimestamp("criado_em") != null ? rs.getTimestamp("criado_em").toInstant().toString() : null;

        Cliente c = null;
        if (rs.getObject("c_id") != null) {
            c = new Cliente(
                    rs.getInt("c_id"),
                    rs.getString("c_nome"),
                    rs.getString("c_telefone"),
                    rs.getString("c_email"),
                    rs.getString("c_obs"));
        }

        Servico s = null;
        if (rs.getObject("s_id") != null) {
            Double tempo = rs.getObject("s_tempo") != null ? rs.getBigDecimal("s_tempo").doubleValue() : null;
            Double custoH = rs.getObject("s_custo_h") != null ? rs.getBigDecimal("s_custo_h").doubleValue() : null;
            s = new Servico(
                    rs.getInt("s_id"),
                    rs.getString("s_nome"),
                    rs.getString("s_tipo"),
                    rs.getObject("s_mat_id") != null ? rs.getInt("s_mat_id") : null,
                    tempo,
                    custoH,
                    null,
                    List.of());
        }

        return new Orcamento(
                rs.getInt("id"),
                rs.getString("numero"),
                clienteId,
                servicoId,
                dbl(rs, "largura"),
                dbl(rs, "altura"),
                dbl(rs, "custo_total"),
                dbl(rs, "custo_materiais"),
                dbl(rs, "custo_pessoal"),
                dbl(rs, "custo_equipamentos_fixas"),
                dbl(rs, "margem_base"),
                dbl(rs, "desconto"),
                dbl(rs, "valor_final"),
                rs.getBoolean("rascunho"),
                rs.getString("status"),
                validade,
                rs.getString("condicao_pagamento"),
                rs.getString("prazo_entrega"),
                rs.getString("observacoes"),
                criadoEm,
                c,
                s,
                List.of(),
                List.of());
    }

    private static Double dbl(ResultSet rs, String coluna) throws SQLException {
        return rs.getObject(coluna) != null ? rs.getBigDecimal(coluna).doubleValue() : null;
    }

    private List<ItemOrcamento> carregarItens(int orcamentoId) {
        return jdbc.sql("""
                SELECT id, servico_id, codigo, descricao, largura, altura, quantidade, valor_unitario, valor_total
                FROM item_orcamento WHERE orcamento_id = :id ORDER BY id
                """)
                .param("id", orcamentoId)
                .query((rs, i) -> new ItemOrcamento(
                        rs.getInt("id"),
                        rs.getObject("servico_id") != null ? rs.getInt("servico_id") : null,
                        rs.getString("codigo"),
                        rs.getString("descricao"),
                        dbl(rs, "largura"),
                        dbl(rs, "altura"),
                        rs.getBigDecimal("quantidade").doubleValue(),
                        rs.getBigDecimal("valor_unitario").doubleValue(),
                        rs.getBigDecimal("valor_total").doubleValue()))
                .list();
    }

    private Map<Integer, List<ItemOrcamento>> carregarTodosItensAgrupados() {
        Map<Integer, List<ItemOrcamento>> mapa = new LinkedHashMap<>();
        jdbc.sql("""
                SELECT orcamento_id, id, servico_id, codigo, descricao, largura, altura, quantidade, valor_unitario, valor_total
                FROM item_orcamento ORDER BY id
                """)
                .query((rs, i) -> {
                    int oid = rs.getInt("orcamento_id");
                    ItemOrcamento item = new ItemOrcamento(
                            rs.getInt("id"),
                            rs.getObject("servico_id") != null ? rs.getInt("servico_id") : null,
                            rs.getString("codigo"),
                            rs.getString("descricao"),
                            dbl(rs, "largura"),
                            dbl(rs, "altura"),
                            rs.getBigDecimal("quantidade").doubleValue(),
                            rs.getBigDecimal("valor_unitario").doubleValue(),
                            rs.getBigDecimal("valor_total").doubleValue());
                    mapa.computeIfAbsent(oid, k -> new ArrayList<>()).add(item);
                    return item;
                })
                .list();
        return mapa;
    }

    private List<CustoOrcamento> carregarCustos(int orcamentoId) {
        return jdbc.sql("""
                SELECT id, tipo, referencia_id, descricao, quantidade_horas, valor_unitario, valor_total
                FROM custo_orcamento WHERE orcamento_id = :id ORDER BY id
                """)
                .param("id", orcamentoId)
                .query((rs, i) -> new CustoOrcamento(
                        rs.getInt("id"),
                        rs.getString("tipo"),
                        rs.getObject("referencia_id") != null ? rs.getInt("referencia_id") : null,
                        rs.getString("descricao"),
                        rs.getBigDecimal("quantidade_horas").doubleValue(),
                        rs.getBigDecimal("valor_unitario").doubleValue(),
                        rs.getBigDecimal("valor_total").doubleValue()))
                .list();
    }

    // GET /orcamentos (RF009)
    @GetMapping
    @Operation(summary = "Listar orçamentos (RF009)", description = "Retorna os orçamentos em ordem decrescente de criação incluindo seus itens comerciais.")
    @ApiResponse(responseCode = "200", description = "Lista retornada com sucesso")
    public List<Orcamento> listar() {
        List<Orcamento> lista = jdbc.sql(SELECT_ORCAMENTO + " ORDER BY o.criado_em DESC, o.id DESC")
                .query(OrcamentoController::mapearOrcamento)
                .list();
        Map<Integer, List<ItemOrcamento>> itensPorOrcamento = carregarTodosItensAgrupados();
        return lista.stream()
                .map(o -> o.comItens(itensPorOrcamento.getOrDefault(o.id(), List.of())))
                .toList();
    }

    // GET /orcamentos/{id} (RF009)
    @GetMapping("/{id}")
    @Operation(summary = "Consultar orçamento por ID (RF009)", description = "Retorna o orçamento com cliente, serviço, itens, custos internos e campos comerciais.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Orçamento encontrado"),
            @ApiResponse(responseCode = "400", description = "ID inválido"),
            @ApiResponse(responseCode = "404", description = "Orçamento não encontrado")
    })
    public Orcamento buscar(@PathVariable String id) {
        Double idNum = Validacao.numeroPositivo(id);
        if (idNum == null || idNum != Math.floor(idNum)) {
            throw new ApiException(400, "O id informado na URL é inválido.");
        }

        Orcamento o = jdbc.sql(SELECT_ORCAMENTO + " WHERE o.id = :id")
                .param("id", idNum.intValue())
                .query(OrcamentoController::mapearOrcamento)
                .optional()
                .orElseThrow(() -> new ApiException(404, "Orçamento não encontrado."));

        return o.comDetalhes(carregarItens(o.id()), carregarCustos(o.id()));
    }

    private static boolean vazio(Object valor) {
        return valor == null || (valor instanceof String s && s.isBlank());
    }

    private static Integer idOpcional(Object valor, String campo) {
        if (vazio(valor)) return null;
        Double n = Validacao.numero(valor);
        if (n == null || n < 0 || n != Math.floor(n)) {
            throw new ApiException(400, "O campo '" + campo + "' deve ser um número inteiro maior que zero.");
        }
        return n == 0 ? null : n.intValue();
    }

    private static BigDecimal dimensaoOpcional(Object valor, String campo) {
        if (vazio(valor)) return null;
        Double n = Validacao.numero(valor);
        if (n == null) {
            throw new ApiException(400, "O campo '" + campo + "' deve ser numérico.");
        }
        if (n < 0) {
            throw new ApiException(400, "O campo '" + campo + "' não pode ser negativo.");
        }
        if (n == 0) return null;
        return BigDecimal.valueOf(n).setScale(2, RoundingMode.HALF_UP);
    }

    // POST /orcamentos (RF008)
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    @Operation(summary = "Criar orçamento ou rascunho (RF008)", description = "Aceita 'itens' (lista de serviços com quantidade), 'pessoal' e 'equipamentos' (horas × valor por hora), 'margemBase', 'desconto' e os campos comerciais. O formato antigo ({ servicoId, largura, altura }) continua funcionando.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Orçamento registrado com sucesso"),
            @ApiResponse(responseCode = "400", description = "Dados ausentes ou inválidos"),
            @ApiResponse(responseCode = "404", description = "Cliente ou serviço não encontrado")
    })
    public Orcamento criar(@RequestBody(required = false) Map<String, Object> corpo) {
        return gravar(null, corpo);
    }

    // PUT /orcamentos/{id} (RF009)
    @PutMapping("/{id}")
    @Transactional
    @Operation(summary = "Editar orçamento ou finalizar rascunho (RF009)", description = "Substitui itens, custos e campos comerciais. Finalizar um rascunho (rascunho = false) muda o status para AGUARDANDO. A partir de AGUARDANDO não é possível editar.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Orçamento atualizado com sucesso"),
            @ApiResponse(responseCode = "400", description = "Dados inválidos"),
            @ApiResponse(responseCode = "404", description = "Orçamento, cliente ou serviço não encontrado"),
            @ApiResponse(responseCode = "409", description = "Orçamento em AGUARDANDO ou etapa posterior não pode ser editado")
    })
    public Orcamento atualizar(@PathVariable String id, @RequestBody(required = false) Map<String, Object> corpo) {
        Orcamento existente = buscar(id);

        if (TransicaoStatus.bloqueiaEdicao(existente.status())) {
            throw new ApiException(409, "Orçamento em " + existente.status() + " não pode ser editado. Registre um novo orçamento.");
        }

        return gravar(existente.id(), corpo);
    }

    // PATCH /orcamentos/{id}/status
    @PatchMapping("/{id}/status")
    @Operation(summary = "Trocar status do orçamento", description = "Avança o status comercial e de produção: AGUARDANDO → APROVADO → EM_PRODUCAO → FINALIZADO, com CANCELADO possível antes de FINALIZADO. Rascunhos são finalizados pelo PUT.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Status atualizado"),
            @ApiResponse(responseCode = "400", description = "Status ou id inválido"),
            @ApiResponse(responseCode = "404", description = "Orçamento não encontrado"),
            @ApiResponse(responseCode = "409", description = "Transição não permitida ou orçamento é rascunho")
    })
    public Orcamento trocarStatus(@PathVariable String id, @RequestBody(required = false) Map<String, Object> corpo) {
        Orcamento existente = buscar(id);

        if (existente.rascunho()) {
            throw new ApiException(409, "Rascunhos não mudam de status por esta rota. Finalize o rascunho pelo PUT /orcamentos/{id}.");
        }

        Object novoObj = corpo == null ? null : corpo.get("status");
        String novo = novoObj instanceof String s ? s.trim().toUpperCase() : null;
        String destino = TransicaoStatus.validarTransicao(existente.status(), novo);

        jdbc.sql("UPDATE orcamento SET status = :status WHERE id = :id")
                .param("status", destino)
                .param("id", existente.id())
                .update();

        return buscar(id);
    }

    // GET /orcamentos/{id}/proposta-cliente (proposta comercial, sem custos internos)
    @GetMapping("/{id}/proposta-cliente")
    @Operation(summary = "Proposta comercial para o cliente", description = "Payload para emissão do PDF. Não inclui custos de pessoal, equipamentos, despesas fixas, margem nem desconto. Rascunhos não têm proposta.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Proposta montada com sucesso"),
            @ApiResponse(responseCode = "400", description = "ID inválido"),
            @ApiResponse(responseCode = "404", description = "Orçamento não encontrado"),
            @ApiResponse(responseCode = "409", description = "Rascunho não tem proposta")
    })
    public PropostaCliente proposta(@PathVariable String id) {
        Orcamento o = buscar(id);

        if (o.rascunho()) {
            throw new ApiException(409, "Rascunhos não possuem proposta. Finalize o orçamento antes.");
        }

        ClienteProposta cliente = o.cliente() == null ? null
                : new ClienteProposta(o.cliente().nome(), o.cliente().telefone(), o.cliente().email(), o.cliente().observacoes());

        List<ItemProposta> itens = o.itens().stream()
                .map(i -> new ItemProposta(i.codigo(), i.descricao(), i.largura(), i.altura(),
                        i.quantidade(), i.valorUnitario(), i.valorTotal()))
                .toList();

        String referenciaServico = o.servico() != null
                ? o.servico().nome()
                : (itens.size() == 1 ? itens.get(0).descricao() : (itens.size() > 1 ? itens.get(0).descricao() + " e +" + (itens.size() - 1) : null));

        return new PropostaCliente(
                new EmpresaProposta(empresaNome, empresaCnpj, empresaTelefone, empresaEmail, empresaEndereco,
                        empresaResponsavel, empresaDadosBancarios),
                cliente,
                referenciaServico,
                o.numero(),
                o.criadoEm() == null ? null : o.criadoEm().substring(0, 10),
                o.validadeAte(),
                itens,
                o.valorFinal(),
                o.condicaoPagamento(),
                o.prazoEntrega(),
                o.observacoes());
    }

    // DELETE /orcamentos/{id}
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Excluir orçamento em rascunho ou cancelado (RF009)", description = "Exclui um orçamento e seus itens/custos apenas quando está em RASCUNHO ou CANCELADO. Orçamentos ativos devem ser cancelados primeiro.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Orçamento excluído com sucesso"),
            @ApiResponse(responseCode = "400", description = "ID inválido"),
            @ApiResponse(responseCode = "404", description = "Orçamento não encontrado"),
            @ApiResponse(responseCode = "409", description = "Apenas orçamentos em rascunho ou cancelados podem ser excluídos")
    })
    public void excluir(@PathVariable String id) {
        Orcamento existente = buscar(id);
        String statusAtual = existente.status() == null ? "" : existente.status().toUpperCase();

        if (!existente.rascunho() && !"RASCUNHO".equals(statusAtual) && !"CANCELADO".equals(statusAtual)) {
            throw new ApiException(409,
                    "Apenas orçamentos em rascunho ou cancelados podem ser excluídos. Cancele o orçamento antes, se necessário.");
        }

        jdbc.sql("DELETE FROM orcamento WHERE id = :id")
                .param("id", existente.id())
                .update();
    }
}