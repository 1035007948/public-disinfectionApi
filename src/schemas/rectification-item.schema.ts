import { EntityStatus, RectificationLevel } from '../models';

export interface CreateRectificationItemRequest {
  item_code: string;
  item_name: string;
  record_id?: string;
  area_id?: string;
  batch_number?: string;
  discovery_time: string;
  rectification_level?: RectificationLevel;
  responsible_person?: string;
  deadline?: string;
}

export interface UpdateRectificationItemRequest {
  item_name?: string;
  rectification_level?: RectificationLevel;
  responsible_person?: string;
  deadline?: string;
}

export interface CloseRectificationItemRequest {
  completion_time?: string;
  closure_notes?: string;
}

export interface RectificationItemListQuery {
  page?: number;
  pageSize?: number;
  area_id?: string;
  record_id?: string;
  rectification_level?: RectificationLevel;
  responsible_person?: string;
  is_closed?: boolean;
  current_status?: EntityStatus;
  discovery_time_from?: string;
  discovery_time_to?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface RectificationItemResponse {
  id: string;
  item_code: string;
  item_name: string;
  record_id: string | null;
  record_code: string | null;
  area_id: string | null;
  area_name: string | null;
  batch_number: string | null;
  discovery_time: string;
  rectification_level: string;
  rectification_level_name: string;
  responsible_person: string | null;
  deadline: string | null;
  completion_time: string | null;
  closure_duration_hours: number | null;
  is_closed: boolean;
  closure_notes: string | null;
  current_status: string;
  created_at: string;
  updated_at: string;
}

export interface RectificationStatsResponse {
  total_items: number;
  closed_items: number;
  pending_items: number;
  overdue_items: number;
  closure_rate: number;
  average_closure_duration_hours: number;
  by_level: Record<string, { total: number; closed: number; rate: number }>;
  by_area: Array<{
    area_id: string;
    area_name: string;
    total: number;
    closed: number;
    rate: number;
  }>;
}

export interface RectificationEscalationResponse {
  area_id: string;
  area_name: string;
  consecutive_misses: number;
  current_level: string;
  escalated_level: string;
  escalation_reason: string;
  recommended_actions: string[];
}
