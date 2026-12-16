import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '../components/DashboardLayout';
import { Input } from '../components/Input';
import { materialService } from '../services/materialService';
import { getApiErrorMessage } from '../types/api';
import { AlertCircle, RefreshCw } from 'lucide-react';

export const MaterialsRegistration: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const isEditing = Boolean(id);

  const [nome, setNome] = useState('');
  const [unidadeMedida, setUnidadeMedida] = useState('');
  const [custo, setCusto] = useState('');
  const [quantidadeEstoque, setQuantidadeEstoque] = useState('0');
  const [estoqueMinimo, setEstoqueMinimo] = useState('0');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    let isMounted = true;
    async function carregarMaterial() {
      try {
        setLoading(true);
        setErro(null);
        const data = await materialService.buscarPorId(id!);
        if (isMounted) {
          setNome(data.nome);
          setUnidadeMedida(data.unidadeMedida);
          setCusto(String(data.custo));
          setQuantidadeEstoque(String(data.quantidadeEstoque ?? 0));
          setEstoqueMinimo(String(data.estoqueMinimo ?? 0));
        }
      } catch (error) {
        if (isMounted) {
          setErro(getApiErrorMessage(error, 'Não foi possível carregar os dados do material.'));
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    carregarMaterial();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    const nomeLimpo = nome.trim();
    const unidadeLimpa = unidadeMedida.trim();
    const custoNumerico = parseFloat(custo.replace(',', '.'));
    const estoqueNum = quantidadeEstoque.trim() ? parseFloat(quantidadeEstoque.replace(',', '.')) : 0;
    const minimoNum = estoqueMinimo.trim() ? parseFloat(estoqueMinimo.replace(',', '.')) : 0;

    if (!nomeLimpo) {
      setErro('O campo "Nome do material" é obrigatório.');
      return;
    }

    if (!unidadeLimpa) {
      setErro('O campo "Unidade de Medida" é obrigatório.');
      return;
    }

    if (isNaN(custoNumerico) || custoNumerico < 0.01) {
      setErro('O campo "Custo por unidade" é obrigatório e deve ser maior ou igual a R$ 0,01.');
      return;
    }

    if (isNaN(estoqueNum) || estoqueNum < 0) {
      setErro('O saldo em estoque deve ser um número maior ou igual a zero.');
      return;
    }

    if (isNaN(minimoNum) || minimoNum < 0) {
      setErro('O estoque mínimo deve ser um número maior ou igual a zero.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        nome: nomeLimpo,
        unidadeMedida: unidadeLimpa,
        custo: Math.round(custoNumerico * 100) / 100,
        quantidadeEstoque: Math.round(estoqueNum * 1000) / 1000,
        estoqueMinimo: Math.round(minimoNum * 1000) / 1000,
      };

      if (isEditing && id) {
        await materialService.editar(id, payload);
        navigate('/materials', { state: { mensagemSucesso: `Material "${nomeLimpo}" atualizado com sucesso!` } });
      } else {
        await materialService.cadastrar(payload);
        navigate('/materials', { state: { mensagemSucesso: `Material "${nomeLimpo}" cadastrado com sucesso!` } });
      }
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Falha ao salvar material. Verifique as informações.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout activeMenu="Materiais">
      <div style={{ marginBottom: '1.75rem' }}>
        <div className="category-breadcrumb">INSUMOS & ESTOQUE</div>
        <h1 className="page-main-title">
          {isEditing ? 'Editar Material' : 'Novo Material'}
        </h1>
        <p className="page-main-subtitle">
          {isEditing
            ? 'Editar dados, custo unitário, saldo e estoque mínimo do material.'
            : 'Cadastrar novo insumo com custo unitário, estoque inicial e alerta mínimo.'}
        </p>
      </div>

      <div className="dashboard-card">
        {erro && (
          <div
            style={{
              backgroundColor: '#fee2e2',
              color: '#b91c1c',
              padding: '1rem',
              borderRadius: '8px',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              border: '1px solid #fca5a5',
            }}
          >
            <AlertCircle size={20} />
            <span>{erro}</span>
          </div>
        )}

        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-light)' }}>
            <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 1rem auto' }} />
            <p>Carregando dados do material...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1.25rem' }}>
              <Input
                label="Nome do material *"
                placeholder="Ex: Tinta Cyan 1L"
                maxLength={150}
                value={nome}
                onChange={(e) => {
                  setNome(e.target.value);
                  setErro(null);
                }}
                disabled={submitting}
                required
              />

              <Input
                label="Unidade de Medida *"
                placeholder="Ex: m², kg, litro, folha, un"
                maxLength={20}
                value={unidadeMedida}
                onChange={(e) => {
                  setUnidadeMedida(e.target.value);
                  setErro(null);
                }}
                disabled={submitting}
                required
              />

              <Input
                label="Custo por unidade (R$) *"
                placeholder="0.00"
                type="number"
                step="0.01"
                min="0.01"
                value={custo}
                onChange={(e) => {
                  setCusto(e.target.value);
                  setErro(null);
                }}
                disabled={submitting}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1.25rem' }}>
              <Input
                label={isEditing ? `Saldo atual em estoque (${unidadeMedida || 'un'})` : `Estoque inicial (${unidadeMedida || 'un'})`}
                placeholder="0"
                type="number"
                step="0.001"
                min="0"
                value={quantidadeEstoque}
                onChange={(e) => {
                  setQuantidadeEstoque(e.target.value);
                  setErro(null);
                }}
                disabled={submitting}
              />

              <Input
                label={`Estoque mínimo para alerta (${unidadeMedida || 'un'})`}
                placeholder="Ex: 10"
                type="number"
                step="0.001"
                min="0"
                value={estoqueMinimo}
                onChange={(e) => {
                  setEstoqueMinimo(e.target.value);
                  setErro(null);
                }}
                disabled={submitting}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
              <button
                type="button"
                className="btn-outline-figma"
                onClick={() => navigate('/materials')}
                disabled={submitting}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn-dark"
                disabled={submitting}
              >
                {submitting ? 'Salvando...' : isEditing ? 'Atualizar Material' : 'Salvar Material'}
              </button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
};
