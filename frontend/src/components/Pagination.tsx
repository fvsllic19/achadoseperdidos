interface PaginationProps {
  page: number;
  size: number;
  totalPages: number;
  totalElements: number;
  first: boolean;
  last: boolean;
  onPageChange: (nextPage: number) => void;
  onSizeChange?: (nextSize: number) => void;
}

function getVisiblePages(currentPage: number, totalPages: number): number[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index);
  }

  const start = Math.max(0, Math.min(currentPage - 2, totalPages - 5));
  return Array.from({ length: 5 }, (_, index) => start + index);
}

export default function Pagination({
  page,
  size,
  totalPages,
  totalElements,
  first,
  last,
  onPageChange,
  onSizeChange,
}: PaginationProps) {
  const safeTotalPages = Math.max(totalPages, 1);
  const visiblePages = getVisiblePages(page, safeTotalPages);

  return (
    <div className="pagination-bar" role="navigation" aria-label="Paginação">
      <div className="pagination-info">
        Página <strong>{Math.min(page + 1, safeTotalPages)}</strong> de{' '}
        <strong>{safeTotalPages}</strong> • <strong>{totalElements}</strong>{' '}
        {totalElements === 1 ? 'registro' : 'registros'}
      </div>

      <div className="pagination-controls">
        {onSizeChange && (
          <label className="pagination-info" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', marginRight: '0.5rem' }}>
            Por página:
            <select
              className="form-select"
              style={{ width: 'auto', padding: '0.28rem 0.5rem', fontSize: '0.84rem' }}
              value={size}
              onChange={(e) => onSizeChange(Number(e.target.value))}
              aria-label="Itens por página"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </label>
        )}

        <button
          type="button"
          className="page-btn"
          disabled={first || page <= 0}
          onClick={() => onPageChange(page - 1)}
        >
          Anterior
        </button>

        {visiblePages.map((pageIndex) => (
          <button
            key={pageIndex}
            type="button"
            className={`page-btn${pageIndex === page ? ' active' : ''}`}
            aria-current={pageIndex === page ? 'page' : undefined}
            onClick={() => onPageChange(pageIndex)}
          >
            {pageIndex + 1}
          </button>
        ))}

        <button
          type="button"
          className="page-btn"
          disabled={last || page + 1 >= safeTotalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Próxima
        </button>
      </div>
    </div>
  );
}
