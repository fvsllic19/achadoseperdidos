import { useEffect, useState } from 'react';
import { parseApiError } from '../services/api';
import { objetoService } from '../services/objetoService';
import type { ObjetoResponse } from '../types/objeto';

interface DevolucaoModalProps {
  objeto: ObjetoResponse | null;
  onClose: () => void;
  onSuccess: (updated: ObjetoResponse) => void;
}

function formatDatePtBr(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) {
    return isoDate;
  }
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export default function DevolucaoModal({ objeto, onClose, onSuccess }: DevolucaoModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setErrorMessage(null);
    setSubmitting(false);
  }, [objeto]);

  useEffect(() => {
    if (!objeto) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [objeto, submitting, onClose]);

  if (!objeto) {
    return null;
  }

  async function handleConfirm() {
    if (!objeto) {
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const updated = await objetoService.atualizar(objeto.id, {
        nome: objeto.nome,
        descricao: objeto.descricao,
        localEncontrado: objeto.localEncontrado,
        dataEncontrado: objeto.dataEncontrado,
        situacao: 'DEVOLVIDO',
        categoriaId: objeto.categoria.id,
      });

      onSuccess(updated);
    } catch (error) {
      const parsed = parseApiError(error, 'Não foi possível registrar a devolução do objeto.');
      setErrorMessage(parsed.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="devolucao-modal-title"
      >
        <div className="modal-header">
          <h2 id="devolucao-modal-title" className="modal-title">
            Confirmar Devolução de Objeto
          </h2>
          <button
            type="button"
            className="alert-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Fechar modal"
          >
            ✕
          </button>
        </div>

        <div className="modal-body">
          <p style={{ marginTop: 0, color: 'var(--text-secondary)' }}>
            Confirma que este objeto foi devolvido ao proprietário? A situação será alterada de{' '}
            <strong>DISPONIVEL</strong> para <strong>DEVOLVIDO</strong> e o evento de devolução
            será registrado.
          </p>

          <div className="modal-summary">
            <div className="modal-summary-row">
              <span className="modal-summary-label">Objeto</span>
              <span className="modal-summary-value">{objeto.nome}</span>
            </div>
            <div className="modal-summary-row">
              <span className="modal-summary-label">Categoria</span>
              <span className="modal-summary-value">{objeto.categoria.nome}</span>
            </div>
            <div className="modal-summary-row">
              <span className="modal-summary-label">Local encontrado</span>
              <span className="modal-summary-value">{objeto.localEncontrado}</span>
            </div>
            <div className="modal-summary-row">
              <span className="modal-summary-label">Data encontrado</span>
              <span className="modal-summary-value">{formatDatePtBr(objeto.dataEncontrado)}</span>
            </div>
            <div className="modal-summary-row">
              <span className="modal-summary-label">Transição</span>
              <span className="modal-summary-value">Disponível → Devolvido</span>
            </div>
          </div>

          {errorMessage && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: 0 }}>
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={submitting}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-success"
            onClick={handleConfirm}
            disabled={submitting}
          >
            {submitting ? 'Registrando...' : 'Confirmar Devolução'}
          </button>
        </div>
      </div>
    </div>
  );
}
