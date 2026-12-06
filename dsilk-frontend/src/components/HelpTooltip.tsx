import React, { useState, useRef, useEffect } from 'react';
import { HelpCircle, X } from 'lucide-react';

interface HelpTooltipProps {
  titulo: string;
  descricao: string;
  formula?: string;
  exemplo?: string;
  alinhamento?: 'left' | 'right';
  temaEscuro?: boolean;
}

export const HelpTooltip: React.FC<HelpTooltipProps> = ({
  titulo,
  descricao,
  formula,
  exemplo,
  alinhamento = 'left',
  temaEscuro = false,
}) => {
  const [aberto, setAberto] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!aberto) return;

    const handleClickFora = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setAberto(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAberto(false);
      }
    };

    document.addEventListener('mousedown', handleClickFora);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickFora);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [aberto]);

  return (
    <span
      ref={containerRef}
      className="help-tooltip-wrapper"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className={`help-tooltip-trigger ${temaEscuro ? 'help-tooltip-trigger-dark' : ''} ${
          aberto ? 'is-open' : ''
        }`}
        aria-label={`Como funciona: ${titulo}`}
        aria-expanded={aberto}
        title={`Entenda como funciona: ${titulo}`}
        onClick={(e) => {
          e.stopPropagation();
          setAberto((v) => !v);
        }}
      >
        <HelpCircle size={15} />
      </button>

      {aberto && (
        <div
          role="dialog"
          aria-label={titulo}
          className={`help-tooltip-popover ${
            alinhamento === 'right' ? 'help-tooltip-align-right' : 'help-tooltip-align-left'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="help-tooltip-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <HelpCircle size={15} color="#0284C7" style={{ flexShrink: 0 }} />
              <strong>{titulo}</strong>
            </div>
            <button
              type="button"
              className="help-tooltip-close"
              aria-label="Fechar explicação"
              onClick={() => setAberto(false)}
            >
              <X size={14} />
            </button>
          </div>

          <p className="help-tooltip-desc">{descricao}</p>

          {formula && (
            <div className="help-tooltip-formula">
              <span>FÓRMULA</span>
              <code>{formula}</code>
            </div>
          )}

          {exemplo && (
            <div className="help-tooltip-example">
              <strong>Exemplo:</strong> {exemplo}
            </div>
          )}
        </div>
      )}
    </span>
  );
};

export default HelpTooltip;
