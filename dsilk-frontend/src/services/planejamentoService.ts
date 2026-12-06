import api from './api';

export type StatusAtividade = 'PENDENTE' | 'EM_ANDAMENTO' | 'CONCLUIDA';
export type CorAtividade = 'AZUL' | 'ROXO' | 'LARANJA' | 'VERMELHO' | 'VERDE' | 'ROSA';

export interface StatusAtividadeMeta {
  valor: StatusAtividade;
  rotulo: string;
  corFundo: string;
  corTexto: string;
  corBorda: string;
}

export interface CorAtividadeMeta {
  valor: CorAtividade;
  rotulo: string;
  hex: string;
  fundoSuave: string;
  bordaSuave: string;
}

export const STATUS_ATIVIDADE_META: Record<StatusAtividade, StatusAtividadeMeta> = {
  PENDENTE: {
    valor: 'PENDENTE',
    rotulo: 'Pendente',
    corFundo: '#FEF3C7',
    corTexto: '#B45309',
    corBorda: '#FCD34D',
  },
  EM_ANDAMENTO: {
    valor: 'EM_ANDAMENTO',
    rotulo: 'Em andamento',
    corFundo: '#E0F2FE',
    corTexto: '#0369A1',
    corBorda: '#7DD3FC',
  },
  CONCLUIDA: {
    valor: 'CONCLUIDA',
    rotulo: 'Concluída',
    corFundo: '#DCFCE7',
    corTexto: '#15803D',
    corBorda: '#86EFAC',
  },
};

export const CORES_ATIVIDADE_META: Record<CorAtividade, CorAtividadeMeta> = {
  AZUL: {
    valor: 'AZUL',
    rotulo: 'Produção',
    hex: '#0284C7',
    fundoSuave: '#F0F9FF',
    bordaSuave: '#BAE6FD',
  },
  ROXO: {
    valor: 'ROXO',
    rotulo: 'Arte / Layout',
    hex: '#7C3AED',
    fundoSuave: '#F5F3FF',
    bordaSuave: '#DDD6FE',
  },
  LARANJA: {
    valor: 'LARANJA',
    rotulo: 'Prazo / Atenção',
    hex: '#D97706',
    fundoSuave: '#FFFBEB',
    bordaSuave: '#FDE68A',
  },
  VERMELHO: {
    valor: 'VERMELHO',
    rotulo: 'Urgente',
    hex: '#DC2626',
    fundoSuave: '#FEF2F2',
    bordaSuave: '#FECACA',
  },
  VERDE: {
    valor: 'VERDE',
    rotulo: 'Entrega',
    hex: '#16A34A',
    fundoSuave: '#F0FDF4',
    bordaSuave: '#BBF7D0',
  },
  ROSA: {
    valor: 'ROSA',
    rotulo: 'Compras / Manut.',
    hex: '#DB2777',
    fundoSuave: '#FDF2F8',
    bordaSuave: '#FBCFE8',
  },
};

export const LISTA_STATUS_ATIVIDADE: StatusAtividade[] = ['PENDENTE', 'EM_ANDAMENTO', 'CONCLUIDA'];
export const LISTA_CORES_ATIVIDADE: CorAtividade[] = ['AZUL', 'ROXO', 'LARANJA', 'VERMELHO', 'VERDE', 'ROSA'];

export function resolverStatusAtividade(status?: string | null): StatusAtividade {
  const s = (status || '').toUpperCase().trim();
  if (s in STATUS_ATIVIDADE_META) return s as StatusAtividade;
  return 'PENDENTE';
}

export function resolverCorAtividade(cor?: string | null): CorAtividade {
  const c = (cor || '').toUpperCase().trim();
  if (c in CORES_ATIVIDADE_META) return c as CorAtividade;
  return 'AZUL';
}

export interface Atividade {
  id: number;
  titulo: string;
  descricao?: string | null;
  data: string;
  status?: StatusAtividade | string;
  cor?: CorAtividade | string;
}

export interface DiaPlanejamento {
  dia: string; // formato AAAA-MM-DD
  atividades: Atividade[];
}

export interface AtividadePayload {
  titulo: string;
  descricao?: string | null;
  data: string; // formato AAAA-MM-DD
  status?: StatusAtividade;
  cor?: CorAtividade;
}

export const planejamentoService = {
  /**
   * Consulta a agenda semanal agrupada por dia (RF010)
   */
  async obterSemana(inicio?: string): Promise<DiaPlanejamento[]> {
    const params = inicio ? { inicio } : {};
    const response = await api.get<DiaPlanejamento[]>('/planejamento', { params });
    return response.data;
  },

  /**
   * Registra uma nova atividade na agenda semanal (RF011)
   */
  async criarAtividade(payload: AtividadePayload): Promise<Atividade> {
    const response = await api.post<Atividade>('/atividades', payload);
    return response.data;
  },

  /**
   * Edita uma atividade agendada existente (RF011)
   */
  async atualizarAtividade(id: number | string, payload: AtividadePayload): Promise<Atividade> {
    const response = await api.put<Atividade>(`/atividades/${id}`, payload);
    return response.data;
  },

  /**
   * Atualiza rapidamente o status de conclusão/andamento de uma atividade (RF011)
   */
  async atualizarStatus(id: number | string, status: StatusAtividade): Promise<Atividade> {
    const response = await api.patch<Atividade>(`/atividades/${id}/status`, { status });
    return response.data;
  },

  /**
   * Exclui uma atividade agendada (RF011)
   */
  async excluirAtividade(id: number | string): Promise<void> {
    await api.delete(`/atividades/${id}`);
  },
};

export default planejamentoService;
