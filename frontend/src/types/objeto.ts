export type Situacao = 'DISPONIVEL' | 'DEVOLVIDO';

export interface Categoria {
  id: number;
  nome: string;
  descricao: string | null;
}

export interface ObjetoRequest {
  nome: string;
  descricao?: string | null;
  localEncontrado: string;
  dataEncontrado: string;
  situacao: Situacao;
  categoriaId: number;
}

export interface ObjetoResponse {
  id: number;
  nome: string;
  descricao: string | null;
  localEncontrado: string;
  dataEncontrado: string;
  situacao: Situacao;
  categoria: Categoria;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
}

export interface ObjetoFilters {
  nome?: string;
  situacao?: Situacao | '';
  dataEncontrado?: string;
  categoriaId?: number | '';
  localEncontrado?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export type ValidationErrorMap = Record<string, string>;
