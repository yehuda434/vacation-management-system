import { apiClient } from '../config/api';
import { VacationReportItem } from '../types';

export const reportsService = {
  async getLikesReport(): Promise<VacationReportItem[]> {
    const { data } = await apiClient.get<VacationReportItem[]>('/reports/likes');
    return data;
  },

  async downloadLikesCsv(): Promise<void> {
    const response = await apiClient.get<Blob>('/reports/csv', {
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Vacation Likes.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};
