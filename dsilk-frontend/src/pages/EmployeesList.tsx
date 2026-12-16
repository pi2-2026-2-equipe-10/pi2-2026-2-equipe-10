import React, { useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '../components/DashboardLayout';
import { recursosService, FuncionarioRecurso } from '../services/recursosService';
import { getUser, setUser } from '../services/storage';
import { getApiErrorMessage } from '../types/api';
import {
  Users,
  UserPlus,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Search,
  Shield,
  User,
  X,
  Edit3,
} from 'lucide-react';

export const EmployeesList: React.FC = () => {
  const usuarioLogado = getUser();

  const [funcionarios, setFuncionarios] = useState<FuncionarioRecurso[]>([]);
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<'TODOS' | 'ATIVOS' | 'INATIVOS'>('TODOS');
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [confirmandoDesativarId, setConfirmandoDesativarId] = useState<number | null>(null);

  // Modal de Cadastro / Edição
  const [modalAberto, setModalAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [nome, setNome] = useState('');
  const [perfil, setPerfil] = useState<'ADMINISTRADOR' | 'FUNCIONARIO'>('FUNCIONARIO');
  const [custoHora, setCustoHora] = useState('15.00');
  const [ativo, setAtivo] = useState(true);
  const [senha, setSenha] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);

  const carregarFuncionarios = useCallback(async () => {
    try {
      setLoading(true);
      setErro(null);
      const lista = await recursosService.listarTodosFuncionarios();
      setFuncionarios(lista);
    } catch (err) {
      setErro(getApiErrorMessage(err, 'Não foi possível carregar a lista de colaboradores.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregarFuncionarios();
    const handleAtualizado = () => carregarFuncionarios();
    window.addEventListener('dsilk:employees-updated', handleAtualizado);
    return () => window.removeEventListener('dsilk:employees-updated', handleAtualizado);
  }, [carregarFuncionarios]);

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

  const abrirModalNovo = () => {
    setEditandoId(null);
    setNome('');
    setPerfil('FUNCIONARIO');
    setCustoHora('15.00');
    setAtivo(true);
    setSenha('');
    setErroModal(null);
    setModalAberto(true);
  };

  const abrirModalEdicao = (func: FuncionarioRecurso) => {
    setEditandoId(func.id);
    setNome(func.nome);
    setPerfil(func.perfil === 'ADMINISTRADOR' ? 'ADMINISTRADOR' : 'FUNCIONARIO');
    setCustoHora(
      func.custoHora != null
        ? Number(func.custoHora).toFixed(2)
        : func.perfil === 'ADMINISTRADOR'
        ? '20.00'
        : '15.00'
    );
    setAtivo(func.ativo !== false);
    setSenha('');
    setErroModal(null);
    setModalAberto(true);
  };

  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErroModal(null);

    const nomeLimpo = nome.trim();
    if (!nomeLimpo) {
      setErroModal('Informe o nome completo do colaborador.');
      return;
    }

    const custoNum = parseFloat(custoHora.replace(',', '.'));
    if (isNaN(custoNum) || custoNum < 0) {
      setErroModal('O valor-hora deve ser um número igual ou maior que zero.');
      return;
    }

    if (editandoId === null && !senha.trim()) {
      setErroModal('Informe uma senha inicial para o novo colaborador.');
      return;
    }

    if (editandoId === null && senha.trim().length < 6) {
      setErroModal('A senha inicial deve possuir pelo menos 6 caracteres.');
      return;
    }
    if (editandoId !== null && senha.trim().length > 0 && senha.trim().length < 6) {
      setErroModal('A nova senha deve possuir pelo menos 6 caracteres.');
      return;
    }

    try {
      setSalvando(true);
      if (editandoId === null) {
        const criado = await recursosService.cadastrarFuncionarioAdmin({
          nome: nomeLimpo,
          perfil,
          ativo,
          custoHora: custoNum,
          senha,
        });
        setSucesso(`Colaborador "${criado.nome}" cadastrado com sucesso!`);
      } else {
        const atualizado = await recursosService.atualizarFuncionario(editandoId, {
          nome: nomeLimpo,
          perfil,
          ativo,
          custoHora: custoNum,
          ...(senha.trim() ? { senha } : {}),
        });
        if (usuarioLogado?.id === atualizado.id) {
          setUser({
            ...usuarioLogado,
            nome: atualizado.nome,
            perfil: atualizado.perfil,
          });
        }
        setSucesso(`Colaborador "${atualizado.nome}" atualizado com sucesso!`);
      }

      setModalAberto(false);
      await carregarFuncionarios();
      setTimeout(() => setSucesso(null), 4500);
    } catch (err) {
      setErroModal(getApiErrorMessage(err, 'Erro ao salvar dados do colaborador.'));
    } finally {
      setSalvando(false);
    }
  };

  const handleAlternarAtivo = async (func: FuncionarioRecurso) => {
    if (usuarioLogado?.id === func.id && func.ativo !== false) {
      setErro('Você não pode desativar o seu próprio usuário enquanto estiver logado.');
      return;
    }

    try {
      setErro(null);
      const novoAtivo = func.ativo === false;
      await recursosService.atualizarFuncionario(func.id, {
        nome: func.nome,
        perfil: func.perfil === 'ADMINISTRADOR' ? 'ADMINISTRADOR' : 'FUNCIONARIO',
        ativo: novoAtivo,
        custoHora:
          func.custoHora != null
            ? Number(func.custoHora)
            : func.perfil === 'ADMINISTRADOR'
            ? 20
            : 15,
      });
      setSucesso(`Colaborador "${func.nome}" ${novoAtivo ? 'reativado' : 'desativado'} com sucesso!`);
      setConfirmandoDesativarId(null);
      await carregarFuncionarios();
      setTimeout(() => setSucesso(null), 4000);
    } catch (err) {
      setErro(getApiErrorMessage(err, 'Não foi possível alterar o status do colaborador.'));
    }
  };

  const formatarMoeda = (val?: number | null) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(val ?? 0));

  const termo = busca.trim().toLowerCase();
  const funcionariosFiltrados = funcionarios.filter((f) => {
    const estaAtivo = f.ativo !== false;
    if (filtroStatus === 'ATIVOS' && !estaAtivo) return false;
    if (filtroStatus === 'INATIVOS' && estaAtivo) return false;
    if (!termo) return true;
    return (
      f.nome.toLowerCase().includes(termo) ||
      (f.perfil || '').toLowerCase().includes(termo)
    );
  });

  return (
    <DashboardLayout activeMenu="Equipe">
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
          <div className="category-breadcrumb">GESTÃO DE EQUIPE</div>
          <h1 className="page-main-title">Equipe</h1>
          <p className="page-main-subtitle">
            Gerencie colaboradores, perfis de acesso, status ativo/inativo e custo-hora de mão de obra.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={16} color="#94A3B8" style={{ position: 'absolute', left: '0.75rem' }} />
            <input
              type="text"
              placeholder="Buscar colaborador..."
              className="header-search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{ paddingLeft: '2.25rem', width: '230px', backgroundColor: '#FFFFFF' }}
            />
          </div>

          <button
            type="button"
            className="btn-outline-figma"
            onClick={carregarFuncionarios}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            Atualizar
          </button>

          <button type="button" className="btn-dark" onClick={abrirModalNovo}>
            <UserPlus size={15} />
            Novo Colaborador
          </button>
        </div>
      </div>

      {/* Filtros de status */}
      <div className="toggle-group" style={{ marginBottom: '1.25rem', display: 'inline-flex' }}>
        {(['TODOS', 'ATIVOS', 'INATIVOS'] as const).map((status) => (
          <button
            key={status}
            type="button"
            className={`toggle-pill ${filtroStatus === status ? 'active' : ''}`}
            onClick={() => setFiltroStatus(status)}
          >
            {status === 'TODOS'
              ? `Todos (${funcionarios.length})`
              : status === 'ATIVOS'
              ? `Ativos (${funcionarios.filter((f) => f.ativo !== false).length})`
              : `Inativos (${funcionarios.filter((f) => f.ativo === false).length})`}
          </button>
        ))}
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
            onClick={carregarFuncionarios}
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
            <p>Carregando equipe...</p>
          </div>
        ) : funcionariosFiltrados.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748B' }}>
            <Users size={36} style={{ margin: '0 auto 0.85rem auto', opacity: 0.45 }} />
            <p style={{ fontWeight: 600, color: '#0F172A' }}>Nenhum colaborador encontrado</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Colaborador</th>
                  <th>Perfil de Acesso</th>
                  <th>Valor / Hora</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {funcionariosFiltrados.map((func) => {
                  const isAdm = func.perfil === 'ADMINISTRADOR';
                  const isAtivo = func.ativo !== false;

                  return (
                    <tr key={func.id}>
                      <td style={{ fontWeight: 600, color: '#0F172A' }}>
                        {func.nome}
                        {usuarioLogado?.id === func.id && (
                          <span className="badge badge-cyan" style={{ marginLeft: '0.5rem', fontSize: '0.68rem' }}>
                            Você
                          </span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`badge ${isAdm ? 'badge-magenta' : 'badge-cyan'}`}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                        >
                          {isAdm ? <Shield size={12} /> : <User size={12} />}
                          {isAdm ? 'Administrador' : 'Funcionário'}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600, color: '#0F172A' }}>
                        {formatarMoeda(func.custoHora)}/h
                      </td>
                      <td>
                        <span className={`badge ${isAtivo ? 'badge-success' : 'badge-draft'}`}>
                          {isAtivo ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.85rem', alignItems: 'center' }}>
                          <button
                            type="button"
                            className="table-action-link"
                            onClick={() => abrirModalEdicao(func)}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                          >
                            <Edit3 size={14} />
                            Editar
                          </button>
                          {isAtivo ? (
                            confirmandoDesativarId === func.id ? (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                                <button
                                  type="button"
                                  onClick={() => handleAlternarAtivo(func)}
                                  style={{
                                    backgroundColor: '#DC2626',
                                    color: '#FFFFFF',
                                    border: 'none',
                                    borderRadius: '6px',
                                    padding: '0.2rem 0.55rem',
                                    fontSize: '0.76rem',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                  }}
                                >
                                  Confirmar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmandoDesativarId(null)}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    fontSize: '0.76rem',
                                    color: '#64748B',
                                    cursor: 'pointer',
                                  }}
                                >
                                  Cancelar
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  if (usuarioLogado?.id === func.id) {
                                    setErro('Você não pode desativar o seu próprio usuário enquanto estiver logado.');
                                    return;
                                  }
                                  setConfirmandoDesativarId(func.id);
                                }}
                                disabled={usuarioLogado?.id === func.id}
                                title={
                                  usuarioLogado?.id === func.id
                                    ? 'Não é possível desativar o próprio usuário'
                                    : 'Desativar colaborador'
                                }
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  fontSize: '0.84rem',
                                  fontWeight: 600,
                                  cursor: usuarioLogado?.id === func.id ? 'not-allowed' : 'pointer',
                                  opacity: usuarioLogado?.id === func.id ? 0.45 : 1,
                                  color: '#DC2626',
                                }}
                              >
                                Desativar
                              </button>
                            )
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleAlternarAtivo(func)}
                              style={{
                                background: 'none',
                                border: 'none',
                                fontSize: '0.84rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                                color: '#16A34A',
                              }}
                            >
                              Reativar
                            </button>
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

      {/* Modal Cadastro / Edição de Colaborador */}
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
            style={{ width: '100%', maxWidth: '470px', margin: 0, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0F172A' }}>
                {editandoId === null ? 'Novo Colaborador' : 'Editar Colaborador'}
              </h3>
              <button
                type="button"
                aria-label="Fechar modal de colaborador"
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
                  Nome completo *
                </label>
                <input
                  type="text"
                  className="header-search"
                  style={{ width: '100%', paddingLeft: '0.85rem', backgroundColor: '#FFFFFF' }}
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  disabled={salvando}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                    Perfil de acesso
                  </label>
                  <select
                    className="header-search"
                    style={{ width: '100%', paddingLeft: '0.85rem', backgroundColor: '#FFFFFF', appearance: 'auto' }}
                    value={perfil}
                    onChange={(e) => setPerfil(e.target.value as 'ADMINISTRADOR' | 'FUNCIONARIO')}
                    disabled={salvando || (editandoId !== null && usuarioLogado?.id === editandoId)}
                  >
                    <option value="FUNCIONARIO">Funcionário</option>
                    <option value="ADMINISTRADOR">Administrador</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                    Valor-hora (R$/h) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="header-search"
                    style={{ width: '100%', paddingLeft: '0.85rem', backgroundColor: '#FFFFFF' }}
                    value={custoHora}
                    onChange={(e) => setCustoHora(e.target.value)}
                    disabled={salvando}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  {editandoId === null ? 'Senha inicial *' : 'Nova senha (deixe vazio para manter a atual)'}
                </label>
                <input
                  type="password"
                  className="header-search"
                  style={{ width: '100%', paddingLeft: '0.85rem', backgroundColor: '#FFFFFF' }}
                  placeholder={editandoId === null ? 'Digite a senha de acesso' : '••••••'}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  disabled={salvando}
                  required={editandoId === null}
                />
              </div>

              {editandoId !== null && (
                <div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', fontWeight: 600, cursor: usuarioLogado?.id === editandoId ? 'not-allowed' : 'pointer', opacity: usuarioLogado?.id === editandoId ? 0.65 : 1 }}>
                    <input
                      type="checkbox"
                      checked={ativo}
                      onChange={(e) => setAtivo(e.target.checked)}
                      disabled={salvando || usuarioLogado?.id === editandoId}
                    />
                    Colaborador ativo no sistema
                  </label>
                  {usuarioLogado?.id === editandoId && (
                    <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.3rem' }}>
                      Por segurança, você não pode alterar seu próprio perfil ou desativar a própria conta.
                    </div>
                  )}
                </div>
              )}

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
