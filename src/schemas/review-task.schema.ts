import { EntityStatus, ReviewStatus } from '../models';

export interface CreateReviewTaskRequest {
  task_code: string;
  task_name: string;
  record_id?: string;
  area_id?: string;
  reviewer: string;
  scheduled_time?: string;
  notes?: string;
}

export interface UpdateReviewTaskRequest {
  task_name?: string;
  reviewer?: string;
  scheduled_time?: string;
  notes?: string;
}

export interface CompleteReviewTaskRequest {
  review_result: 'approved' | 'rejected' | 'timeout';
  notes?: string;
}

export interface ReviewTaskListQuery {
  page?: number;
  pageSize?: number;
  reviewer?: string;
  area_id?: string;
  record_id?: string;
  review_result?: ReviewStatus;
  current_status?: EntityStatus;
  scheduled_time_from?: string;
  scheduled_time_to?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ReviewTaskResponse {
  id: string;
  task_code: string;
  task_name: string;
  record_id: string | null;
  record_code: string | null;
  area_id: string | null;
  area_name: string | null;
  reviewer: string;
  scheduled_time: string | null;
  completed_time: string | null;
  review_result: string;
  notes: string | null;
  current_status: string;
  created_at: string;
  updated_at: string;
}

export interface ReviewTaskHistoryResponse {
  task_id: string;
  task_code: string;
  task_name: string;
  area_name: string;
  record_code: string;
  executor: string;
  review_result: string;
  scheduled_time: string;
  completed_time: string | null;
  notes: string | null;
  created_at: string;
}

export interface ReviewerWorkloadResponse {
  reviewer: string;
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  timeout_tasks: number;
  completion_rate: number;
  average_completion_time_hours: number;
}
