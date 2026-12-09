export type Perfil = 'ADMIN' | 'USUARIO';

export interface LoginRequest {
  email: string;
  senha: string;
}

export interface RegisterRequest {
  email: string;
  senha: string;
}

export interface LoginResponse {
  token: string;
  expiresIn: number;
  email: string;
  role: Perfil;
}

export interface AuthSession {
  token: string;
  email: string;
  role: Perfil;
  expiresAt: number;
}
