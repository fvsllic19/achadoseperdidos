import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  clearStoredSession,
  getStoredSession,
  saveStoredSession,
  setUnauthorizedHandler,
} from '../services/api';
import { authService } from '../services/authService';
import type {
  AuthSession,
  LoginRequest,
  LoginResponse,
  Perfil,
  RegisterRequest,
} from '../types/auth';

interface AuthContextValue {
  token: string | null;
  email: string | null;
  role: Perfil | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (payload: LoginRequest) => Promise<LoginResponse>;
  register: (payload: RegisterRequest) => Promise<LoginResponse>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function toAuthSession(response: LoginResponse): AuthSession {
  const expiresInMs = (response.expiresIn > 0 ? response.expiresIn : 3600) * 1000;
  return {
    token: response.token,
    email: response.email,
    role: response.role,
    expiresAt: Date.now() + expiresInMs,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => getStoredSession());

  const logout = useCallback(() => {
    clearStoredSession();
    setSession(null);
  }, []);

  const persistResponse = useCallback((response: LoginResponse): LoginResponse => {
    const nextSession = toAuthSession(response);
    saveStoredSession(nextSession);
    setSession(nextSession);
    return response;
  }, []);

  const login = useCallback(
    async (payload: LoginRequest): Promise<LoginResponse> => {
      const response = await authService.login(payload);
      return persistResponse(response);
    },
    [persistResponse]
  );

  const register = useCallback(
    async (payload: RegisterRequest): Promise<LoginResponse> => {
      const response = await authService.register(payload);
      return persistResponse(response);
    },
    [persistResponse]
  );

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setSession(null);
    });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, []);

  useEffect(() => {
    if (!session) {
      return;
    }

    const remainingMs = session.expiresAt - Date.now();
    if (remainingMs <= 0) {
      logout();
      return;
    }

    const timerId = window.setTimeout(() => {
      logout();
    }, remainingMs);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [session, logout]);

  const value = useMemo<AuthContextValue>(
    () => ({
      token: session?.token ?? null,
      email: session?.email ?? null,
      role: session?.role ?? null,
      isAuthenticated: Boolean(session?.token && Date.now() < session.expiresAt),
      isAdmin: session?.role === 'ADMIN',
      login,
      register,
      logout,
    }),
    [session, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider.');
  }
  return context;
}
