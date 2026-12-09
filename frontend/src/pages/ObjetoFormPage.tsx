import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { parseApiError } from '../services/api';
import { categoriaService } from '../services/categoriaService';
import { objetoService } from '../services/objetoService';
import type { Categoria, Situacao, ValidationErrorMap } from '../types/objeto';

function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function ObjetoFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const isEditMode = Boolean(id);
  const objetoId = id ? Number(id) : null;
  const todayIso = getTodayIsoDate();

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [localEncontrado, setLocalEncontrado] = useState('');
  const [dataEncontrado, setDataEncontrado] = useState(todayIso);
  const [situacao, setSituacao] = useState<Situacao>('DISPONIVEL');
  const [categoriaId, setCategoriaId] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ValidationErrorMap>({});

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      setLoading(true);
      setErrorMessage(null);

      try {
        const categoriasData = await categoriaService.listar();
        if (!active) {
          return;
        }
        setCategorias(categoriasData);

        if (isEditMode) {
          if (objetoId === null || Number.isNaN(objetoId)) {
            setErrorMessage('Identificador do objeto inválido.');
            return;
          }

          const objeto = await objetoService.buscarPorId(objetoId);
          if (!active) {
            return;
          }

          setNome(objeto.nome);
          setDescricao(objeto.descricao ?? '');
          setLocalEncontrado(objeto.localEncontrado);
          setDataEncontrado(objeto.dataEncontrado);
          setSituacao(objeto.situacao);
          setCategoriaId(String(objeto.categoria.id));
        }
      } catch (error) {
        if (!active) {
          return;
        }
        const parsed = parseApiError(error, 'Não foi possível carregar os dados do formulário.');
        setErrorMessage(parsed.message);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadInitialData();

    return () => {
      active = false;
    };
  }, [isEditMode, objetoId]);

  function clearFieldError(field: string) {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }

  function validate(): ValidationErrorMap {
    const errors: ValidationErrorMap = {};

    if (!nome.trim()) {
      errors.nome = 'O nome é obrigatório.';
    } else if (nome.trim().length > 100) {
      errors.nome = 'O nome deve ter no máximo 100 caracteres.';
    }

    if (descricao.trim().length > 255) {
      errors.descricao = 'A descrição deve ter no máximo 255 caracteres.';
    }

    if (!localEncontrado.trim()) {
      errors.localEncontrado = 'O local é obrigatório.';
    } else if (localEncontrado.trim().length > 255) {
      errors.localEncontrado = 'O local deve ter no máximo 255 caracteres.';
    }

    if (!dataEncontrado) {
      errors.dataEncontrado = 'A data é obrigatória.';
    } else if (dataEncontrado > todayIso) {
      errors.dataEncontrado = 'A data não pode ser futura.';
    }

    if (situacao !== 'DISPONIVEL' && situacao !== 'DEVOLVIDO') {
      errors.situacao = 'A situação é obrigatória.';
    }

    if (!categoriaId || Number.isNaN(Number(categoriaId))) {
      errors.categoriaId = 'A categoria é obrigatória.';
    }

    return errors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    const payload = {
      nome: nome.trim(),
      descricao: descricao.trim() ? descricao.trim() : null,
      localEncontrado: localEncontrado.trim(),
      dataEncontrado,
      situacao,
      categoriaId: Number(categoriaId),
    };

    try {
      if (isEditMode && objetoId !== null) {
        const updated = await objetoService.atualizar(objetoId, payload);
        navigate('/objetos', {
          replace: true,
          state: {
            successMessage: `Objeto "${updated.nome}" atualizado com sucesso.`,
          },
        });
      } else {
        const created = await objetoService.criar(payload);
        navigate('/objetos', {
          replace: true,
          state: {
            successMessage: `Objeto "${created.nome}" cadastrado com sucesso.`,
          },
        });
      }
    } catch (error) {
      const parsed = parseApiError(
        error,
        isEditMode
          ? 'Não foi possível atualizar o objeto.'
          : 'Não foi possível cadastrar o objeto.'
      );
      setFieldErrors(parsed.fieldErrors);
      setErrorMessage(parsed.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">
              {isEditMode ? 'Editar Objeto Encontrado' : 'Cadastrar Novo Objeto'}
            </h1>
            <p className="page-subtitle">
              {isEditMode
                ? 'Atualize as informações ou a situação do objeto no acervo universitário.'
                : 'Preencha os dados do item entregue ao setor de Achados e Perdidos.'}
            </p>
          </div>
          <Link to="/objetos" className="btn btn-secondary">
            Voltar para listagem
          </Link>
        </div>

        <section className="card">
          {loading ? (
            <div className="state-box">
              <div className="spinner" aria-hidden="true" />
              <p>Carregando dados do formulário...</p>
            </div>
          ) : (
            <>
              {errorMessage && (
                <div className="alert alert-error" role="alert">
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <div className="form-grid">
                  <div className="form-field">
                    <label htmlFor="objeto-nome" className="form-label">
                      Nome do objeto<span className="required">*</span>
                    </label>
                    <input
                      id="objeto-nome"
                      type="text"
                      maxLength={100}
                      className={`form-input${fieldErrors.nome ? ' is-invalid' : ''}`}
                      placeholder="Ex.: Fone Bluetooth"
                      value={nome}
                      onChange={(e) => {
                        setNome(e.target.value);
                        clearFieldError('nome');
                      }}
                      disabled={submitting}
                      required
                    />
                    {fieldErrors.nome ? (
                      <span className="field-error">{fieldErrors.nome}</span>
                    ) : (
                      <span className="field-hint">Máximo de 100 caracteres.</span>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="objeto-categoria" className="form-label">
                      Categoria<span className="required">*</span>
                    </label>
                    <select
                      id="objeto-categoria"
                      className={`form-select${fieldErrors.categoriaId ? ' is-invalid' : ''}`}
                      value={categoriaId}
                      onChange={(e) => {
                        setCategoriaId(e.target.value);
                        clearFieldError('categoriaId');
                      }}
                      disabled={submitting}
                      required
                    >
                      <option value="">Selecione uma categoria</option>
                      {categorias.map((categoria) => (
                        <option key={categoria.id} value={categoria.id}>
                          {categoria.nome}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.categoriaId && (
                      <span className="field-error">{fieldErrors.categoriaId}</span>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="objeto-local" className="form-label">
                      Local encontrado<span className="required">*</span>
                    </label>
                    <input
                      id="objeto-local"
                      type="text"
                      maxLength={255}
                      className={`form-input${fieldErrors.localEncontrado ? ' is-invalid' : ''}`}
                      placeholder="Ex.: Biblioteca Central — 2º andar"
                      value={localEncontrado}
                      onChange={(e) => {
                        setLocalEncontrado(e.target.value);
                        clearFieldError('localEncontrado');
                      }}
                      disabled={submitting}
                      required
                    />
                    {fieldErrors.localEncontrado && (
                      <span className="field-error">{fieldErrors.localEncontrado}</span>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="objeto-data" className="form-label">
                      Data encontrado<span className="required">*</span>
                    </label>
                    <input
                      id="objeto-data"
                      type="date"
                      max={todayIso}
                      className={`form-input${fieldErrors.dataEncontrado ? ' is-invalid' : ''}`}
                      value={dataEncontrado}
                      onChange={(e) => {
                        setDataEncontrado(e.target.value);
                        clearFieldError('dataEncontrado');
                      }}
                      disabled={submitting}
                      required
                    />
                    {fieldErrors.dataEncontrado ? (
                      <span className="field-error">{fieldErrors.dataEncontrado}</span>
                    ) : (
                      <span className="field-hint">A data deve ser hoje ou anterior.</span>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="objeto-situacao" className="form-label">
                      Situação<span className="required">*</span>
                    </label>
                    <select
                      id="objeto-situacao"
                      className={`form-select${fieldErrors.situacao ? ' is-invalid' : ''}`}
                      value={situacao}
                      onChange={(e) => {
                        setSituacao(e.target.value as Situacao);
                        clearFieldError('situacao');
                      }}
                      disabled={submitting}
                      required
                    >
                      <option value="DISPONIVEL">Disponível</option>
                      <option value="DEVOLVIDO">Devolvido</option>
                    </select>
                    {fieldErrors.situacao && (
                      <span className="field-error">{fieldErrors.situacao}</span>
                    )}
                  </div>

                  <div className="form-field full-width">
                    <label htmlFor="objeto-descricao" className="form-label">
                      Descrição
                    </label>
                    <textarea
                      id="objeto-descricao"
                      maxLength={255}
                      className={`form-textarea${fieldErrors.descricao ? ' is-invalid' : ''}`}
                      placeholder="Cor, marca, detalhes identificadores ou acessórios..."
                      value={descricao}
                      onChange={(e) => {
                        setDescricao(e.target.value);
                        clearFieldError('descricao');
                      }}
                      disabled={submitting}
                    />
                    {fieldErrors.descricao ? (
                      <span className="field-error">{fieldErrors.descricao}</span>
                    ) : (
                      <span className="field-hint">
                        Opcional ({descricao.length}/255 caracteres).
                      </span>
                    )}
                  </div>
                </div>

                <div className="form-actions">
                  <Link to="/objetos" className="btn btn-secondary">
                    Cancelar
                  </Link>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting
                      ? 'Salvando...'
                      : isEditMode
                        ? 'Salvar alterações'
                        : 'Cadastrar objeto'}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
