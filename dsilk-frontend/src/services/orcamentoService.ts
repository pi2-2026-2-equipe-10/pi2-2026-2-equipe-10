import api from './api';
import { Cliente } from './clienteService';
import { Servico } from './servicoService';

export type StatusOrcamento =
  | 'RASCUNHO'
  | 'AGUARDANDO'
  | 'APROVADO'
  | 'EM_PRODUCAO'
  | 'FINALIZADO'
  | 'CANCELADO';

export type TipoCustoInterno = 'MATERIAL' | 'PESSOAL' | 'EQUIPAMENTO' | 'DESPESA_FIXA';

export interface StatusOrcamentoMeta {
  valor: StatusOrcamento;
  rotulo: string;
  corFundo: string;
  corTexto: string;
  corBorda: string;
}

export const STATUS_ORCAMENTO_META: Record<StatusOrcamento, StatusOrcamentoMeta> = {
  RASCUNHO: {
    valor: 'RASCUNHO',
    rotulo: 'Rascunho',
    corFundo: '#F1F5F9',
    corTexto: '#475569',
    corBorda: '#CBD5E1',
  },
  AGUARDANDO: {
    valor: 'AGUARDANDO',
    rotulo: 'Aguardando',
    corFundo: '#FEF3C7',
    corTexto: '#B45309',
    corBorda: '#FCD34D',
  },
  APROVADO: {
    valor: 'APROVADO',
    rotulo: 'Aprovado',
    corFundo: '#E0F2FE',
    corTexto: '#0369A1',
    corBorda: '#7DD3FC',
  },
  EM_PRODUCAO: {
    valor: 'EM_PRODUCAO',
    rotulo: 'Em Produção',
    corFundo: '#EDE9FE',
    corTexto: '#6D28D9',
    corBorda: '#C4B5FD',
  },
  FINALIZADO: {
    valor: 'FINALIZADO',
    rotulo: 'Finalizado',
    corFundo: '#DCFCE7',
    corTexto: '#15803D',
    corBorda: '#86EFAC',
  },
  CANCELADO: {
    valor: 'CANCELADO',
    rotulo: 'Cancelado',
    corFundo: '#FEE2E2',
    corTexto: '#B91C1C',
    corBorda: '#FCA5A5',
  },
};

export const LISTA_STATUS_ORCAMENTO: StatusOrcamento[] = [
  'RASCUNHO',
  'AGUARDANDO',
  'APROVADO',
  'EM_PRODUCAO',
  'FINALIZADO',
  'CANCELADO',
];

export const TRANSICOES_STATUS_PERMITIDAS: Record<StatusOrcamento, StatusOrcamento[]> = {
  RASCUNHO: [],
  AGUARDANDO: ['APROVADO', 'CANCELADO'],
  APROVADO: ['EM_PRODUCAO', 'CANCELADO'],
  EM_PRODUCAO: ['FINALIZADO', 'CANCELADO'],
  FINALIZADO: [],
  CANCELADO: [],
};

export function statusPermiteEdicao(status: StatusOrcamento): boolean {
  return status === 'RASCUNHO';
}

export function resolverStatusOrcamento(orc: Pick<Orcamento, 'status' | 'rascunho'>): StatusOrcamento {
  const bruto = (orc.status || '').toUpperCase().trim();
  if (bruto in STATUS_ORCAMENTO_META) {
    return bruto as StatusOrcamento;
  }
  return orc.rascunho ? 'RASCUNHO' : 'AGUARDANDO';
}

export interface ItemOrcamento {
  id?: number;
  servicoId?: number | null;
  codigo?: string;
  descricao: string;
  largura?: number | null;
  altura?: number | null;
  quantidade: number;
  valorUnitario: number;
  valorTotal: number;
  origemPlanilha4Blocos?: boolean;
}

export interface CustoInternoOrcamento {
  id?: number;
  tipo: TipoCustoInterno;
  referenciaId?: number | null;
  descricao: string;
  quantidadeHoras: number;
  valorUnitario: number;
  valorTotal: number;
}

