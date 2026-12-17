import React from 'react';
import { Material } from '../services/materialService';
import { Equipamento, DespesaFixa, FuncionarioRecurso } from '../services/recursosService';
import { CustoInternoOrcamento, Resumo4Blocos, arredondarCentavos } from '../services/orcamentoService';
import {
  Package,
  Users,
  Wrench,
  Percent,
  Plus,
  Trash2,
  Lock,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { HelpTooltip } from './HelpTooltip';

export interface LinhaCustoUI extends CustoInternoOrcamento {
  uid: string;
}

interface CostBlocksPanelProps {
  expandido: boolean;
  onToggleExpandido: () => void;
  materiaisCatalogo: Material[];
  colaboradoresCatalogo: FuncionarioRecurso[];
  equipamentosCatalogo: Equipamento[];
  despesasFixasCatalogo: DespesaFixa[];
  linhasMateriais: LinhaCustoUI[];
  linhasPessoal: LinhaCustoUI[];
  linhasEquipamentos: LinhaCustoUI[];
  linhasDespesasFixas: LinhaCustoUI[];
  margemBaseStr: string;
  descontoStr: string;
  resumo: Resumo4Blocos;
  calculandoApi: boolean;
  api4BlocosAtiva: boolean;
  onChangeMateriais: (linhas: LinhaCustoUI[]) => void;
  onChangePessoal: (linhas: LinhaCustoUI[]) => void;
  onChangeEquipamentos: (linhas: LinhaCustoUI[]) => void;
  onChangeDespesasFixas: (linhas: LinhaCustoUI[]) => void;
  onChangeMargemBase: (val: string) => void;
  onChangeDesconto: (val: string) => void;
  onAplicarValorNosItens?: (valorFinal: number) => void;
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

export const CostBlocksPanel: React.FC<CostBlocksPanelProps> = ({
  expandido,
  onToggleExpandido,
  materiaisCatalogo,
  colaboradoresCatalogo,
  equipamentosCatalogo,
  despesasFixasCatalogo,
  linhasMateriais,
  linhasPessoal,
  linhasEquipamentos,
  linhasDespesasFixas,
  margemBaseStr,
  descontoStr,
  resumo,
  calculandoApi,
  api4BlocosAtiva,
  onChangeMateriais,
  onChangePessoal,
  onChangeEquipamentos,
  onChangeDespesasFixas,
  onChangeMargemBase,
  onChangeDesconto,
  onAplicarValorNosItens,
  somenteLeitura = false,
}) => {
  const inputStyle: React.CSSProperties = somenteLeitura
    ? { ...inputCompactStyle, backgroundColor: '#F8FAFC', color: '#475569', cursor: 'default' }
    : inputCompactStyle;
  const atualizarLinha = (
    lista: LinhaCustoUI[],
    setter: (l: LinhaCustoUI[]) => void,
    uid: string,
    patch: Partial<LinhaCustoUI>
  ) => {
    setter(
      lista.map((item) => {
        if (item.uid !== uid) return item;
        const atualizado = { ...item, ...patch };
        atualizado.valorTotal = arredondarCentavos(
          (Number(atualizado.quantidadeHoras) || 0) * (Number(atualizado.valorUnitario) || 0)
        );
        return atualizado;
      })
    );
  };

  const removerLinha = (lista: LinhaCustoUI[], setter: (l: LinhaCustoUI[]) => void, uid: string) => {
    setter(lista.filter((item) => item.uid !== uid));
  };

  const adicionarMaterial = () => {
    const primeiro = materiaisCatalogo[0];
    onChangeMateriais([
      ...linhasMateriais,
      {
        uid: gerarUid(),
        tipo: 'MATERIAL',
        referenciaId: primeiro?.id ?? null,
        descricao: primeiro ? primeiro.nome : 'Material personalizado',
        quantidadeHoras: 1,
        valorUnitario: primeiro ? Number(primeiro.custo) : 0,
        valorTotal: primeiro ? arredondarCentavos(Number(primeiro.custo)) : 0,
      },
    ]);
  };

  const adicionarColaborador = () => {
    const primeiro = colaboradoresCatalogo[0];
    const custoHora = primeiro?.custoHora != null ? Number(primeiro.custoHora) : 15;
    onChangePessoal([
      ...linhasPessoal,
      {
        uid: gerarUid(),
        tipo: 'PESSOAL',
        referenciaId: primeiro?.id ?? null,
        descricao: primeiro ? primeiro.nome : 'Colaborador',
        quantidadeHoras: 1,
        valorUnitario: custoHora,
        valorTotal: arredondarCentavos(custoHora),
      },
    ]);
  };

  const adicionarEquipamento = () => {
    const primeiro = equipamentosCatalogo[0];
    const custoHora = primeiro ? Number(primeiro.custoHora) : 0;
    onChangeEquipamentos([
      ...linhasEquipamentos,
      {
        uid: gerarUid(),
        tipo: 'EQUIPAMENTO',
        referenciaId: primeiro?.id ?? null,
        descricao: primeiro ? primeiro.nome : 'Equipamento',
        quantidadeHoras: 1,
        valorUnitario: custoHora,
        valorTotal: arredondarCentavos(custoHora),
      },
    ]);
  };

  const adicionarDespesaFixa = () => {
    const primeiro = despesasFixasCatalogo[0];
    const custoHora = primeiro ? Number(primeiro.custoHora) : 0;
    onChangeDespesasFixas([
      ...linhasDespesasFixas,
      {
        uid: gerarUid(),
        tipo: 'DESPESA_FIXA',
        referenciaId: primeiro?.id ?? null,
        descricao: primeiro ? primeiro.nome : 'Despesa fixa',
        quantidadeHoras: 1,
        valorUnitario: custoHora,
        valorTotal: arredondarCentavos(custoHora),
      },
    ]);
  };

  const aplicarRateioTodasDespesas = () => {
    if (despesasFixasCatalogo.length === 0) return;
    const horasBase = linhasDespesasFixas[0]?.quantidadeHoras || 1;
    const novas: LinhaCustoUI[] = despesasFixasCatalogo.map((df) => ({
      uid: gerarUid(),
      tipo: 'DESPESA_FIXA',
      referenciaId: df.id,
      descricao: df.nome,
      quantidadeHoras: horasBase,
      valorUnitario: Number(df.custoHora),
      valorTotal: arredondarCentavos(horasBase * Number(df.custoHora)),
    }));
    onChangeDespesasFixas(novas);
  };

  return (
    <div className="dashboard-card" style={{ padding: '1.5rem 1.75rem' }}>
      {/* Cabeçalho Expansível */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
          cursor: 'pointer',
        }}
        onClick={onToggleExpandido}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              backgroundColor: '#0F172A',
              color: '#38BDF8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Lock size={16} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h3 className="step-title">Planilha Interna de Custos (4 Blocos Dsilk)</h3>
              <HelpTooltip
                titulo="Como funciona a Planilha em 4 Blocos"
                descricao="Modelo real de precificação interna da Dsilk. Soma todos os custos diretos da produção e aplica a margem líquida desejada. Esses valores são sigilosos e nunca aparecem na proposta enviada ao cliente."
                formula="Valor Final = Materiais + Pessoal + (Equipamentos + Desp. Fixas) + (Margem Base − Desconto)"
                exemplo="R$ 450,00 (Mat.) + R$ 160,00 (Pess.) + R$ 59,00 (Equip./Fixas) + R$ 1.300,00 (Margem Líq.) = R$ 1.969,00"
              />
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  padding: '0.15rem 0.5rem',
                  borderRadius: '999px',
                  backgroundColor: '#FEF3C7',
                  color: '#92400E',
                  border: '1px solid #FDE68A',
                }}
              >
                USO INTERNO • SIGILOSO
              </span>
            </div>
            <p className="step-subtitle">
              Material + Pessoal + Equipamentos/Despesas Fixas + (Margem Base − Desconto)
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>VALOR FINAL (4 BLOCOS)</div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0284C7' }}>
              {calculandoApi ? 'Calculando...' : formatarMoeda(resumo.valorFinal)}
            </div>
          </div>
          <button
            type="button"
            className="btn-outline-figma"
            style={{ padding: '0.4rem 0.65rem' }}
            aria-label={expandido ? 'Recolher planilha interna' : 'Expandir planilha interna'}
          >
            {expandido ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {expandido && (
        <div style={{ marginTop: '1.35rem', display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
          {/* BLOCO 1: MATERIAIS */}
          <div className="cost-block-section">
            <div className="cost-block-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Package size={16} color="#0284C7" />
                <strong>Bloco 1 — Materiais e Insumos</strong>
                <HelpTooltip
                  titulo="Cálculo do Bloco 1 (Materiais)"
                  descricao="Multiplica a quantidade utilizada de cada chapa, vinil, tinta ou insumo pelo seu valor unitário. Você pode escolher do catálogo ou ajustar o valor manualmente para este projeto."
                  formula="Subtotal = Quantidade × Valor Unitário"
                  exemplo="10 m² de Acrílico 3mm × R$ 45,00 = R$ 450,00"
                />
                <span className="cost-block-subtotal">{formatarMoeda(resumo.totalMaterial)}</span>
              </div>
              {!somenteLeitura && (
                <button
                  type="button"
                  className="btn-outline-figma"
                  style={{ padding: '0.32rem 0.7rem', fontSize: '0.78rem' }}
                  onClick={adicionarMaterial}
                >
                  <Plus size={14} /> Adicionar Material
                </button>
              )}
            </div>

            {linhasMateriais.length === 0 ? (
              <div className="cost-block-empty">
                {somenteLeitura
                  ? 'Nenhum material adicional lançado neste bloco.'
                  : 'Nenhum material adicionado neste bloco. Clique em "+ Adicionar Material" para compor o custo de insumos.'}
              </div>
            ) : (
              <div className="cost-block-rows">
                {linhasMateriais.map((linha) => (
                  <div key={linha.uid} className="cost-block-row">
                    <div>
                      <label className="cost-field-label">Insumo / Catálogo</label>
                      <select
                        style={inputStyle}
                        disabled={somenteLeitura}
                        value={linha.referenciaId ?? ''}
                        onChange={(e) => {
                          const id = e.target.value ? Number(e.target.value) : null;
                          const mat = materiaisCatalogo.find((m) => m.id === id);
                          atualizarLinha(linhasMateriais, onChangeMateriais, linha.uid, {
                            referenciaId: id,
                            descricao: mat ? mat.nome : linha.descricao,
                            valorUnitario: mat ? Number(mat.custo) : linha.valorUnitario,
                          });
                        }}
                      >
                        <option value="">Personalizado (digitar abaixo)</option>
                        {materiaisCatalogo.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.nome} ({formatarMoeda(m.custo)} / {m.unidadeMedida})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="cost-field-label">Descrição</label>
                      <input
                        type="text"
                        style={inputStyle}
                        disabled={somenteLeitura}
                        value={linha.descricao}
                        onChange={(e) =>
                          atualizarLinha(linhasMateriais, onChangeMateriais, linha.uid, {
                            descricao: e.target.value,
                          })
                        }
                        placeholder="Ex: Chapa ACM 3mm"
                      />
                    </div>
                    <div>
                      <label className="cost-field-label">Qtd.</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        style={inputStyle}
                        disabled={somenteLeitura}
                        value={linha.quantidadeHoras}
                        onChange={(e) =>
                          atualizarLinha(linhasMateriais, onChangeMateriais, linha.uid, {
                            quantidadeHoras: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="cost-field-label">Valor Unit. (R$)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        style={inputStyle}
                        disabled={somenteLeitura}
                        value={linha.valorUnitario}
                        onChange={(e) =>
                          atualizarLinha(linhasMateriais, onChangeMateriais, linha.uid, {
                            valorUnitario: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <div className="cost-row-total">
                      <span className="cost-field-label">Subtotal</span>
                      <strong>{formatarMoeda(linha.valorTotal)}</strong>
                    </div>
                    {!somenteLeitura && (
                      <button
                        type="button"
                        className="cost-remove-btn"
                        title="Remover material"
                        onClick={() => removerLinha(linhasMateriais, onChangeMateriais, linha.uid)}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* BLOCO 2: PESSOAL */}
          <div className="cost-block-section">
            <div className="cost-block-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Users size={16} color="#7C3AED" />
                <strong>Bloco 2 — Pessoal (Mão de Obra)</strong>
                <HelpTooltip
                  titulo="Cálculo do Bloco 2 (Pessoal)"
                  descricao="Calcula o custo da equipe envolvida na arte, produção e instalação multiplicando as horas estimadas de cada colaborador pelo seu valor/hora cadastrado."
                  formula="Subtotal = Horas Trabalhadas × Valor/Hora (R$/h)"
                  exemplo="8 horas × R$ 20,00/h = R$ 160,00"
                />
                <span className="cost-block-subtotal">{formatarMoeda(resumo.totalPessoal)}</span>
              </div>
              {!somenteLeitura && (
                <button
                  type="button"
                  className="btn-outline-figma"
                  style={{ padding: '0.32rem 0.7rem', fontSize: '0.78rem' }}
                  onClick={adicionarColaborador}
                >
                  <Plus size={14} /> Adicionar Colaborador
                </button>
              )}
            </div>

            {linhasPessoal.length === 0 ? (
              <div className="cost-block-empty">
                {somenteLeitura
                  ? 'Nenhuma hora de equipe lançada neste orçamento.'
                  : 'Nenhuma hora de equipe lançada. Selecione colaboradores e informe as horas trabalhadas × valor/hora.'}
              </div>
            ) : (
              <div className="cost-block-rows">
                {linhasPessoal.map((linha) => (
                  <div key={linha.uid} className="cost-block-row">
                    <div>
                      <label className="cost-field-label">Colaborador</label>
                      <select
                        style={inputStyle}
                        disabled={somenteLeitura}
                        value={linha.referenciaId ?? ''}
                        onChange={(e) => {
                          const id = e.target.value ? Number(e.target.value) : null;
                          const col = colaboradoresCatalogo.find((c) => c.id === id);
                          atualizarLinha(linhasPessoal, onChangePessoal, linha.uid, {
                            referenciaId: id,
                            descricao: col ? col.nome : linha.descricao,
                            valorUnitario: col?.custoHora != null ? Number(col.custoHora) : linha.valorUnitario,
                          });
                        }}
                      >
                        <option value="">Outro / Terceirizado</option>
                        {colaboradoresCatalogo.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nome} ({formatarMoeda(c.custoHora ?? 15)}/h)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="cost-field-label">Função / Nome</label>
                      <input
                        type="text"
                        style={inputStyle}
                        disabled={somenteLeitura}
                        value={linha.descricao}
                        onChange={(e) =>
                          atualizarLinha(linhasPessoal, onChangePessoal, linha.uid, {
                            descricao: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="cost-field-label">Horas</label>
                      <input
                        type="number"
                        step="0.25"
                        min="0"
                        style={inputStyle}
                        disabled={somenteLeitura}
                        value={linha.quantidadeHoras}
                        onChange={(e) =>
                          atualizarLinha(linhasPessoal, onChangePessoal, linha.uid, {
                            quantidadeHoras: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="cost-field-label">Valor/Hora (R$)</label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        style={inputStyle}
                        disabled={somenteLeitura}
                        value={linha.valorUnitario}
                        onChange={(e) =>
                          atualizarLinha(linhasPessoal, onChangePessoal, linha.uid, {
                            valorUnitario: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <div className="cost-row-total">
                      <span className="cost-field-label">Subtotal</span>
                      <strong>{formatarMoeda(linha.valorTotal)}</strong>
                    </div>
                    {!somenteLeitura && (
                      <button
                        type="button"
                        className="cost-remove-btn"
                        title="Remover colaborador"
                        onClick={() => removerLinha(linhasPessoal, onChangePessoal, linha.uid)}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* BLOCO 3: EQUIPAMENTOS E DESPESAS FIXAS */}
          <div className="cost-block-section">
            <div className="cost-block-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <Wrench size={16} color="#D97706" />
                <strong>Bloco 3 — Equipamentos e Despesas Fixas</strong>
                <HelpTooltip
                  titulo="Cálculo do Bloco 3 (Equipamentos + Fixas)"
                  descricao="Soma o custo por hora de uso das máquinas (Plotters, Router, Laser, Computadores, etc.) com o rateio por hora das despesas fixas da gráfica (Energia, Água, Aluguel, Contador, Impostos e Telefone)."
                  formula="Bloco 3 = Σ (Horas Máquina × R$/h) + Σ (Horas Produção × Rateio Fixo/h)"
                  exemplo="Computadores (3h × R$ 10) + 6 Desp. Fixas (1h = R$ 29) = R$ 59,00"
                />
                <span className="cost-block-subtotal">{formatarMoeda(resumo.totalEquipamentosFixas)}</span>
              </div>
              {!somenteLeitura && (
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-outline-figma"
                    style={{ padding: '0.32rem 0.65rem', fontSize: '0.76rem' }}
                    onClick={adicionarEquipamento}
                  >
                    <Plus size={13} /> Equipamento
                  </button>
                  <button
                    type="button"
                    className="btn-outline-figma"
                    style={{ padding: '0.32rem 0.65rem', fontSize: '0.76rem' }}
                    onClick={adicionarDespesaFixa}
                  >
                    <Plus size={13} /> Despesa Fixa
                  </button>
                  {despesasFixasCatalogo.length > 0 && (
                    <button
                      type="button"
                      className="btn-outline-figma"
                      style={{
                        padding: '0.32rem 0.65rem',
                        fontSize: '0.76rem',
                        borderColor: '#7DD3FC',
                        color: '#0369A1',
                        backgroundColor: '#F0F9FF',
                      }}
                      onClick={aplicarRateioTodasDespesas}
                      title="Carrega todas as despesas fixas cadastradas (Energia, Água, Telefone, Aluguel, Contador, Impostos)"
                    >
                      <Sparkles size={13} /> Ratear Todas Desp. Fixas
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Sub-lista Equipamentos */}
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
              EQUIPAMENTOS / MÁQUINAS ({formatarMoeda(resumo.totalEquipamentos)})
            </div>
            {linhasEquipamentos.length === 0 ? (
              <div className="cost-block-empty" style={{ marginBottom: '0.85rem' }}>
                {somenteLeitura
                  ? 'Nenhum equipamento lançado neste orçamento.'
                  : 'Nenhum equipamento lançado (Computadores, Plotters, Router, Grav. Laser, Serralheria, Saveiro).'}
              </div>
            ) : (
              <div className="cost-block-rows" style={{ marginBottom: '0.9rem' }}>
                {linhasEquipamentos.map((linha) => (
                  <div key={linha.uid} className="cost-block-row">
                    <div>
                      <label className="cost-field-label">Máquina / Recurso</label>
                      <select
                        style={inputStyle}
                        disabled={somenteLeitura}
                        value={linha.referenciaId ?? ''}
                        onChange={(e) => {
                          const id = e.target.value ? Number(e.target.value) : null;
                          const eq = equipamentosCatalogo.find((x) => x.id === id);
                          atualizarLinha(linhasEquipamentos, onChangeEquipamentos, linha.uid, {
                            referenciaId: id,
                            descricao: eq ? eq.nome : linha.descricao,
                            valorUnitario: eq ? Number(eq.custoHora) : linha.valorUnitario,
                          });
                        }}
                      >
                        <option value="">Personalizado</option>
                        {equipamentosCatalogo.map((eq) => (
                          <option key={eq.id} value={eq.id}>
                            {eq.nome} ({formatarMoeda(eq.custoHora)}/h)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="cost-field-label">Descrição</label>
                      <input
                        type="text"
                        style={inputStyle}
                        disabled={somenteLeitura}
                        value={linha.descricao}
                        onChange={(e) =>
                          atualizarLinha(linhasEquipamentos, onChangeEquipamentos, linha.uid, {
                            descricao: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="cost-field-label">Horas</label>
                      <input
                        type="number"
                        step="0.25"
                        min="0"
                        style={inputStyle}
                        disabled={somenteLeitura}
                        value={linha.quantidadeHoras}
                        onChange={(e) =>
                          atualizarLinha(linhasEquipamentos, onChangeEquipamentos, linha.uid, {
                            quantidadeHoras: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="cost-field-label">R$/Hora</label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        style={inputStyle}
                        disabled={somenteLeitura}
                        value={linha.valorUnitario}
                        onChange={(e) =>
                          atualizarLinha(linhasEquipamentos, onChangeEquipamentos, linha.uid, {
                            valorUnitario: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <div className="cost-row-total">
                      <span className="cost-field-label">Subtotal</span>
                      <strong>{formatarMoeda(linha.valorTotal)}</strong>
                    </div>
                    {!somenteLeitura && (
                      <button
                        type="button"
                        className="cost-remove-btn"
                        title="Remover equipamento"
                        onClick={() => removerLinha(linhasEquipamentos, onChangeEquipamentos, linha.uid)}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Sub-lista Despesas Fixas */}
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
              DESPESAS FIXAS RATEADAS ({formatarMoeda(resumo.totalDespesasFixas)})
            </div>
            {linhasDespesasFixas.length === 0 ? (
              <div className="cost-block-empty">
                {somenteLeitura
                  ? 'Nenhuma despesa fixa rateada neste orçamento.'
                  : 'Nenhuma despesa fixa adicionada. Use "+ Despesa Fixa" ou "Ratear Todas Desp. Fixas".'}
              </div>
            ) : (
              <div className="cost-block-rows">
                {linhasDespesasFixas.map((linha) => (
                  <div key={linha.uid} className="cost-block-row">
                    <div>
                      <label className="cost-field-label">Despesa Fixa</label>
                      <select
                        style={inputStyle}
                        disabled={somenteLeitura}
                        value={linha.referenciaId ?? ''}
                        onChange={(e) => {
                          const id = e.target.value ? Number(e.target.value) : null;
                          const df = despesasFixasCatalogo.find((x) => x.id === id);
                          atualizarLinha(linhasDespesasFixas, onChangeDespesasFixas, linha.uid, {
                            referenciaId: id,
                            descricao: df ? df.nome : linha.descricao,
                            valorUnitario: df ? Number(df.custoHora) : linha.valorUnitario,
                          });
                        }}
                      >
                        <option value="">Personalizada</option>
                        {despesasFixasCatalogo.map((df) => (
                          <option key={df.id} value={df.id}>
                            {df.nome} ({formatarMoeda(df.custoHora)}/h)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="cost-field-label">Descrição</label>
                      <input
                        type="text"
                        style={inputStyle}
                        disabled={somenteLeitura}
                        value={linha.descricao}
                        onChange={(e) =>
                          atualizarLinha(linhasDespesasFixas, onChangeDespesasFixas, linha.uid, {
                            descricao: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="cost-field-label">Horas</label>
                      <input
                        type="number"
                        step="0.25"
                        min="0"
                        style={inputStyle}
                        disabled={somenteLeitura}
                        value={linha.quantidadeHoras}
                        onChange={(e) =>
                          atualizarLinha(linhasDespesasFixas, onChangeDespesasFixas, linha.uid, {
                            quantidadeHoras: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="cost-field-label">R$/Hora</label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        style={inputStyle}
                        disabled={somenteLeitura}
                        value={linha.valorUnitario}
                        onChange={(e) =>
                          atualizarLinha(linhasDespesasFixas, onChangeDespesasFixas, linha.uid, {
                            valorUnitario: parseFloat(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <div className="cost-row-total">
                      <span className="cost-field-label">Subtotal</span>
                      <strong>{formatarMoeda(linha.valorTotal)}</strong>
                    </div>
                    {!somenteLeitura && (
                      <button
                        type="button"
                        className="cost-remove-btn"
                        title="Remover despesa fixa"
                        onClick={() => removerLinha(linhasDespesasFixas, onChangeDespesasFixas, linha.uid)}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* BLOCO 4: MARGEM E DESCONTO / DEDUÇÃO */}
          <div className="cost-block-section" style={{ backgroundColor: '#F8FAFC', borderColor: '#BAE6FD' }}>
            <div className="cost-block-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Percent size={16} color="#16A34A" />
                <strong>Bloco 4 — Margem Base e Desconto / Dedução</strong>
                <HelpTooltip
                  titulo="Cálculo do Bloco 4 (Margem e Desconto)"
                  descricao="Permite definir a margem de lucro desejada e simular descontos comerciais na negociação sem perder a visão do custo direto real da gráfica."
                  formula="Margem Líquida = Margem Base − Desconto  |  Valor Final = Custo Direto + Margem Líquida"
                  exemplo="Margem R$ 1.500,00 − Desconto R$ 200,00 = R$ 1.300,00 de Margem Líquida"
                />
              </div>
              <span style={{ fontSize: '0.72rem', color: '#64748B' }}>
                {api4BlocosAtiva ? 'Cálculo sincronizado com o servidor' : 'Cálculo em tempo real'}
              </span>
            </div>

            <div className="dimensions-input-grid" style={{ marginBottom: '1rem' }}>
              <div>
                <label className="cost-field-label">Margem Base (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  style={inputStyle}
                  disabled={somenteLeitura}
                  value={margemBaseStr}
                  onChange={(e) => onChangeMargemBase(e.target.value)}
                  placeholder="Ex: 1500.00"
                />
              </div>
              <div>
                <label className="cost-field-label">Desconto / Dedução (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  style={inputStyle}
                  disabled={somenteLeitura}
                  value={descontoStr}
                  onChange={(e) => onChangeDesconto(e.target.value)}
                  placeholder="Ex: 200.00"
                />
              </div>
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '8px',
                  padding: '0.5rem 0.75rem',
                }}
              >
                <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748B' }}>MARGEM LÍQUIDA</div>
                <div
                  style={{
                    fontSize: '1rem',
                    fontWeight: 800,
                    color: resumo.margemLiquida >= 0 ? '#15803D' : '#DC2626',
                  }}
                >
                  {formatarMoeda(resumo.margemLiquida)}
                </div>
              </div>
            </div>

            {resumo.desconto > resumo.margemBase && (
              <div
                style={{
                  backgroundColor: '#FEF2F2',
                  border: '1px solid #FECACA',
                  color: '#B91C1C',
                  borderRadius: '8px',
                  padding: '0.55rem 0.75rem',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  marginBottom: '0.85rem',
                }}
              >
                Atenção: o desconto ({formatarMoeda(resumo.desconto)}) não pode ser maior que a margem base ({formatarMoeda(resumo.margemBase)}).
              </div>
            )}

            {/* Resumo consolidado dos 4 blocos */}
            <div className="four-blocks-summary-strip">
              <div>
                <span>1. Materiais</span>
                <strong>{formatarMoeda(resumo.totalMaterial)}</strong>
              </div>
              <div>
                <span>2. Pessoal</span>
                <strong>{formatarMoeda(resumo.totalPessoal)}</strong>
              </div>
              <div>
                <span>3. Equip. + Fixas</span>
                <strong>{formatarMoeda(resumo.totalEquipamentosFixas)}</strong>
              </div>
              <div>
                <span>4. Margem Líq.</span>
                <strong>{formatarMoeda(resumo.margemLiquida)}</strong>
              </div>
              <div style={{ backgroundColor: '#0F172A', color: '#FFFFFF', borderRadius: '8px', padding: '0.5rem 0.75rem' }}>
                <span style={{ color: '#94A3B8' }}>Valor Final</span>
                <strong style={{ color: '#38BDF8', fontSize: '1.05rem' }}>{formatarMoeda(resumo.valorFinal)}</strong>
              </div>
            </div>

            {!somenteLeitura && onAplicarValorNosItens && resumo.valorFinal > 0 && (
              <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn-outline-figma"
                  style={{ fontSize: '0.8rem', padding: '0.42rem 0.85rem', borderColor: '#0284C7', color: '#0284C7' }}
                  onClick={() => onAplicarValorNosItens(resumo.valorFinal)}
                >
                  Aplicar {formatarMoeda(resumo.valorFinal)} na Proposta Comercial
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CostBlocksPanel;
