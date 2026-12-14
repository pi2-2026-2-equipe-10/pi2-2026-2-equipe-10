import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';

interface ConfirmDeleteActionProps {
  itemLabel: string;
  loading?: boolean;
  onConfirm: () => Promise<void> | void;
}

/**
 * Botão de exclusão com confirmação inline de dois cliques (sem window.confirm).
 */
export const ConfirmDeleteAction: React.FC<ConfirmDeleteActionProps> = ({
  itemLabel,
  loading = false,
  onConfirm,
}) => {
  const [confirmando, setConfirmando] = useState(false);

  if (confirmando) {
    return (
      <span
        onClick={(e) => e.stopPropagation()}
        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
      >
        <span style={{ fontSize: '0.76rem', color: '#B91C1C', fontWeight: 700 }}>Excluir?</span>
        <button
          type="button"
          disabled={loading}
          aria-label={`Confirmar exclusão de ${itemLabel}`}
          onClick={async (e) => {
            e.stopPropagation();
            await onConfirm();
            setConfirmando(false);
          }}
          style={{
            backgroundColor: '#DC2626',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '4px',
            padding: '0.2rem 0.5rem',
            fontSize: '0.75rem',
            fontWeight: 700,
            cursor: loading ? 'wait' : 'pointer',
          }}
        >
          {loading ? '...' : 'Sim'}
        </button>
        <button
          type="button"
          disabled={loading}
          aria-label={`Cancelar exclusão de ${itemLabel}`}
          onClick={(e) => {
            e.stopPropagation();
            setConfirmando(false);
          }}
          style={{
            backgroundColor: '#F1F5F9',
            color: '#334155',
            border: '1px solid #CBD5E1',
            borderRadius: '4px',
            padding: '0.2rem 0.45rem',
            fontSize: '0.75rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Não
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      disabled={loading}
      aria-label={`Excluir ${itemLabel}`}
      onClick={(e) => {
        e.stopPropagation();
        setConfirmando(true);
      }}
      style={{
        background: 'none',
        border: 'none',
        color: '#DC2626',
        fontSize: '0.84rem',
        fontWeight: 600,
        cursor: loading ? 'wait' : 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.25rem',
      }}
      title={`Excluir ${itemLabel}`}
    >
      <Trash2 size={14} />
      Excluir
    </button>
  );
};