export interface Orcamento {
  id: number;
  numero?: string | null;
  status?: StatusOrcamento | string | null;
  clienteId?: number | null;
  servicoId?: number | null;
  largura?: number | null;
  altura?: number | null;
  custoTotal?: number | null;
  valorFinal?: number | null;
  rascunho: boolean;
  criadoEm: string;
  validadeAte?: string | null;
  condicaoPagamento?: string | null;
  prazoEntrega?: string | null;
  observacoes?: string | null;
  custoMateriais?: number | null;
  custoPessoal?: number | null;
  custoEquipamentosFixas?: number | null;
  margemBase?: number | null;
  desconto?: number | null;
  itens?: ItemOrcamento[];
  custosInternos?: CustoInternoOrcamento[];
  cliente?: Cliente | null;
  servico?: Servico | null;
}

export interface CustoBlocoPayload {
  referenciaId?: number | null;
  descricao: string;
  horas?: number;
  valorHora?: number;
  quantidadeHoras: number;
  valorUnitario: number;
}

export interface CalcularOrcamentoPayload {
  servicoId?: number | null;
  largura?: number | null;
  altura?: number | null;
  itens?: Array<{
    servicoId: number;
    codigo?: string;
    descricao?: string;
    largura?: number | null;
    altura?: number | null;
    quantidade?: number;
  }>;
  materiais?: CustoBlocoPayload[];
  pessoal?: CustoBlocoPayload[];
  equipamentos?: CustoBlocoPayload[];
  despesasFixas?: CustoBlocoPayload[];
  margemBase?: number;
  desconto?: number;
}

export interface CalcularOrcamentoResponse {
  custo: number;
  totalMaterial?: number;
  totalPessoal?: number;
  totalEquipamentosFixas?: number;
  margemLiquida?: number;
  valorFinal?: number;
}

export interface CriarOrcamentoPayload {
  rascunho?: boolean;
  status?: StatusOrcamento;
  numero?: string | null;
  clienteId?: number | null;
  servicoId?: number | null;
  largura?: number | null;
  altura?: number | null;
  validadeAte?: string | null;
  condicaoPagamento?: string | null;
  prazoEntrega?: string | null;
  observacoes?: string | null;
  custoMateriais?: number | null;
  custoPessoal?: number | null;
  custoEquipamentosFixas?: number | null;
  margemBase?: number | null;
  desconto?: number | null;
  custoTotal?: number | null;
  itens?: ItemOrcamento[];
  materiais?: CustoBlocoPayload[];
  pessoal?: CustoBlocoPayload[];
  equipamentos?: CustoBlocoPayload[];
  despesasFixas?: CustoBlocoPayload[];
  custosInternos?: CustoInternoOrcamento[];
}

export interface EmpresaProposta {
  nome?: string | null;
  cnpj?: string | null;
  telefone?: string | null;
  email?: string | null;
  endereco?: string | null;
  responsavel?: string | null;
  dadosBancarios?: string | null;
}

export interface PropostaCliente {
  id: number;
  empresa?: EmpresaProposta | null;
  numero?: string | null;
  status?: StatusOrcamento | string | null;
  criadoEm: string;
  emissao?: string | null;
  validadeAte?: string | null;
  condicaoPagamento?: string | null;
  prazoEntrega?: string | null;
  observacoes?: string | null;
  custoTotal: number;
  total?: number | null;
  cliente?: Cliente | null;
  servico?: Servico | string | null;
  largura?: number | null;
  altura?: number | null;
  itens: ItemOrcamento[];
}

export interface Resumo4Blocos {
  totalMaterial: number;
  totalPessoal: number;
  totalEquipamentos: number;
  totalDespesasFixas: number;
  totalEquipamentosFixas: number;
  custoDiretoTotal: number;
  margemBase: number;
  desconto: number;
  margemLiquida: number;
  valorFinal: number;
}

