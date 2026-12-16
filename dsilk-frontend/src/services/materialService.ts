import api from './api';

export type TipoMovimentacaoEstoque = 'ENTRADA' | 'SAIDA' | 'AJUSTE';

export interface Material {
  id: number;
  nome: string;
  unidadeMedida: string;
  custo: number;
  quantidadeEstoque?: number;
  estoqueMinimo?: number;
}

export interface MaterialPayload {
  nome: string;
  unidadeMedida: string;
  custo: number;
  quantidadeEstoque?: number;
  estoqueMinimo?: number;
}

export interface MovimentacaoEstoque {
  id: number;
  materialId: number;
  tipo: TipoMovimentacaoEstoque;
  quantidade: number;
  saldoAnterior: number;
  saldoAtual: number;
  motivo?: string | null;
  funcionarioId?: number | null;
  funcionarioNome?: string | null;
  criadoEm: string;
}

export interface MovimentacaoPayload {
  tipo: TipoMovimentacaoEstoque;
  quantidade: number;
  motivo?: string;
}

export interface RespostaMovimentacao {
  material: Material;
  movimentacao: MovimentacaoEstoque;
}

export type StatusEstoque = 'OK' | 'BAIXO' | 'ZERADO';

export function resolverStatusEstoque(mat: Pick<Material, 'quantidadeEstoque' | 'estoqueMinimo'>): StatusEstoque {
  const saldo = Number(mat.quantidadeEstoque ?? 0);
  const minimo = Number(mat.estoqueMinimo ?? 0);
  if (saldo <= 0) return 'ZERADO';
  if (minimo > 0 && saldo <= minimo) return 'BAIXO';
  return 'OK';
}

export const materialService = {
  /**
   * Consulta a lista de materiais cadastrados (RF002)
   */
  async listar(): Promise<Material[]> {
    const response = await api.get<Material[]>('/materiais');
    return response.data;
  },

  /**
   * Consulta os dados de um material específico (RF002)
   */
  async buscarPorId(id: number | string): Promise<Material> {
    const response = await api.get<Material>(`/materiais/${id}`);
    return response.data;
  },

  /**
   * Cadastra um novo material (RF001)
   */
  async cadastrar(payload: MaterialPayload): Promise<Material> {
    const response = await api.post<Material>('/materiais', payload);
    return response.data;
  },

  /**
   * Edita os dados de um material existente (RF002)
   */
  async editar(id: number | string, payload: MaterialPayload): Promise<Material> {
    const response = await api.put<Material>(`/materiais/${id}`, payload);
    return response.data;
  },

  /**
   * Registra entrada, saída/baixa ou ajuste de estoque de um material (Issue #125)
   */
  async registrarMovimentacao(
    id: number | string,
    payload: MovimentacaoPayload
  ): Promise<RespostaMovimentacao> {
    const response = await api.post<RespostaMovimentacao>(`/materiais/${id}/movimentacoes`, payload);
    return response.data;
  },

  /**
   * Lista o histórico de movimentações de estoque de um material (Issue #125)
   */
  async listarMovimentacoes(id: number | string): Promise<MovimentacaoEstoque[]> {
    const response = await api.get<MovimentacaoEstoque[]>(`/materiais/${id}/movimentacoes`);
    return response.data;
  },

  /**
   * Exclui um material pelo ID (quando não está vinculado a serviços/composições)
   */
  async excluir(id: number | string): Promise<void> {
    await api.delete(`/materiais/${id}`);
  },
};

export default materialService;
