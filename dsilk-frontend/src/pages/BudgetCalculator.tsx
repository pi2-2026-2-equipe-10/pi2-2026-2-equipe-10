import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '../components/DashboardLayout';
import {
  orcamentoService,
  StatusOrcamento,
  STATUS_ORCAMENTO_META,
  statusPermiteEdicao,
  resolverStatusOrcamento,
  calcular4BlocosLocal,
  arredondarCentavos,
  CriarOrcamentoPayload,
  CustoInternoOrcamento,
  Resumo4Blocos,
  PropostaCliente,
} from '../services/orcamentoService';
import { servicoService, Servico } from '../services/servicoService';
import { clienteService, Cliente } from '../services/clienteService';
import { materialService, Material } from '../services/materialService';
import {
  recursosService,
  Equipamento,
  DespesaFixa,
  FuncionarioRecurso,
} from '../services/recursosService';
import { CostBlocksPanel, LinhaCustoUI } from '../components/CostBlocksPanel';
import { BudgetItemsEditor, ItemOrcamentoUI } from '../components/BudgetItemsEditor';
import { HelpTooltip } from '../components/HelpTooltip';
import { BudgetPdfPreviewModal } from '../components/BudgetPdfPreviewModal';
import { getApiErrorMessage } from '../types/api';
import {
  AlertCircle,
  CheckCircle,
  X,
  RefreshCw,
  Calculator,
  Layers,
  Ruler,
  UserPlus,
  ArrowLeft,
  Save,
  Check,
  FileSpreadsheet,
  Zap,
  Calendar,
  FileText,
  Plus,
  Copy,
  Lock,
} from 'lucide-react';

const MEDIDAS_RAPIDAS = [
  { rotulo: '1,0m × 0,5m (0,5 m²)', largura: '1.0', altura: '0.5' },
  { rotulo: '1,5m × 1,0m (1,5 m²)', largura: '1.5', altura: '1.0' },
  { rotulo: '2,0m × 1,0m (2,0 m²)', largura: '2.0', altura: '1.0' },
  { rotulo: '2,0m × 1,5m (3,0 m²)', largura: '2.0', altura: '1.5' },
  { rotulo: '3,0m × 1,5m (4,5 m²)', largura: '3.0', altura: '1.5' },
];

