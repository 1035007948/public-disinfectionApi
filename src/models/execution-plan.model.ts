import { EntityStatus, ExecutionPlan } from './index';

export interface CreateExecutionPlanInput {
  plan_code: string;
  plan_name: string;
  area_id: string;
  plan_date: string;
  time_window_start: string;
  time_window_end: string;
  required_materials?: string[];
  responsible_person?: string;
}

export interface UpdateExecutionPlanInput {
  plan_name?: string;
  time_window_start?: string;
  time_window_end?: string;
  required_materials?: string[];
  responsible_person?: string;
  current_status?: EntityStatus;
}

export interface ExecutionPlanFilter {
  area_id?: string;
  plan_date?: string;
  plan_date_from?: string;
  plan_date_to?: string;
  current_status?: EntityStatus;
  responsible_person?: string;
}

export interface BatchImportPlanInput {
  area_id: string;
  plan_date: string;
  time_slots: Array<{
    time_window_start: string;
    time_window_end: string;
    plan_name?: string;
  }>;
  responsible_person?: string;
}

export interface ExecutionPlanWithArea extends ExecutionPlan {
  area_name: string;
  area_level: string;
}

export interface PlanCompletionStats {
  total_plans: number;
  completed_plans: number;
  pending_plans: number;
  overdue_plans: number;
  completion_rate: number;
  by_area_level: Record<string, { total: number; completed: number; rate: number }>;
}
