import React from 'react';
import { Servico } from '../services/servicoService';
import { ItemOrcamento, arredondarCentavos, orcamentoService } from '../services/orcamentoService';
import { Plus, Trash2, Layers } from 'lucide-react';
import { HelpTooltip } from './HelpTooltip';

export interface ItemOrcamentoUI extends ItemOrcamento {
  uid: string;
}

interface BudgetItemsEditorProps {
  itens: ItemOrcamentoUI[];
  servicosCatalogo: Servico[];
  onChangeItens: (itens: ItemOrcamentoUI[]) => void;
  somenteLeitura?: boolean;
}

const gerarUid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const formatarMoeda = (valor: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor || 0);

const inputCompactStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.45rem 0.6rem',
  borderRadius: '6px',
  border: '1px solid #CBD5E1',
  backgroundColor: '#FFFFFF',
  fontSize: '0.84rem',
  color: '#0F172A',
};

export const BudgetItemsEditor: React.FC<BudgetItemsEditorProps> = ({
  itens,
  servicosCatalogo,
  onChangeItens,
  somenteLeitura = false,
}) => {
  const inputStyle: React.CSSProperties = somenteLeitura
    ? { ...inputCompactStyle, backgroundColor: '#F8FAFC', color: '#475569', cursor: 'default' }
    : inputCompactStyle;
  const adicionarItem = () => {
    const proximoNum = String(itens.length + 1).padStart(2, '0');
    onChangeItens([
      ...itens,
      {
        uid: gerarUid(),
        servicoId: null,
        codigo: proximoNum,
        descricao: '',
        largura: null,
        altura: null,
        quantidade: 1,
        valorUnitario: 0,
        valorTotal: 0,
      },
    ]);
  };

  const atualizarItem = (uid: string, patch: Partial<ItemOrcamentoUI>) => {
    onChangeItens(
      itens.map((item) => {
        if (item.uid !== uid) return item;
        const atualizado = { ...item, ...patch };
        atualizado.valorTotal = arredondarCentavos(
          (Number(atualizado.quantidade) || 0) * (Number(atualizado.valorUnitario) || 0)
        );
        return atualizado;
      })
    );
  };

  const recalcularUnitarioDoServico = async (
    uid: string,
    listaAtualizada: ItemOrcamentoUI[],
    srv: Servico,
    larg: number | null | undefined,
    alt: number | null | undefined
  ) => {
    try {
      const ehMetragem = srv.tipoCalculo === 'METRAGEM';
      if (ehMetragem && (!larg || larg <= 0 || !alt || alt <= 0)) {
        return;
      }
      const res = await orcamentoService.calcular({
        servicoId: srv.id,
        ...(ehMetragem ? { largura: larg, altura: alt } : {}),
      });
      if (res && typeof res.custo === 'number') {
        const unit = arredondarCentavos(res.custo);
        onChangeItens(
          listaAtualizada.map((it) =>
            it.uid === uid
              ? {
                  ...it,
                  valorUnitario: unit,
                  valorTotal: arredondarCentavos((Number(it.quantidade) || 1) * unit),
                }
              : it
          )
        );
      }
    } catch {
      // Mantém edição manual caso o serviço não tenha composição ainda
    }
  };

  const removerItem = (uid: string) => {
    onChangeItens(itens.filter((item) => item.uid !== uid));
  };

  const totalItens = arredondarCentavos(itens.reduce((acc, i) => acc + (Number(i.valorTotal) || 0), 0));

  return (
    <div className="dashboard-card" style={{ padding: '1.5rem 1.75rem' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '1.15rem',
        }}
      >
        <div className="step-header" style={{ marginBottom: 0 }}>
          <div className="step-number-badge">1</div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <h3 className="step-title">Itens / Módulos da Proposta Comercial</h3>
              <HelpTooltip
                titulo="Cálculo de Múltiplos Itens"
                descricao="Cada item ou módulo da proposta calcula seu subtotal automaticamente multiplicando Quantidade × Valor Unitário. O valor final enviado ao cliente é a soma dos subtotais de todos os itens."
                formula="Subtotal do Item = Quantidade × Valor Unitário  |  Total = Σ Subtotais"
                exemplo="Item 1 (1 × R$ 2.500) + Item 2 (2 × R$ 420) = R$ 3.340,00"
              />
            </div>
            <p className="step-subtitle">
              Adicione quantos itens ou módulos desejar (modelo BOB'S Crateús / Casa do Açaí)
            </p>
          </div>
        </div>

        {!somenteLeitura && (
          <button
            type="button"
            className="btn-dark"
            style={{ padding: '0.45rem 0.9rem', fontSize: '0.82rem' }}
            onClick={adicionarItem}
          >
            <Plus size={15} />
            Adicionar Item
          </button>
        )}
      </div>

      {itens.length === 0 ? (
        <div className="cost-block-empty" style={{ padding: '1.5rem', textAlign: 'center' }}>
          <Layers size={24} style={{ margin: '0 auto 0.5rem auto', opacity: 0.45 }} />
          <div style={{ fontWeight: 600, color: '#0F172A', marginBottom: '0.25rem' }}>
            Nenhum item adicionado à proposta ainda
          </div>
          <div style={{ fontSize: '0.82rem', marginBottom: somenteLeitura ? 0 : '0.85rem' }}>
            {somenteLeitura
              ? 'Este orçamento não possui itens comerciais detalhados.'
              : 'Clique em "+ Adicionar Item" para montar uma proposta com múltiplos produtos/serviços.'}
          </div>
          {!somenteLeitura && (
            <button type="button" className="btn-outline-figma" onClick={adicionarItem}>
              <Plus size={14} /> Criar Primeiro Item
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {itens.map((item, idx) => (
            <div
              key={item.uid}
              style={{
                border: '1px solid #E2E8F0',
                borderRadius: '10px',
                padding: '0.95rem 1rem',
                backgroundColor: '#F8FAFC',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.65rem',
                  gap: '0.5rem',
                }}
              >
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0284C7' }}>
                  ITEM #{idx + 1} {item.codigo ? `• CÓD. ${item.codigo}` : ''}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F172A' }}>
                    Subtotal: {formatarMoeda(item.valorTotal)}
                  </span>
                  {!somenteLeitura && (
                    <button
                      type="button"
                      className="cost-remove-btn"
                      title="Remover item da proposta"
                      onClick={() => removerItem(item.uid)}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>

              {/* Linha 1: Código, Serviço de Catálogo (opcional) e Descrição */}
              <div className="proposal-item-grid-top">
                <div>
                  <label className="cost-field-label">Código</label>
                  <input
                    type="text"
                    style={inputStyle}
                    disabled={somenteLeitura}
                    value={item.codigo || ''}
                    onChange={(e) => atualizarItem(item.uid, { codigo: e.target.value })}
                    placeholder="Ex: 01"
                  />
                </div>
                <div>
                  <label className="cost-field-label">Serviço (Opcional)</label>
                  <select
                    style={inputStyle}
                    disabled={somenteLeitura}
                    value={item.servicoId ?? ''}
                    onChange={(e) => {
                      const sid = e.target.value ? Number(e.target.value) : null;
                      const srv = servicosCatalogo.find((s) => s.id === sid);
                      const ehMetragem = srv?.tipoCalculo === 'METRAGEM';
                      const novaLarg = ehMetragem ? item.largura || 1 : null;
                      const novaAlt = ehMetragem ? item.altura || 1 : null;
                      const novaLista = itens.map((it) => {
                        if (it.uid !== item.uid) return it;
                        const srvAnterior = servicosCatalogo.find((s) => s.id === it.servicoId);
                        const substituirDesc = !it.descricao || (srvAnterior && it.descricao === srvAnterior.nome);
                        const atualizado: ItemOrcamentoUI = {
                          ...it,
                          servicoId: sid,
                          origemPlanilha4Blocos: false,
                          descricao: substituirDesc && srv ? srv.nome : it.descricao,
                          largura: novaLarg,
                          altura: novaAlt,
                        };
                        atualizado.valorTotal = arredondarCentavos(
                          (Number(atualizado.quantidade) || 0) * (Number(atualizado.valorUnitario) || 0)
                        );
                        return atualizado;
                      });
                      onChangeItens(novaLista);
                      if (srv) {
                        recalcularUnitarioDoServico(item.uid, novaLista, srv, novaLarg, novaAlt);
                      }
                    }}
                  >
                    <option value="">Item livre / personalizado</option>
                    {servicosCatalogo.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nome}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="cost-field-label">Descrição comercial *</label>
                  <input
                    type="text"
                    style={inputStyle}
                    disabled={somenteLeitura}
                    value={item.descricao}
                    onChange={(e) => atualizarItem(item.uid, { descricao: e.target.value })}
                    placeholder="Ex: Fachada em ACM com letra caixa iluminada"
                  />
                </div>
              </div>

              {/* Linha 2: Largura, Altura, Qtd, Valor Unitário */}
              <div className="proposal-item-grid-bottom">
                <div>
                  <label className="cost-field-label">Largura (m)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    style={inputStyle}
                    disabled={somenteLeitura}
                    value={item.largura ?? ''}
                    onChange={(e) => {
                      const novaLarg = e.target.value === '' ? null : parseFloat(e.target.value);
                      const novaLista = itens.map((it) =>
                        it.uid === item.uid ? { ...it, largura: novaLarg } : it
                      );
                      onChangeItens(novaLista);
                      const srv = servicosCatalogo.find((s) => s.id === item.servicoId);
                      if (srv && srv.tipoCalculo === 'METRAGEM') {
                        recalcularUnitarioDoServico(item.uid, novaLista, srv, novaLarg, item.altura);
                      }
                    }}
                    placeholder="—"
                  />
                </div>
                <div>
                  <label className="cost-field-label">Altura (m)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    style={inputStyle}
                    disabled={somenteLeitura}
                    value={item.altura ?? ''}
                    onChange={(e) => {
                      const novaAlt = e.target.value === '' ? null : parseFloat(e.target.value);
                      const novaLista = itens.map((it) =>
                        it.uid === item.uid ? { ...it, altura: novaAlt } : it
                      );
                      onChangeItens(novaLista);
                      const srv = servicosCatalogo.find((s) => s.id === item.servicoId);
                      if (srv && srv.tipoCalculo === 'METRAGEM') {
                        recalcularUnitarioDoServico(item.uid, novaLista, srv, item.largura, novaAlt);
                      }
                    }}
                    placeholder="—"
                  />
                </div>
                <div>
                  <label className="cost-field-label">Quantidade *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.001"
                    style={inputStyle}
                    disabled={somenteLeitura}
                    value={item.quantidade}
                    onChange={(e) =>
                      atualizarItem(item.uid, {
                        quantidade: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                <div>
                  <label className="cost-field-label">Valor Unitário (R$) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    style={inputStyle}
                    disabled={somenteLeitura}
                    value={item.valorUnitario}
                    onChange={(e) =>
                      atualizarItem(item.uid, {
                        valorUnitario: parseFloat(e.target.value) || 0,
                        // Se o usuário editar manualmente o preço de um serviço do catálogo, desvincula servicoId
                        // para que o backend preserve exatamente o valor digitado em vez de recalcular pelo catálogo.
                        servicoId: null,
                        origemPlanilha4Blocos: false,
                      })
                    }
                  />
                </div>
              </div>
            </div>
          ))}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              backgroundColor: '#F0F9FF',
              border: '1px solid #BAE6FD',
            }}
          >
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#0369A1' }}>
              Total dos Itens Comerciais ({itens.length} {itens.length === 1 ? 'item' : 'itens'})
            </span>
            <strong style={{ fontSize: '1.05rem', color: '#0284C7' }}>{formatarMoeda(totalItens)}</strong>
          </div>
        </div>
      )}
    </div>
  );
};

export default BudgetItemsEditor;
