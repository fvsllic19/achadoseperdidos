import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import DevolucaoModal from '../components/DevolucaoModal';
import Navbar from '../components/Navbar';
import ObjetoFilterBar from '../components/ObjetoFilterBar';
import Pagination from '../components/Pagination';
import { useAuth } from '../contexts/AuthContext';
import { parseApiError } from '../services/api';
import { categoriaService } from '../services/categoriaService';
import { objetoService } from '../services/objetoService';
import type {
  Categoria,
  ObjetoFilters,
  ObjetoResponse,
  PageResponse,
} from '../types/objeto';

const INITIAL_FILTERS: ObjetoFilters = {
  nome: '',
  categoriaId: '',
  localEncontrado: '',
  dataEncontrado: '',
  situacao: '',
};

const EMPTY_PAGE: PageResponse<ObjetoResponse> = {
  content: [],
  totalElements: 0,
  totalPages: 0,
  size: 10,
  number: 0,
  first: true,
  last: true,
};

interface ListLocationState {
  successMessage?: string;
}

function formatDatePtBr(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) {
    return isoDate;
  }
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export default function ObjetosListPage() {
  const { isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [draftFilters, setDraftFilters] = useState<ObjetoFilters>(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<ObjetoFilters>(INITIAL_FILTERS);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  const [pageData, setPageData] = useState<PageResponse<ObjetoResponse>>(EMPTY_PAGE);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(() => {
    const state = location.state as ListLocationState | null;
    return state?.successMessage ?? null;
  });

  const [objetoParaDevolver, setObjetoParaDevolver] = useState<ObjetoResponse | null>(null);
  const [objetoParaExcluir, setObjetoParaExcluir] = useState<ObjetoResponse | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const state = location.state as ListLocationState | null;
    if (state?.successMessage) {
      setSuccessMessage(state.successMessage);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    let active = true;

    async function loadCategorias() {
      try {
        const data = await categoriaService.listar();
        if (active) {
          setCategorias(data);
        }
      } catch {
        // Mantém select funcional mesmo se categorias falharem momentaneamente
      }
    }

    void loadCategorias();
    return () => {
      active = false;
    };
  }, []);

  const fetchObjetos = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);

    try {
      const commonParams = {
        nome: appliedFilters.nome,
        categoriaId: appliedFilters.categoriaId,
        localEncontrado: appliedFilters.localEncontrado,
        dataEncontrado: appliedFilters.dataEncontrado,
        page,
        size,
        sort: 'dataEncontrado,desc',
      };

      const response = isAdmin
        ? await objetoService.listarAdmin({
            ...commonParams,
            situacao: appliedFilters.situacao,
          })
        : await objetoService.listarDisponiveis(commonParams);

      setPageData(response);
    } catch (error) {
      const parsed = parseApiError(error, 'Não foi possível carregar a lista de objetos.');
      setErrorMessage(parsed.message);
    } finally {
      setLoading(false);
    }
  }, [appliedFilters, isAdmin, page, size]);

  useEffect(() => {
    void fetchObjetos();
  }, [fetchObjetos]);

  function handleApplyFilters() {
    setPage(0);
    setAppliedFilters({ ...draftFilters });
  }

  function handleClearFilters() {
    setDraftFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setPage(0);
  }

  function handleDevolucaoSuccess(updated: ObjetoResponse) {
    setObjetoParaDevolver(null);
    setSuccessMessage(`Devolução registrada com sucesso para "${updated.nome}".`);
    void fetchObjetos();
  }

  async function handleConfirmDelete() {
    if (!objetoParaExcluir) {
      return;
    }

    const alvo = objetoParaExcluir;
    setDeleting(true);
    setErrorMessage(null);

    try {
      await objetoService.remover(alvo.id);
      setObjetoParaExcluir(null);
      setSuccessMessage(`Objeto "${alvo.nome}" removido com sucesso.`);

      if (pageData.content.length === 1 && page > 0) {
        setPage((prev) => prev - 1);
      } else {
        void fetchObjetos();
      }
    } catch (error) {
      const parsed = parseApiError(error, 'Não foi possível remover o objeto.');
      setErrorMessage(parsed.message);
      setObjetoParaExcluir(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="app-shell">
      <Navbar />

      <main className="main-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">
              {isAdmin ? 'Gestão de Objetos Encontrados' : 'Objetos Disponíveis para Retirada'}
            </h1>
            <p className="page-subtitle">
              {isAdmin
                ? 'Combine múltiplos filtros dinâmicos para localizar, editar, registrar devoluções ou remover itens do acervo.'
                : 'Pesquise por nome, categoria, local ou data para verificar se seu item foi entregue ao setor.'}
            </p>
          </div>

          {isAdmin && (
            <Link to="/objetos/novo" className="btn btn-primary">
              + Novo Objeto
            </Link>
          )}
        </div>

        {successMessage && (
          <div className="alert alert-success" role="status">
            <span>{successMessage}</span>
            <button
              type="button"
              className="alert-close"
              onClick={() => setSuccessMessage(null)}
              aria-label="Fechar aviso"
            >
              ✕
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="alert alert-error" role="alert">
            <span>{errorMessage}</span>
            <button
              type="button"
              className="alert-close"
              onClick={() => setErrorMessage(null)}
              aria-label="Fechar erro"
            >
              ✕
            </button>
          </div>
        )}

        <ObjetoFilterBar
          filters={draftFilters}
          categorias={categorias}
          isAdmin={isAdmin}
          loading={loading}
          onChange={setDraftFilters}
          onSubmit={handleApplyFilters}
          onClear={handleClearFilters}
        />

        <section className="card table-card" aria-label="Listagem de objetos">
          {loading ? (
            <div className="state-box">
              <div className="spinner" aria-hidden="true" />
              <p>Carregando objetos...</p>
            </div>
          ) : pageData.content.length === 0 ? (
            <div className="state-box">
              <h2 className="state-title">Nenhum objeto encontrado</h2>
              <p className="state-desc">
                Não encontramos registros compatíveis com os critérios informados. Tente ajustar ou
                limpar os filtros aplicados.
              </p>
              <button type="button" className="btn btn-secondary" onClick={handleClearFilters}>
                Limpar filtros
              </button>
            </div>
          ) : (
            <>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Objeto</th>
                      <th>Categoria</th>
                      <th>Local encontrado</th>
                      <th>Data</th>
                      <th>Situação</th>
                      {isAdmin && <th>Ações</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {pageData.content.map((objeto) => (
                      <tr key={objeto.id}>
                        <td>
                          <span className="item-name">{objeto.nome}</span>
                          {objeto.descricao && (
                            <span className="item-desc">{objeto.descricao}</span>
                          )}
                        </td>
                        <td>
                          <span className="badge badge-categoria">{objeto.categoria.nome}</span>
                        </td>
                        <td>{objeto.localEncontrado}</td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {formatDatePtBr(objeto.dataEncontrado)}
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              objeto.situacao === 'DISPONIVEL'
                                ? 'badge-disponivel'
                                : 'badge-devolvido'
                            }`}
                          >
                            {objeto.situacao === 'DISPONIVEL' ? 'Disponível' : 'Devolvido'}
                          </span>
                        </td>
                        {isAdmin && (
                          <td>
                            <div className="row-actions">
                              <Link
                                to={`/objetos/${objeto.id}/editar`}
                                className="btn btn-secondary btn-sm"
                              >
                                Editar
                              </Link>

                              {objeto.situacao === 'DISPONIVEL' && (
                                <button
                                  type="button"
                                  className="btn btn-success btn-sm"
                                  onClick={() => setObjetoParaDevolver(objeto)}
                                >
                                  Devolver
                                </button>
                              )}

                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm"
                                onClick={() => setObjetoParaExcluir(objeto)}
                              >
                                Excluir
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={pageData.number}
                size={size}
                totalPages={pageData.totalPages}
                totalElements={pageData.totalElements}
                first={pageData.first}
                last={pageData.last}
                onPageChange={(nextPage) => setPage(nextPage)}
                onSizeChange={(nextSize) => {
                  setSize(nextSize);
                  setPage(0);
                }}
              />
            </>
          )}
        </section>
      </main>

      {isAdmin && (
        <DevolucaoModal
          objeto={objetoParaDevolver}
          onClose={() => setObjetoParaDevolver(null)}
          onSuccess={handleDevolucaoSuccess}
        />
      )}

      {isAdmin && objetoParaExcluir && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget && !deleting) {
              setObjetoParaExcluir(null);
            }
          }}
        >
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="excluir-modal-title"
          >
            <div className="modal-header">
              <h2 id="excluir-modal-title" className="modal-title">
                Confirmar Exclusão
              </h2>
              <button
                type="button"
                className="alert-close"
                onClick={() => setObjetoParaExcluir(null)}
                disabled={deleting}
                aria-label="Fechar modal"
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <p style={{ marginTop: 0, color: 'var(--text-secondary)' }}>
                Tem certeza que deseja remover permanentemente o objeto{' '}
                <strong>{objetoParaExcluir.nome}</strong>? Esta ação não poderá ser desfeita.
              </p>
              <div className="modal-summary">
                <div className="modal-summary-row">
                  <span className="modal-summary-label">Categoria</span>
                  <span className="modal-summary-value">{objetoParaExcluir.categoria.nome}</span>
                </div>
                <div className="modal-summary-row">
                  <span className="modal-summary-label">Local encontrado</span>
                  <span className="modal-summary-value">{objetoParaExcluir.localEncontrado}</span>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setObjetoParaExcluir(null)}
                disabled={deleting}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleConfirmDelete}
                disabled={deleting}
              >
                {deleting ? 'Removendo...' : 'Confirmar Exclusão'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
