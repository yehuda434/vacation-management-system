export type UserRole = 'user' | 'admin';

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface Vacation {
  id: number;
  destination: string;
  description: string;
  startDate: string;
  endDate: string;
  price: number;
  imageName: string;
  likesCount: number;
  isLiked: boolean;
}

export type VacationFilter = 'all' | 'liked' | 'active' | 'upcoming';

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface PaginatedVacationsResponse {
  vacations: Vacation[];
  pagination: PaginationMeta;
}

export interface LikeToggleResponse {
  vacationId: number;
  likesCount: number;
  isLiked: boolean;
}

export interface VacationReportItem {
  id: number;
  destination: string;
  likes: number;
}

export interface AiRecommendationResult {
  destination: string;
  title: string;
  subtitle: string;
  overview: string;
  highlights: string[];
  travelTip: string;
  bestTimeToVisit: string;
  source: 'gemini' | 'fallback';
}

export interface McpAskResult {
  question: string;
  answer: string;
  toolsUsed: string[];
  availableTools: string[];
  source: 'gemini-mcp' | 'direct-mcp';
}
