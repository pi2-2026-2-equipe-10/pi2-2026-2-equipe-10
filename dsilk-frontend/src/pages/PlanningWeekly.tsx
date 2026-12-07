import React, { useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '../components/DashboardLayout';
import { Input } from '../components/Input';
import { HelpTooltip } from '../components/HelpTooltip';
import {
  planejamentoService,
  DiaPlanejamento,
  Atividade,
  StatusAtividade,
  CorAtividade,
  STATUS_ATIVIDADE_META,
  CORES_ATIVIDADE_META,
  LISTA_STATUS_ATIVIDADE,
  LISTA_CORES_ATIVIDADE,
  resolverStatusAtividade,
  resolverCorAtividade,
} from '../services/planejamentoService';
import { getApiErrorMessage } from '../types/api';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  X,
  Search,
  Clock,
  Edit3,
  Sparkles,
  Check,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';

const SUGESTOES_ATIVIDADE: Array<{ titulo: string; cor: CorAtividade }> = [
  { titulo: 'Impressão de banner em lona', cor: 'AZUL' },
  { titulo: 'Estamparia de camisetas (Serigrafia)', cor: 'AZUL' },
  { titulo: 'Revisão de arte e prova de cor', cor: 'ROXO' },
  { titulo: 'Corte de placas e acabamento urgente', cor: 'VERMELHO' },
  { titulo: 'Entrega de pedido no balcão', cor: 'VERDE' },
  { titulo: 'Compra de insumos / manutenção', cor: 'ROSA' },
];

export const PlanningWeekly: React.FC = () => {
  const [diasSemana, setDiasSemana] = useState<DiaPlanejamento[]>([]);
  const [dataInicio, setDataInicio] = useState<string>(''); // AAAA-MM-DD
  const [busca, setBusca] = useState<string>('');
  const [filtroStatus, setFiltroStatus] = useState<'TODOS' | StatusAtividade>('TODOS');
  const [filtroCor, setFiltroCor] = useState<'TODAS' | CorAtividade>('TODAS');
  const [loading, setLoading] = useState(true);
  const [atualizandoId, setAtualizandoId] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  // Modal de Atividade (Criar ou Editar)
  const [modalAberto, setModalAberto] = useState(false);
  const [atividadeEmEdicao, setAtividadeEmEdicao] = useState<Atividade | null>(null);
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [dataAtividade, setDataAtividade] = useState('');
  const [statusModal, setStatusModal] = useState<StatusAtividade>('PENDENTE');
  const [corModal, setCorModal] = useState<CorAtividade>('AZUL');
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);

  const carregarSemana = useCallback(async (inicio?: string) => {
    try {
      setLoading(true);
      setErro(null);
      const dados = await planejamentoService.obterSemana(inicio);
      setDiasSemana(dados);
      if (dados.length > 0) {
        setDataInicio(dados[0].dia);
      }
    } catch (err) {
      setErro(getApiErrorMessage(err, 'Erro ao carregar planejamento semanal.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregarSemana();
  }, [carregarSemana]);

  const navegarSemana = (diasOffset: number) => {
    if (!dataInicio) return;
    const [ano, mes, dia] = dataInicio.split('-').map(Number);
    const d = new Date(ano, mes - 1, dia);
    d.setDate(d.getDate() + diasOffset);
    const novaDataStr = d.toISOString().split('T')[0];
    carregarSemana(novaDataStr);
  };

  const irParaHoje = () => {
    carregarSemana(new Date().toISOString().split('T')[0]);
  };

  const abrirModalCriar = (diaPadrao?: string) => {
    const hoje = new Date().toISOString().split('T')[0];
    const diaNaSemanaAtual = diasSemana.find((d) => d.dia === hoje)?.dia;
    setAtividadeEmEdicao(null);
    setTitulo('');
    setDescricao('');
    setDataAtividade(
      diaPadrao || diaNaSemanaAtual || (diasSemana.length > 0 ? diasSemana[0].dia : hoje)
    );
    setStatusModal('PENDENTE');
    setCorModal('AZUL');
    setConfirmandoExclusao(false);
    setErroModal(null);
    setModalAberto(true);
  };

  const abrirModalEditar = (atv: Atividade) => {
    setAtividadeEmEdicao(atv);
    setTitulo(atv.titulo);
    setDescricao(atv.descricao || '');
    const dataLimpa = atv.data.includes('T') ? atv.data.split('T')[0] : atv.data;
    setDataAtividade(dataLimpa);
    setStatusModal(resolverStatusAtividade(atv.status));
    setCorModal(resolverCorAtividade(atv.cor));
    setConfirmandoExclusao(false);
    setErroModal(null);
    setModalAberto(true);
  };

  const fecharModal = useCallback(() => {
    if (salvando) return;
    setModalAberto(false);
    setAtividadeEmEdicao(null);
    setTitulo('');
    setDescricao('');
    setDataAtividade('');
    setStatusModal('PENDENTE');
    setCorModal('AZUL');
    setConfirmandoExclusao(false);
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

  const handleSalvarAtividade = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!titulo.trim()) {
      setErroModal('O título da atividade é obrigatório.');
      return;
    }
    if (!dataAtividade.trim()) {
      setErroModal('Selecione uma data para a atividade.');
      return;
    }

    try {
      setSalvando(true);
      setErroModal(null);

      const payload = {
        titulo: titulo.trim(),
        descricao: descricao.trim() || null,
        data: dataAtividade.trim(),
        status: statusModal,
        cor: corModal,
      };

      if (atividadeEmEdicao) {
        await planejamentoService.atualizarAtividade(atividadeEmEdicao.id, payload);
        setSucesso(`Atividade "${payload.titulo}" atualizada com sucesso!`);
      } else {
        await planejamentoService.criarAtividade(payload);
        setSucesso(`Atividade "${payload.titulo}" agendada com sucesso!`);
      }

      fecharModal();
      await carregarSemana(payload.data);
      setTimeout(() => setSucesso(null), 4000);
    } catch (err) {
      setErroModal(getApiErrorMessage(err, 'Erro ao salvar atividade.'));
    } finally {
      setSalvando(false);
    }
  };

  const handleAlterarStatusRapido = async (
    e: React.MouseEvent,
    atv: Atividade,
    novoStatus: StatusAtividade
  ) => {
    e.stopPropagation();
    if (atualizandoId === atv.id) return;

    try {
      setAtualizandoId(atv.id);
      setErro(null);
      await planejamentoService.atualizarStatus(atv.id, novoStatus);

      // Atualiza estado local imediatamente mantendo ordenação limpa (em andamento -> pendente -> concluída)
      const peso = (st: StatusAtividade) => (st === 'EM_ANDAMENTO' ? 1 : st === 'PENDENTE' ? 2 : 3);
      setDiasSemana((prev) =>
        prev.map((d) => ({
          ...d,
          atividades: d.atividades
            .map((item) => (item.id === atv.id ? { ...item, status: novoStatus } : item))
            .sort(
              (a, b) =>
                peso(resolverStatusAtividade(a.status)) - peso(resolverStatusAtividade(b.status)) ||
                a.id - b.id
            ),
        }))
      );

      setSucesso(
        novoStatus === 'CONCLUIDA'
          ? `Tarefa "${atv.titulo}" marcada como concluída!`
          : `Status de "${atv.titulo}" alterado para "${STATUS_ATIVIDADE_META[novoStatus].rotulo}".`
      );
      setTimeout(() => setSucesso(null), 3000);
    } catch (err) {
      setErro(getApiErrorMessage(err, 'Não foi possível atualizar o status da tarefa.'));
    } finally {
      setAtualizandoId(null);
    }
  };

  const handleExcluirAtividade = async () => {
    if (!atividadeEmEdicao) return;
    try {
      setSalvando(true);
      setErroModal(null);
      await planejamentoService.excluirAtividade(atividadeEmEdicao.id);
      const nomeRemovido = atividadeEmEdicao.titulo;
      fecharModal();
      setSucesso(`Atividade "${nomeRemovido}" removida da agenda.`);
      await carregarSemana(dataInicio);
      setTimeout(() => setSucesso(null), 3500);
    } catch (err) {
      setErroModal(getApiErrorMessage(err, 'Erro ao excluir atividade.'));
    } finally {
      setSalvando(false);
    }
  };

  const formatarCabecalhoDia = (diaStr: string) => {
    const [ano, mes, dia] = diaStr.split('-').map(Number);
    const d = new Date(ano, mes - 1, dia);
    const nomeDia = d.toLocaleDateString('pt-BR', { weekday: 'long' }).replace('-feira', '');
    const nomeDiaCurto = d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
    const dataFormatada = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    return { nomeDia, nomeDiaCurto, dataFormatada };
  };

  const formatarIntervaloSemana = () => {
    if (diasSemana.length === 0) return 'Semana atual';
    try {
      const inicio = diasSemana[0].dia.split('-').map(Number);
      const fim = diasSemana[diasSemana.length - 1].dia.split('-').map(Number);
      const dInicio = new Date(inicio[0], inicio[1] - 1, inicio[2]);
      const dFim = new Date(fim[0], fim[1] - 1, fim[2]);
      const fmtInicio = dInicio.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
      const fmtFim = dFim.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
      return `${fmtInicio} — ${fmtFim}`;
    } catch {
      return dataInicio;
    }
  };

  const hojeStr = new Date().toISOString().split('T')[0];
  const termo = busca.trim().toLowerCase();

  const todasAtividadesSemana = diasSemana.flatMap((d) => d.atividades || []);
  const totalAtividadesSemana = todasAtividadesSemana.length;
  const qtdPendentes = todasAtividadesSemana.filter((a) => resolverStatusAtividade(a.status) === 'PENDENTE').length;
  const qtdEmAndamento = todasAtividadesSemana.filter((a) => resolverStatusAtividade(a.status) === 'EM_ANDAMENTO').length;
  const qtdConcluidas = todasAtividadesSemana.filter((a) => resolverStatusAtividade(a.status) === 'CONCLUIDA').length;
  const percentualConcluido =
    totalAtividadesSemana > 0 ? Math.round((qtdConcluidas / totalAtividadesSemana) * 100) : 0;

  const contemHoje = diasSemana.some((d) => d.dia === hojeStr);

  return (
    <DashboardLayout activeMenu="Planejamento">
      {/* Cabeçalho Principal */}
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
          <div className="category-breadcrumb">PRODUÇÃO & AGENDA</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <h1 className="page-main-title">Planejamento Semanal</h1>
            <HelpTooltip
              titulo="Como funciona o Planejamento Semanal"
              descricao="Organiza as tarefas da gráfica de segunda a domingo em colunas diárias. Você pode agendar novas atividades em qualquer dia, clicar no cartão para editar/reagendar ou concluir tarefas em 1 clique."
              formula="Fluxo da tarefa: Pendente → Em andamento → Concluída"
              exemplo="Clique na bolinha à esquerda do título para concluir/reabrir na hora, ou em 'Iniciar' / 'Concluir' no rodapé do cartão."
            />
          </div>
          <p className="page-main-subtitle" style={{ marginBottom: 0 }}>
            Acompanhe o fluxo da semana por cor e etapa: inicie, conclua ou reabra tarefas em 1 clique direto nos cartões.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <button
            type="button"
            className="btn-outline-figma"
            onClick={() => carregarSemana(dataInicio)}
            disabled={loading}
            title="Atualizar agenda"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            Atualizar
          </button>

          <button type="button" className="btn-dark" onClick={() => abrirModalCriar()}>
            <Plus size={16} />
            Nova Atividade
          </button>
        </div>
      </div>

      {/* Barra de Controle, Progresso e Filtros */}
      <div className="planning-toolbar-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.9rem' }}>
        {/* Linha 1: Navegação de Semana + Busca */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '8px',
                padding: '0.2rem',
              }}
            >
              <button
                type="button"
                aria-label="Semana anterior"
                onClick={() => navegarSemana(-7)}
                title="Semana anterior"
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '0.45rem 0.6rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  color: '#334155',
                  borderRadius: '6px',
                }}
              >
                <ChevronLeft size={17} />
              </button>

              <div
                style={{
                  padding: '0 0.85rem',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  color: '#0F172A',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                }}
              >
                <CalendarIcon size={15} color="#009FE3" />
                <span>{formatarIntervaloSemana()}</span>
              </div>

              <button
                type="button"
                aria-label="Próxima semana"
                onClick={() => navegarSemana(7)}
                title="Próxima semana"
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '0.45rem 0.6rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  color: '#334155',
                  borderRadius: '6px',
                }}
              >
                <ChevronRight size={17} />
              </button>
            </div>

            <button
              type="button"
              onClick={irParaHoje}
              className={contemHoje ? 'btn-dark' : 'btn-outline-figma'}
              style={{ padding: '0.48rem 0.9rem', fontSize: '0.8rem' }}
            >
              Semana Atual (Hoje)
            </button>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <span style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 600 }}>Ir para:</span>
              <input
                type="date"
                aria-label="Selecionar data para navegar na semana"
                value={dataInicio}
                onChange={(e) => {
                  if (e.target.value) carregarSemana(e.target.value);
                }}
                style={{
                  padding: '0.42rem 0.65rem',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: '#FFFFFF',
                  fontSize: '0.8rem',
                  color: '#0F172A',
                  fontFamily: 'inherit',
                }}
              />
            </div>
          </div>

          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={15} color="#94A3B8" style={{ position: 'absolute', left: '0.7rem' }} />
            <input
              type="text"
              placeholder="Filtrar atividade na semana..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{
                padding: '0.45rem 0.85rem 0.45rem 2.1rem',
                borderRadius: '8px',
                border: '1px solid #E2E8F0',
                backgroundColor: '#F8FAFC',
                fontSize: '0.82rem',
                width: '230px',
                outline: 'none',
              }}
            />
          </div>
        </div>

        {/* Linha 2: Progresso da Semana + Filtros de Status */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
            paddingTop: '0.75rem',
            borderTop: '1px solid #F1F5F9',
          }}
        >
          {/* Barra de Progresso Semanal */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: '240px', flex: '1 1 260px', maxWidth: '380px' }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.76rem', marginBottom: '0.3rem', gap: '0.4rem' }}>
                <span style={{ fontWeight: 700, color: '#0F172A', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  Progresso da semana: {qtdConcluidas} de {totalAtividadesSemana} concluída{qtdConcluidas === 1 ? '' : 's'}
                  <HelpTooltip
                    titulo="Cálculo do Progresso Semanal"
                    descricao="Mostra quantas tarefas agendadas na semana exibida já foram marcadas como concluídas. Cada dia também exibe o selo 'concluídas/total OK', ficando verde quando todas as tarefas do dia são finalizadas."
                    formula="Progresso (%) = (Tarefas Concluídas ÷ Total da Semana) × 100"
                    exemplo="3 concluídas de 10 tarefas na semana = 30%."
                  />
                </span>
                <span style={{ fontWeight: 800, color: percentualConcluido === 100 && totalAtividadesSemana > 0 ? '#16A34A' : '#0284C7' }}>
                  {percentualConcluido}%
                </span>
              </div>
              <div className="planning-progress-track">
                <div
                  className="planning-progress-fill"
                  style={{
                    width: `${percentualConcluido}%`,
                    backgroundColor: percentualConcluido === 100 && totalAtividadesSemana > 0 ? '#16A34A' : '#009FE3',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Filtros por Status */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setFiltroStatus('TODOS')}
              className={filtroStatus === 'TODOS' ? 'btn-dark' : 'btn-outline-figma'}
              style={{ fontSize: '0.75rem', padding: '0.32rem 0.7rem' }}
            >
              Todas ({totalAtividadesSemana})
            </button>
            {LISTA_STATUS_ATIVIDADE.map((st) => {
              const meta = STATUS_ATIVIDADE_META[st];
              const count = st === 'PENDENTE' ? qtdPendentes : st === 'EM_ANDAMENTO' ? qtdEmAndamento : qtdConcluidas;
              const ativo = filtroStatus === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFiltroStatus(st)}
                  style={{
                    fontSize: '0.75rem',
                    padding: '0.32rem 0.7rem',
                    borderRadius: '8px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: `1px solid ${ativo ? meta.corTexto : meta.corBorda}`,
                    backgroundColor: ativo ? meta.corTexto : meta.corFundo,
                    color: ativo ? '#FFFFFF' : meta.corTexto,
                  }}
                >
                  {meta.rotulo} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Linha 3: Legenda / Filtro Interativo por Cor (Categoria) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', marginRight: '0.15rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            COR / ETAPA:
            <HelpTooltip
              titulo="Cores e Categorias das Tarefas"
              descricao="Cada cor identifica visualmente o tipo ou urgência da atividade na fila da gráfica (Produção, Arte/Layout, Prazo, Urgente, Entrega e Compras/Manutenção). Clique em qualquer cor para filtrar o quadro."
              exemplo="Clique em 'Urgente' (vermelho) para ver apenas as entregas críticas da semana."
            />
          </span>
          <button
            type="button"
            onClick={() => setFiltroCor('TODAS')}
            className="planning-color-filter-chip"
            style={{
              backgroundColor: filtroCor === 'TODAS' ? '#0F172A' : '#F8FAFC',
              color: filtroCor === 'TODAS' ? '#FFFFFF' : '#475569',
              borderColor: filtroCor === 'TODAS' ? '#0F172A' : '#E2E8F0',
            }}
          >
            Todas as cores
          </button>
          {LISTA_CORES_ATIVIDADE.map((corKey) => {
            const meta = CORES_ATIVIDADE_META[corKey];
            const ativa = filtroCor === corKey;
            return (
              <button
                key={corKey}
                type="button"
                onClick={() => setFiltroCor(ativa ? 'TODAS' : corKey)}
                className="planning-color-filter-chip"
                style={{
                  backgroundColor: ativa ? meta.hex : meta.fundoSuave,
                  color: ativa ? '#FFFFFF' : meta.hex,
                  borderColor: ativa ? meta.hex : meta.bordaSuave,
                }}
              >
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: ativa ? '#FFFFFF' : meta.hex,
                    display: 'inline-block',
                  }}
                />
                {meta.rotulo}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dica amigável caso a semana atual esteja vazia */}
      {!loading && totalAtividadesSemana === 0 && (
        <div
          style={{
            backgroundColor: '#F0F9FF',
            border: '1px solid #BAE6FD',
            borderRadius: '10px',
            padding: '0.9rem 1.15rem',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#0369A1', fontSize: '0.86rem' }}>
            <Sparkles size={17} style={{ flexShrink: 0 }} />
            <span>
              Esta semana ainda está livre. Clique em <strong>+ Agendar</strong> em qualquer coluna ou veja a semana de demonstração do sistema.
            </span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-outline-figma"
              style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
              onClick={() => carregarSemana('2026-09-21')}
            >
              Ver semana de demonstração (21/09 a 27/09)
            </button>
            <button
              type="button"
              className="btn-dark"
              style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
              onClick={() => abrirModalCriar()}
            >
              + Agendar nesta semana
            </button>
          </div>
        </div>
      )}

      {/* Banners de Sucesso / Erro */}
      {sucesso && (
        <div
          style={{
            backgroundColor: '#dcfce7',
            color: '#15803d',
            padding: '0.85rem 1.15rem',
            borderRadius: '8px',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            border: '1px solid #bbf7d0',
            fontWeight: 600,
            fontSize: '0.88rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <CheckCircle size={18} />
            <span>{sucesso}</span>
          </div>
          <button
            type="button"
            aria-label="Dispensar mensagem de sucesso"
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
            onClick={() => carregarSemana(dataInicio)}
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

      {/* Quadro Kanban Semanal de 7 Colunas */}
      {loading ? (
        <div className="dashboard-card" style={{ padding: '3.5rem', textAlign: 'center', color: '#64748B' }}>
          <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 1rem auto' }} />
          <p style={{ margin: 0, fontWeight: 500 }}>Carregando quadro semanal de produção...</p>
        </div>
      ) : (
        <div className="weekly-grid">
          {diasSemana.map((diaItem) => {
            const { nomeDia, dataFormatada } = formatarCabecalhoDia(diaItem.dia);
            const isHoje = diaItem.dia === hojeStr;

            const atividadesFiltradas = (diaItem.atividades || []).filter((a) => {
              const st = resolverStatusAtividade(a.status);
              const cor = resolverCorAtividade(a.cor);
              if (filtroStatus !== 'TODOS' && st !== filtroStatus) return false;
              if (filtroCor !== 'TODAS' && cor !== filtroCor) return false;
              if (termo) {
                const matchTitulo = a.titulo.toLowerCase().includes(termo);
                const matchDesc = Boolean(a.descricao && a.descricao.toLowerCase().includes(termo));
                if (!matchTitulo && !matchDesc) return false;
              }
              return true;
            });

            const concluidasNoDia = (diaItem.atividades || []).filter(
              (a) => resolverStatusAtividade(a.status) === 'CONCLUIDA'
            ).length;
            const totalNoDia = (diaItem.atividades || []).length;

            return (
              <div key={diaItem.dia} className={`weekly-day-col ${isHoje ? 'today' : ''}`}>
                {/* Cabeçalho do Dia */}
                <div className="weekly-day-header">
                  <div className="weekly-day-top-row">
                    <div className="weekly-day-name">
                      <span>{nomeDia}</span>
                      {isHoje && (
                        <span
                          style={{
                            backgroundColor: '#009FE3',
                            color: '#FFFFFF',
                            fontSize: '0.62rem',
                            padding: '0.1rem 0.45rem',
                            borderRadius: '999px',
                            fontWeight: 800,
                          }}
                        >
                          HOJE
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      aria-label={`Agendar atividade em ${nomeDia} (${dataFormatada})`}
                      onClick={() => abrirModalCriar(diaItem.dia)}
                      title={`Agendar atividade em ${nomeDia} (${dataFormatada})`}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#0284C7',
                        cursor: 'pointer',
                        padding: '0.15rem',
                        borderRadius: '4px',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      <Plus size={16} />
                    </button>
                  </div>

                  <div className="weekly-day-date-row">
                    <span className="weekly-day-date">{dataFormatada}</span>
                    <span
                      className={`weekly-day-count-badge ${totalNoDia > 0 ? 'has-items' : ''}`}
                      style={
                        totalNoDia > 0 && concluidasNoDia === totalNoDia
                          ? { backgroundColor: '#DCFCE7', color: '#15803D' }
                          : undefined
                      }
                    >
                      {totalNoDia === 0 ? 'Livre' : `${concluidasNoDia}/${totalNoDia} OK`}
                    </span>
                  </div>
                </div>

                {/* Corpo da Coluna */}
                <div className="weekly-day-body">
                  {atividadesFiltradas.length === 0 ? (
                    <div
                      className="weekly-empty-slot"
                      onClick={() => abrirModalCriar(diaItem.dia)}
                      title="Clique para agendar uma atividade neste dia"
                    >
                      <Clock size={18} style={{ marginBottom: '0.35rem', opacity: 0.45 }} />
                      <span>
                        {termo || filtroStatus !== 'TODOS' || filtroCor !== 'TODAS' ? 'Sem resultados' : 'Dia livre'}
                      </span>
                      <span style={{ fontSize: '0.7rem', marginTop: '0.2rem', opacity: 0.75 }}>
                        Clique para agendar
                      </span>
                    </div>
                  ) : (
                    atividadesFiltradas.map((atv) => {
                      const statusAtv = resolverStatusAtividade(atv.status);
                      const corAtv = resolverCorAtividade(atv.cor);
                      const metaStatus = STATUS_ATIVIDADE_META[statusAtv];
                      const metaCor = CORES_ATIVIDADE_META[corAtv];
                      const concluida = statusAtv === 'CONCLUIDA';
                      const ocupada = atualizandoId === atv.id;

                      return (
                        <div
                          key={atv.id}
                          className={`activity-card ${concluida ? 'activity-card-done' : ''}`}
                          style={{
                            borderLeftColor: concluida ? '#16A34A' : metaCor.hex,
                            backgroundColor: concluida ? '#F8FAFC' : '#FFFFFF',
                          }}
                          onClick={() => abrirModalEditar(atv)}
                          title="Clique no cartão para editar detalhes, cor ou reagendar"
                        >
                          {/* Topo: Checkbox de conclusão rápida + Título + Editar */}
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                            <button
                              type="button"
                              disabled={ocupada}
                              aria-label={concluida ? `Reabrir tarefa ${atv.titulo}` : `Concluir tarefa ${atv.titulo}`}
                              title={concluida ? 'Clique para reabrir tarefa' : 'Clique para concluir tarefa'}
                              className={`activity-check-btn ${concluida ? 'checked' : ''}`}
                              style={{
                                borderColor: concluida ? '#16A34A' : metaCor.hex,
                                backgroundColor: concluida ? '#16A34A' : '#FFFFFF',
                              }}
                              onClick={(e) =>
                                handleAlterarStatusRapido(e, atv, concluida ? 'PENDENTE' : 'CONCLUIDA')
                              }
                            >
                              {concluida && <Check size={11} strokeWidth={3} color="#FFFFFF" />}
                            </button>

                            <div
                              className="activity-title"
                              style={{
                                flex: 1,
                                textDecoration: concluida ? 'line-through' : 'none',
                                color: concluida ? '#64748B' : '#0F172A',
                              }}
                            >
                              {atv.titulo}
                            </div>

                            <Edit3 size={12} color="#94A3B8" style={{ flexShrink: 0, marginTop: '0.15rem' }} />
                          </div>

                          {atv.descricao && (
                            <div
                              className="activity-desc"
                              style={{ opacity: concluida ? 0.65 : 1, paddingLeft: '1.65rem' }}
                            >
                              {atv.descricao}
                            </div>
                          )}

                          {/* Rodapé do Cartão: Etiqueta de Cor + Status / Ação 1-Clique */}
                          <div className="activity-card-footer">
                            <span
                              className="activity-color-tag"
                              style={{
                                backgroundColor: metaCor.fundoSuave,
                                color: metaCor.hex,
                                borderColor: metaCor.bordaSuave,
                              }}
                            >
                              <span
                                style={{
                                  width: '6px',
                                  height: '6px',
                                  borderRadius: '50%',
                                  backgroundColor: metaCor.hex,
                                  display: 'inline-block',
                                }}
                              />
                              {metaCor.rotulo}
                            </span>

                            {statusAtv === 'PENDENTE' ? (
                              <button
                                type="button"
                                disabled={ocupada}
                                className="activity-flow-btn"
                                style={{
                                  backgroundColor: '#E0F2FE',
                                  color: '#0369A1',
                                  borderColor: '#7DD3FC',
                                }}
                                onClick={(e) => handleAlterarStatusRapido(e, atv, 'EM_ANDAMENTO')}
                                title="Mover para Em andamento"
                              >
                                <Play size={10} /> Iniciar
                              </button>
                            ) : statusAtv === 'EM_ANDAMENTO' ? (
                              <button
                                type="button"
                                disabled={ocupada}
                                className="activity-flow-btn"
                                style={{
                                  backgroundColor: '#DCFCE7',
                                  color: '#15803D',
                                  borderColor: '#86EFAC',
                                }}
                                onClick={(e) => handleAlterarStatusRapido(e, atv, 'CONCLUIDA')}
                                title="Marcar tarefa como concluída"
                              >
                                <Check size={11} /> Concluir
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={ocupada}
                                className="activity-flow-btn"
                                style={{
                                  backgroundColor: metaStatus.corFundo,
                                  color: metaStatus.corTexto,
                                  borderColor: metaStatus.corBorda,
                                }}
                                onClick={(e) => handleAlterarStatusRapido(e, atv, 'PENDENTE')}
                                title="Reabrir tarefa"
                              >
                                <RotateCcw size={10} /> Concluída
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}

                  <button
                    type="button"
                    className="add-activity-btn"
                    onClick={() => abrirModalCriar(diaItem.dia)}
                  >
                    <Plus size={14} />
                    Agendar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Criação / Edição de Atividade */}
      {modalAberto && (
        <div
          onClick={fecharModal}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
            backdropFilter: 'blur(2px)',
          }}
        >
          <div
            className="dashboard-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '540px',
              maxHeight: '92vh',
              overflowY: 'auto',
              margin: 0,
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.25)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1.15rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <CalendarIcon size={22} color="#009FE3" />
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, color: '#0F172A' }}>
                    {atividadeEmEdicao ? 'Editar Atividade' : 'Agendar Nova Atividade'}
                  </h3>
                  <p style={{ fontSize: '0.8rem', color: '#64748B', margin: '0.15rem 0 0 0' }}>
                    {atividadeEmEdicao
                      ? `Tarefa #${atividadeEmEdicao.id} — defina status, cor/etapa ou reagende`
                      : 'Defina o título, a cor da etapa, o status e o dia da semana.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Fechar modal de atividade"
                onClick={fecharModal}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <X size={20} />
              </button>
            </div>

            {erroModal && (
              <div
                style={{
                  padding: '0.75rem 1rem',
                  backgroundColor: '#FEE2E2',
                  color: '#B91C1C',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  marginBottom: '1rem',
                  border: '1px solid #FCA5A5',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <AlertCircle size={17} />
                <span>{erroModal}</span>
              </div>
            )}

            <form
              onSubmit={handleSalvarAtividade}
              style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <div>
                <Input
                  label="Título da Atividade ou Serviço *"
                  type="text"
                  required
                  placeholder="Ex: Impressão de banner 2x1m, Entrega pedido #10..."
                  value={titulo}
                  onChange={(e) => {
                    setTitulo(e.target.value);
                    setErroModal(null);
                  }}
                />
                {!atividadeEmEdicao && (
                  <div style={{ marginTop: '0.5rem' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748B', display: 'block', marginBottom: '0.35rem' }}>
                      Sugestões rápidas:
                    </span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                      {SUGESTOES_ATIVIDADE.map((sug) => {
                        const corMeta = CORES_ATIVIDADE_META[sug.cor];
                        return (
                          <button
                            key={sug.titulo}
                            type="button"
                            onClick={() => {
                              setTitulo(sug.titulo);
                              setCorModal(sug.cor);
                            }}
                            style={{
                              fontSize: '0.72rem',
                              padding: '0.25rem 0.55rem',
                              borderRadius: '999px',
                              border: `1px solid ${titulo === sug.titulo ? corMeta.hex : '#E2E8F0'}`,
                              backgroundColor: titulo === sug.titulo ? corMeta.fundoSuave : '#F8FAFC',
                              color: titulo === sug.titulo ? corMeta.hex : '#475569',
                              cursor: 'pointer',
                              fontWeight: 500,
                            }}
                          >
                            + {sug.titulo}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Seletor de Status da Tarefa */}
              <div>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem', fontWeight: 600, color: '#0F172A', marginBottom: '0.4rem' }}>
                  Status da Tarefa
                  <HelpTooltip
                    titulo="Status e Ordenação no Dia"
                    descricao="Tarefas 'Em andamento' e 'Pendentes' ficam automaticamente no topo da coluna do dia para priorizar o trabalho ativo. Tarefas 'Concluídas' vão para o final com título riscado."
                  />
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.45rem' }}>
                  {LISTA_STATUS_ATIVIDADE.map((st) => {
                    const meta = STATUS_ATIVIDADE_META[st];
                    const selecionado = statusModal === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusModal(st)}
                        style={{
                          padding: '0.5rem 0.45rem',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          border: `1.5px solid ${selecionado ? meta.corTexto : '#E2E8F0'}`,
                          backgroundColor: selecionado ? meta.corFundo : '#FFFFFF',
                          color: selecionado ? meta.corTexto : '#475569',
                        }}
                      >
                        {meta.rotulo}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Seletor de Cor / Categoria */}
              <div>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem', fontWeight: 600, color: '#0F172A', marginBottom: '0.4rem' }}>
                  Cor / Categoria Visual
                  <HelpTooltip
                    titulo="Para que serve a Cor?"
                    descricao="Define a faixa colorida lateral e a etiqueta exibida no cartão, facilitando bater o olho na agenda e distinguir produção, arte, urgências, entregas e manutenção."
                  />
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.45rem' }}>
                  {LISTA_CORES_ATIVIDADE.map((corKey) => {
                    const meta = CORES_ATIVIDADE_META[corKey];
                    const selecionada = corModal === corKey;
                    return (
                      <button
                        key={corKey}
                        type="button"
                        onClick={() => setCorModal(corKey)}
                        style={{
                          padding: '0.48rem 0.55rem',
                          borderRadius: '8px',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.45rem',
                          border: `1.5px solid ${selecionada ? meta.hex : '#E2E8F0'}`,
                          backgroundColor: selecionada ? meta.fundoSuave : '#FFFFFF',
                          color: selecionada ? meta.hex : '#334155',
                        }}
                      >
                        <span
                          style={{
                            width: '12px',
                            height: '12px',
                            borderRadius: '50%',
                            backgroundColor: meta.hex,
                            flexShrink: 0,
                          }}
                        />
                        <span>{meta.rotulo}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Seletor rápido de dia da semana + input date */}
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: '#0F172A', marginBottom: '0.4rem' }}>
                  Dia do Agendamento *
                </label>

                {diasSemana.length > 0 && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(7, 1fr)',
                      gap: '0.35rem',
                      marginBottom: '0.6rem',
                    }}
                  >
                    {diasSemana.map((d) => {
                      const { nomeDiaCurto, dataFormatada } = formatarCabecalhoDia(d.dia);
                      const selecionado = dataAtividade === d.dia;
                      return (
                        <button
                          key={d.dia}
                          type="button"
                          onClick={() => setDataAtividade(d.dia)}
                          style={{
                            padding: '0.4rem 0.2rem',
                            borderRadius: '8px',
                            border: selecionado ? '1.5px solid #009FE3' : '1px solid #E2E8F0',
                            backgroundColor: selecionado ? '#E0F2FE' : '#FFFFFF',
                            color: selecionado ? '#0284C7' : '#334155',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                          }}
                        >
                          <span style={{ textTransform: 'uppercase' }}>{nomeDiaCurto}</span>
                          <span style={{ fontSize: '0.78rem', marginTop: '0.1rem' }}>{dataFormatada}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <Input
                  type="date"
                  required
                  value={dataAtividade}
                  onChange={(e) => setDataAtividade(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: '#0F172A', marginBottom: '0.35rem' }}>
                  Descrição / Observações de Produção (Opcional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Ex: Retirada às 14h, acabamento com ilhós nos quatro cantos..."
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  className="input-field"
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.875rem',
                    fontFamily: 'inherit',
                    resize: 'vertical',
                  }}
                />
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: atividadeEmEdicao ? 'space-between' : 'flex-end',
                  alignItems: 'center',
                  gap: '0.75rem',
                  marginTop: '0.35rem',
                  flexWrap: 'wrap',
                }}
              >
                {atividadeEmEdicao && (
                  <div>
                    {!confirmandoExclusao ? (
                      <button
                        type="button"
                        onClick={() => setConfirmandoExclusao(true)}
                        disabled={salvando}
                        style={{
                          padding: '0.55rem 0.85rem',
                          borderRadius: '8px',
                          border: '1px solid #FECACA',
                          backgroundColor: '#FEF2F2',
                          color: '#DC2626',
                          fontSize: '0.82rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                        }}
                      >
                        <Trash2 size={14} /> Excluir
                      </button>
                    ) : (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                        <button
                          type="button"
                          onClick={handleExcluirAtividade}
                          disabled={salvando}
                          style={{
                            padding: '0.5rem 0.75rem',
                            borderRadius: '8px',
                            border: '1px solid #DC2626',
                            backgroundColor: '#DC2626',
                            color: '#FFFFFF',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Confirmar exclusão
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmandoExclusao(false)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#64748B',
                            fontSize: '0.78rem',
                            cursor: 'pointer',
                          }}
                        >
                          Cancelar
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '0.65rem' }}>
                  <button type="button" className="btn-outline-figma" onClick={fecharModal} disabled={salvando}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn-dark" disabled={salvando}>
                    {salvando ? 'Salvando...' : atividadeEmEdicao ? 'Salvar Alterações' : 'Agendar Atividade'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default PlanningWeekly;
