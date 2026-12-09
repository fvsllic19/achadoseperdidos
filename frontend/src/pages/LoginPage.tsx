import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { parseApiError } from '../services/api';
import type { ValidationErrorMap } from '../types/objeto';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface LocationState {
  from?: {
    pathname: string;
  };
}

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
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
    }

    if (!senha.trim()) {
      errors.senha = 'A senha é obrigatória.';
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
      await login({
        email: email.trim(),
        senha,
      });

      const state = location.state as LocationState | null;
      const redirectTo = state?.from?.pathname || '/objetos';
      navigate(redirectTo, { replace: true });
    } catch (error) {
      const parsed = parseApiError(error, 'Não foi possível realizar o login.');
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
          <h1 className="auth-title">Achados e Perdidos</h1>
          <p className="auth-subtitle">Entre com seu e-mail e senha institucionais</p>
        </div>

        {errorMessage && (
          <div className="alert alert-error" role="alert">
            <span>{errorMessage}</span>
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="login-email" className="form-label">
              E-mail<span className="required">*</span>
            </label>
            <input
              id="login-email"
              type="email"
              className={`form-input${fieldErrors.email ? ' is-invalid' : ''}`}
              placeholder="usuario@universidade.com"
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
            <label htmlFor="login-senha" className="form-label">
              Senha<span className="required">*</span>
            </label>
            <input
              id="login-senha"
              type="password"
              className={`form-input${fieldErrors.senha ? ' is-invalid' : ''}`}
              placeholder="Digite sua senha"
              value={senha}
              onChange={(e) => {
                setSenha(e.target.value);
                if (fieldErrors.senha) {
                  setFieldErrors((prev) => ({ ...prev, senha: '' }));
                }
              }}
              autoComplete="current-password"
              disabled={submitting}
              required
            />
            {fieldErrors.senha && <span className="field-error">{fieldErrors.senha}</span>}
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <div className="auth-footer">
          Ainda não possui conta? <Link to="/cadastro">Cadastre-se</Link>
        </div>
      </main>
    </div>
  );
}
