import api from './api';
import type { Categoria } from '../types/objeto';

export const categoriaService = {
  async listar(): Promise<Categoria[]> {
    const { data } = await api.get<Categoria[]>('/categorias');
    return data;
  },

  async buscarPorId(id: number): Promise<Categoria> {
    const { data } = await api.get<Categoria>(`/categorias/${id}`);
    return data;
  },
};
