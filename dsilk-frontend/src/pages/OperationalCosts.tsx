import React, { useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '../components/DashboardLayout';
import { ConfirmDeleteAction } from '../components/ConfirmDeleteAction';
import { recursosService, Equipamento, DespesaFixa } from '../services/recursosService';
import { getApiErrorMessage } from '../types/api';
import {
  Wrench,
  Receipt,
  Plus,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Edit3,
  X,
} from 'lucide-react';

type TipoRecurso = 'EQUIPAMENTO' | 'DESPESA_FIXA';

export const OperationalCosts: React.FC = () => {
  const [abaAtiva, setAbaAtiva] = useState<TipoRecurso>('EQUIPAMENTO');
  const [equipamentos, setEquipamentos] = useState<Equipamento[]>([]);
  const [despesasFixas, setDespesasFixas] = useState<DespesaFixa[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [excluindoId, setExcluindoId] = useState<number | null>(null);
  const [alternandoId, setAlternandoId] = useState<number | null>(null);

  // Modal de Cadastro / Edição
  const [modalAberto, setModalAberto] = useState(false);
  const [modalTipo, setModalTipo] = useState<TipoRecurso>('EQUIPAMENTO');
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [nome, setNome] = useState('');
  const [custoHora, setCustoHora] = useState('0.00');
  const [ativo, setAtivo] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);

  const carregarRecursos = useCallback(async () => {
    try {
      setLoading(true);
      setErro(null);
      const [eqs, dfs] = await Promise.all([
        recursosService.listarEquipamentos(false),
        recursosService.listarDespesasFixas(false),
      ]);
      setEquipamentos(eqs);
      setDespesasFixas(dfs);
    } catch (err) {
      setErro(getApiErrorMessage(err, 'Não foi possível carregar os recursos de custo operacional.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregarRecursos();
  }, [carregarRecursos]);

  const fecharModal = useCallback(() => {
    if (salvando) return;
    setModalAberto(false);
    setErroModal(null);
  }, [salvando]);

  useEffect(() => {
    if (!modalAberto) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fecharModal();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalAberto, fecharModal]);

  const abrirModalNovo = (tipo: TipoRecurso) => {
    setModalTipo(tipo);
    setEditandoId(null);
    setNome('');
    setCustoHora('');
    setAtivo(true);
    setErroModal(null);
    setModalAberto(true);
  };

  const abrirModalEdicao = (tipo: TipoRecurso, item: Equipamento | DespesaFixa) => {
    setModalTipo(tipo);
    setEditandoId(item.id);
    setNome(item.nome);
    setCustoHora(Number(item.custoHora).toFixed(2));
    setAtivo(item.ativo !== false);
    setErroModal(null);
    setModalAberto(true);
  };

  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErroModal(null);

    const nomeLimpo = nome.trim();
    if (!nomeLimpo) {
      setErroModal('O campo "Nome" é obrigatório.');
      return;
    }

    const custoNum = parseFloat(custoHora.replace(',', '.'));
    if (isNaN(custoNum) || custoNum < 0) {
      setErroModal('Informe um custo por hora válido (maior ou igual a zero).');
      return;
    }

    const payload = { nome: nomeLimpo, custoHora: custoNum, ativo };

    try {
      setSalvando(true);
      if (modalTipo === 'EQUIPAMENTO') {
        if (editandoId === null) {
          await recursosService.cadastrarEquipamento(payload);
          setSucesso(`Equipamento "${nomeLimpo}" cadastrado com sucesso!`);
        } else {
          await recursosService.atualizarEquipamento(editandoId, payload);
          setSucesso(`Equipamento "${nomeLimpo}" atualizado com sucesso!`);
        }
      } else {
        if (editandoId === null) {
          await recursosService.cadastrarDespesaFixa(payload);
          setSucesso(`Despesa fixa "${nomeLimpo}" cadastrada com sucesso!`);
        } else {
          await recursosService.atualizarDespesaFixa(editandoId, payload);
          setSucesso(`Despesa fixa "${nomeLimpo}" atualizada com sucesso!`);
        }
      }

      setModalAberto(false);
      await carregarRecursos();
      setTimeout(() => setSucesso(null), 4500);
    } catch (err) {
      setErroModal(getApiErrorMessage(err, 'Erro ao salvar recurso operacional.'));
    } finally {
      setSalvando(false);
    }
  };

  const handleAlternarAtivo = async (tipo: TipoRecurso, item: Equipamento | DespesaFixa) => {
    try {
      setAlternandoId(item.id);
      setErro(null);
      const novoAtivo = item.ativo === false;
      const payload = { nome: item.nome, custoHora: Number(item.custoHora), ativo: novoAtivo };
      if (tipo === 'EQUIPAMENTO') {
        await recursosService.atualizarEquipamento(item.id, payload);
      } else {
        await recursosService.atualizarDespesaFixa(item.id, payload);
      }
      setSucesso(
        `${tipo === 'EQUIPAMENTO' ? 'Equipamento' : 'Despesa fixa'} "${item.nome}" ${novoAtivo ? 'reativado(a)' : 'desativado(a)'} com sucesso!`
      );
      await carregarRecursos();
      setTimeout(() => setSucesso(null), 4000);
    } catch (err) {
      setErro(getApiErrorMessage(err, 'Erro ao alterar status do recurso operacional.'));
    } finally {
      setAlternandoId(null);
    }
  };

  const handleExcluir = async (tipo: TipoRecurso, item: Equipamento | DespesaFixa) => {
    try {
      setExcluindoId(item.id);
      setErro(null);
      if (tipo === 'EQUIPAMENTO') {
        await recursosService.excluirEquipamento(item.id);
      } else {
        await recursosService.excluirDespesaFixa(item.id);
      }
      setSucesso(`${tipo === 'EQUIPAMENTO' ? 'Equipamento' : 'Despesa fixa'} "${item.nome}" excluído(a) com sucesso!`);
      await carregarRecursos();
      setTimeout(() => setSucesso(null), 4000);
    } catch (err) {
      setErro(getApiErrorMessage(err, 'Erro ao excluir recurso operacional.'));
    } finally {
      setExcluindoId(null);
    }
  };

  const formatarMoeda = (valor: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(valor) || 0);

  const listaAtual = abaAtiva === 'EQUIPAMENTO' ? equipamentos : despesasFixas;
  const rotuloModal = modalTipo === 'EQUIPAMENTO' ? 'Equipamento' : 'Despesa Fixa';

  return (
    <DashboardLayout activeMenu="Custos Operacionais">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <div className="category-breadcrumb">BLOCO 3 • TAXAS POR HORA</div>
          <h1 className="page-main-title">Custos Operacionais</h1>
          <p className="page-main-subtitle">
            Ajuste os valores por hora de equipamentos e despesas fixas utilizados no cálculo interno de orçamentos.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-outline-figma"
            onClick={carregarRecursos}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            Atualizar
          </button>

          <button
            type="button"
            className="btn-dark"
            onClick={() => abrirModalNovo(abaAtiva)}
          >
            <Plus size={15} />
            {abaAtiva === 'EQUIPAMENTO' ? 'Novo Equipamento' : 'Nova Despesa Fixa'}
          </button>
        </div>
      </div>

      {/* Alternador de Abas: Equipamentos vs Despesas Fixas */}
      <div className="toggle-group" style={{ marginBottom: '1.25rem', display: 'inline-flex' }}>
        <button
          type="button"
          className={`toggle-pill ${abaAtiva === 'EQUIPAMENTO' ? 'active' : ''}`}
          onClick={() => setAbaAtiva('EQUIPAMENTO')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <Wrench size={14} />
          Equipamentos ({equipamentos.length})
        </button>
        <button
          type="button"
          className={`toggle-pill ${abaAtiva === 'DESPESA_FIXA' ? 'active' : ''}`}
          onClick={() => setAbaAtiva('DESPESA_FIXA')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <Receipt size={14} />
          Despesas Fixas ({despesasFixas.length})
        </button>
      </div>

      {sucesso && (
        <div
          style={{
            backgroundColor: '#dcfce7',
            color: '#15803d',
            padding: '0.9rem 1rem',
            borderRadius: '8px',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            border: '1px solid #bbf7d0',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CheckCircle size={18} />
            <span>{sucesso}</span>
          </div>
          <button
            type="button"
            aria-label="Fechar aviso"
            onClick={() => setSucesso(null)}
            style={{ background: 'none', border: 'none', color: '#15803d', cursor: 'pointer' }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {erro && (
        <div
          style={{
            backgroundColor: '#fee2e2',
            color: '#b91c1c',
            padding: '0.9rem 1rem',
            borderRadius: '8px',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            border: '1px solid #fca5a5',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={18} />
            <span>{erro}</span>
          </div>
          <button
            type="button"
            onClick={carregarRecursos}
            style={{
              background: 'none',
              border: 'none',
              color: '#b91c1c',
              textDecoration: 'underline',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Tentar novamente
          </button>
        </div>
      )}

      <div className="dashboard-card" style={{ padding: 0 }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748B' }}>
            <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 1rem auto' }} />
            <p>Carregando custos operacionais...</p>
          </div>
        ) : listaAtual.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748B' }}>
            <p style={{ fontWeight: 600, color: '#0F172A' }}>
              Nenhum registro cadastrado em {abaAtiva === 'EQUIPAMENTO' ? 'Equipamentos' : 'Despesas Fixas'}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Custo por Hora</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {listaAtual.map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 600, color: '#0F172A' }}>{item.nome}</td>
                    <td style={{ fontWeight: 700, color: '#0284C7' }}>{formatarMoeda(item.custoHora)}/h</td>
                    <td>
                      <span className={`badge ${item.ativo !== false ? 'badge-success' : 'badge-draft'}`}>
                        {item.ativo !== false ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.85rem' }}>
                        <button
                          type="button"
                          className="table-action-link"
                          onClick={() => abrirModalEdicao(abaAtiva, item)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                        >
                          <Edit3 size={14} />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAlternarAtivo(abaAtiva, item)}
                          disabled={alternandoId === item.id}
                          style={{
                            background: 'none',
                            border: 'none',
                            fontSize: '0.84rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            color: item.ativo !== false ? '#D97706' : '#16A34A',
                          }}
                        >
                          {item.ativo !== false ? 'Desativar' : 'Reativar'}
                        </button>
                        <ConfirmDeleteAction
                          itemLabel={item.nome}
                          loading={excluindoId === item.id}
                          onConfirm={() => handleExcluir(abaAtiva, item)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Cadastro / Edição */}
      {modalAberto && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1100,
            padding: '1rem',
            backdropFilter: 'blur(2px)',
          }}
        >
          <div
            className="dashboard-card"
            style={{ width: '100%', maxWidth: '440px', margin: 0, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0F172A' }}>
                {editandoId === null
                  ? modalTipo === 'EQUIPAMENTO'
                    ? 'Novo Equipamento'
                    : 'Nova Despesa Fixa'
                  : `Editar ${rotuloModal}`}
              </h3>
              <button
                type="button"
                aria-label="Fechar modal de custo operacional"
                onClick={fecharModal}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <X size={20} />
              </button>
            </div>

            {erroModal && (
              <div
                style={{
                  backgroundColor: '#fee2e2',
                  color: '#b91c1c',
                  padding: '0.75rem',
                  borderRadius: '6px',
                  marginBottom: '1rem',
                  fontSize: '0.84rem',
                }}
              >
                {erroModal}
              </div>
            )}

            <form onSubmit={handleSalvar} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  Nome *
                </label>
                <input
                  type="text"
                  className="header-search"
                  placeholder={modalTipo === 'EQUIPAMENTO' ? 'Ex: PLOTTER UV' : 'Ex: INTERNET FIBRA'}
                  style={{ width: '100%', paddingLeft: '0.85rem', backgroundColor: '#FFFFFF' }}
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  disabled={salvando}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  Custo por hora (R$/h) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="header-search"
                  placeholder="0.00"
                  style={{ width: '100%', paddingLeft: '0.85rem', backgroundColor: '#FFFFFF' }}
                  value={custoHora}
                  onChange={(e) => setCustoHora(e.target.value)}
                  disabled={salvando}
                  required
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={ativo}
                  onChange={(e) => setAtivo(e.target.checked)}
                  disabled={salvando}
                />
                Disponível para uso nos orçamentos
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn-outline-figma" onClick={fecharModal} disabled={salvando}>
                  Cancelar
                </button>
                <button type="submit" className="btn-cyan" disabled={salvando}>
                  {salvando ? 'Salvando...' : editandoId === null ? 'Cadastrar' : 'Salvar alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
