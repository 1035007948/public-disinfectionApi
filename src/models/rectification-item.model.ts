import { EntityStatus, RectificationLevel, RectificationItem } from './index';

export interface CreateRectificationItemInput {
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

export interface UpdateRectificationItemInput {
  item_name?: string;
  rectification_level?: RectificationLevel;
  responsible_person?: string;
  deadline?: string;
  completion_time?: string;
  closure_notes?: string;
  current_status?: EntityStatus;
}

export interface RectificationItemFilter {
  area_id?: string;
  record_id?: string;
  rectification_level?: RectificationLevel;
  responsible_person?: string;
  is_closed?: boolean;
  current_status?: EntityStatus;
  discovery_time_from?: string;
  discovery_time_to?: string;
}

export interface RectificationItemWithDetails extends RectificationItem {
  area_name?: string;
  record_code?: string;
}

export interface RectificationClosureCalculation {
  item_id: string;
  item_code: string;
  item_name: string;
  discovery_time: Date;
  completion_time: Date | null;
  closure_duration_hours: number | null;
  is_within_deadline: boolean | null;
  deadline: Date | null;
  status: 'pending' | 'in_progress' | 'completed' | 'overdue';
}

export interface RectificationStats {
  total_items: number;
  closed_items: number;
  pending_items: number;
  overdue_items: number;
  closure_rate: number;
  average_closure_duration_hours: number;
  by_level: Record<RectificationLevel, { total: number; closed: number; rate: number }>;
  by_area: Array<{
    area_id: string;
    area_name: string;
    total: number;
    closed: number;
    rate: number;
  }>;
}

export interface RectificationEscalation {
  area_id: string;
  area_name: string;
  consecutive_misses: number;
  current_level: RectificationLevel;
  escalated_level: RectificationLevel;
  escalation_reason: string;
  recommended_actions: string[];
}
