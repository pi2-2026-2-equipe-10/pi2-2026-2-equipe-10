import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../components/DashboardLayout';
import { Button } from '../components/Button';
import { materialService, Material } from '../services/materialService';
import { ConfirmDeleteAction } from '../components/ConfirmDeleteAction';
import { getApiErrorMessage } from '../types/api';
import { RefreshCw, AlertCircle, Package, Search, CheckCircle, X } from 'lucide-react';

export const MaterialsList: React.FC = () => {
  const navigate = useNavigate();

  const [materials, setMaterials] = useState<Material[]>([]);
  const [busca, setBusca] = useState('');
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [excluindoId, setExcluindoId] = useState<number | null>(null);

  const carregarMateriais = async () => {
    try {
      setLoading(true);
      setErro(null);
      const data = await materialService.listar();
      setMaterials(data);
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar a lista de materiais.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarMateriais();
  }, []);

  const handleExcluirMaterial = async (mat: Material) => {
    try {
      setExcluindoId(mat.id);
      setErro(null);
      await materialService.excluir(mat.id);
      setSucesso(`Material "${mat.nome}" excluído com sucesso!`);
      await carregarMateriais();
      setTimeout(() => setSucesso(null), 4500);
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível excluir o material.'));
    } finally {
      setExcluindoId(null);
    }
  };

  const termo = busca.trim().toLowerCase();
  const materiaisFiltrados = termo
    ? materials.filter(
        (m) =>
          m.nome.toLowerCase().includes(termo) ||
          m.unidadeMedida.toLowerCase().includes(termo)
      )
    : materials;

  return (
    <DashboardLayout activeMenu="Materiais">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '1.75rem',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <div className="category-breadcrumb">INSUMOS</div>
          <h1 className="page-main-title">Materiais</h1>
          <p className="page-main-subtitle">Consultar materiais e insumos cadastrados no sistema.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={16} color="#94A3B8" style={{ position: 'absolute', left: '0.75rem' }} />
            <input
              type="text"
              placeholder="Buscar material ou unidade..."
              className="header-search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{
                paddingLeft: '2.25rem',
                width: '240px',
                backgroundColor: '#FFFFFF',
              }}
            />
          </div>
          <button 
            type="button"
            className="btn-outline-figma" 
            onClick={carregarMateriais}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            Atualizar
          </button>
          <button 
            type="button"
            className="btn-dark" 
            onClick={() => navigate('/materials/new')}
          >
            + Novo Material
          </button>
        </div>
      </div>

      {sucesso && (
        <div
          style={{
            backgroundColor: '#dcfce7',
            color: '#15803d',
            padding: '1rem',
            borderRadius: '8px',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            border: '1px solid #bbf7d0',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CheckCircle size={20} />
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
            padding: '1rem',
            borderRadius: '8px',
            marginBottom: '1.5rem',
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
            onClick={carregarMateriais}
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

      <div className="dashboard-card" style={{ padding: '0' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-light)' }}>
            <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 1rem auto' }} />
            <p>Carregando materiais do servidor...</p>
          </div>
        ) : materials.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-light)' }}>
            <Package size={36} style={{ margin: '0 auto 1rem auto', opacity: 0.5 }} />
            <p style={{ fontWeight: 500, fontSize: '1.1rem', marginBottom: '0.5rem' }}>Nenhum material cadastrado</p>
            <p style={{ fontSize: '0.9rem', marginBottom: '1.5rem' }}>Cadastre os insumos e materiais que serão utilizados nos serviços.</p>
            <Button variant="primary" style={{ width: 'auto', margin: '0 auto' }} onClick={() => navigate('/materials/new')}>
              + Cadastrar primeiro material
            </Button>
          </div>
        ) : materiaisFiltrados.length === 0 ? (
          <div style={{ padding: '3rem 2rem', textAlign: 'center', color: 'var(--text-light)' }}>
            <Search size={32} style={{ margin: '0 auto 0.75rem auto', opacity: 0.4 }} />
            <p style={{ fontWeight: 600, color: '#0F172A', marginBottom: '0.35rem' }}>
              Nenhum material encontrado para "{busca}"
            </p>
            <button
              type="button"
              onClick={() => setBusca('')}
              style={{
                background: 'none',
                border: 'none',
                color: '#009FE3',
                fontWeight: 600,
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Limpar busca
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Unidade de medida</th>
                  <th>Custo</th>
                  <th style={{ textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {materiaisFiltrados.map((mat) => (
                  <tr key={mat.id}>
                    <td style={{ fontWeight: 500 }}>{mat.nome}</td>
                    <td>{mat.unidadeMedida}</td>
                    <td>
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(mat.custo)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.85rem' }}>
                        <button 
                          type="button"
                          onClick={() => navigate(`/materials/edit/${mat.id}`)} 
                          className="table-action-link"
                        >
                          Editar
                        </button>
                        <ConfirmDeleteAction
                          itemLabel={mat.nome}
                          loading={excluindoId === mat.id}
                          onConfirm={() => handleExcluirMaterial(mat)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
