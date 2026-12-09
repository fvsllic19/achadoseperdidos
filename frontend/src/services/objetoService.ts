import api from './api';
import type {
  ObjetoFilters,
  ObjetoRequest,
  ObjetoResponse,
  PageResponse,
} from '../types/objeto';

function buildQueryParams(filters?: ObjetoFilters): Record<string, string | number> {
  if (!filters) {
    return {};
  }

  const params: Record<string, string | number> = {};

  if (filters.nome && filters.nome.trim() !== '') {
    params.nome = filters.nome.trim();
  }
  if (filters.situacao) {
    params.situacao = filters.situacao;
  }
  if (filters.dataEncontrado && filters.dataEncontrado.trim() !== '') {
    params.dataEncontrado = filters.dataEncontrado.trim();
  }
  if (typeof filters.categoriaId === 'number' && !Number.isNaN(filters.categoriaId)) {
    params.categoriaId = filters.categoriaId;
  }
  if (filters.localEncontrado && filters.localEncontrado.trim() !== '') {
    params.localEncontrado = filters.localEncontrado.trim();
  }
  if (typeof filters.page === 'number') {
    params.page = filters.page;
  }
  if (typeof filters.size === 'number') {
    params.size = filters.size;
  }
  if (filters.sort && filters.sort.trim() !== '') {
    params.sort = filters.sort.trim();
  }

  return params;
}

export const objetoService = {
  async listarAdmin(filters?: ObjetoFilters): Promise<PageResponse<ObjetoResponse>> {
    const { data } = await api.get<PageResponse<ObjetoResponse>>('/objetos', {
      params: buildQueryParams(filters),
    });
    return data;
  },

  async listarDisponiveis(
    filters?: Omit<ObjetoFilters, 'situacao'>
  ): Promise<PageResponse<ObjetoResponse>> {
    const { data } = await api.get<PageResponse<ObjetoResponse>>('/objetos/disponiveis', {
      params: buildQueryParams(filters),
    });
    return data;
  },

  async buscarPorNome(nome: string): Promise<ObjetoResponse[]> {
    const { data } = await api.get<ObjetoResponse[] | string>('/objetos/buscar', {
      params: { nome },
    });

    if (typeof data === 'string') {
      return [];
    }

    return data;
  },

  async buscarPorId(id: number): Promise<ObjetoResponse> {
    const { data } = await api.get<ObjetoResponse>(`/objetos/${id}`);
    return data;
  },

  async criar(payload: ObjetoRequest): Promise<ObjetoResponse> {
    const { data } = await api.post<ObjetoResponse>('/objetos', payload);
    return data;
  },

  async atualizar(id: number, payload: ObjetoRequest): Promise<ObjetoResponse> {
    const { data } = await api.put<ObjetoResponse>(`/objetos/${id}`, payload);
    return data;
  },

  async remover(id: number): Promise<void> {
    await api.delete(`/objetos/${id}`);
  },
};
