import api from './api';
import { getUser } from './storage';

export interface Equipamento {
  id: number;
  nome: string;
  custoHora: number;
  ativo: boolean;
}

export interface DespesaFixa {
  id: number;
  nome: string;
  custoHora: number;
  ativo: boolean;
}

export interface FuncionarioRecurso {
  id: number;
  nome: string;
  perfil?: string;
  ativo?: boolean;
  custoHora?: number | null;
}

export interface EquipamentoPayload {
  nome: string;
  custoHora: number;
  ativo: boolean;
}

export interface DespesaFixaPayload {
  nome: string;
  custoHora: number;
  ativo: boolean;
}

export interface FuncionarioAdminPayload {
  nome: string;
  perfil: 'ADMINISTRADOR' | 'FUNCIONARIO';
  ativo: boolean;
  custoHora: number;
  senha?: string;
}

export const recursosService = {
  /**
   * Lista equipamentos cadastrados com custo/hora (Backend 1 — Bloco 3 Dsilk)
   */
  async listarEquipamentos(apenasAtivos = true): Promise<Equipamento[]> {
    const response = await api.get<Equipamento[]>('/equipamentos', {
      params: { apenasAtivos },
    });
    return response.data;
  },

  async cadastrarEquipamento(payload: EquipamentoPayload): Promise<Equipamento> {
    const response = await api.post<Equipamento>('/equipamentos', payload);
    return response.data;
  },

  async atualizarEquipamento(id: number, payload: EquipamentoPayload): Promise<Equipamento> {
    const response = await api.put<Equipamento>(`/equipamentos/${id}`, payload);
    return response.data;
  },

  async excluirEquipamento(id: number): Promise<void> {
    await api.delete(`/equipamentos/${id}`);
  },

  /**
   * Lista despesas fixas rateadas por hora (Backend 1 — Bloco 3 Dsilk)
   */
  async listarDespesasFixas(apenasAtivos = true): Promise<DespesaFixa[]> {
    const response = await api.get<DespesaFixa[]>('/despesas-fixas', {
      params: { apenasAtivos },
    });
    return response.data;
  },

  async cadastrarDespesaFixa(payload: DespesaFixaPayload): Promise<DespesaFixa> {
    const response = await api.post<DespesaFixa>('/despesas-fixas', payload);
    return response.data;
  },

  async atualizarDespesaFixa(id: number, payload: DespesaFixaPayload): Promise<DespesaFixa> {
    const response = await api.put<DespesaFixa>(`/despesas-fixas/${id}`, payload);
    return response.data;
  },

  async excluirDespesaFixa(id: number): Promise<void> {
    await api.delete(`/despesas-fixas/${id}`);
  },

  /**
   * Gestão completa de colaboradores (exclusivo Administrador)
   */
  async listarTodosFuncionarios(): Promise<FuncionarioRecurso[]> {
    const response = await api.get<FuncionarioRecurso[]>('/funcionarios/todos');
    return response.data;
  },

  async cadastrarFuncionarioAdmin(payload: FuncionarioAdminPayload & { senha: string }): Promise<FuncionarioRecurso> {
    const response = await api.post<FuncionarioRecurso>('/funcionarios', payload);
    return response.data;
  },

  async atualizarFuncionario(id: number, payload: FuncionarioAdminPayload): Promise<FuncionarioRecurso> {
    const response = await api.put<FuncionarioRecurso>(`/funcionarios/${id}`, payload);
    return response.data;
  },

  /**
   * Lista colaboradores ativos com custoHora real cadastrado no banco para composição do Bloco 2 (Pessoal).
   * Usa GET /funcionarios/recursos (autenticado para qualquer perfil) com fallback seguro.
   */
  async listarColaboradoresParaOrcamento(): Promise<FuncionarioRecurso[]> {
    try {
      const resp = await api.get<FuncionarioRecurso[]>('/funcionarios/recursos');
      return resp.data.filter((f) => f.ativo !== false);
    } catch {
      // Fallback para versões anteriores da API
    }

    const user = getUser();
    if (user?.perfil === 'ADMINISTRADOR') {
      try {
        const resp = await api.get<FuncionarioRecurso[]>('/funcionarios/todos');
        return resp.data.filter((f) => f.ativo !== false);
      } catch {
        // Fallback para rota pública de ativos
      }
    }

    const resp = await api.get<FuncionarioRecurso[]>('/funcionarios');
    return resp.data.map((f) => ({
      ...f,
      custoHora: f.custoHora ?? 0,
    }));
  },
};

export default recursosService;
