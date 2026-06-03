import { EntityStatus, ReviewStatus } from '../models';

export interface CreateTraceRecordRequest {
  record_code: string;
  plan_id?: string;
  area_id: string;
  executor: string;
  execution_time: string;
  time_window_start?: string;
  time_window_end?: string;
  material_id?: string;
  material_batch?: string;
  material_quantity_used?: number;
}

export interface UpdateTraceRecordRequest {
  executor?: string;
  execution_time?: string;
  material_id?: string;
  material_batch?: string;
  material_quantity_used?: number;
  review_notes?: string;
}

export interface TraceRecordListQuery {
  page?: number;
  pageSize?: number;
  area_id?: string;
  plan_id?: string;
  executor?: string;
  review_status?: ReviewStatus;
  execution_time_from?: string;
  execution_time_to?: string;
  is_complete?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface TraceRecordResponse {
  id: string;
  record_code: string;
  plan_id: string | null;
  plan_name: string | null;
  area_id: string;
  area_name: string;
  area_level: string;
  executor: string;
  execution_time: string;
  time_window_start: string | null;
  time_window_end: string | null;
  material_id: string | null;
  material_name: string | null;
  material_batch: string | null;
  material_quantity_used: number;
  review_status: string;
  reviewer: string | null;
  review_time: string | null;
  review_notes: string | null;
  is_complete: boolean;
  missing_items: string[] | null;
  current_status: string;
  created_at: string;
  updated_at: string;
}

export interface TraceIntegrityCheckResponse {
  record_id: string;
  record_code: string;
  is_complete: boolean;
  missing_items: string[];
  completeness_score: number;
  issues: Array<{
    field: string;
    issue: string;
    severity: 'warning' | 'error';
  }>;
}

export interface TraceIntegrityReportResponse {
  total_records: number;
  complete_records: number;
  incomplete_records: number;
  integrity_rate: number;
  common_issues: Array<{
    issue: string;
    count: number;
    percentage: number;
  }>;
}

export interface AnomalyAggregationResponse {
  total_anomalies: number;
  by_risk_level: Record<string, number>;
  resolved_count: number;
  unresolved_count: number;
  resolution_rate: number;
  by_area: Array<{
    area_id: string;
    area_name: string;
    anomaly_count: number;
    high_risk_count: number;
  }>;
}
