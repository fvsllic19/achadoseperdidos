import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { AuthSession } from '../types/auth';
import type { ValidationErrorMap } from '../types/objeto';

export const AUTH_STORAGE_KEY = 'achadoseperdidos.session';

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

export function getStoredSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      typeof parsed.token !== 'string' ||
      typeof parsed.email !== 'string' ||
      (parsed.role !== 'ADMIN' && parsed.role !== 'USUARIO') ||
      typeof parsed.expiresAt !== 'number'
    ) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }

    if (Date.now() >= parsed.expiresAt) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }

    return parsed as AuthSession;
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

export function saveStoredSession(session: AuthSession): void {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
}

export function clearStoredSession(): void {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const session = getStoredSession();
  if (session?.token) {
    config.headers.Authorization = `Bearer ${session.token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url ?? '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthEndpoint) {
      clearStoredSession();
      if (unauthorizedHandler) {
        unauthorizedHandler();
      } else if (
        window.location.pathname !== '/login' &&
        window.location.pathname !== '/cadastro'
      ) {
        window.location.replace('/login');
      }
    }

    return Promise.reject(error);
  }
);

export interface ParsedApiError {
  status?: number;
  message: string;
  fieldErrors: ValidationErrorMap;
}

export function parseApiError(error: unknown, fallbackMessage: string): ParsedApiError {
  if (!axios.isAxiosError(error)) {
    return {
      message: fallbackMessage,
      fieldErrors: {},
    };
  }

  const status = error.response?.status;
  const data = error.response?.data;

  if (typeof data === 'string' && data.trim().length > 0) {
    return {
      status,
      message: data,
      fieldErrors: {},
    };
  }

  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const entries = Object.entries(data as Record<string, unknown>);
    const fieldErrors: ValidationErrorMap = {};

    for (const [key, value] of entries) {
      if (typeof value === 'string') {
        fieldErrors[key] = value;
      }
    }

    if (typeof fieldErrors.message === 'string' && Object.keys(fieldErrors).length === 1) {
      return {
        status,
        message: fieldErrors.message,
        fieldErrors: {},
      };
    }

    if (Object.keys(fieldErrors).length > 0) {
      return {
        status,
        message: 'Verifique os campos destacados e tente novamente.',
        fieldErrors,
      };
    }
  }

  if (status === 401) {
    return {
      status,
      message: 'Credenciais inválidas ou sessão expirada.',
      fieldErrors: {},
    };
  }

  if (status === 403) {
    return {
      status,
      message: 'Você não tem permissão para realizar esta ação.',
      fieldErrors: {},
    };
  }

  if (status === 404) {
    return {
      status,
      message: 'Recurso não encontrado.',
      fieldErrors: {},
    };
  }

  if (!error.response) {
    return {
      message: 'Não foi possível conectar ao servidor. Verifique se a API está em execução.',
      fieldErrors: {},
    };
  }

  return {
    status,
    message: fallbackMessage,
    fieldErrors: {},
  };
}

export default api;
