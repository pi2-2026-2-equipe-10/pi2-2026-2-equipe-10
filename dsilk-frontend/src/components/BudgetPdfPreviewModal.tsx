import React, { useEffect, useState } from 'react';
import {
  X,
  Printer,
  Download,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { Logo } from './Logo';
import { orcamentoService, PropostaCliente } from '../services/orcamentoService';
import { getApiErrorMessage } from '../types/api';

interface BudgetPdfPreviewModalProps {
  aberto: boolean;
  orcamentoId: number | string | null;
  propostaFallback?: PropostaCliente | null;
  onFechar: () => void;
}

const formatarMoeda = (valor: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(valor) || 0);

const formatarData = (dataStr?: string | null) => {
  if (!dataStr) return '—';
  try {
    const limpa = dataStr.includes('T') ? dataStr : `${dataStr}T00:00:00`;
    return new Date(limpa).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return dataStr;
  }
};

const formatarMedidas = (largura?: number | null, altura?: number | null) => {
  if (!largura || !altura) return '—';
  const lCm = Math.round(Number(largura) * 100);
  const aCm = Math.round(Number(altura) * 100);
  return `${lCm} × ${aCm} cm (${Number(largura).toFixed(2)}m × ${Number(altura).toFixed(2)}m)`;
};

/**
 * Modal de Pré-visualização Comercial A4 e Exportação em PDF (Issues #96 e #101).
 * Segue o padrão oficial da Dsilk (Orçamento BOB'S Crateús) com sigilo absoluto de custos internos.
 */
export const BudgetPdfPreviewModal: React.FC<BudgetPdfPreviewModalProps> = ({
  aberto,
  orcamentoId,
  propostaFallback = null,
  onFechar,
}) => {
  const [proposta, setProposta] = useState<PropostaCliente | null>(null);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [baixadoComSucesso, setBaixadoComSucesso] = useState(false);

  useEffect(() => {
    if (!aberto) {
      setBaixadoComSucesso(false);
      setErro(null);
      return;
    }

    if (propostaFallback && !orcamentoId) {
      setProposta(propostaFallback);
      setLoading(false);
      return;
    }

    if (!orcamentoId) return;

    let ativo = true;
    const carregarProposta = async () => {
      try {
        setLoading(true);
        setErro(null);
        const dados = await orcamentoService.obterPropostaCliente(orcamentoId);
        if (ativo) setProposta(dados);
      } catch (err) {
        if (ativo) {
          if (propostaFallback) {
            setProposta(propostaFallback);
          } else {
            setErro(getApiErrorMessage(err, 'Não foi possível carregar os dados da proposta para PDF.'));
          }
        }
      } finally {
        if (ativo) setLoading(false);
      }
    };

    carregarProposta();
    return () => {
      ativo = false;
    };
  }, [aberto, orcamentoId, propostaFallback]);

  useEffect(() => {
    if (!aberto) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onFechar();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [aberto, onFechar]);

  if (!aberto) return null;

  const handleBaixarPdf = () => {
    if (!proposta) return;
    const tituloOriginal = document.title;
    const codigoDoc = (proposta.numero || `orcamento-${proposta.id}`).replace(/[^\w-]+/g, '-');
    document.title = `Orcamento-Dsilk-${codigoDoc}`;

    window.print();
    document.title = tituloOriginal;

    setBaixadoComSucesso(true);
  };

  const totalCalculado = proposta
    ? proposta.custoTotal ||
      proposta.itens.reduce((acc, item) => acc + (Number(item.valorTotal) || 0), 0)
    : 0;

  return (
    <div
      className="pdf-preview-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-preview-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onFechar();
      }}
    >
      <div className="pdf-preview-container">
        {/* Barra superior de ações (oculta na impressão A4) */}
        <div className="pdf-modal-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <h2
              id="pdf-preview-modal-title"
              style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0F172A' }}
            >
              Pré-visualização do Orçamento (Folha A4)
            </h2>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.74rem',
                fontWeight: 700,
                color: '#0369A1',
                backgroundColor: '#E0F2FE',
                border: '1px solid #BAE6FD',
                borderRadius: '999px',
                padding: '0.2rem 0.6rem',
              }}
            >
              <ShieldCheck size={13} />
              Sigilo comercial: custos internos ocultos
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-cyan"
              onClick={handleBaixarPdf}
              disabled={loading || !proposta}
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
            >
              <Download size={15} />
              Baixar PDF
            </button>
            <button
              type="button"
              className="btn-outline-figma"
              onClick={handleBaixarPdf}
              disabled={loading || !proposta}
              style={{ padding: '0.5rem 0.85rem', fontSize: '0.85rem' }}
              title="Imprimir folha A4"
            >
              <Printer size={15} />
              Imprimir
            </button>
            <button
              type="button"
              aria-label="Fechar pré-visualização do PDF"
              onClick={onFechar}
              style={{
                background: '#F1F5F9',
                border: '1px solid #CBD5E1',
                borderRadius: '8px',
                padding: '0.42rem',
                cursor: 'pointer',
                color: '#334155',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Banner de confirmação exigido pela Issue #96 */}
        {baixadoComSucesso && (
          <div className="pdf-modal-feedback pdf-feedback-success" role="status">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <CheckCircle size={18} />
              <span>Orçamento baixado com sucesso! Utilize "Salvar como PDF" na janela de impressão caso ainda não tenha salvo o arquivo.</span>
            </div>
            <button
              type="button"
              aria-label="Fechar mensagem de confirmação"
              onClick={() => setBaixadoComSucesso(false)}
              style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}
            >
              <X size={15} />
            </button>
          </div>
        )}

        {erro && (
          <div className="pdf-modal-feedback pdf-feedback-error" role="alert">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <AlertCircle size={18} />
              <span>{erro}</span>
            </div>
          </div>
        )}

        {/* Área da Folha A4 */}
        <div className="pdf-sheet-scroll-area">
          {loading ? (
            <div style={{ padding: '4rem 2rem', textAlign: 'center', color: '#64748B' }}>
              <RefreshCw size={26} className="animate-spin" style={{ margin: '0 auto 0.85rem auto' }} />
              <p style={{ margin: 0, fontWeight: 500 }}>Gerando pré-visualização comercial A4...</p>
            </div>
          ) : proposta ? (
            <article className="pdf-print-sheet" id="dsilk-a4-sheet">
              {/* Cabeçalho Oficial Dsilk */}
              <header className="a4-header">
                <div className="a4-company-block">
                  <Logo size={42} />
                  <div className="a4-company-info">
                    <strong>{proposta.empresa?.nome || 'Deusimar Ferreira de Carvalho Ltda. (Dsilk)'}</strong>
                    <span>
                      CNPJ: {proposta.empresa?.cnpj || '04.644.984/0001-02'} •{' '}
                      {proposta.empresa?.telefone || '(88) 9.9956-2910'}
                    </span>
                    <span>
                      {proposta.empresa?.email || 'deusimardsilk@gmail.com'} •{' '}
                      {proposta.empresa?.endereco || 'Avn. Dr. Edilberto Frota, nº. 1731 - Fátima II - Crateús/CE'}
                    </span>
                  </div>
                </div>

                <div className="a4-number-block">
                  <div className="a4-doc-label">ORÇAMENTO</div>
                  <div className="a4-doc-number">
                    {proposta.numero ? proposta.numero : `#${proposta.id}`}
                  </div>
                  <div className="a4-doc-dates">
                    <span>Emissão: {formatarData(proposta.criadoEm)}</span>
                    <span>
                      Válido até: {proposta.validadeAte ? formatarData(proposta.validadeAte) : '30 dias'}
                    </span>
                  </div>
                </div>
              </header>

              {/* Quadro Cliente & Serviço */}
              <section className="a4-client-box">
                <div className="a4-client-grid">
                  <div>
                    <div className="a4-label">CLIENTE</div>
                    <div className="a4-client-name">{proposta.cliente?.nome || 'Consumidor Final'}</div>
                    <div className="a4-muted">
                      {[proposta.cliente?.telefone, proposta.cliente?.email].filter(Boolean).join(' • ') ||
                        'Contato não informado'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="a4-label">REFERÊNCIA DO SERVIÇO</div>
                    <div className="a4-service-title">
                      {proposta.servico?.nome || 'Serviços de Comunicação Visual'}
                    </div>
                  </div>
                </div>
                {proposta.cliente?.observacoes && (
                  <div className="a4-client-obs">
                    <strong>Dados / Observações do cliente:</strong> {proposta.cliente.observacoes}
                  </div>
                )}
              </section>

              {/* Tabela de Produtos e Serviços */}
              <section className="a4-items-section">
                <div className="a4-section-banner">PRODUTOS E SERVIÇOS DA PROPOSTA</div>
                <table className="a4-items-table">
                  <thead>
                    <tr>
                      <th>PRODUTOS E SERVIÇOS</th>
                      <th style={{ textAlign: 'center', width: '72px' }}>CÓD.</th>
                      <th style={{ textAlign: 'center', width: '145px' }}>MEDIDAS</th>
                      <th style={{ textAlign: 'center', width: '64px' }}>QUANT.</th>
                      <th style={{ textAlign: 'right', width: '105px' }}>VALOR UNI.</th>
                      <th style={{ textAlign: 'right', width: '110px' }}>VALOR TOTAL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {proposta.itens.map((item, idx) => (
                      <tr key={item.id ?? idx}>
                        <td style={{ fontWeight: 600 }}>{item.descricao}</td>
                        <td style={{ textAlign: 'center', color: '#475569' }}>
                          {item.codigo || String(idx + 1).padStart(2, '0')}
                        </td>
                        <td style={{ textAlign: 'center', fontSize: '0.78rem', color: '#475569' }}>
                          {formatarMedidas(item.largura, item.altura)}
                        </td>
                        <td style={{ textAlign: 'center' }}>{item.quantidade || 1}</td>
                        <td style={{ textAlign: 'right' }}>{formatarMoeda(item.valorUnitario)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700 }}>
                          {formatarMoeda(item.valorTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'right', fontWeight: 800 }}>
                        TOTAL
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 800, fontSize: '1rem', color: '#0F172A' }}>
                        {formatarMoeda(totalCalculado)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </section>

              {/* Condições Comerciais */}
              <section className="a4-terms-box">
                <div className="a4-terms-grid">
                  <div>
                    <div className="a4-label">CONDIÇÃO DE PAGAMENTO</div>
                    <p className="a4-term-text">
                      {proposta.condicaoPagamento || 'Adiantamento de 50% / Saldo devedor no ato da entrega'}
                    </p>
                  </div>
                  <div>
                    <div className="a4-label">PRAZO ESTIMADO PARA ENTREGA</div>
                    <p className="a4-term-text">
                      {proposta.prazoEntrega || '5 dias úteis após aprovação da arte'}
                    </p>
                  </div>
                </div>
                <div style={{ marginTop: '0.75rem' }}>
                  <div className="a4-label">OBSERVAÇÕES</div>
                  <p className="a4-term-text" style={{ marginBottom: 0 }}>
                    {proposta.observacoes ||
                      'Valores sujeitos à confirmação após aprovação final das medidas e condições de negociação e contratação.'}
                  </p>
                </div>
              </section>

              {/* Assinaturas e Rodapé Bancário */}
              <footer className="a4-footer">
                <div className="a4-signatures">
                  <div className="a4-sig-line">
                    <div className="a4-sig-name">Deusimar Ferreira de Carvalho</div>
                    <span>Responsável / Empresa — CNPJ 04.644.984/0001-02</span>
                  </div>
                  <div className="a4-sig-line">
                    <div className="a4-sig-name">{proposta.cliente?.nome || ' '}</div>
                    <span>Cliente / Aceite</span>
                  </div>
                </div>

                <div className="a4-bank-details">
                  Dados bancários: Banco Bradesco; Ag. 997; C/C: 14251-4; PIX: CNPJ 04.644.984/0001-02 — Deusimar
                  Ferreira de Carvalho Ltda.
                </div>
              </footer>
            </article>
          ) : null}
        </div>
      </div>
    </div>
  );
};
