import { EntityStatus, AreaLevel, RectificationLevel } from '../models';

export interface CreateAreaRequest {
  area_code: string;
  area_name: string;
  area_level?: AreaLevel;
  frequency_per_day?: number;
  responsible_person?: string;
  location?: string;
}

export interface UpdateAreaRequest {
  area_name?: string;
  area_level?: AreaLevel;
  frequency_per_day?: number;
  responsible_person?: string;
  location?: string;
}

export interface AreaStatusChangeRequest {
  status: EntityStatus;
  reason?: string;
}

export interface AreaListQuery {
  page?: number;
  pageSize?: number;
  area_level?: AreaLevel;
  current_status?: EntityStatus;
  responsible_person?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface AreaResponse {
  id: string;
  area_code: string;
  area_name: string;
  area_level: string;
  area_level_name: string;
  frequency_per_day: number;
  responsible_person: string | null;
  location: string | null;
  current_status: string;
  last_disinfection_time: string | null;
  consecutive_misses: number;
  rectification_level: string;
  rectification_level_name: string;
  created_at: string;
  updated_at: string;
}

export interface AreaStatsResponse {
  total_areas: number;
  active_areas: number;
  by_level: Record<string, { count: number; percentage: number }>;
  by_status: Record<string, { count: number; percentage: number }>;
}
