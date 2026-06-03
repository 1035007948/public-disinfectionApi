import { EntityStatus, RiskLevel } from '../models';

export interface CreateAnomalyPhotoRequest {
  photo_code: string;
  record_id: string;
  photo_url: string;
  description?: string;
  risk_level?: RiskLevel;
}

export interface UpdateAnomalyPhotoRequest {
  description?: string;
  risk_level?: RiskLevel;
}

export interface ResolveAnomalyPhotoRequest {
  resolution_notes: string;
  resolved_by: string;
}

export interface AnomalyPhotoListQuery {
  page?: number;
  pageSize?: number;
  record_id?: string;
  risk_level?: RiskLevel;
  resolved?: boolean;
  current_status?: EntityStatus;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface AnomalyPhotoResponse {
  id: string;
  photo_code: string;
  record_id: string;
  record_code: string;
  area_name: string;
  executor: string;
  photo_url: string;
  description: string | null;
  risk_level: string;
  risk_level_name: string;
  resolved: boolean;
  resolution_notes: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  current_status: string;
  created_at: string;
  updated_at: string;
}

export interface AnomalyTrendResponse {
  date: string;
  total: number;
  low: number;
  medium: number;
  high: number;
  critical: number;
}
