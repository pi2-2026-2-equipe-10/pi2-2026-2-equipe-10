import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../components/DashboardLayout';
import { Button } from '../components/Button';
import {
  orcamentoService,
  Orcamento,
  StatusOrcamento,
  STATUS_ORCAMENTO_META,
  LISTA_STATUS_ORCAMENTO,
  TRANSICOES_STATUS_PERMITIDAS,
  resolverStatusOrcamento,
} from '../services/orcamentoService';
import { BudgetPdfPreviewModal } from '../components/BudgetPdfPreviewModal';
import { ConfirmDeleteAction } from '../components/ConfirmDeleteAction';
import { getApiErrorMessage } from '../types/api';
import { RefreshCw, AlertCircle, Calculator, Search, CheckCircle, X, Layers, FileText } from 'lucide-react';
import { HelpTooltip } from '../components/HelpTooltip';

type FiltroStatus = 'TODOS' | StatusOrcamento;

export const BudgetsList: React.FC = () => {
  const navigate = useNavigate();

  const [orcamentos, setOrcamentos] = useState<Orcamento[]>([]);
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatus>('TODOS');
  const [loading, setLoading] = useState(true);
  const [atualizandoStatusId, setAtualizandoStatusId] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [pdfOrcamentoId, setPdfOrcamentoId] = useState<number | null>(null);
  const [excluindoId, setExcluindoId] = useState<number | null>(null);

  const carregarOrcamentos = async () => {
    try {
      setLoading(true);
      setErro(null);
      const data = await orcamentoService.listar();
      setOrcamentos(data);
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar os orçamentos.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarOrcamentos();
  }, []);

  const handleAlterarStatus = async (orc: Orcamento, novoStatus: StatusOrcamento) => {
    const statusAtual = resolverStatusOrcamento(orc);
    if (statusAtual === novoStatus) return;

    try {
      setAtualizandoStatusId(orc.id);
      setErro(null);
      setSucesso(null);
      const atualizado = await orcamentoService.atualizarStatus(orc.id, novoStatus);
      setOrcamentos((prev) =>
        prev.map((item) =>
          item.id === orc.id
            ? {
                ...item,
                ...atualizado,
                status: atualizado.status || novoStatus,
                rascunho: novoStatus === 'RASCUNHO',
              }
            : item
        )
      );
      setSucesso(
        `Status do orçamento #${orc.id} atualizado para "${STATUS_ORCAMENTO_META[novoStatus].rotulo}".`
      );
      setTimeout(() => setSucesso(null), 3500);
    } catch (error) {
      setErro(
        getApiErrorMessage(
          error,
          'Não foi possível atualizar o status do orçamento. Verifique se o endpoint PATCH /orcamentos/:id/status está ativo na API.'
        )
      );
    } finally {
      setAtualizandoStatusId(null);
    }
  };

  const handleExcluirOrcamento = async (orc: Orcamento) => {
    try {
      setExcluindoId(orc.id);
      setErro(null);
      await orcamentoService.excluir(orc.id);
      setOrcamentos((prev) => prev.filter((item) => item.id !== orc.id));
      setSucesso(`Orçamento #${orc.id} excluído com sucesso!`);
      setTimeout(() => setSucesso(null), 4000);
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível excluir o orçamento.'));
    } finally {
      setExcluindoId(null);
    }
  };

  const formatarData = (dataStr: string) => {
    try {
      const d = new Date(dataStr);
      return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch {
      return dataStr;
    }
  };

  const contarPorStatus = (st: StatusOrcamento) =>
    orcamentos.filter((o) => resolverStatusOrcamento(o) === st).length;

  const termo = busca.trim().toLowerCase();
  const orcamentosFiltrados = orcamentos.filter((orc) => {
    const st = resolverStatusOrcamento(orc);
    if (filtroStatus !== 'TODOS' && st !== filtroStatus) return false;
    if (!termo) return true;
    const idMatch = String(orc.id).includes(termo.replace('#', ''));
    const numMatch = orc.numero?.toLowerCase().includes(termo);
    const cliMatch = orc.cliente?.nome?.toLowerCase().includes(termo);
    const srvMatch = orc.servico?.nome?.toLowerCase().includes(termo);
    const itensMatch = (orc.itens || []).some((i) => i.descricao?.toLowerCase().includes(termo));
    return Boolean(idMatch || numMatch || cliMatch || srvMatch || itensMatch);
  });

  return (
    <DashboardLayout activeMenu="Orçamentos">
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
          <div className="category-breadcrumb">PROPOSTAS & PRODUÇÃO</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <h1 className="page-main-title">Orçamentos</h1>
            <HelpTooltip
              titulo="Fluxo de Status dos Orçamentos"
              descricao="Cada orçamento avança pelas etapas comerciais e de produção seguindo a sequência oficial. Propostas Aprovadas, Em Produção e Finalizadas compõem o faturamento confirmado na Visão Geral."
              formula="Rascunho (Concluir) → Aguardando → Aprovado → Em Produção → Finalizado (ou Cancelado)"
              exemplo="Quando o cliente aprovar a proposta em 'Aguardando', altere para 'Aprovado' e depois para 'Em Produção'."
            />
          </div>
          <p className="page-main-subtitle">
            Consulte propostas, acompanhe o fluxo comercial/produção por status, finalize rascunhos e emita novos orçamentos.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-outline-figma"
            onClick={carregarOrcamentos}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            Atualizar
          </button>
          <button
            type="button"
            className="btn-outline-figma"
            onClick={() => navigate('/budgets/new?modo=completo')}
            style={{ borderColor: '#0284C7', color: '#0284C7' }}
          >
            <Layers size={15} />
            Proposta 4 Blocos
          </button>
          <button
            type="button"
            className="btn-dark"
            onClick={() => navigate('/budgets/new')}
          >
            + Novo Orçamento
          </button>
        </div>
      </div>

      {/* Barra de Busca e Filtros de Status Comerciais / Produção */}
      {!loading && orcamentos.length > 0 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            marginBottom: '1.25rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setFiltroStatus('TODOS')}
              className={filtroStatus === 'TODOS' ? 'btn-dark' : 'btn-outline-figma'}
              style={{ fontSize: '0.78rem', padding: '0.4rem 0.8rem' }}
            >
              Todos ({orcamentos.length})
            </button>
            {LISTA_STATUS_ORCAMENTO.map((st) => {
              const meta = STATUS_ORCAMENTO_META[st];
              const qtd = contarPorStatus(st);
              const ativo = filtroStatus === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFiltroStatus(st)}
                  className={ativo ? 'btn-dark' : 'btn-outline-figma'}
                  style={{
                    fontSize: '0.78rem',
                    padding: '0.4rem 0.78rem',
                    ...(ativo
                      ? {}
                      : {
                          borderColor: qtd > 0 ? meta.corBorda : '#E2E8F0',
                        }),
                  }}
                >
                  {meta.rotulo} ({qtd})
                </button>
              );
            })}
          </div>

          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={16} color="#94A3B8" style={{ position: 'absolute', left: '0.75rem' }} />
            <input
              type="text"
              placeholder="Buscar por #ID, nº, cliente ou item..."
              className="header-search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{
                paddingLeft: '2.25rem',
                width: '260px',
                backgroundColor: '#FFFFFF',
              }}
            />
          </div>
        </div>
      )}

      {sucesso && (
        <div
          style={{
            backgroundColor: '#dcfce7',
            color: '#15803d',
            padding: '0.85rem 1.15rem',
            borderRadius: '8px',
            marginBottom: '1.15rem',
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
            gap: '0.75rem',
            border: '1px solid #fca5a5',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={20} style={{ flexShrink: 0 }} />
            <span>{erro}</span>
          </div>
          <button
            type="button"
            onClick={() => setErro(null)}
            style={{
              background: 'none',
              border: 'none',
              color: '#b91c1c',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            <X size={18} />
          </button>
        </div>
      )}

      <div className="dashboard-card" style={{ padding: '0' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-light)' }}>
            <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 1rem auto' }} />
            <p>Carregando orçamentos...</p>
          </div>
        ) : orcamentos.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-light)' }}>
            <Calculator size={36} style={{ margin: '0 auto 1rem auto', opacity: 0.5 }} />
            <p style={{ fontWeight: 500, fontSize: '1.1rem', marginBottom: '0.5rem' }}>Nenhum orçamento cadastrado</p>
            <p style={{ fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              Realize cálculos dinâmicos de custos e emita propostas para os seus clientes.
            </p>
            <Button variant="primary" style={{ width: 'auto', margin: '0 auto' }} onClick={() => navigate('/budgets/new')}>
              + Criar Primeiro Orçamento
            </Button>
          </div>
        ) : orcamentosFiltrados.length === 0 ? (
          <div style={{ padding: '3rem 2rem', textAlign: 'center', color: 'var(--text-light)' }}>
            <Search size={32} style={{ margin: '0 auto 0.75rem auto', opacity: 0.4 }} />
            <p style={{ fontWeight: 600, color: '#0F172A', marginBottom: '0.35rem' }}>
              Nenhum orçamento corresponde aos filtros aplicados
            </p>
            <button
              type="button"
              onClick={() => {
                setBusca('');
                setFiltroStatus('TODOS');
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
                  <th># ID / Nº</th>
                  <th>Cliente</th>
                  <th>Serviço / Itens</th>
                  <th>Dimensões</th>
                  <th>Valor Total</th>
                  <th>Status Comercial / Produção</th>
                  <th>Data</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {orcamentosFiltrados.map((orc) => {
                  const statusAtual = resolverStatusOrcamento(orc);
                  const metaStatus = STATUS_ORCAMENTO_META[statusAtual];
                  const qtdItens = orc.itens?.length || 0;
                  const atualizandoLinha = atualizandoStatusId === orc.id;

                  return (
                    <tr key={orc.id}>
                      <td style={{ fontWeight: 600, color: 'var(--text-light)' }}>
                        <div>#{orc.id}</div>
                        {orc.numero && (
                          <div style={{ fontSize: '0.72rem', color: '#0284C7', fontWeight: 700 }}>
                            Nº {orc.numero}
                          </div>
                        )}
                      </td>
                      <td>
                        {orc.cliente ? (
                          <div>
                            <div style={{ fontWeight: 600 }}>{orc.cliente.nome}</div>
                            {orc.cliente.telefone && (
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>{orc.cliente.telefone}</div>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-light)', fontStyle: 'italic', fontSize: '0.85rem' }}>
                            Não informado
                          </span>
                        )}
                      </td>
                      <td>
                        {qtdItens > 1 ? (
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              <span style={{ fontWeight: 600 }}>{orc.itens![0].descricao}</span>
                              <span className="badge badge-cyan" style={{ fontSize: '0.68rem' }}>
                                {qtdItens} itens
                              </span>
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-light)' }}>
                              + {qtdItens - 1} {qtdItens - 1 === 1 ? 'outro item' : 'outros itens'}
                            </div>
                          </div>
                        ) : orc.servico ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <span>{orc.servico.nome}</span>
                            <span
                              className={`badge ${orc.servico.tipoCalculo === 'METRAGEM' ? 'badge-cyan' : 'badge-magenta'}`}
                              style={{ fontSize: '0.65rem' }}
                            >
                              {orc.servico.tipoCalculo === 'METRAGEM' ? 'm²' : 'comp'}
                            </span>
                          </div>
                        ) : qtdItens === 1 ? (
                          <span>{orc.itens![0].descricao}</span>
                        ) : (
                          <span style={{ color: 'var(--text-light)', fontStyle: 'italic' }}>Não definido</span>
                        )}
                      </td>
                      <td>
                        {orc.largura && orc.altura ? (
                          <span style={{ fontSize: '0.85rem' }}>
                            {orc.largura}m × {orc.altura}m{' '}
                            <small style={{ color: 'var(--text-light)' }}>
                              ({(orc.largura * orc.altura).toFixed(2)}m²)
                            </small>
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-light)', fontSize: '0.85rem' }}>—</span>
                        )}
                      </td>
                      <td>
                        {(orc.valorFinal ?? orc.custoTotal) != null ? (
                          <span style={{ fontWeight: 700, color: '#16a34a' }}>
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                              Number(orc.valorFinal ?? orc.custoTotal)
                            )}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-light)', fontSize: '0.85rem', fontStyle: 'italic' }}>
                            Pendente
                          </span>
                        )}
                      </td>
                      <td>
                        {(() => {
                          const destinos = TRANSICOES_STATUS_PERMITIDAS[statusAtual] || [];
                          if (destinos.length === 0) {
                            return (
                              <span
                                style={{
                                  display: 'inline-block',
                                  padding: '0.3rem 0.7rem',
                                  borderRadius: '999px',
                                  fontSize: '0.76rem',
                                  fontWeight: 700,
                                  backgroundColor: metaStatus.corFundo,
                                  color: metaStatus.corTexto,
                                  border: `1px solid ${metaStatus.corBorda}`,
                                }}
                                title={
                                  statusAtual === 'RASCUNHO'
                                    ? 'Clique em "Concluir" para finalizar este rascunho'
                                    : 'Status final'
                                }
                              >
                                {metaStatus.rotulo}
                              </span>
                            );
                          }
                          const opcoesPermitidas: StatusOrcamento[] = [statusAtual, ...destinos];
                          return (
                            <select
                              aria-label={`Alterar status do orçamento #${orc.id}`}
                              value={statusAtual}
                              disabled={atualizandoLinha}
                              onChange={(e) => handleAlterarStatus(orc, e.target.value as StatusOrcamento)}
                              style={{
                                padding: '0.3rem 0.6rem',
                                borderRadius: '999px',
                                fontSize: '0.76rem',
                                fontWeight: 700,
                                cursor: atualizandoLinha ? 'wait' : 'pointer',
                                backgroundColor: metaStatus.corFundo,
                                color: metaStatus.corTexto,
                                border: `1px solid ${metaStatus.corBorda}`,
                                outline: 'none',
                              }}
                            >
                              {opcoesPermitidas.map((st) => (
                                <option
                                  key={st}
                                  value={st}
                                  style={{ backgroundColor: '#FFFFFF', color: '#0F172A', fontWeight: 500 }}
                                >
                                  {STATUS_ORCAMENTO_META[st].rotulo}
                                </option>
                              ))}
                            </select>
                          );
                        })()}
                      </td>
                      <td style={{ fontSize: '0.85rem', color: 'var(--text-light)' }}>
                        {formatarData(orc.criadoEm)}
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.8rem' }}>
                          {statusAtual !== 'RASCUNHO' && (
                            <button
                              type="button"
                              onClick={() => setPdfOrcamentoId(orc.id)}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: '#E6007E',
                                fontSize: '0.85rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                              }}
                              title="Pré-visualizar e baixar orçamento em PDF (A4)"
                            >
                              <FileText size={14} />
                              PDF
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => navigate(`/budgets/new?id=${orc.id}`)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--dsilk-cyan)',
                              fontSize: '0.875rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              textDecoration: 'underline',
                            }}
                          >
                            {statusAtual === 'RASCUNHO' ? 'Concluir' : 'Visualizar'}
                          </button>
                          {(statusAtual === 'RASCUNHO' || statusAtual === 'CANCELADO') && (
                            <ConfirmDeleteAction
                              itemLabel={`orçamento #${orc.id}`}
                              loading={excluindoId === orc.id}
                              onConfirm={() => handleExcluirOrcamento(orc)}
                            />
                          )}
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

      <BudgetPdfPreviewModal
        aberto={pdfOrcamentoId !== null}
        orcamentoId={pdfOrcamentoId}
        onFechar={() => setPdfOrcamentoId(null)}
      />
    </DashboardLayout>
  );
};

export default BudgetsList;