export function arredondarCentavos(valor: number): number {
  return Math.round((Number(valor) || 0) * 100) / 100;
}

/**
 * Fórmula oficial das planilhas da Dsilk (4 blocos):
 * valorFinal = totalMaterial + totalPessoal + totalEquipamentosFixas + (margemBase - desconto)
 */
export function calcular4BlocosLocal(params: {
  materiais: Array<{ quantidadeHoras: number; valorUnitario: number }>;
  pessoal: Array<{ quantidadeHoras: number; valorUnitario: number }>;
  equipamentos: Array<{ quantidadeHoras: number; valorUnitario: number }>;
  despesasFixas: Array<{ quantidadeHoras: number; valorUnitario: number }>;
  margemBase: number;
  desconto: number;
}): Resumo4Blocos {
  const somar = (lista: Array<{ quantidadeHoras: number; valorUnitario: number }>) =>
    arredondarCentavos(
      lista.reduce(
        (acc, item) => acc + arredondarCentavos((item.quantidadeHoras || 0) * (item.valorUnitario || 0)),
        0
      )
    );

  const totalMaterial = somar(params.materiais);
  const totalPessoal = somar(params.pessoal);
  const totalEquipamentos = somar(params.equipamentos);
  const totalDespesasFixas = somar(params.despesasFixas);
  const totalEquipamentosFixas = arredondarCentavos(totalEquipamentos + totalDespesasFixas);
  const custoDiretoTotal = arredondarCentavos(totalMaterial + totalPessoal + totalEquipamentosFixas);
  const margemBase = arredondarCentavos(params.margemBase);
  const desconto = arredondarCentavos(params.desconto);
  const margemLiquida = arredondarCentavos(margemBase - desconto);
  const valorFinal = arredondarCentavos(Math.max(0, custoDiretoTotal + margemLiquida));

  return {
    totalMaterial,
    totalPessoal,
    totalEquipamentos,
    totalDespesasFixas,
    totalEquipamentosFixas,
    custoDiretoTotal,
    margemBase,
    desconto,
    margemLiquida,
    valorFinal,
  };
}

