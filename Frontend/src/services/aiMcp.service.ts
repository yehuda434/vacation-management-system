import { apiClient } from '../config/api';
import { AiRecommendationResult, McpAskResult } from '../types';

export const aiMcpService = {
  async getDestinationRecommendation(
    destination: string
  ): Promise<AiRecommendationResult> {
    const { data } = await apiClient.post<AiRecommendationResult>('/ai/recommend', {
      destination: destination.trim(),
    });
    return data;
  },

  async askMcpDatabase(question: string): Promise<McpAskResult> {
    const { data } = await apiClient.post<McpAskResult>('/mcp/ask', {
      question: question.trim(),
    });
    return data;
  },
};