const gerarUid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const BudgetCalculator: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const orcamentoIdParam = searchParams.get('id');
  const clienteIdParam = searchParams.get('clienteId');
  const modoParam = searchParams.get('modo');

  // Modo de operação da calculadora
  const [modoCalculadora, setModoCalculadora] = useState<'RAPIDO' | 'COMPLETO'>(
    modoParam === 'completo' ? 'COMPLETO' : 'RAPIDO'
  );
  const [planilhaExpandida, setPlanilhaExpandida] = useState<boolean>(modoParam === 'completo');

  // Catálogos carregados da API
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [materiaisCatalogo, setMateriaisCatalogo] = useState<Material[]>([]);
  const [colaboradoresCatalogo, setColaboradoresCatalogo] = useState<FuncionarioRecurso[]>([]);
  const [equipamentosCatalogo, setEquipamentosCatalogo] = useState<Equipamento[]>([]);
  const [despesasFixasCatalogo, setDespesasFixasCatalogo] = useState<DespesaFixa[]>([]);

  // Filtro visual do modo rápido
  const [filtroTipoServico, setFiltroTipoServico] = useState<'TODOS' | 'METRAGEM' | 'COMPOSICAO'>('TODOS');

  // Campos do Modo Rápido (serviço único)
  const [clienteId, setClienteId] = useState<number | ''>('');
  const [servicoId, setServicoId] = useState<number | ''>('');
  const [servicoDetalhado, setServicoDetalhado] = useState<Servico | null>(null);
  const [loadingDetalheServico, setLoadingDetalheServico] = useState(false);
  const [largura, setLargura] = useState<string>('2.0');
  const [altura, setAltura] = useState<string>('1.5');
  const [custoCalculadoRapido, setCustoCalculadoRapido] = useState<number | null>(null);

  // Múltiplos Itens da Proposta Comercial (Issue #100)
  const [itensProposta, setItensProposta] = useState<ItemOrcamentoUI[]>([]);

  // Planilha Interna de Custos (4 Blocos Dsilk)
  const [linhasMateriais, setLinhasMateriais] = useState<LinhaCustoUI[]>([]);
  const [linhasPessoal, setLinhasPessoal] = useState<LinhaCustoUI[]>([]);
  const [linhasEquipamentos, setLinhasEquipamentos] = useState<LinhaCustoUI[]>([]);
  const [linhasDespesasFixas, setLinhasDespesasFixas] = useState<LinhaCustoUI[]>([]);
  const [margemBaseStr, setMargemBaseStr] = useState<string>('0');
  const [descontoStr, setDescontoStr] = useState<string>('0');
  const [resumo4BlocosApi, setResumo4BlocosApi] = useState<Resumo4Blocos | null>(null);
  const [resumoSalvoBackend, setResumoSalvoBackend] = useState<Resumo4Blocos | null>(null);
  const [valorFinalRegistrado, setValorFinalRegistrado] = useState<number | null>(null);
  const [calculando4BlocosApi, setCalculando4BlocosApi] = useState(false);
  const [planilhaAplicadaNosItens, setPlanilhaAplicadaNosItens] = useState(false);
  const ignorarProximoResetPlanilhaRef = useRef(false);
  const duplicandoRef = useRef(false);

  // Campos Comerciais da Proposta
  const [numeroProposta, setNumeroProposta] = useState<string>('');
  const [statusOrcamento, setStatusOrcamento] = useState<StatusOrcamento>('AGUARDANDO');
  const [validadeAte, setValidadeAte] = useState<string>('');
  const [condicaoPagamento, setCondicaoPagamento] = useState<string>('50% de entrada e 50% na entrega');
  const [prazoEntrega, setPrazoEntrega] = useState<string>('7 dias úteis após aprovação da arte');
  const [observacoes, setObservacoes] = useState<string>('');

  // Estados gerais de tela
  const [loadingDados, setLoadingDados] = useState(true);
  const [calculando, setCalculando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [erroCalculo, setErroCalculo] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  // Modal para cadastro rápido de cliente
  const [modalClienteAberto, setModalClienteAberto] = useState(false);
  const [pdfPreviewAberto, setPdfPreviewAberto] = useState(false);
  const [novoClienteNome, setNovoClienteNome] = useState('');
  const [novoClienteTelefone, setNovoClienteTelefone] = useState('');
  const [novoClienteEmail, setNovoClienteEmail] = useState('');
  const [salvandoCliente, setSalvandoCliente] = useState(false);
  const [erroModalCliente, setErroModalCliente] = useState<string | null>(null);

  // Fechar modal com Escape
  useEffect(() => {
    if (!modalClienteAberto) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !salvandoCliente) {
        setModalClienteAberto(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalClienteAberto, salvandoCliente]);

  const servicoSelecionado =
    servicoDetalhado && servicoDetalhado.id === Number(servicoId)
      ? servicoDetalhado
      : servicos.find((s) => s.id === Number(servicoId)) || null;

  const clienteSelecionado = clientes.find((c) => c.id === Number(clienteId));

  const formatarMoeda = (valor: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor || 0);

  // Cálculo local exato (4 blocos) para feedback imediato e fallback
  const resumo4BlocosLocal = useMemo(() => {
    const margemBase = parseFloat(margemBaseStr.replace(',', '.')) || 0;
    const desconto = parseFloat(descontoStr.replace(',', '.')) || 0;
    return calcular4BlocosLocal({
      materiais: linhasMateriais,
      pessoal: linhasPessoal,
      equipamentos: linhasEquipamentos,
      despesasFixas: linhasDespesasFixas,
      margemBase,
      desconto,
    });
  }, [linhasMateriais, linhasPessoal, linhasEquipamentos, linhasDespesasFixas, margemBaseStr, descontoStr]);

  const temDados4Blocos =
    linhasMateriais.length > 0 ||
    linhasPessoal.length > 0 ||
    linhasEquipamentos.length > 0 ||
    linhasDespesasFixas.length > 0 ||
    (parseFloat(margemBaseStr.replace(',', '.')) || 0) > 0 ||
    (parseFloat(descontoStr.replace(',', '.')) || 0) > 0;

  const resumo4BlocosEfetivo = resumo4BlocosApi || resumo4BlocosLocal;

  const totalItensComerciais = useMemo(
    () => arredondarCentavos(itensProposta.reduce((acc, item) => acc + (Number(item.valorTotal) || 0), 0)),
    [itensProposta]
  );

  const totalItensBaseComerciais = useMemo(
    () =>
      arredondarCentavos(
        itensProposta
          .filter((item) => !item.origemPlanilha4Blocos)
          .reduce((acc, item) => acc + (Number(item.valorTotal) || 0), 0)
      ),
    [itensProposta]
  );

  // Carrega todos os catálogos (Clientes, Serviços, Materiais, Recursos Backend 1) e orçamento existente
  useEffect(() => {
    if (duplicandoRef.current) {
      duplicandoRef.current = false;
      return;
    }
    const carregarTudo = async () => {
      try {
        setLoadingDados(true);
        setErro(null);

        const [
          resClientes,
          resServicos,
          resMateriais,
          resColaboradores,
          resEquipamentos,
          resDespesas,
        ] = await Promise.allSettled([
          clienteService.listar(),
          servicoService.listar(),
          materialService.listar(),
          recursosService.listarColaboradoresParaOrcamento(),
          recursosService.listarEquipamentos(true),
          recursosService.listarDespesasFixas(true),
        ]);

        const listaClientes = resClientes.status === 'fulfilled' ? resClientes.value : [];
        const listaServicos = resServicos.status === 'fulfilled' ? resServicos.value : [];

        if (resClientes.status === 'rejected' && resServicos.status === 'rejected') {
          throw resClientes.reason;
        }

        setClientes(listaClientes);
        setServicos(listaServicos);
        setMateriaisCatalogo(resMateriais.status === 'fulfilled' ? resMateriais.value : []);
        setColaboradoresCatalogo(resColaboradores.status === 'fulfilled' ? resColaboradores.value : []);
        setEquipamentosCatalogo(resEquipamentos.status === 'fulfilled' ? resEquipamentos.value : []);
        setDespesasFixasCatalogo(resDespesas.status === 'fulfilled' ? resDespesas.value : []);

        if (orcamentoIdParam) {
          const orc = await orcamentoService.buscarPorId(orcamentoIdParam);
          setClienteId(orc.clienteId ?? '');
          setServicoId(orc.servicoId ?? (listaServicos[0]?.id || ''));
          setLargura(orc.largura != null ? String(orc.largura) : '2.0');
          setAltura(orc.altura != null ? String(orc.altura) : '1.5');
          if (orc.valorFinal != null || orc.custoTotal != null) {
            setCustoCalculadoRapido(orc.valorFinal ?? orc.custoTotal ?? null);
          }

          setNumeroProposta(orc.numero || '');
          setStatusOrcamento(resolverStatusOrcamento(orc));
          setValidadeAte(orc.validadeAte ? orc.validadeAte.slice(0, 10) : '');
          setCondicaoPagamento(orc.condicaoPagamento || '');
          setPrazoEntrega(orc.prazoEntrega || '');
          setObservacoes(orc.observacoes || '');
          if (orc.margemBase != null) setMargemBaseStr(String(orc.margemBase));
          if (orc.desconto != null) setDescontoStr(String(orc.desconto));

          const custos = orc.custosInternos || [];
          const temCustosSalvos =
            custos.length > 0 || (Number(orc.margemBase) || 0) > 0 || (Number(orc.desconto) || 0) > 0;
          const totalItensCarregados = arredondarCentavos(
            (orc.itens || []).reduce((acc, it) => acc + (Number(it.valorTotal) || 0), 0)
          );
          const totalCustos4BlocosCarregado = arredondarCentavos(
            custos.reduce((acc, c) => acc + (Number(c.valorTotal) || 0), 0) +
              (Number(orc.margemBase) || 0) -
              (Number(orc.desconto) || 0)
          );
          const itensVeemApenas4Blocos =
            !orc.rascunho &&
            temCustosSalvos &&
            Math.abs(totalItensCarregados - totalCustos4BlocosCarregado) < 0.05;

          const itensExistentes: ItemOrcamentoUI[] = (orc.itens || []).map((it) => ({
            ...it,
            uid: gerarUid(),
            // Só marca origemPlanilha4Blocos quando os itens livres correspondem exclusivamente à planilha de 4 blocos
            origemPlanilha4Blocos: itensVeemApenas4Blocos && !it.servicoId,
          }));
          if (itensExistentes.length > 0) {
            setItensProposta(itensExistentes);
            // Apenas orçamentos já registrados (não rascunho) têm os 4 blocos rateados dentro dos itens
            if (!orc.rascunho) {
              ignorarProximoResetPlanilhaRef.current = true;
              setPlanilhaAplicadaNosItens(true);
            }
          }

          if (!orc.rascunho && (orc.valorFinal != null || orc.custoTotal != null)) {
            const vf = arredondarCentavos(Number(orc.valorFinal ?? orc.custoTotal));
            setValorFinalRegistrado(vf);
            const matSalvo = arredondarCentavos(Number(orc.custoMateriais ?? 0));
            const pesSalvo = arredondarCentavos(Number(orc.custoPessoal ?? 0));
            const equipFixSalvo = arredondarCentavos(Number(orc.custoEquipamentosFixas ?? 0));
            const margemSalva = arredondarCentavos(Number(orc.margemBase ?? 0));
            const descSalvo = arredondarCentavos(Number(orc.desconto ?? 0));
            const eqLinhas = arredondarCentavos(
              custos.filter((c) => c.tipo === 'EQUIPAMENTO').reduce((acc, c) => acc + (Number(c.valorTotal) || 0), 0)
            );
            const dfLinhas = arredondarCentavos(
              custos.filter((c) => c.tipo === 'DESPESA_FIXA').reduce((acc, c) => acc + (Number(c.valorTotal) || 0), 0)
            );
            setResumoSalvoBackend({
              totalMaterial: matSalvo,
              totalPessoal: pesSalvo,
              totalEquipamentos: eqLinhas,
              totalDespesasFixas: dfLinhas,
              totalEquipamentosFixas: equipFixSalvo,
              custoDiretoTotal: arredondarCentavos(matSalvo + pesSalvo + equipFixSalvo),
              margemBase: margemSalva,
              desconto: descSalvo,
              margemLiquida: arredondarCentavos(margemSalva - descSalvo),
              valorFinal: vf,
            });
          } else {
            setValorFinalRegistrado(null);
            setResumoSalvoBackend(null);
          }

          if (custos.length > 0) {
            setLinhasMateriais(custos.filter((c) => c.tipo === 'MATERIAL').map((c) => ({ ...c, uid: gerarUid() })));
            setLinhasPessoal(custos.filter((c) => c.tipo === 'PESSOAL').map((c) => ({ ...c, uid: gerarUid() })));
            setLinhasEquipamentos(custos.filter((c) => c.tipo === 'EQUIPAMENTO').map((c) => ({ ...c, uid: gerarUid() })));
            setLinhasDespesasFixas(custos.filter((c) => c.tipo === 'DESPESA_FIXA').map((c) => ({ ...c, uid: gerarUid() })));
          }

          if (itensExistentes.length > 0 || custos.length > 0) {
            setModoCalculadora('COMPLETO');
            setPlanilhaExpandida(true);
          }
        } else {
          setValorFinalRegistrado(null);
          setResumoSalvoBackend(null);
          if (clienteIdParam && listaClientes.some((c) => String(c.id) === String(clienteIdParam))) {
            setClienteId(Number(clienteIdParam));
          } else if (listaClientes.length > 0) {
            setClienteId(listaClientes[0].id);
          }

          if (listaServicos.length > 0) {
            setServicoId(listaServicos[0].id);
          }
        }
      } catch (err) {
        setErro(getApiErrorMessage(err, 'Falha ao carregar informações para o orçamento.'));
      } finally {
        setLoadingDados(false);
      }
    };

    carregarTudo();
  }, [orcamentoIdParam, clienteIdParam]);

  // Detalhes completos do serviço selecionado no Modo Rápido
  useEffect(() => {
    if (!servicoId) {
      setServicoDetalhado(null);
      return;
    }

    let ativo = true;
    const carregarDetalhe = async () => {
      try {
        setLoadingDetalheServico(true);
        const det = await servicoService.buscarPorId(Number(servicoId));
        if (ativo) setServicoDetalhado(det);
      } catch {
        // Fallback para item da listagem
      } finally {
        if (ativo) setLoadingDetalheServico(false);
      }
    };

    carregarDetalhe();
    return () => {
      ativo = false;
    };
  }, [servicoId]);

  // Cálculo na API para o Modo Rápido (retrocompatível)
  const recalcularNaApiRapido = useCallback(
    async (idSrv: number, tipoCalc: string, largStr: string, altStr: string) => {
      try {
        setCalculando(true);
        setErroCalculo(null);

        const payload: { servicoId: number; largura?: number; altura?: number } = {
          servicoId: idSrv,
        };

        if (tipoCalc === 'METRAGEM') {
          const l = parseFloat(largStr.replace(',', '.'));
          const a = parseFloat(altStr.replace(',', '.'));
          if (isNaN(l) || l <= 0 || isNaN(a) || a <= 0) {
            setCustoCalculadoRapido(null);
            setErroCalculo('Informe largura e altura maiores que zero para calcular o valor em m².');
            return;
          }
          payload.largura = l;
          payload.altura = a;
        }

        const res = await orcamentoService.calcular(payload);
        setCustoCalculadoRapido(res.custo);
      } catch (err) {
        setCustoCalculadoRapido(null);
        setErroCalculo(getApiErrorMessage(err, 'Não foi possível calcular o custo deste serviço.'));
      } finally {
        setCalculando(false);
      }
    },
    []
  );

  useEffect(() => {
    if (loadingDados || !servicoId || modoCalculadora !== 'RAPIDO') {
      return;
    }

    const srv = servicos.find((s) => s.id === Number(servicoId));
    if (!srv) return;

    const timer = setTimeout(() => {
      recalcularNaApiRapido(Number(servicoId), srv.tipoCalculo, largura, altura);
    }, 200);

    return () => clearTimeout(timer);
  }, [servicoId, largura, altura, loadingDados, servicos, modoCalculadora, recalcularNaApiRapido]);

  // Reseta a flag de planilha aplicada sempre que o usuário alterar qualquer bloco
  useEffect(() => {
    if (ignorarProximoResetPlanilhaRef.current) {
      ignorarProximoResetPlanilhaRef.current = false;
      return;
    }
    setPlanilhaAplicadaNosItens(false);
  }, [linhasMateriais, linhasPessoal, linhasEquipamentos, linhasDespesasFixas, margemBaseStr, descontoStr]);

  // Sincronização dos 4 blocos com POST /orcamentos/calcular (contrato Backend 2)
  useEffect(() => {
    if (loadingDados || !temDados4Blocos) {
      setResumo4BlocosApi(null);
      return;
    }

    let cancelado = false;
    const timer = setTimeout(async () => {
      try {
        setCalculando4BlocosApi(true);
        const margemBase = parseFloat(margemBaseStr.replace(',', '.')) || 0;
        const desconto = parseFloat(descontoStr.replace(',', '.')) || 0;

        const materiaisValido = linhasMateriais
          .filter((l) => l.quantidadeHoras > 0 && l.descricao.trim())
          .map(({ referenciaId, descricao, quantidadeHoras, valorUnitario }) => ({
            referenciaId,
            descricao: descricao.trim(),
            horas: quantidadeHoras,
            valorHora: valorUnitario,
            quantidadeHoras,
            valorUnitario,
          }));

        const pessoalValido = linhasPessoal
          .filter((l) => l.quantidadeHoras > 0 && l.descricao.trim())
          .map(({ referenciaId, descricao, quantidadeHoras, valorUnitario }) => ({
            referenciaId,
            descricao: descricao.trim(),
            horas: quantidadeHoras,
            valorHora: valorUnitario,
            quantidadeHoras,
            valorUnitario,
          }));

        const equipamentosValido = linhasEquipamentos
          .filter((l) => l.quantidadeHoras > 0 && l.descricao.trim())
          .map(({ referenciaId, descricao, quantidadeHoras, valorUnitario }) => ({
            referenciaId,
            descricao: descricao.trim(),
            horas: quantidadeHoras,
            valorHora: valorUnitario,
            quantidadeHoras,
            valorUnitario,
          }));

        const despesasFixasValido = linhasDespesasFixas
          .filter((l) => l.quantidadeHoras > 0 && l.descricao.trim())
          .map(({ referenciaId, descricao, quantidadeHoras, valorUnitario }) => ({
            referenciaId,
            descricao: descricao.trim(),
            horas: quantidadeHoras,
            valorHora: valorUnitario,
            quantidadeHoras,
            valorUnitario,
          }));

        const resp = await orcamentoService.calcular({
          materiais: materiaisValido,
          pessoal: pessoalValido,
          equipamentos: equipamentosValido,
          despesasFixas: despesasFixasValido,
          margemBase,
          desconto,
        });

        // Aplica retorno oficial dos 4 blocos (evita zerar tela caso API responda 0 com dados locais válidos)
        const apiZerouIndevidamente = resp.valorFinal === 0 && resumo4BlocosLocal.valorFinal > 0;
        if (!cancelado && resp.valorFinal != null && !apiZerouIndevidamente) {
          const totalMaterialApi = resp.totalMaterial ?? resumo4BlocosLocal.totalMaterial;
          const totalPessoalApi = resp.totalPessoal ?? resumo4BlocosLocal.totalPessoal;
          const totalEquipApi = resp.totalEquipamentosFixas ?? resumo4BlocosLocal.totalEquipamentosFixas;
          const margemLiqApi = resp.margemLiquida ?? resumo4BlocosLocal.margemLiquida;
          setResumo4BlocosApi({
            ...resumo4BlocosLocal,
            totalMaterial: totalMaterialApi,
            totalPessoal: totalPessoalApi,
            totalEquipamentosFixas: totalEquipApi,
            margemLiquida: margemLiqApi,
            valorFinal: resp.valorFinal,
          });
        } else if (!cancelado) {
          setResumo4BlocosApi(null);
        }
      } catch {
        // Fallback para cálculo local com precisão de centavos
        if (!cancelado) setResumo4BlocosApi(null);
      } finally {
        if (!cancelado) setCalculando4BlocosApi(false);
      }
    }, 300);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [
    loadingDados,
    temDados4Blocos,
    linhasMateriais,
    linhasPessoal,
    linhasEquipamentos,
    linhasDespesasFixas,
    margemBaseStr,
    descontoStr,
    resumo4BlocosLocal,
  ]);

  const handleConverterParaMultiItem = () => {
    if (servicoSelecionado) {
      const ehMetragem = servicoSelecionado.tipoCalculo === 'METRAGEM';
      const l = ehMetragem ? parseFloat(largura.replace(',', '.')) || null : null;
      const a = ehMetragem ? parseFloat(altura.replace(',', '.')) || null : null;
      const valor = custoCalculadoRapido ?? 0;

      setItensProposta((prev) => [
        ...prev,
        {
          uid: gerarUid(),
          servicoId: servicoSelecionado.id,
          codigo: String(prev.length + 1).padStart(2, '0'),
          descricao: servicoSelecionado.nome,
          largura: l,
          altura: a,
          quantidade: 1,
          valorUnitario: arredondarCentavos(valor),
          valorTotal: arredondarCentavos(valor),
        },
      ]);
    }
    setModoCalculadora('COMPLETO');
    setPlanilhaExpandida(true);
  };

  const handleAplicarValorPlanilhaNosItens = (valorFinal: number) => {
    const veioDoModoRapido = modoCalculadora === 'RAPIDO';
    setModoCalculadora('COMPLETO');
    setPlanilhaAplicadaNosItens(true);
    setItensProposta((prev) => {
      if (prev.length === 0) {
        if (veioDoModoRapido && servicoSelecionado && custoCalculadoRapido != null) {
          const ehMetragem = servicoSelecionado.tipoCalculo === 'METRAGEM';
          const l = ehMetragem ? parseFloat(largura.replace(',', '.')) || null : null;
          const a = ehMetragem ? parseFloat(altura.replace(',', '.')) || null : null;
          const totalCombinado = arredondarCentavos(custoCalculadoRapido + valorFinal);
          return [
            {
              uid: gerarUid(),
              servicoId: servicoSelecionado.id,
              codigo: '01',
              descricao: servicoSelecionado.nome,
              largura: l,
              altura: a,
              quantidade: 1,
              valorUnitario: totalCombinado,
              valorTotal: totalCombinado,
              origemPlanilha4Blocos: false,
            },
          ];
        }
        return [
          {
            uid: gerarUid(),
            servicoId: null,
            codigo: '01',
            descricao: 'Projeto personalizado Dsilk',
            largura: null,
            altura: null,
            quantidade: 1,
            valorUnitario: arredondarCentavos(valorFinal),
            valorTotal: arredondarCentavos(valorFinal),
            origemPlanilha4Blocos: true,
          },
        ];
      }
      if (prev.length === 1) {
        const unico = prev[0];
        const qtd = unico.quantidade > 0 ? unico.quantidade : 1;
        if (!unico.servicoId) {
          const novoTotal = arredondarCentavos(valorFinal);
          return [
            {
              ...unico,
              valorUnitario: arredondarCentavos(novoTotal / qtd),
              valorTotal: novoTotal,
              origemPlanilha4Blocos: true,
            },
          ];
        }
        const novoTotal =
          !planilhaAplicadaNosItens && (Number(unico.valorTotal) || 0) > 0
            ? arredondarCentavos(Number(unico.valorTotal) + valorFinal)
            : arredondarCentavos(valorFinal);
        return [
          {
            ...unico,
            valorUnitario: arredondarCentavos(novoTotal / qtd),
            valorTotal: novoTotal,
            origemPlanilha4Blocos: false,
          },
        ];
      }
      const idxPlanilha = prev.findIndex((i) => i.origemPlanilha4Blocos);
      if (idxPlanilha >= 0) {
        return prev.map((it, idx) => {
          if (idx !== idxPlanilha) return it;
          const qtd = it.quantidade > 0 ? it.quantidade : 1;
          const novoTotal = arredondarCentavos(valorFinal);
          return {
            ...it,
            valorUnitario: arredondarCentavos(novoTotal / qtd),
            valorTotal: novoTotal,
          };
        });
      }
      // Se já houver múltiplos itens, adiciona um item dedicado da Planilha Interna
      return [
        ...prev,
        {
          uid: gerarUid(),
          servicoId: null,
          codigo: String(prev.length + 1).padStart(2, '0'),
          descricao: 'Módulo calculado via Planilha Interna (4 Blocos)',
          largura: null,
          altura: null,
          quantidade: 1,
          valorUnitario: arredondarCentavos(valorFinal),
          valorTotal: arredondarCentavos(valorFinal),
          origemPlanilha4Blocos: true,
        },
      ];
    });
  };

  const somenteLeitura = Boolean(orcamentoIdParam) && !statusPermiteEdicao(statusOrcamento);

  // Valor exibido no card principal de resumo (sempre idêntico ao valorFinal salvo em leitura e sem duplicar na edição)
  const valorTotalExibido: number | null = useMemo(() => {
    if (somenteLeitura && valorFinalRegistrado != null) {
      return valorFinalRegistrado;
    }
    if (modoCalculadora === 'COMPLETO') {
      if (planilhaAplicadaNosItens && totalItensComerciais > 0) {
        return totalItensComerciais;
      }
      if (itensProposta.length > 0 || temDados4Blocos) {
        return arredondarCentavos(
          totalItensBaseComerciais + (temDados4Blocos ? resumo4BlocosEfetivo.valorFinal : 0)
        );
      }
      return null;
    }
    if (temDados4Blocos) {
      return arredondarCentavos((custoCalculadoRapido ?? 0) + resumo4BlocosEfetivo.valorFinal);
    }
    return custoCalculadoRapido;
  }, [
    somenteLeitura,
    valorFinalRegistrado,
    modoCalculadora,
    planilhaAplicadaNosItens,
    itensProposta.length,
    totalItensComerciais,
    totalItensBaseComerciais,
    temDados4Blocos,
    resumo4BlocosEfetivo.valorFinal,
    custoCalculadoRapido,
  ]);

  const handleSalvar = async (comoRascunho: boolean) => {
    setErro(null);

    if (modoCalculadora === 'COMPLETO') {
      if (!comoRascunho && itensProposta.length === 0 && !temDados4Blocos) {
        setErro('Adicione ao menos um item comercial ou preencha a planilha de 4 blocos antes de registrar.');
        return;
      }
      const itemSemDescricao = itensProposta.find((i) => !i.descricao.trim());
      if (!comoRascunho && itemSemDescricao) {
        setErro('Preencha a descrição comercial de todos os itens da proposta.');
        return;
      }
    } else {
      if (!comoRascunho && !servicoId) {
        setErro('Selecione um serviço antes de registrar o orçamento.');
        return;
      }
      const ehMetragem = servicoSelecionado?.tipoCalculo === 'METRAGEM';
      const largNum = ehMetragem ? parseFloat(largura.replace(',', '.')) : null;
      const altNum = ehMetragem ? parseFloat(altura.replace(',', '.')) : null;
      if (!comoRascunho && ehMetragem && (!largNum || largNum <= 0 || !altNum || altNum <= 0)) {
        setErro('Para registrar um orçamento por metragem, informe largura e altura maiores que zero.');
        return;
      }
    }

    try {
      setSalvando(true);

      const ehMetragemRapido = servicoSelecionado?.tipoCalculo === 'METRAGEM';
      const largNumRapido = ehMetragemRapido ? parseFloat(largura.replace(',', '.')) : null;
      const altNumRapido = ehMetragemRapido ? parseFloat(altura.replace(',', '.')) : null;

      // Em Modo Completo, só vincula servicoId se algum item comercial realmente possuir serviço de catálogo
      const primeiroServicoItem = itensProposta.find((i) => i.servicoId)?.servicoId ?? null;
      const servicoIdFinal =
        modoCalculadora === 'COMPLETO'
          ? primeiroServicoItem
          : servicoId
          ? Number(servicoId)
          : null;

      const custosInternosPayload: CustoInternoOrcamento[] = [
        ...linhasMateriais,
        ...linhasPessoal,
        ...linhasEquipamentos,
        ...linhasDespesasFixas,
      ].map(({ tipo, referenciaId, descricao, quantidadeHoras, valorUnitario, valorTotal }) => ({
        tipo,
        referenciaId: referenciaId ?? null,
        descricao,
        quantidadeHoras,
        valorUnitario,
        valorTotal,
      }));

      const statusFinal: StatusOrcamento = comoRascunho
        ? 'RASCUNHO'
        : statusOrcamento === 'RASCUNHO'
        ? 'AGUARDANDO'
        : statusOrcamento;

      const materiaisPayload = linhasMateriais
        .filter((l) => l.quantidadeHoras > 0 && l.descricao.trim())
        .map(({ referenciaId, descricao, quantidadeHoras, valorUnitario }) => ({
          referenciaId,
          descricao: descricao.trim(),
          horas: quantidadeHoras,
          valorHora: valorUnitario,
          quantidadeHoras,
          valorUnitario,
        }));

      const pessoalPayload = linhasPessoal
        .filter((l) => l.quantidadeHoras > 0 && l.descricao.trim())
        .map(({ referenciaId, descricao, quantidadeHoras, valorUnitario }) => ({
          referenciaId,
          descricao: descricao.trim(),
          horas: quantidadeHoras,
          valorHora: valorUnitario,
          quantidadeHoras,
          valorUnitario,
        }));

      const equipamentosPayload = linhasEquipamentos
        .filter((l) => l.quantidadeHoras > 0 && l.descricao.trim())
        .map(({ referenciaId, descricao, quantidadeHoras, valorUnitario }) => ({
          referenciaId,
          descricao: descricao.trim(),
          horas: quantidadeHoras,
          valorHora: valorUnitario,
          quantidadeHoras,
          valorUnitario,
        }));

      const despesasFixasPayload = linhasDespesasFixas
        .filter((l) => l.quantidadeHoras > 0 && l.descricao.trim())
        .map(({ referenciaId, descricao, quantidadeHoras, valorUnitario }) => ({
          referenciaId,
          descricao: descricao.trim(),
          horas: quantidadeHoras,
          valorHora: valorUnitario,
          quantidadeHoras,
          valorUnitario,
        }));

      const itensPayload =
        modoCalculadora === 'COMPLETO' && itensProposta.length > 0
          ? itensProposta.map(
              ({
                servicoId: sId,
                codigo,
                descricao,
                largura: l,
                altura: a,
                quantidade,
                valorUnitario,
                valorTotal,
                origemPlanilha4Blocos,
              }) => ({
                servicoId: sId ?? null,
                codigo: codigo?.trim() || undefined,
                descricao: descricao.trim(),
                largura: l ?? null,
                altura: a ?? null,
                quantidade,
                valorUnitario,
                valorTotal,
                ...(origemPlanilha4Blocos ? { origemPlanilha4Blocos: true } : {}),
              })
            )
          : undefined;

      const payload: CriarOrcamentoPayload = {
        rascunho: comoRascunho,
        status: statusFinal,
        numero: numeroProposta.trim() || null,
        clienteId: clienteId ? Number(clienteId) : null,
        servicoId: servicoIdFinal,
        largura:
          modoCalculadora === 'RAPIDO' && ehMetragemRapido && largNumRapido && largNumRapido > 0
            ? largNumRapido
            : itensProposta[0]?.largura ?? null,
        altura:
          modoCalculadora === 'RAPIDO' && ehMetragemRapido && altNumRapido && altNumRapido > 0
            ? altNumRapido
            : itensProposta[0]?.altura ?? null,
        validadeAte: validadeAte || null,
        condicaoPagamento: condicaoPagamento.trim() || null,
        prazoEntrega: prazoEntrega.trim() || null,
        observacoes: observacoes.trim() || null,
        custoMateriais: temDados4Blocos ? resumo4BlocosEfetivo.totalMaterial : null,
        custoPessoal: temDados4Blocos ? resumo4BlocosEfetivo.totalPessoal : null,
        custoEquipamentosFixas: temDados4Blocos ? resumo4BlocosEfetivo.totalEquipamentosFixas : null,
        margemBase: temDados4Blocos ? resumo4BlocosEfetivo.margemBase : null,
        desconto: temDados4Blocos ? resumo4BlocosEfetivo.desconto : null,
        custoTotal: valorTotalExibido,
        ...(itensPayload ? { itens: itensPayload } : {}),
        ...(materiaisPayload.length > 0 ? { materiais: materiaisPayload } : {}),
        ...(pessoalPayload.length > 0 ? { pessoal: pessoalPayload } : {}),
        ...(equipamentosPayload.length > 0 ? { equipamentos: equipamentosPayload } : {}),
        ...(despesasFixasPayload.length > 0 ? { despesasFixas: despesasFixasPayload } : {}),
        custosInternos: custosInternosPayload,
      };

      if (orcamentoIdParam) {
        await orcamentoService.atualizar(orcamentoIdParam, payload);
        setSucesso(
          comoRascunho
            ? `Rascunho #${orcamentoIdParam} atualizado com sucesso!`
            : `Orçamento #${orcamentoIdParam} atualizado (${STATUS_ORCAMENTO_META[statusFinal].rotulo})!`
        );
      } else {
        const criado = await orcamentoService.criar(payload);
        setSucesso(
          comoRascunho
            ? `Rascunho #${criado.id} salvo com sucesso!`
            : `Orçamento #${criado.id} registrado com sucesso!`
        );
      }

      setTimeout(() => {
        navigate('/budgets');
      }, 1000);
    } catch (err) {
      setErro(getApiErrorMessage(err, 'Falha ao salvar orçamento. Verifique os dados informados.'));
    } finally {
      setSalvando(false);
    }
  };

  const handleCadastrarClienteRapido = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoClienteNome.trim()) {
      setErroModalCliente('O nome do cliente é obrigatório.');
      return;
    }

    try {
      setSalvandoCliente(true);
      setErroModalCliente(null);
      const novo = await clienteService.cadastrar({
        nome: novoClienteNome.trim(),
        telefone: novoClienteTelefone.trim() || undefined,
        email: novoClienteEmail.trim() || undefined,
      });

      setClientes([...clientes, novo]);
      setClienteId(novo.id);
      setModalClienteAberto(false);
      setNovoClienteNome('');
      setNovoClienteTelefone('');
      setNovoClienteEmail('');
    } catch (err) {
      setErroModalCliente(getApiErrorMessage(err, 'Erro ao cadastrar cliente.'));
    } finally {
      setSalvandoCliente(false);
    }
  };

  const servicosExibidos = servicos.filter((s) =>
    filtroTipoServico === 'TODOS' ? true : s.tipoCalculo === filtroTipoServico
  );

  const handleDuplicarComoNovo = () => {
    duplicandoRef.current = true;
    setValorFinalRegistrado(null);
    setResumoSalvoBackend(null);
    setNumeroProposta('');
    setStatusOrcamento('AGUARDANDO');
    setErro(null);
    setSucesso('Orçamento duplicado! Ajuste os dados e clique em "Registrar Orçamento" para salvar como nova proposta.');
    navigate('/budgets/new', { replace: true });
  };

  const largNum = parseFloat(largura.replace(',', '.')) || 0;
  const altNum = parseFloat(altura.replace(',', '.')) || 0;
  const areaCalculadaM2 = largNum > 0 && altNum > 0 ? largNum * altNum : 0;

  const itensComposicao = servicoDetalhado?.itens || [];
  const subtotalMateriaisComposicao = itensComposicao.reduce(
    (acc, item) => acc + item.quantidade * (item.material?.custo || 0),
    0
  );
  const custoMaoDeObraComposicao =
    (servicoDetalhado?.tempoOperacaoHoras || 0) * (servicoDetalhado?.custoHoraOperacao || 0);

  const propostaFallbackMemo = useMemo<PropostaCliente>(() => {
    const totalAlvo = valorTotalExibido ?? 0;
    let itensPreview =
      modoCalculadora === 'COMPLETO' && itensProposta.length > 0
        ? itensProposta
        : [
            {
              codigo: servicoSelecionado ? `S${String(servicoSelecionado.id).padStart(2, '0')}` : '01',
              descricao: servicoSelecionado?.nome || 'Serviço gráfico personalizado',
              largura: largNum || null,
              altura: altNum || null,
              quantidade: 1,
              valorUnitario: totalAlvo,
              valorTotal: totalAlvo,
            },
          ];

    // Se houver diferença entre a soma dos itens em edição e o total da proposta (ex.: 4 blocos ainda não aplicados),
    // rateia proporcionalmente exatamente como o backend (RateioVenda) para que os itens do PDF fechem com o TOTAL.
    if (
      modoCalculadora === 'COMPLETO' &&
      itensProposta.length > 0 &&
      totalAlvo > 0 &&
      Math.abs(totalItensComerciais - totalAlvo) > 0.009
    ) {
      const pesos = itensProposta.map((it) => (Number(it.valorTotal) > 0 ? Number(it.valorTotal) : 1));
      const somaPesos = pesos.reduce((acc, p) => acc + p, 0);
      let acumulado = 0;
      itensPreview = itensProposta.map((it, idx) => {
        const parte =
          idx < itensProposta.length - 1
            ? arredondarCentavos((totalAlvo * pesos[idx]) / somaPesos)
            : arredondarCentavos(totalAlvo - acumulado);
        acumulado = arredondarCentavos(acumulado + parte);
        const qtd = it.quantidade > 0 ? it.quantidade : 1;
        return {
          ...it,
          valorUnitario: arredondarCentavos(parte / qtd),
          valorTotal: parte,
        };
      });
    }

    return {
      id: orcamentoIdParam ? Number(orcamentoIdParam) : 0,
      numero: numeroProposta.trim() || null,
      status: statusOrcamento,
      criadoEm: new Date().toISOString(),
      validadeAte: validadeAte || null,
      condicaoPagamento: condicaoPagamento.trim() || null,
      prazoEntrega: prazoEntrega.trim() || null,
      observacoes: observacoes.trim() || null,
      custoTotal: totalAlvo,
      total: totalAlvo,
      cliente: clienteSelecionado || null,
      servico: servicoSelecionado || null,
      largura: largNum || null,
      altura: altNum || null,
      itens: itensPreview,
    };
  }, [
      orcamentoIdParam,
      numeroProposta,
      statusOrcamento,
      validadeAte,
      condicaoPagamento,
      prazoEntrega,
      observacoes,
      valorTotalExibido,
      clienteSelecionado,
      servicoSelecionado,
      largNum,
      altNum,
      modoCalculadora,
      itensProposta,
      totalItensComerciais,
    ]
  );

  return (
    <DashboardLayout activeMenu="Orçamentos">
      {/* Cabeçalho */}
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
          <div className="category-breadcrumb">CALCULADORA DE PROPOSTAS</div>
          <h1 className="page-main-title">
            {orcamentoIdParam
              ? somenteLeitura
                ? `Visualizar Orçamento #${orcamentoIdParam}`
                : `Concluir Rascunho #${orcamentoIdParam}`
              : 'Novo Orçamento'}
          </h1>
          <p className="page-main-subtitle" style={{ marginBottom: 0 }}>
            {somenteLeitura
              ? 'Proposta já registrada. Visualize os detalhes, emita o PDF ou duplique para gerar uma nova versão.'
              : 'Faça um orçamento rápido por serviço ou monte propostas completas com múltiplos itens e planilha interna em 4 blocos.'}
          </p>
        </div>

        <button
          type="button"
          className="btn-outline-figma"
          onClick={() => navigate('/budgets')}
        >
          <ArrowLeft size={16} />
          Voltar para Orçamentos
        </button>
      </div>

      {somenteLeitura && (
        <div
          style={{
            backgroundColor: '#EFF6FF',
            color: '#1E3A8A',
            padding: '0.95rem 1.25rem',
            borderRadius: '10px',
            marginBottom: '1.35rem',
            border: '1px solid #BFDBFE',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.85rem',
            fontSize: '0.86rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Lock size={17} style={{ flexShrink: 0 }} />
            <span>
              Orçamento em status <strong>{STATUS_ORCAMENTO_META[statusOrcamento].rotulo}</strong> é somente visualização (não pode ser alterado após registrado).
            </span>
          </div>
          <button
            type="button"
            className="btn-dark"
            style={{ padding: '0.45rem 0.9rem', fontSize: '0.8rem' }}
            onClick={handleDuplicarComoNovo}
          >
            <Copy size={14} />
            Duplicar como Novo Orçamento
          </button>
        </div>
      )}

      {/* Alternador de Modo: Rápido vs Proposta Completa (oculto em visualização somente leitura) */}
      {!somenteLeitura && (
        <div className="toggle-group" style={{ marginBottom: '1.35rem', alignItems: 'center' }}>
          <button
            type="button"
            className={`toggle-pill ${modoCalculadora === 'RAPIDO' ? 'active' : ''}`}
            onClick={() => setModoCalculadora('RAPIDO')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
          >
            <Zap size={15} />
            Modo Rápido (Serviço Único)
          </button>
          <button
            type="button"
            className={`toggle-pill ${modoCalculadora === 'COMPLETO' ? 'active' : ''}`}
            onClick={() => {
              setModoCalculadora('COMPLETO');
              setPlanilhaExpandida(true);
            }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
          >
            <FileSpreadsheet size={15} />
            Proposta Completa (Múltiplos Itens + 4 Blocos)
          </button>
          <HelpTooltip
            titulo="Quando usar Modo Rápido ou Proposta Completa?"
            descricao="Use o Modo Rápido para calcular um único serviço do catálogo por m² ou ficha técnica. Use a Proposta Completa para orçamentos com vários itens/módulos e composição interna de custos em 4 blocos."
            formula="Modo Rápido: 1 serviço automático  |  Completo: Múltiplos Itens + Planilha 4 Blocos"
            exemplo="Banner avulso → Modo Rápido. Fachada completa com ACM + adesivos + instalação → Proposta Completa."
          />
        </div>
      )}

      {sucesso && (
        <div
          style={{
            backgroundColor: '#dcfce7',
            color: '#15803d',
            padding: '1rem 1.25rem',
            borderRadius: '8px',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            border: '1px solid #bbf7d0',
            fontWeight: 600,
          }}
        >
          <CheckCircle size={20} />
          <span>{sucesso}</span>
        </div>
      )}

      {erro && (
        <div
          style={{
            backgroundColor: '#fee2e2',
            color: '#b91c1c',
            padding: '1rem 1.25rem',
            borderRadius: '8px',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            border: '1px solid #fca5a5',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <AlertCircle size={20} style={{ flexShrink: 0 }} />
            <span>{erro}</span>
          </div>
          <button
            type="button"
            aria-label="Dispensar mensagem de erro"
            onClick={() => setErro(null)}
            style={{ background: 'none', border: 'none', color: '#b91c1c', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {loadingDados ? (
        <div className="dashboard-card" style={{ padding: '3.5rem', textAlign: 'center', color: '#64748B' }}>
          <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 1rem auto' }} />
          <p style={{ margin: 0, fontWeight: 500 }}>Carregando catálogo de serviços, clientes e recursos...</p>
        </div>
      ) : (
        <div className="budget-calculator-grid">
          {/* Coluna Esquerda */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
            {modoCalculadora === 'RAPIDO' ? (
              <>
                {/* PASSO 1: Escolha o Serviço */}
                <div className="dashboard-card" style={{ padding: '1.5rem 1.75rem' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.75rem',
                      marginBottom: '1.15rem',
                    }}
                  >
                    <div className="step-header" style={{ marginBottom: 0 }}>
                      <div className="step-number-badge">1</div>
                      <div>
                        <h3 className="step-title">Escolha o Serviço</h3>
                        <p className="step-subtitle">Clique em um serviço abaixo para selecioná-lo</p>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => setFiltroTipoServico('TODOS')}
                        className={filtroTipoServico === 'TODOS' ? 'btn-dark' : 'btn-outline-figma'}
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                      >
                        Todos ({servicos.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setFiltroTipoServico('METRAGEM')}
                        className={filtroTipoServico === 'METRAGEM' ? 'btn-dark' : 'btn-outline-figma'}
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                      >
                        Por Metragem (m²)
                      </button>
                      <button
                        type="button"
                        onClick={() => setFiltroTipoServico('COMPOSICAO')}
                        className={filtroTipoServico === 'COMPOSICAO' ? 'btn-dark' : 'btn-outline-figma'}
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                      >
                        Por Composição
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                      gap: '0.75rem',
                    }}
                  >
                    {servicosExibidos.map((srv) => {
                      const ativo = Number(servicoId) === srv.id;
                      const ehMetragem = srv.tipoCalculo === 'METRAGEM';
                      return (
                        <button
                          key={srv.id}
                          type="button"
                          disabled={somenteLeitura}
                          onClick={() => !somenteLeitura && setServicoId(srv.id)}
                          style={{
                            textAlign: 'left',
                            padding: '0.9rem 1rem',
                            borderRadius: '10px',
                            border: ativo ? '2px solid #009FE3' : '1px solid #E2E8F0',
                            backgroundColor: ativo ? '#F0F9FF' : '#FFFFFF',
                            cursor: somenteLeitura ? 'default' : 'pointer',
                            opacity: somenteLeitura && !ativo ? 0.55 : 1,
                            transition: 'all 0.15s ease',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: '0.5rem',
                            boxShadow: ativo ? '0 4px 12px rgba(0, 159, 227, 0.12)' : 'none',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0F172A' }}>
                              {srv.nome}
                            </span>
                            {ativo && (
                              <span
                                style={{
                                  width: '20px',
                                  height: '20px',
                                  borderRadius: '50%',
                                  backgroundColor: '#009FE3',
                                  color: '#FFFFFF',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0,
                                }}
                              >
                                <Check size={12} />
                              </span>
                            )}
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
                            <span
                              className={`badge ${ehMetragem ? 'badge-cyan' : 'badge-magenta'}`}
                              style={{ fontSize: '0.68rem' }}
                            >
                              {ehMetragem ? 'Por Metragem (m²)' : 'Por Composição'}
                            </span>
                            {ehMetragem && srv.material && (
                              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>
                                {formatarMoeda(srv.material.custo)}/m²
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* PASSO 2: Medidas ou Ficha Técnica */}
                <div className="dashboard-card" style={{ padding: '1.5rem 1.75rem' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: '0.75rem',
                      marginBottom: '1.15rem',
                    }}
                  >
                    <div className="step-header" style={{ marginBottom: 0 }}>
                      <div className="step-number-badge">2</div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                          <h3 className="step-title">
                            {servicoSelecionado?.tipoCalculo === 'METRAGEM'
                              ? 'Informe as Dimensões em Metros'
                              : 'Ficha Técnica da Composição'}
                          </h3>
                          {servicoSelecionado?.tipoCalculo === 'METRAGEM' ? (
                            <HelpTooltip
                              titulo="Como funciona o Cálculo por Metragem (m²)"
                              descricao="Multiplica a largura pela altura (em metros) para encontrar a área total em m², e multiplica essa área pelo custo por m² do material vinculado ao serviço."
                              formula="Custo Total = Largura (m) × Altura (m) × Custo do Material (R$/m²)"
                              exemplo="2,0m × 1,5m = 3,00 m² × R$ 18,00/m² = R$ 54,00"
                            />
                          ) : (
                            <HelpTooltip
                              titulo="Como funciona o Cálculo por Composição"
                              descricao="Soma o custo de cada insumo configurado na ficha técnica do serviço (quantidade × custo unitário) com o valor do tempo de operação/mão de obra."
                              formula="Custo Total = Σ (Qtd. Insumo × Custo Unit.) + (Horas Operação × R$/h)"
                              exemplo="Insumos R$ 17,00 + Operação (0,7h × R$ 38/h = R$ 26,60) = R$ 43,60"
                            />
                          )}
                        </div>
                        <p className="step-subtitle">
                          {servicoSelecionado?.tipoCalculo === 'METRAGEM'
                            ? 'O custo é calculado automaticamente multiplicando Largura × Altura × Custo do Material por m².'
                            : 'Serviço calculado pela soma dos materiais da ficha técnica mais o tempo de operação.'}
                        </p>
                      </div>
                    </div>

                    {servicoSelecionado && !somenteLeitura && (
                      <button
                        type="button"
                        className="btn-outline-figma"
                        style={{ padding: '0.38rem 0.75rem', fontSize: '0.76rem' }}
                        onClick={handleConverterParaMultiItem}
                        title="Leva este serviço para o modo de múltiplos itens para combinar com outros produtos"
                      >
                        <Plus size={14} /> Adicionar como Item em Proposta Múltipla
                      </button>
                    )}
                  </div>

                  {!servicoSelecionado ? (
                    <div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748B', fontSize: '0.9rem' }}>
                      Selecione um serviço no Passo 1 acima para configurar o cálculo.
                    </div>
                  ) : servicoSelecionado.tipoCalculo === 'METRAGEM' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                      <div
                        style={{
                          backgroundColor: '#F8FAFC',
                          border: '1px solid #E2E8F0',
                          borderRadius: '8px',
                          padding: '0.85rem 1rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '0.5rem',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: '#334155' }}>
                          <Ruler size={17} color="#009FE3" />
                          <span>
                            Material do serviço:{' '}
                            <strong style={{ color: '#0F172A' }}>
                              {servicoSelecionado.material?.nome || 'Não vinculado'}
                            </strong>
                          </span>
                        </div>
                        {servicoSelecionado.material && (
                          <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#0284C7' }}>
                            {formatarMoeda(servicoSelecionado.material.custo)} por {servicoSelecionado.material.unidadeMedida}
                          </span>
                        )}
                      </div>

                      {!somenteLeitura && (
                        <div>
                          <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#64748B', marginBottom: '0.45rem', textTransform: 'uppercase' }}>
                            Tamanhos frequentes (clique para preencher):
                          </span>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                            {MEDIDAS_RAPIDAS.map((m) => {
                              const selecionado = largura === m.largura && altura === m.altura;
                              return (
                                <button
                                  key={m.rotulo}
                                  type="button"
                                  onClick={() => {
                                    setLargura(m.largura);
                                    setAltura(m.altura);
                                  }}
                                  style={{
                                    padding: '0.4rem 0.75rem',
                                    borderRadius: '999px',
                                    fontSize: '0.78rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    border: selecionado ? '1.5px solid #009FE3' : '1px solid #CBD5E1',
                                    backgroundColor: selecionado ? '#E0F2FE' : '#FFFFFF',
                                    color: selecionado ? '#0284C7' : '#334155',
                                  }}
                                >
                                  {m.rotulo}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="dimensions-input-grid">
                        <div>
                          <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#0F172A', marginBottom: '0.35rem' }}>
                            Largura (metros) *
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            placeholder="Ex: 2.0"
                            className="header-search"
                            disabled={somenteLeitura}
                            style={{ width: '100%', paddingLeft: '0.85rem', backgroundColor: somenteLeitura ? '#F8FAFC' : '#FFFFFF', fontSize: '1rem', fontWeight: 600 }}
                            value={largura}
                            onChange={(e) => setLargura(e.target.value)}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#0F172A', marginBottom: '0.35rem' }}>
                            Altura (metros) *
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            placeholder="Ex: 1.5"
                            className="header-search"
                            disabled={somenteLeitura}
                            style={{ width: '100%', paddingLeft: '0.85rem', backgroundColor: somenteLeitura ? '#F8FAFC' : '#FFFFFF', fontSize: '1rem', fontWeight: 600 }}
                            value={altura}
                            onChange={(e) => setAltura(e.target.value)}
                          />
                        </div>

                        <div
                          style={{
                            backgroundColor: '#F0F9FF',
                            border: '1px solid #BAE6FD',
                            borderRadius: '8px',
                            padding: '0.6rem 0.85rem',
                            textAlign: 'center',
                          }}
                        >
                          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#0369A1', textTransform: 'uppercase' }}>
                            Área Total
                          </div>
                          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A' }}>
                            {areaCalculadaM2.toFixed(2)} m²
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div>
                      {loadingDetalheServico ? (
                        <div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748B', fontSize: '0.875rem' }}>
                          Carregando ficha técnica da composição...
                        </div>
                      ) : itensComposicao.length === 0 ? (
                        <div
                          style={{
                            backgroundColor: '#FFFBEB',
                            color: '#92400E',
                            padding: '1rem 1.15rem',
                            borderRadius: '8px',
                            border: '1px solid #FDE68A',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '1rem',
                            flexWrap: 'wrap',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.875rem' }}>
                            <Layers size={18} style={{ flexShrink: 0 }} />
                            <span>Este serviço por composição ainda não possui materiais cadastrados na ficha técnica.</span>
                          </div>
                          <button
                            type="button"
                            className="btn-dark"
                            style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem' }}
                            onClick={() => navigate('/services')}
                          >
                            Configurar em Serviços →
                          </button>
                        </div>
                      ) : (
                        <div style={{ border: '1px solid #E2E8F0', borderRadius: '8px', overflow: 'hidden' }}>
                          <table className="dashboard-table" style={{ margin: 0 }}>
                            <thead>
                              <tr>
                                <th>Insumo / Material</th>
                                <th>Quantidade</th>
                                <th>Custo Unit.</th>
                                <th style={{ textAlign: 'right' }}>Subtotal</th>
                              </tr>
                            </thead>
                            <tbody>
                              {itensComposicao.map((item, idx) => {
                                const custoUnit = item.material?.custo || 0;
                                const sub = item.quantidade * custoUnit;
                                return (
                                  <tr key={item.id || idx}>
                                    <td style={{ fontWeight: 600 }}>{item.material?.nome || `Material #${item.materialId}`}</td>
                                    <td>
                                      {item.quantidade} {item.material?.unidadeMedida || 'un'}
                                    </td>
                                    <td>{formatarMoeda(custoUnit)}</td>
                                    <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatarMoeda(sub)}</td>
                                  </tr>
                                );
                              })}
                              {custoMaoDeObraComposicao > 0 && (
                                <tr style={{ backgroundColor: '#F8FAFC' }}>
                                  <td colSpan={3} style={{ fontSize: '0.825rem', color: '#475569' }}>
                                    Tempo de operação ({servicoDetalhado?.tempoOperacaoHoras}h × {formatarMoeda(servicoDetalhado?.custoHoraOperacao || 0)}/h)
                                  </td>
                                  <td style={{ textAlign: 'right', fontWeight: 600 }}>
                                    {formatarMoeda(custoMaoDeObraComposicao)}
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* MODO COMPLETO: Múltiplos Itens / Módulos */
              <BudgetItemsEditor
                itens={itensProposta}
                servicosCatalogo={servicos}
                onChangeItens={setItensProposta}
                somenteLeitura={somenteLeitura}
              />
            )}

            {/* PLANILHA INTERNA DE CUSTOS (4 BLOCOS DSILK) */}
            <CostBlocksPanel
              expandido={planilhaExpandida}
              onToggleExpandido={() => setPlanilhaExpandida((v) => !v)}
              materiaisCatalogo={materiaisCatalogo}
              colaboradoresCatalogo={colaboradoresCatalogo}
              equipamentosCatalogo={equipamentosCatalogo}
              despesasFixasCatalogo={despesasFixasCatalogo}
              linhasMateriais={linhasMateriais}
              linhasPessoal={linhasPessoal}
              linhasEquipamentos={linhasEquipamentos}
              linhasDespesasFixas={linhasDespesasFixas}
              margemBaseStr={margemBaseStr}
              descontoStr={descontoStr}
              resumo={somenteLeitura && resumoSalvoBackend ? resumoSalvoBackend : resumo4BlocosEfetivo}
              calculandoApi={calculando4BlocosApi}
              api4BlocosAtiva={Boolean(resumo4BlocosApi)}
              onChangeMateriais={setLinhasMateriais}
              onChangePessoal={setLinhasPessoal}
              onChangeEquipamentos={setLinhasEquipamentos}
              onChangeDespesasFixas={setLinhasDespesasFixas}
              onChangeMargemBase={setMargemBaseStr}
              onChangeDesconto={setDescontoStr}
              onAplicarValorNosItens={handleAplicarValorPlanilhaNosItens}
              somenteLeitura={somenteLeitura}
            />

            {/* CONDIÇÕES COMERCIAIS DA PROPOSTA */}
            <div className="dashboard-card" style={{ padding: '1.5rem 1.75rem' }}>
              <div className="step-header">
                <div className="step-number-badge">
                  <FileText size={14} />
                </div>
                <div>
                  <h3 className="step-title">Condições Comerciais da Proposta</h3>
                  <p className="step-subtitle">
                    Informações exibidas ao cliente na proposta comercial (validade, pagamento, prazo e status).
                  </p>
                </div>
              </div>

              <div className="dimensions-input-grid" style={{ marginBottom: '0.9rem' }}>
                <div>
                  <label className="cost-field-label">Nº da Proposta (Opcional)</label>
                  <input
                    type="text"
                    className="header-search"
                    disabled={somenteLeitura}
                    style={{ width: '100%', paddingLeft: '0.85rem', backgroundColor: somenteLeitura ? '#F8FAFC' : '#FFFFFF' }}
                    value={numeroProposta}
                    onChange={(e) => setNumeroProposta(e.target.value)}
                    placeholder="Ex: 2911/1 (ou automático)"
                  />
                </div>
                <div>
                  <label className="cost-field-label">Status Comercial / Produção</label>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.48rem 0.85rem',
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      backgroundColor: '#F8FAFC',
                      minHeight: '38px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        padding: '0.18rem 0.6rem',
                        borderRadius: '999px',
                        backgroundColor: STATUS_ORCAMENTO_META[statusOrcamento].corFundo,
                        color: STATUS_ORCAMENTO_META[statusOrcamento].corTexto,
                        border: `1px solid ${STATUS_ORCAMENTO_META[statusOrcamento].corBorda}`,
                      }}
                    >
                      {STATUS_ORCAMENTO_META[statusOrcamento].rotulo}
                    </span>
                    <span style={{ fontSize: '0.73rem', color: '#64748B' }}>
                      {somenteLeitura ? 'Altere o avanço na lista de Orçamentos' : 'Definido ao registrar ou salvar rascunho'}
                    </span>
                  </div>
                </div>
                <div>
                  <label className="cost-field-label">Validade até</label>
                  <input
                    type="date"
                    className="header-search"
                    disabled={somenteLeitura}
                    style={{ width: '100%', paddingLeft: '0.85rem', backgroundColor: somenteLeitura ? '#F8FAFC' : '#FFFFFF' }}
                    value={validadeAte}
                    onChange={(e) => setValidadeAte(e.target.value)}
                  />
                </div>
              </div>

              <div className="commercial-two-col" style={{ marginBottom: '0.9rem' }}>
                <div>
                  <label className="cost-field-label">Condições de Pagamento</label>
                  <input
                    type="text"
                    className="header-search"
                    disabled={somenteLeitura}
                    style={{ width: '100%', paddingLeft: '0.85rem', backgroundColor: somenteLeitura ? '#F8FAFC' : '#FFFFFF' }}
                    value={condicaoPagamento}
                    onChange={(e) => setCondicaoPagamento(e.target.value)}
                    placeholder="Ex: 50% entrada / 50% na entrega"
                  />
                </div>
                <div>
                  <label className="cost-field-label">Prazo de Entrega</label>
                  <input
                    type="text"
                    className="header-search"
                    disabled={somenteLeitura}
                    style={{ width: '100%', paddingLeft: '0.85rem', backgroundColor: somenteLeitura ? '#F8FAFC' : '#FFFFFF' }}
                    value={prazoEntrega}
                    onChange={(e) => setPrazoEntrega(e.target.value)}
                    placeholder="Ex: 10 dias úteis após aprovação"
                  />
                </div>
              </div>

              <div>
                <label className="cost-field-label">Observações Comerciais</label>
                <textarea
                  rows={2}
                  className="header-search"
                  disabled={somenteLeitura}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    backgroundColor: somenteLeitura ? '#F8FAFC' : '#FFFFFF',
                    height: 'auto',
                    resize: somenteLeitura ? 'none' : 'vertical',
                    fontFamily: 'inherit',
                  }}
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  placeholder="Ex: Instalação inclusa em horário comercial. Garantia de 12 meses para estrutura metálica."
                />
              </div>
            </div>

            {/* CLIENTE (OPCIONAL) */}
            <div className="dashboard-card" style={{ padding: '1.5rem 1.75rem' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  marginBottom: '1rem',
                }}
              >
                <div className="step-header" style={{ marginBottom: 0 }}>
                  <div className="step-number-badge">3</div>
                  <div>
                    <h3 className="step-title">Cliente (Opcional)</h3>
                    <p className="step-subtitle">
                      Associe a um cliente cadastrado ou mantenha como orçamento avulso.
                    </p>
                  </div>
                </div>

                {!somenteLeitura && (
                  <button
                    type="button"
                    className="btn-outline-figma"
                    onClick={() => setModalClienteAberto(true)}
                    style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                  >
                    <UserPlus size={15} />
                    + Cadastrar Novo Cliente
                  </button>
                )}
              </div>

              <select
                className="header-search"
                disabled={somenteLeitura}
                style={{ width: '100%', paddingLeft: '0.85rem', backgroundColor: somenteLeitura ? '#F8FAFC' : '#FFFFFF', appearance: 'auto', fontSize: '0.92rem' }}
                value={clienteId}
                onChange={(e) => setClienteId(e.target.value ? Number(e.target.value) : '')}
              >
                <option value="">Sem cliente vinculado (Orçamento avulso)</option>
                {clientes.map((cli) => (
                  <option key={cli.id} value={cli.id}>
                    {cli.nome} {cli.telefone ? `— ${cli.telefone}` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Coluna Direita: Resumo em Tempo Real e Ações */}
          <div style={{ position: 'sticky', top: '1.5rem' }}>
            <div className="proposal-summary-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                <div className="proposal-summary-tag" style={{ marginBottom: 0 }}>RESUMO DO ORÇAMENTO</div>
                <HelpTooltip
                  titulo="Como o Valor Total é composto"
                  descricao="No Modo Rápido, o valor vem do cálculo automático do serviço (m² ou composição). Na Proposta Completa, exibe a soma dos itens comerciais (ou o Valor Final da Planilha de 4 Blocos quando ainda não há itens)."
                  formula="Proposta = Σ Itens Comerciais  (Custos internos ficam ocultos ao cliente)"
                  alinhamento="right"
                  temaEscuro
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.85rem' }}>
                <h2 className="proposal-summary-title" style={{ margin: 0 }}>
                  {numeroProposta.trim()
                    ? `Proposta ${numeroProposta.trim()}`
                    : orcamentoIdParam
                    ? `Proposta #${String(orcamentoIdParam).padStart(4, '0')}`
                    : 'Nova Proposta'}
                </h2>
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    padding: '0.2rem 0.55rem',
                    borderRadius: '999px',
                    backgroundColor: STATUS_ORCAMENTO_META[statusOrcamento].corFundo,
                    color: STATUS_ORCAMENTO_META[statusOrcamento].corTexto,
                  }}
                >
                  {STATUS_ORCAMENTO_META[statusOrcamento].rotulo}
                </span>
              </div>

              <div className="proposal-summary-client-label">CLIENTE</div>
              <div className="proposal-summary-client-name">
                {clienteSelecionado?.nome || 'Orçamento avulso (Sem cliente)'}
              </div>

              <div className="proposal-divider"></div>

              {modoCalculadora === 'RAPIDO' ? (
                <>
                  <div className="proposal-item-row">
                    <span style={{ color: '#94A3B8' }}>Serviço</span>
                    <span style={{ fontWeight: 600, textAlign: 'right' }}>
                      {servicoSelecionado?.nome || 'Não selecionado'}
                    </span>
                  </div>
                  <div className="proposal-item-row">
                    <span style={{ color: '#94A3B8' }}>Tipo de cálculo</span>
                    <span style={{ fontWeight: 600 }}>
                      {servicoSelecionado?.tipoCalculo === 'METRAGEM'
                        ? 'Por Metragem (m²)'
                        : servicoSelecionado?.tipoCalculo === 'COMPOSICAO'
                        ? 'Por Composição'
                        : '—'}
                    </span>
                  </div>
                  {servicoSelecionado?.tipoCalculo === 'METRAGEM' ? (
                    <>
                      <div className="proposal-item-row">
                        <span style={{ color: '#94A3B8' }}>Dimensões</span>
                        <span style={{ fontWeight: 600 }}>
                          {largNum > 0 && altNum > 0
                            ? `${largNum}m × ${altNum}m (${areaCalculadaM2.toFixed(2)} m²)`
                            : 'Informe largura e altura'}
                        </span>
                      </div>
                      {servicoSelecionado.material && (
                        <div className="proposal-item-row">
                          <span style={{ color: '#94A3B8' }}>Custo do material</span>
                          <span style={{ fontWeight: 600 }}>
                            {formatarMoeda(servicoSelecionado.material.custo)} / m²
                          </span>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="proposal-item-row">
                        <span style={{ color: '#94A3B8' }}>Insumos da composição</span>
                        <span style={{ fontWeight: 600 }}>{formatarMoeda(subtotalMateriaisComposicao)}</span>
                      </div>
                      <div className="proposal-item-row">
                        <span style={{ color: '#94A3B8' }}>Operação / Mão de obra</span>
                        <span style={{ fontWeight: 600 }}>{formatarMoeda(custoMaoDeObraComposicao)}</span>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <>
                  <div className="proposal-item-row">
                    <span style={{ color: '#94A3B8' }}>Itens comerciais</span>
                    <span style={{ fontWeight: 700 }}>
                      {itensProposta.length} {itensProposta.length === 1 ? 'item' : 'itens'} ({formatarMoeda(totalItensComerciais)})
                    </span>
                  </div>
                </>
              )}

              {(temDados4Blocos || (somenteLeitura && resumoSalvoBackend)) && (() => {
                const resumoCard = somenteLeitura && resumoSalvoBackend ? resumoSalvoBackend : resumo4BlocosEfetivo;
                return (
                  <>
                    <div className="proposal-divider"></div>
                    <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#FBBF24', letterSpacing: '0.06em', marginBottom: '0.5rem' }}>
                      PLANILHA INTERNA (4 BLOCOS)
                    </div>
                    <div className="proposal-item-row">
                      <span style={{ color: '#94A3B8' }}>1. Materiais</span>
                      <span>{formatarMoeda(resumoCard.totalMaterial)}</span>
                    </div>
                    <div className="proposal-item-row">
                      <span style={{ color: '#94A3B8' }}>2. Pessoal</span>
                      <span>{formatarMoeda(resumoCard.totalPessoal)}</span>
                    </div>
                    <div className="proposal-item-row">
                      <span style={{ color: '#94A3B8' }}>3. Equip. + Desp. Fixas</span>
                      <span>{formatarMoeda(resumoCard.totalEquipamentosFixas)}</span>
                    </div>
                    <div className="proposal-item-row">
                      <span style={{ color: '#94A3B8' }}>4. Margem Líquida</span>
                      <span style={{ color: resumoCard.margemLiquida >= 0 ? '#4ADE80' : '#F87171', fontWeight: 600 }}>
                        {formatarMoeda(resumoCard.margemLiquida)}
                      </span>
                    </div>
                  </>
                );
              })()}

              {(validadeAte || prazoEntrega) && (
                <>
                  <div className="proposal-divider"></div>
                  {validadeAte && (
                    <div className="proposal-item-row" style={{ fontSize: '0.8rem' }}>
                      <span style={{ color: '#94A3B8', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Calendar size={13} /> Validade
                      </span>
                      <span>{validadeAte.split('-').reverse().join('/')}</span>
                    </div>
                  )}
                  {prazoEntrega && (
                    <div className="proposal-item-row" style={{ fontSize: '0.8rem' }}>
                      <span style={{ color: '#94A3B8' }}>Prazo</span>
                      <span style={{ textAlign: 'right', maxWidth: '60%' }}>{prazoEntrega}</span>
                    </div>
                  )}
                </>
              )}

              <div className="proposal-divider"></div>

              <div className="proposal-total-row">
                <span className="proposal-total-label">
                  {modoCalculadora === 'COMPLETO' ? 'Valor Total da Proposta' : 'Custo Total Calculado'}
                </span>
                <span className="proposal-total-value" style={{ color: '#38BDF8' }}>
                  {calculando || calculando4BlocosApi
                    ? 'Calculando...'
                    : valorTotalExibido != null
                    ? formatarMoeda(valorTotalExibido)
                    : '—'}
                </span>
              </div>

              {erroCalculo && modoCalculadora === 'RAPIDO' && (
                <div
                  style={{
                    backgroundColor: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(248, 113, 113, 0.4)',
                    color: '#FCA5A5',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '8px',
                    fontSize: '0.8rem',
                    marginBottom: '1rem',
                    lineHeight: 1.4,
                  }}
                >
                  {erroCalculo}
                </div>
              )}

              {somenteLeitura ? (
                <button
                  type="button"
                  className="btn-cyan"
                  onClick={handleDuplicarComoNovo}
                  style={{ width: '100%', marginBottom: '0.75rem' }}
                >
                  <Copy size={16} />
                  Duplicar como Novo Orçamento
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn-cyan"
                    onClick={() => handleSalvar(false)}
                    disabled={salvando || calculando || (modoCalculadora === 'RAPIDO' && valorTotalExibido == null)}
                    style={{ width: '100%', marginBottom: '0.75rem' }}
                  >
                    <Calculator size={17} />
                    {salvando
                      ? 'Salvando...'
                      : orcamentoIdParam
                      ? 'Concluir e Registrar Proposta'
                      : 'Registrar Orçamento'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSalvar(true)}
                    disabled={salvando}
                    style={{
                      width: '100%',
                      padding: '0.65rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid #3F3F46',
                      backgroundColor: '#27272A',
                      color: '#E2E8F0',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.45rem',
                      marginBottom: '0.65rem',
                    }}
                  >
                    <Save size={15} />
                    Salvar como Rascunho
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setPdfPreviewAberto(true)}
                disabled={valorTotalExibido == null}
                style={{
                  width: '100%',
                  padding: '0.65rem 1rem',
                  borderRadius: '8px',
                  border: '1px solid rgba(230, 0, 126, 0.45)',
                  backgroundColor: 'rgba(230, 0, 126, 0.14)',
                  color: '#F9A8D4',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: valorTotalExibido == null ? 'not-allowed' : 'pointer',
                  opacity: valorTotalExibido == null ? 0.5 : 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                }}
              >
                <FileText size={15} />
                Pré-visualizar PDF (A4)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para Cadastro Rápido de Cliente */}
      {modalClienteAberto && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div
            className="dashboard-card"
            style={{ width: '100%', maxWidth: '480px', margin: 0, boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.25)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>Cadastrar Novo Cliente</h3>
              <button
                type="button"
                aria-label="Fechar modal de cadastro de cliente"
                onClick={() => setModalClienteAberto(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', opacity: 0.7 }}
              >
                <X size={20} />
              </button>
            </div>

            {erroModalCliente && (
              <div
                style={{
                  backgroundColor: '#fee2e2',
                  color: '#b91c1c',
                  padding: '0.75rem',
                  borderRadius: '6px',
                  marginBottom: '1rem',
                  fontSize: '0.85rem',
                }}
              >
                {erroModalCliente}
              </div>
            )}

            <form onSubmit={handleCadastrarClienteRapido} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                  Nome do Cliente *
                </label>
                <input
                  type="text"
                  placeholder="Ex: Ana Clara Studio"
                  className="header-search"
                  style={{ width: '100%', paddingLeft: '0.85rem', backgroundColor: '#FFFFFF' }}
                  value={novoClienteNome}
                  onChange={(e) => setNovoClienteNome(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                  Telefone / WhatsApp
                </label>
                <input
                  type="text"
                  placeholder="(85) 99999-9999"
                  className="header-search"
                  style={{ width: '100%', paddingLeft: '0.85rem', backgroundColor: '#FFFFFF' }}
                  value={novoClienteTelefone}
                  onChange={(e) => setNovoClienteTelefone(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                  E-mail
                </label>
                <input
                  type="email"
                  placeholder="cliente@email.com"
                  className="header-search"
                  style={{ width: '100%', paddingLeft: '0.85rem', backgroundColor: '#FFFFFF' }}
                  value={novoClienteEmail}
                  onChange={(e) => setNovoClienteEmail(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.75rem' }}>
                <button
                  type="button"
                  className="btn-outline-figma"
                  onClick={() => setModalClienteAberto(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-dark" disabled={salvandoCliente}>
                  {salvandoCliente ? 'Salvando...' : 'Salvar Cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <BudgetPdfPreviewModal
        aberto={pdfPreviewAberto}
        orcamentoId={somenteLeitura ? orcamentoIdParam : null}
        propostaFallback={propostaFallbackMemo}
        onFechar={() => setPdfPreviewAberto(false)}
      />
    </DashboardLayout>
  );
};

export default BudgetCalculator;
