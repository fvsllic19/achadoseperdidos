import type { FormEvent } from 'react';
import type { Categoria, ObjetoFilters, Situacao } from '../types/objeto';

interface ObjetoFilterBarProps {
  filters: ObjetoFilters;
  categorias: Categoria[];
  isAdmin: boolean;
  loading: boolean;
  onChange: (nextFilters: ObjetoFilters) => void;
  onSubmit: () => void;
  onClear: () => void;
}

export default function ObjetoFilterBar({
  filters,
  categorias,
  isAdmin,
  loading,
  onChange,
  onSubmit,
  onClear,
}: ObjetoFilterBarProps) {
  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  const hasActiveFilters = Boolean(
    filters.nome?.trim() ||
      filters.categoriaId !== '' && filters.categoriaId !== undefined ||
      filters.localEncontrado?.trim() ||
      filters.dataEncontrado?.trim() ||
      (isAdmin && filters.situacao)
  );

  return (
    <section className="card filter-card" aria-label="Filtros de busca de objetos">
      <form onSubmit={handleFormSubmit}>
        <div className="filter-grid">
          <div className="form-field">
            <label htmlFor="filtro-nome" className="form-label">
              Nome do objeto
            </label>
            <input
              id="filtro-nome"
              type="text"
              className="form-input"
              placeholder="Ex.: Celular, Mochila..."
              value={filters.nome ?? ''}
              onChange={(e) => onChange({ ...filters, nome: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label htmlFor="filtro-categoria" className="form-label">
              Categoria
            </label>
            <select
              id="filtro-categoria"
              className="form-select"
              value={filters.categoriaId === '' || filters.categoriaId === undefined ? '' : String(filters.categoriaId)}
              onChange={(e) =>
                onChange({
                  ...filters,
                  categoriaId: e.target.value ? Number(e.target.value) : '',
                })
              }
            >
              <option value="">Todas as categorias</option>
              {categorias.map((categoria) => (
                <option key={categoria.id} value={categoria.id}>
                  {categoria.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="filtro-local" className="form-label">
              Local encontrado
            </label>
            <input
              id="filtro-local"
              type="text"
              className="form-input"
              placeholder="Ex.: Biblioteca, Cantina..."
              value={filters.localEncontrado ?? ''}
              onChange={(e) => onChange({ ...filters, localEncontrado: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label htmlFor="filtro-data" className="form-label">
              Data encontrado
            </label>
            <input
              id="filtro-data"
              type="date"
              className="form-input"
              value={filters.dataEncontrado ?? ''}
              onChange={(e) => onChange({ ...filters, dataEncontrado: e.target.value })}
            />
          </div>

          {isAdmin && (
            <div className="form-field">
              <label htmlFor="filtro-situacao" className="form-label">
                Situação
              </label>
              <select
                id="filtro-situacao"
                className="form-select"
                value={filters.situacao ?? ''}
                onChange={(e) =>
                  onChange({
                    ...filters,
                    situacao: e.target.value as Situacao | '',
                  })
                }
              >
                <option value="">Todas as situações</option>
                <option value="DISPONIVEL">Disponível</option>
                <option value="DEVOLVIDO">Devolvido</option>
              </select>
            </div>
          )}
        </div>

        <div className="filter-actions">
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Filtrando...' : 'Filtrar'}
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClear}
            disabled={loading || !hasActiveFilters}
          >
            Limpar filtros
          </button>
        </div>
      </form>
    </section>
  );
}
