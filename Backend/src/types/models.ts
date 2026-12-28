import { RowDataPacket } from 'mysql2';

export type UserRole = 'user' | 'admin';

export interface UserRow extends RowDataPacket {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: Date;
}

export interface PublicUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
}

export interface JwtUserPayload {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
}

export interface VacationRow extends RowDataPacket {
  id: number;
  destination: string;
  description: string;
  start_date: string;
  end_date: string;
  price: string | number;
  image_name: string;
  likes_count?: number;
  is_liked?: number;
}

export interface VacationDto {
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
  vacations: VacationDto[];
  pagination: PaginationMeta;
}

export interface VacationReportRow extends RowDataPacket {
  id: number;
  destination: string;
  likes: number;
}

export interface VacationReportItem {
  id: number;
  destination: string;
  likes: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtUserPayload;
    }
  }
}
