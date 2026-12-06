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

  /**
   * Lista despesas fixas rateadas por hora (Backend 1 — Bloco 3 Dsilk)
   */
  async listarDespesasFixas(apenasAtivos = true): Promise<DespesaFixa[]> {
    const response = await api.get<DespesaFixa[]>('/despesas-fixas', {
      params: { apenasAtivos },
    });
    return response.data;
  },

  /**
   * Lista colaboradores ativos para composição do Bloco 2 (Pessoal).
   * Para administradores, usa GET /funcionarios/todos para obter custoHora real;
   * para funcionários operacionais, faz fallback gracioso para GET /funcionarios.
   */
  async listarColaboradoresParaOrcamento(): Promise<FuncionarioRecurso[]> {
    const user = getUser();
    if (user?.perfil === 'ADMINISTRADOR') {
      try {
        const resp = await api.get<FuncionarioRecurso[]>('/funcionarios/todos');
        return resp.data.filter((f) => f.ativo !== false);
      } catch {
        // Fallback para rota pública de ativos caso o endpoint não esteja disponível
      }
    }

    const resp = await api.get<FuncionarioRecurso[]>('/funcionarios');
    return resp.data.map((f) => ({
      ...f,
      custoHora: f.custoHora ?? (f.perfil === 'ADMINISTRADOR' ? 20 : 15),
    }));
  },
};

export default recursosService;
