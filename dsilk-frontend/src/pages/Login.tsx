import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { Lock, User, Info } from 'lucide-react';
import { authService, Funcionario } from '../services/authService';
import { isAuthenticated } from '../services/storage';
import { getApiErrorMessage } from '../types/api';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [loadingFuncionarios, setLoadingFuncionarios] = useState(true);
  const [selectedFuncionarioId, setSelectedFuncionarioId] = useState<string>('');
  const [senha, setSenha] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated()) {
      navigate('/overview', { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    try {
      const msg = sessionStorage.getItem('@dsilk:session_message');
      if (msg) {
        setSessionNotice(msg);
        sessionStorage.removeItem('@dsilk:session_message');
      } else if (location.search.includes('expired=1')) {
        setSessionNotice('Sua sessão expirou por inatividade ou segurança. Faça login novamente para continuar.');
      }
      if (location.search.includes('expired=1')) {
        navigate('/login', { replace: true, state: location.state });
      }
    } catch {
      // Ignora erro de storage
    }
  }, [location.search, location.state, navigate]);

  useEffect(() => {
    let isMounted = true;

    async function carregarFuncionarios() {
      try {
        setLoadingFuncionarios(true);
        const data = await authService.getFuncionarios();
        if (isMounted) {
          setFuncionarios(data);
          if (data.length === 1) {
            setSelectedFuncionarioId(String(data[0].id));
          }
        }
      } catch (error) {
        if (isMounted) {
          setErro(getApiErrorMessage(error, 'Não foi possível carregar os funcionários.'));
        }
      } finally {
        if (isMounted) {
          setLoadingFuncionarios(false);
        }
      }
    }

    carregarFuncionarios();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setSessionNotice(null);

    if (!selectedFuncionarioId) {
      setErro('Por favor, selecione seu nome na lista de funcionários.');
      return;
    }

    if (!senha.trim()) {
      setErro('Por favor, informe sua senha de acesso.');
      return;
    }

    try {
      setSubmitting(true);
      await authService.login(Number(selectedFuncionarioId), senha);
      const fromLocation = (location.state as { from?: { pathname?: string; search?: string } } | null)?.from;
      const destino =
        fromLocation?.pathname && !['/', '/login', '/forbidden'].includes(fromLocation.pathname)
          ? `${fromLocation.pathname}${fromLocation.search || ''}`
          : '/overview';
      navigate(destino, { replace: true });
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Falha ao autenticar. Verifique suas credenciais.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Bem-vindo de volta"
      subtitle="Selecione seu nome e informe sua senha para acessar o sistema interno da Dsilk."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        {sessionNotice && (
          <div
            style={{
              backgroundColor: '#eff6ff',
              color: '#1e40af',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              fontSize: '0.875rem',
              border: '1px solid #bfdbfe',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              lineHeight: 1.4,
            }}
          >
            <Info size={18} style={{ flexShrink: 0 }} />
            <span>{sessionNotice}</span>
          </div>
        )}

        {erro && (
          <div
            style={{
              backgroundColor: '#fee2e2',
              color: '#b91c1c',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              fontSize: '0.875rem',
              border: '1px solid #fca5a5',
              lineHeight: 1.4,
            }}
          >
            {erro}
          </div>
        )}

        <div className="input-group">
          <label htmlFor="funcionario-select" className="input-label">
            Colaborador
          </label>
          <div className="input-wrapper">
            <User className="input-icon" />
            <select
              id="funcionario-select"
              className="input-field"
              style={{
                paddingLeft: '2.75rem',
                appearance: 'auto',
                backgroundColor: 'var(--input-bg, #ffffff)',
                cursor: loadingFuncionarios ? 'wait' : 'pointer',
              }}
              value={selectedFuncionarioId}
              onChange={(e) => {
                setSelectedFuncionarioId(e.target.value);
                setErro(null);
              }}
              disabled={loadingFuncionarios || submitting}
              required
            >
              <option value="">
                {loadingFuncionarios ? 'Carregando colaboradores...' : 'Selecione o seu nome...'}
              </option>
              {funcionarios.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nome}
                </option>
              ))}
            </select>
          </div>
        </div>

        <Input
          label="Senha"
          type="password"
          placeholder="••••••••"
          icon={Lock}
          value={senha}
          onChange={(e) => {
            setSenha(e.target.value);
            setErro(null);
          }}
          disabled={submitting}
          required
        />

        <Button type="submit" disabled={submitting || loadingFuncionarios}>
          {submitting ? 'Entrando...' : 'Entrar'}
        </Button>
      </form>

      <div className="auth-footer" style={{ fontSize: '0.82rem', color: '#64748B', lineHeight: 1.5 }}>
        Acesso exclusivo para colaboradores da Dsilk.
        <br />
        Esqueceu sua senha ou precisa de cadastro? Solicite ao Administrador da gráfica.
      </div>
    </AuthLayout>
  );
};
