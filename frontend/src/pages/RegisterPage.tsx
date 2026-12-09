import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { parseApiError } from '../services/api';
import type { ValidationErrorMap } from '../types/objeto';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
  const { isAuthenticated, register } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [fieldErrors, setFieldErrors] = useState<ValidationErrorMap>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/objetos" replace />;
  }

  function validate(): ValidationErrorMap {
    const errors: ValidationErrorMap = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = 'O e-mail é obrigatório.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = 'Informe um e-mail válido.';
    } else if (trimmedEmail.length > 255) {
      errors.email = 'O e-mail deve ter no máximo 255 caracteres.';
    }

    if (!senha) {
      errors.senha = 'A senha é obrigatória.';
    } else if (senha.length < 6 || senha.length > 100) {
      errors.senha = 'A senha deve ter entre 6 e 100 caracteres.';
    }

    if (!confirmarSenha) {
      errors.confirmarSenha = 'Confirme sua senha.';
    } else if (senha !== confirmarSenha) {
      errors.confirmarSenha = 'As senhas informadas não conferem.';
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

    try {
      await register({
        email: email.trim(),
        senha,
      });

      navigate('/objetos', { replace: true });
    } catch (error) {
      const parsed = parseApiError(error, 'Não foi possível concluir o cadastro.');
      setFieldErrors(parsed.fieldErrors);
      setErrorMessage(parsed.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <main className="auth-card">
        <div className="auth-header">
          <div className="brand-mark" aria-hidden="true">
            AP
          </div>
          <h1 className="auth-title">Criar Conta</h1>
          <p className="auth-subtitle">
            Cadastre-se como usuário para consultar objetos disponíveis no campus
          </p>
        </div>

        {errorMessage && (
          <div className="alert alert-error" role="alert">
            <span>{errorMessage}</span>
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="register-email" className="form-label">
              E-mail institucional<span className="required">*</span>
            </label>
            <input
              id="register-email"
              type="email"
              maxLength={255}
              className={`form-input${fieldErrors.email ? ' is-invalid' : ''}`}
              placeholder="aluno@universidade.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: '' }));
                }
              }}
              autoComplete="email"
              disabled={submitting}
              required
            />
            {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="register-senha" className="form-label">
              Senha<span className="required">*</span>
            </label>
            <input
              id="register-senha"
              type="password"
              minLength={6}
              maxLength={100}
              className={`form-input${fieldErrors.senha ? ' is-invalid' : ''}`}
              placeholder="Mínimo de 6 caracteres"
              value={senha}
              onChange={(e) => {
                setSenha(e.target.value);
                if (fieldErrors.senha) {
                  setFieldErrors((prev) => ({ ...prev, senha: '' }));
                }
              }}
              autoComplete="new-password"
              disabled={submitting}
              required
            />
            {fieldErrors.senha ? (
              <span className="field-error">{fieldErrors.senha}</span>
            ) : (
              <span className="field-hint">Use entre 6 e 100 caracteres.</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="register-confirmar-senha" className="form-label">
              Confirmar senha<span className="required">*</span>
            </label>
            <input
              id="register-confirmar-senha"
              type="password"
              className={`form-input${fieldErrors.confirmarSenha ? ' is-invalid' : ''}`}
              placeholder="Repita sua senha"
              value={confirmarSenha}
              onChange={(e) => {
                setConfirmarSenha(e.target.value);
                if (fieldErrors.confirmarSenha) {
                  setFieldErrors((prev) => ({ ...prev, confirmarSenha: '' }));
                }
              }}
              autoComplete="new-password"
              disabled={submitting}
              required
            />
            {fieldErrors.confirmarSenha && (
              <span className="field-error">{fieldErrors.confirmarSenha}</span>
            )}
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Cadastrando...' : 'Criar conta'}
          </button>
        </form>

        <div className="auth-footer">
          Já possui conta? <Link to="/login">Entrar</Link>
        </div>
      </main>
    </div>
  );
}
