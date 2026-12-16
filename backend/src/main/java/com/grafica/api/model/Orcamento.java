package com.grafica.api.model;

import java.util.List;

public record Orcamento(
    int id,
    String numero,
    Integer clienteId,
    Integer servicoId,
    Double largura,
    Double altura,
    Double custoTotal,
    Double custoMateriais,
    Double custoPessoal,
    Double custoEquipamentosFixas,
    Double margemBase,
    Double desconto,
    Double valorFinal,
    boolean rascunho,
    String status,
    String validadeAte,
    String condicaoPagamento,
    String prazoEntrega,
    String observacoes,
    String criadoEm,
    Cliente cliente,
    Servico servico,
    List<ItemOrcamento> itens,
    List<CustoOrcamento> custosInternos
) {
    public Orcamento comItens(List<ItemOrcamento> novosItens) {
        return new Orcamento(id, numero, clienteId, servicoId, largura, altura, custoTotal,
                custoMateriais, custoPessoal, custoEquipamentosFixas, margemBase, desconto, valorFinal,
                rascunho, status, validadeAte, condicaoPagamento, prazoEntrega, observacoes, criadoEm,
                cliente, servico, novosItens, custosInternos);
    }

    public Orcamento comDetalhes(List<ItemOrcamento> novosItens, List<CustoOrcamento> novosCustos) {
        return new Orcamento(id, numero, clienteId, servicoId, largura, altura, custoTotal,
                custoMateriais, custoPessoal, custoEquipamentosFixas, margemBase, desconto, valorFinal,
                rascunho, status, validadeAte, condicaoPagamento, prazoEntrega, observacoes, criadoEm,
                cliente, servico, novosItens, novosCustos);
    }
}