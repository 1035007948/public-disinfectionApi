import { EntityStatus } from '../models';

export interface CreatePlanRequest {
  plan_code: string;
  plan_name: string;
  area_id: string;
  plan_date: string;
  time_window_start: string;
  time_window_end: string;
  required_materials?: string[];
  responsible_person?: string;
}

export interface UpdatePlanRequest {
  plan_name?: string;
  time_window_start?: string;
  time_window_end?: string;
  required_materials?: string[];
  responsible_person?: string;
}

export interface BatchImportPlansRequest {
  area_id: string;
  plan_date: string;
  time_slots: Array<{
    time_window_start: string;
    time_window_end: string;
    plan_name?: string;
  }>;
  responsible_person?: string;
}

export interface ReviewPlanRequest {
  review_result: 'approved' | 'rejected';
  notes?: string;
}

export interface PlanListQuery {
  page?: number;
  pageSize?: number;
  area_id?: string;
  plan_date?: string;
  plan_date_from?: string;
  plan_date_to?: string;
  current_status?: EntityStatus;
  responsible_person?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PlanResponse {
  id: string;
  plan_code: string;
  plan_name: string;
  area_id: string;
  area_name: string;
  area_level: string;
  plan_date: string;
  time_window_start: string;
  time_window_end: string;
  required_materials: string[];
  responsible_person: string | null;
  current_status: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlanCompletionStatsResponse {
  total_plans: number;
  completed_plans: number;
  pending_plans: number;
  overdue_plans: number;
  completion_rate: number;
  by_area_level: Record<string, { total: number; completed: number; rate: number }>;
}
