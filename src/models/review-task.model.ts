import { EntityStatus, ReviewStatus, ReviewTask } from './index';

export interface CreateReviewTaskInput {
  task_code: string;
  task_name: string;
  record_id?: string;
  area_id?: string;
  reviewer: string;
  scheduled_time?: string;
  notes?: string;
}

export interface UpdateReviewTaskInput {
  task_name?: string;
  reviewer?: string;
  scheduled_time?: string;
  notes?: string;
  review_result?: ReviewStatus;
  completed_time?: string;
  current_status?: EntityStatus;
}

export interface ReviewTaskFilter {
  reviewer?: string;
  area_id?: string;
  record_id?: string;
  review_result?: ReviewStatus;
  current_status?: EntityStatus;
  scheduled_time_from?: string;
  scheduled_time_to?: string;
}

export interface ReviewTaskWithDetails extends ReviewTask {
  area_name?: string;
  record_code?: string;
  executor?: string;
}

export interface ReviewTaskHistory {
  task_id: string;
  task_code: string;
  task_name: string;
  area_name: string;
  record_code: string;
  executor: string;
  review_result: ReviewStatus;
  scheduled_time: Date;
  completed_time: Date | null;
  notes: string | null;
  created_at: Date;
}

export interface ReviewerWorkload {
  reviewer: string;
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  timeout_tasks: number;
  completion_rate: number;
  average_completion_time_hours: number;
}
