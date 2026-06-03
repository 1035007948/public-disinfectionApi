import { EntityStatus, ReviewStatus, TraceRecord } from './index';

export interface CreateTraceRecordInput {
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

export interface UpdateTraceRecordInput {
  executor?: string;
  execution_time?: string;
  material_id?: string;
  material_batch?: string;
  material_quantity_used?: number;
  review_status?: ReviewStatus;
  reviewer?: string;
  review_notes?: string;
  current_status?: EntityStatus;
}

export interface TraceRecordFilter {
  area_id?: string;
  plan_id?: string;
  executor?: string;
  review_status?: ReviewStatus;
  execution_time_from?: string;
  execution_time_to?: string;
  is_complete?: boolean;
}

export interface TraceRecordWithDetails extends TraceRecord {
  area_name: string;
  area_level: string;
  plan_name?: string;
  material_name?: string;
}

export interface TraceIntegrityCheck {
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

export interface TraceIntegrityReport {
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

export const REQUIRED_TRACE_FIELDS = [
  'executor',
  'execution_time',
  'material_batch',
  'review_status',
] as const;

export type RequiredTraceField = typeof REQUIRED_TRACE_FIELDS[number];
