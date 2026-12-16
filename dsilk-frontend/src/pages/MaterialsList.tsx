import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../components/DashboardLayout';
import { Button } from '../components/Button';
import {
  materialService,
  Material,
  MovimentacaoEstoque,
  TipoMovimentacaoEstoque,
  resolverStatusEstoque,
} from '../services/materialService';
import { ConfirmDeleteAction } from '../components/ConfirmDeleteAction';
import { getApiErrorMessage } from '../types/api';
import {
  RefreshCw,
  AlertCircle,
  Package,
  Search,
  CheckCircle,
  X,
  ArrowDownCircle,
  ArrowUpCircle,
  History,
  AlertTriangle,
} from 'lucide-react';

type FiltroEstoque = 'TODOS' | 'ALERTA';

const formatarQtd = (valor?: number) => {
  const n = Number(valor ?? 0);
  return Number.isInteger(n)
    ? String(n)
    : n.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 3 });
};

const formatarDataHora = (iso: string) => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const MaterialsList: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [materials, setMaterials] = useState<Material[]>([]);
  const [busca, setBusca] = useState('');
  const [filtroEstoque, setFiltroEstoque] = useState<FiltroEstoque>('TODOS');
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [excluindoId, setExcluindoId] = useState<number | null>(null);

  // Modal de Movimentação / Histórico de Estoque
  const [materialModal, setMaterialModal] = useState<Material | null>(null);
  const [tipoMov, setTipoMov] = useState<TipoMovimentacaoEstoque>('ENTRADA');
  const [qtdMov, setQtdMov] = useState('');
  const [motivoMov, setMotivoMov] = useState('');
  const [salvandoMov, setSalvandoMov] = useState(false);
  const [erroMov, setErroMov] = useState<string | null>(null);
  const [historico, setHistorico] = useState<MovimentacaoEstoque[]>([]);
  const [loadingHist, setLoadingHist] = useState(false);

  const carregarMateriais = async () => {
    try {
      setLoading(true);
      setErro(null);
      const data = await materialService.listar();
      setMaterials(data);
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar a lista de materiais.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarMateriais();
  }, []);

  useEffect(() => {
    const state = location.state as { mensagemSucesso?: string } | null;
    if (state?.mensagemSucesso) {
      setSucesso(state.mensagemSucesso);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const abrirModalEstoque = async (mat: Material, tipoInicial: TipoMovimentacaoEstoque) => {
    setMaterialModal(mat);
    setTipoMov(tipoInicial);
    setQtdMov('');
    setMotivoMov('');
    setErroMov(null);
    setHistorico([]);
    try {
      setLoadingHist(true);
      const lista = await materialService.listarMovimentacoes(mat.id);
      setHistorico(lista);
    } catch {
      // Silencioso se o histórico falhar na carga inicial
    } finally {
      setLoadingHist(false);
    }
  };

  const handleRegistrarMovimentacao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!materialModal) return;
    setErroMov(null);

    const qtdNum = parseFloat(qtdMov.replace(',', '.'));
    if (isNaN(qtdNum) || (tipoMov === 'AJUSTE' ? qtdNum < 0 : qtdNum <= 0)) {
      setErroMov(
        tipoMov === 'AJUSTE'
          ? 'Informe o novo saldo em estoque (maior ou igual a zero).'
          : 'Informe uma quantidade maior que zero.'
      );
      return;
    }

    try {
      setSalvandoMov(true);
      const resp = await materialService.registrarMovimentacao(materialModal.id, {
        tipo: tipoMov,
        quantidade: Math.round(qtdNum * 1000) / 1000,
        motivo: motivoMov.trim() || undefined,
      });

      setMaterials((prev) => prev.map((m) => (m.id === resp.material.id ? resp.material : m)));
      setMaterialModal(resp.material);
      setHistorico((prev) => [resp.movimentacao, ...prev]);
      setQtdMov('');
      setMotivoMov('');
      setSucesso(
        `Estoque de "${resp.material.nome}" atualizado para ${formatarQtd(resp.material.quantidadeEstoque)} ${resp.material.unidadeMedida}!`
      );
    } catch (error) {
      setErroMov(getApiErrorMessage(error, 'Não foi possível registrar a movimentação de estoque.'));
    } finally {
      setSalvandoMov(false);
    }
  };

  const handleExcluirMaterial = async (mat: Material) => {
    try {
      setExcluindoId(mat.id);
      setErro(null);
      await materialService.excluir(mat.id);
      setSucesso(`Material "${mat.nome}" excluído com sucesso!`);
      await carregarMateriais();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível excluir o material.'));
    } finally {
      setExcluindoId(null);
    }
  };

  const qtdEmAlerta = materials.filter((m) => resolverStatusEstoque(m) !== 'OK').length;

  const termo = busca.trim().toLowerCase();
  const materiaisFiltrados = materials.filter((m) => {
    if (filtroEstoque === 'ALERTA' && resolverStatusEstoque(m) === 'OK') return false;
    if (!termo) return true;
    return m.nome.toLowerCase().includes(termo) || m.unidadeMedida.toLowerCase().includes(termo);
  });

  return (
    <DashboardLayout activeMenu="Materiais">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '1.25rem',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <div className="category-breadcrumb">INSUMOS & ESTOQUE</div>
          <h1 className="page-main-title">Materiais</h1>
          <p className="page-main-subtitle">
            Consulte custos unitários, acompanhe saldos em estoque e registre entradas ou baixas de insumos.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={16} color="#94A3B8" style={{ position: 'absolute', left: '0.75rem' }} />
            <input
              type="text"
              placeholder="Buscar material ou unidade..."
              className="header-search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{
                paddingLeft: '2.25rem',
                width: '230px',
                backgroundColor: '#FFFFFF',
              }}
            />
          </div>
          <button
            type="button"
            className="btn-outline-figma"
            onClick={carregarMateriais}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Atualizar
          </button>
          <button
            type="button"
            className="btn-dark"
            onClick={() => navigate('/materials/new')}
          >
            + Novo Material
          </button>
        </div>
      </div>

      {/* Filtros rápidos de estoque */}
      {!loading && materials.length > 0 && (
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={filtroEstoque === 'TODOS' ? 'btn-dark' : 'btn-outline-figma'}
            style={{ fontSize: '0.8rem', padding: '0.4rem 0.85rem' }}
            onClick={() => setFiltroEstoque('TODOS')}
          >
            Todos ({materials.length})
          </button>
          <button
            type="button"
            className={filtroEstoque === 'ALERTA' ? 'btn-dark' : 'btn-outline-figma'}
            style={{
              fontSize: '0.8rem',
              padding: '0.4rem 0.85rem',
              ...(filtroEstoque !== 'ALERTA' && qtdEmAlerta > 0
                ? { borderColor: '#F59E0B', color: '#B45309', backgroundColor: '#FFFBEB' }
                : {}),
            }}
            onClick={() => setFiltroEstoque('ALERTA')}
          >
            <AlertTriangle size={14} />
            Estoque Baixo / Zerado ({qtdEmAlerta})
          </button>
        </div>
      )}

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
            fontWeight: 600,
            fontSize: '0.875rem',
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
            padding: '1rem',
            borderRadius: '8px',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            border: '1px solid #fca5a5',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={20} />
            <span>{erro}</span>
          </div>
          <button
            type="button"
            onClick={carregarMateriais}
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

      <div className="dashboard-card" style={{ padding: '0' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-light)' }}>
            <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 1rem auto' }} />
            <p>Carregando materiais do servidor...</p>
          </div>
        ) : materials.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-light)' }}>
            <Package size={36} style={{ margin: '0 auto 1rem auto', opacity: 0.5 }} />
            <p style={{ fontWeight: 500, fontSize: '1.1rem', marginBottom: '0.5rem' }}>Nenhum material cadastrado</p>
            <p style={{ fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              Cadastre os insumos e materiais que serão utilizados nos serviços.
            </p>
            <Button variant="primary" style={{ width: 'auto', margin: '0 auto' }} onClick={() => navigate('/materials/new')}>
              + Cadastrar primeiro material
            </Button>
          </div>
        ) : materiaisFiltrados.length === 0 ? (
          <div style={{ padding: '3rem 2rem', textAlign: 'center', color: 'var(--text-light)' }}>
            <Search size={32} style={{ margin: '0 auto 0.75rem auto', opacity: 0.4 }} />
            <p style={{ fontWeight: 600, color: '#0F172A', marginBottom: '0.35rem' }}>
              Nenhum material corresponde aos filtros aplicados
            </p>
            <button
              type="button"
              onClick={() => {
                setBusca('');
                setFiltroEstoque('TODOS');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#009FE3',
                fontWeight: 600,
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Material</th>
                  <th>Unidade</th>
                  <th>Custo Unit.</th>
                  <th>Estoque Atual</th>
                  <th>Situação</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {materiaisFiltrados.map((mat) => {
                  const status = resolverStatusEstoque(mat);
                  const badgeStyle =
                    status === 'ZERADO'
                      ? { backgroundColor: '#FEE2E2', color: '#B91C1C', border: '1px solid #FCA5A5' }
                      : status === 'BAIXO'
                      ? { backgroundColor: '#FEF3C7', color: '#B45309', border: '1px solid #FCD34D' }
                      : { backgroundColor: '#DCFCE7', color: '#15803D', border: '1px solid #86EFAC' };
                  const badgeTexto =
                    status === 'ZERADO' ? 'Sem estoque' : status === 'BAIXO' ? 'Estoque baixo' : 'Em estoque';

                  return (
                    <tr key={mat.id}>
                      <td style={{ fontWeight: 600, color: '#0F172A' }}>{mat.nome}</td>
                      <td>{mat.unidadeMedida}</td>
                      <td>
                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(mat.custo)}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0F172A' }}>
                          {formatarQtd(mat.quantidadeEstoque)} {mat.unidadeMedida}
                        </div>
                        {(mat.estoqueMinimo ?? 0) > 0 && (
                          <div style={{ fontSize: '0.73rem', color: '#64748B' }}>
                            Mínimo: {formatarQtd(mat.estoqueMinimo)} {mat.unidadeMedida}
                          </div>
                        )}
                      </td>
                      <td>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '0.2rem 0.6rem',
                            borderRadius: '999px',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            ...badgeStyle,
                          }}
                        >
                          {badgeTexto}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.7rem' }}>
                          <button
                            type="button"
                            onClick={() => abrirModalEstoque(mat, 'ENTRADA')}
                            title="Registrar entrada de estoque"
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#15803D',
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.2rem',
                            }}
                          >
                            <ArrowUpCircle size={14} />
                            Entrada
                          </button>
                          <button
                            type="button"
                            onClick={() => abrirModalEstoque(mat, 'SAIDA')}
                            title="Registrar saída/baixa de estoque"
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#B45309',
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.2rem',
                            }}
                          >
                            <ArrowDownCircle size={14} />
                            Baixa
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/materials/edit/${mat.id}`)}
                            className="table-action-link"
                          >
                            Editar
                          </button>
                          <ConfirmDeleteAction
                            itemLabel={mat.nome}
                            loading={excluindoId === mat.id}
                            onConfirm={() => handleExcluirMaterial(mat)}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de Movimentação e Histórico de Estoque */}
      {materialModal && (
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
            style={{
              width: '100%',
              maxWidth: '580px',
              maxHeight: '90vh',
              overflowY: 'auto',
              margin: 0,
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.25)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div>
                <div className="category-breadcrumb">CONTROLE DE ESTOQUE</div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0F172A' }}>
                  {materialModal.nome}
                </h3>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.85rem', color: '#475569' }}>
                  Saldo atual:{' '}
                  <strong style={{ color: '#0284C7' }}>
                    {formatarQtd(materialModal.quantidadeEstoque)} {materialModal.unidadeMedida}
                  </strong>
                  {(materialModal.estoqueMinimo ?? 0) > 0 && (
                    <> • Mínimo: {formatarQtd(materialModal.estoqueMinimo)} {materialModal.unidadeMedida}</>
                  )}
                </p>
              </div>
              <button
                type="button"
                aria-label="Fechar modal de estoque"
                onClick={() => setMaterialModal(null)}
                disabled={salvandoMov}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <X size={20} />
              </button>
            </div>

            {erroMov && (
              <div
                style={{
                  backgroundColor: '#fee2e2',
                  color: '#b91c1c',
                  padding: '0.75rem',
                  borderRadius: '6px',
                  marginBottom: '1rem',
                  fontSize: '0.84rem',
                  border: '1px solid #fca5a5',
                }}
              >
                {erroMov}
              </div>
            )}

            <form onSubmit={handleRegistrarMovimentacao} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', marginBottom: '1.4rem' }}>
              <div className="toggle-group">
                <button
                  type="button"
                  className={`toggle-pill ${tipoMov === 'ENTRADA' ? 'active' : ''}`}
                  onClick={() => setTipoMov('ENTRADA')}
                >
                  + Entrada (Reposição)
                </button>
                <button
                  type="button"
                  className={`toggle-pill ${tipoMov === 'SAIDA' ? 'active' : ''}`}
                  onClick={() => setTipoMov('SAIDA')}
                >
                  − Baixa (Consumo)
                </button>
                <button
                  type="button"
                  className={`toggle-pill ${tipoMov === 'AJUSTE' ? 'active' : ''}`}
                  onClick={() => setTipoMov('AJUSTE')}
                >
                  Ajuste (Saldo Exato)
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                    {tipoMov === 'AJUSTE'
                      ? `Novo saldo (${materialModal.unidadeMedida}) *`
                      : `Quantidade (${materialModal.unidadeMedida}) *`}
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    min={tipoMov === 'AJUSTE' ? '0' : '0.001'}
                    placeholder="Ex: 10"
                    className="header-search"
                    style={{ width: '100%', paddingLeft: '0.75rem', backgroundColor: '#FFFFFF' }}
                    value={qtdMov}
                    onChange={(e) => setQtdMov(e.target.value)}
                    disabled={salvandoMov}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                    Motivo / Observação
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    placeholder={
                      tipoMov === 'ENTRADA'
                        ? 'Ex: Compra NF 1234'
                        : tipoMov === 'SAIDA'
                        ? 'Ex: Uso na produção do pedido #12'
                        : 'Ex: Conferência de inventário'
                    }
                    className="header-search"
                    style={{ width: '100%', paddingLeft: '0.75rem', backgroundColor: '#FFFFFF' }}
                    value={motivoMov}
                    onChange={(e) => setMotivoMov(e.target.value)}
                    disabled={salvandoMov}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button
                  type="button"
                  className="btn-outline-figma"
                  onClick={() => setMaterialModal(null)}
                  disabled={salvandoMov}
                >
                  Fechar
                </button>
                <button type="submit" className="btn-cyan" disabled={salvandoMov}>
                  {salvandoMov ? 'Registrando...' : 'Confirmar Movimentação'}
                </button>
              </div>
            </form>

            {/* Histórico */}
            <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.65rem' }}>
                <History size={15} />
                Histórico de Movimentações
              </div>

              {loadingHist ? (
                <div style={{ fontSize: '0.83rem', color: '#64748B', padding: '0.75rem 0' }}>
                  Carregando histórico...
                </div>
              ) : historico.length === 0 ? (
                <div style={{ fontSize: '0.83rem', color: '#64748B', padding: '0.5rem 0' }}>
                  Nenhuma movimentação registrada ainda para este material.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {historico.map((mov) => (
                    <div
                      key={mov.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '0.6rem 0.75rem',
                        borderRadius: '8px',
                        backgroundColor: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        fontSize: '0.8rem',
                      }}
                    >
                      <div>
                        <span
                          style={{
                            fontWeight: 700,
                            color:
                              mov.tipo === 'ENTRADA'
                                ? '#15803D'
                                : mov.tipo === 'SAIDA'
                                ? '#B91C1C'
                                : '#0369A1',
                          }}
                        >
                          {mov.tipo === 'ENTRADA' ? '+' : mov.tipo === 'SAIDA' ? '−' : '='}
                          {formatarQtd(mov.quantidade)} {materialModal.unidadeMedida}
                        </span>{' '}
                        <span style={{ color: '#64748B' }}>
                          ({formatarQtd(mov.saldoAnterior)} → <strong>{formatarQtd(mov.saldoAtual)}</strong>)
                        </span>
                        {mov.motivo && (
                          <div style={{ color: '#334155', marginTop: '0.15rem' }}>{mov.motivo}</div>
                        )}
                      </div>
                      <div style={{ textAlign: 'right', color: '#64748B', fontSize: '0.74rem', flexShrink: 0 }}>
                        <div>{formatarDataHora(mov.criadoEm)}</div>
                        {mov.funcionarioNome && <div>por {mov.funcionarioNome}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
