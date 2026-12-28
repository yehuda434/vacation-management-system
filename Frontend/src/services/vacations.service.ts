import { apiClient } from '../config/api';
import {
  LikeToggleResponse,
  PaginatedVacationsResponse,
  Vacation,
  VacationFilter,
} from '../types';

export interface VacationFormValues {
  destination: string;
  description: string;
  startDate: string;
  endDate: string;
  price: string;
  image?: File | null;
}

function buildVacationFormData(values: VacationFormValues): FormData {
  const formData = new FormData();
  formData.append('destination', values.destination.trim());
  formData.append('description', values.description.trim());
  formData.append('startDate', values.startDate);
  formData.append('endDate', values.endDate);
  formData.append('price', values.price);
  if (values.image) {
    formData.append('image', values.image);
  }
  return formData;
}

export const vacationsService = {
  async getVacations(
    page = 1,
    filter: VacationFilter = 'all',
    limit = 9
  ): Promise<PaginatedVacationsResponse> {
    const { data } = await apiClient.get<PaginatedVacationsResponse>('/vacations', {
      params: { page, limit, filter },
    });
    return data;
  },

  async getVacationById(id: number): Promise<Vacation> {
    const { data } = await apiClient.get<Vacation>(`/vacations/${id}`);
    return data;
  },

  async createVacation(values: VacationFormValues): Promise<Vacation> {
    const formData = buildVacationFormData(values);
    const { data } = await apiClient.post<Vacation>('/vacations', formData);
    return data;
  },

  async updateVacation(id: number, values: VacationFormValues): Promise<Vacation> {
    const formData = buildVacationFormData(values);
    const { data } = await apiClient.put<Vacation>(`/vacations/${id}`, formData);
    return data;
  },

  async deleteVacation(id: number): Promise<void> {
    await apiClient.delete(`/vacations/${id}`);
  },

  async likeVacation(id: number): Promise<LikeToggleResponse> {
    const { data } = await apiClient.post<LikeToggleResponse>(`/vacations/${id}/like`);
    return data;
  },

  async unlikeVacation(id: number): Promise<LikeToggleResponse> {
    const { data } = await apiClient.delete<LikeToggleResponse>(`/vacations/${id}/like`);
    return data;
  },
};