export const orcamentoService = {
  /**
   * Calcula o custo dinâmico de um serviço (modo simples ou 4 blocos — RF006/RF007/Issue #99)
   */
  async calcular(payload: CalcularOrcamentoPayload): Promise<CalcularOrcamentoResponse> {
    const response = await api.post<CalcularOrcamentoResponse>('/orcamentos/calcular', payload);
    return response.data;
  },

  /**
   * Consulta a lista de orçamentos (RF009)
   */
  async listar(): Promise<Orcamento[]> {
    const response = await api.get<Orcamento[]>('/orcamentos');
    return response.data;
  },

  /**
   * Consulta um orçamento específico por ID (RF009)
   */
  async buscarPorId(id: number | string): Promise<Orcamento> {
    const response = await api.get<Orcamento>(`/orcamentos/${id}`);
    return response.data;
  },

  /**
   * Registra um novo orçamento ou salva como rascunho (RF008)
   */
  async criar(payload: CriarOrcamentoPayload): Promise<Orcamento> {
    const response = await api.post<Orcamento>('/orcamentos', payload);
    return response.data;
  },

  /**
   * Edita ou finaliza um orçamento existente (RF009)
   */
  async atualizar(id: number | string, payload: CriarOrcamentoPayload): Promise<Orcamento> {
    const response = await api.put<Orcamento>(`/orcamentos/${id}`, payload);
    return response.data;
  },

  /**
   * Atualiza o status comercial / produção do orçamento (Issue #99 / #100)
   */
  async atualizarStatus(id: number | string, status: StatusOrcamento): Promise<Orcamento> {
    const response = await api.patch<Orcamento>(`/orcamentos/${id}/status`, { status });
    return response.data;
  },

  /**
   * Exclui um orçamento em rascunho ou cancelado (RF009)
   */
  async excluir(id: number | string): Promise<void> {
    await api.delete(`/orcamentos/${id}`);
  },

  /**
   * Obtém a visão comercial segura (sem custos internos, salários ou margem) para PDF A4.
   * Suporta o contrato de Backend 2 (emissao/total/empresa) e faz fallback para GET /orcamentos/:id.
   */
  async obterPropostaCliente(id: number | string): Promise<PropostaCliente> {
    try {
      const response = await api.get<Partial<PropostaCliente>>(`/orcamentos/${id}/proposta-cliente`);
      const data = response.data;
      const totalNormalizado = Number(data.total ?? data.custoTotal ?? 0);
      let itensNormalizados = data.itens || [];

      if (itensNormalizados.length === 0) {
        const orc = await this.buscarPorId(id).catch(() => null);
        itensNormalizados = [
          {
            codigo: orc?.servico ? `S${String(orc.servico.id).padStart(2, '0')}` : '01',
            descricao: orc?.servico?.nome || 'Serviço gráfico personalizado',
            largura: orc?.largura ?? null,
            altura: orc?.altura ?? null,
            quantidade: 1,
            valorUnitario: totalNormalizado,
            valorTotal: totalNormalizado,
          },
        ];
      }

      return {
        id: Number(data.id ?? id),
        empresa: data.empresa ?? null,
        numero: data.numero ?? null,
        status: data.status ?? null,
        criadoEm: data.emissao || data.criadoEm || '',
        emissao: data.emissao ?? null,
        validadeAte: data.validadeAte ?? null,
        condicaoPagamento: data.condicaoPagamento ?? 'Adiantamento de 50% / Saldo na entrega',
        prazoEntrega: data.prazoEntrega ?? 'A combinar conforme produção',
        observacoes: data.observacoes ?? null,
        custoTotal: totalNormalizado,
        total: totalNormalizado,
        cliente: data.cliente
          ? ({ ...data.cliente, id: data.cliente.id ?? 0 } as Cliente)
          : null,
        servico: data.servico ?? null,
        largura: data.largura ?? null,
        altura: data.altura ?? null,
        itens: itensNormalizados,
      };
    } catch (err) {
      // Nunca engolir erro 409 (ex: rascunho sem proposta) nem 401/403/404 de negócio
      const statusHttp = (err as { response?: { status?: number } })?.response?.status;
      if (statusHttp === 409 || statusHttp === 401 || statusHttp === 403) {
        throw err;
      }

      const orc = await this.buscarPorId(id);
      const valorComercial = Number(orc.valorFinal ?? orc.custoTotal ?? 0);
      const itensNorm: ItemOrcamento[] =
        orc.itens && orc.itens.length > 0
          ? orc.itens
          : [
              {
                codigo: orc.servico ? `S${String(orc.servico.id).padStart(2, '0')}` : '01',
                descricao: orc.servico?.nome || 'Serviço gráfico personalizado',
                largura: orc.largura ?? null,
                altura: orc.altura ?? null,
                quantidade: 1,
                valorUnitario: valorComercial,
                valorTotal: valorComercial,
              },
            ];

      return {
        id: orc.id,
        numero: orc.numero ?? null,
        status: resolverStatusOrcamento(orc),
        criadoEm: orc.criadoEm,
        validadeAte: orc.validadeAte ?? null,
        condicaoPagamento: orc.condicaoPagamento ?? 'Adiantamento de 50% / Saldo na entrega',
        prazoEntrega: orc.prazoEntrega ?? 'A combinar conforme produção',
        observacoes: orc.observacoes ?? null,
        custoTotal: valorComercial,
        total: valorComercial,
        cliente: orc.cliente ?? null,
        servico: orc.servico ?? null,
        largura: orc.largura ?? null,
        altura: orc.altura ?? null,
        itens: itensNorm,
      };
    }
  },
};

export default orcamentoService;
