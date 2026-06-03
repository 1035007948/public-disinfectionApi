export type EntityStatus = 'active' | 'inactive' | 'pending' | 'completed' | 'closed';
export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'timeout';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type AreaLevel = 'level_1' | 'level_2' | 'level_3' | 'level_4';
export type RectificationLevel = 'minor' | 'moderate' | 'major' | 'critical';

export interface BaseEntity {
  id: string;
  current_status: EntityStatus;
  created_at: Date;
  updated_at: Date;
}

export interface DisinfectionArea extends BaseEntity {
  area_code: string;
  area_name: string;
  area_level: AreaLevel;
  frequency_per_day: number;
  responsible_person: string | null;
  location: string | null;
  last_disinfection_time: Date | null;
  consecutive_misses: number;
  rectification_level: RectificationLevel;
}

export interface ExecutionPlan extends BaseEntity {
  plan_code: string;
  plan_name: string;
  area_id: string;
  plan_date: Date;
  time_window_start: string;
  time_window_end: string;
  required_materials: string[];
  responsible_person: string | null;
  completed_at: Date | null;
}

export interface DisinfectionMaterial extends BaseEntity {
  material_code: string;
  material_name: string;
  batch_number: string;
  production_date: Date;
  expiration_date: Date;
  quantity: number;
  unit: string;
  responsible_person: string | null;
  supplier: string | null;
  is_expired: boolean;
}

export interface TraceRecord extends BaseEntity {
  record_code: string;
  plan_id: string | null;
  area_id: string;
  executor: string;
  execution_time: Date;
  time_window_start: string | null;
  time_window_end: string | null;
  material_id: string | null;
  material_batch: string | null;
  material_quantity_used: number;
  review_status: ReviewStatus;
  reviewer: string | null;
  review_time: Date | null;
  review_notes: string | null;
  is_complete: boolean;
  missing_items: string[] | null;
}

export interface ReviewTask extends BaseEntity {
  task_code: string;
  task_name: string;
  record_id: string | null;
  area_id: string | null;
  reviewer: string;
  scheduled_time: Date | null;
  completed_time: Date | null;
  review_result: ReviewStatus;
  notes: string | null;
}

export interface AnomalyPhoto extends BaseEntity {
  photo_code: string;
  record_id: string;
  photo_url: string;
  description: string | null;
  risk_level: RiskLevel;
  resolved: boolean;
  resolution_notes: string | null;
  resolved_by: string | null;
  resolved_at: Date | null;
}

export interface RectificationItem extends BaseEntity {
  item_code: string;
  item_name: string;
  record_id: string | null;
  area_id: string | null;
  batch_number: string | null;
  discovery_time: Date;
  rectification_level: RectificationLevel;
  responsible_person: string | null;
  deadline: Date | null;
  completion_time: Date | null;
  closure_duration_hours: number | null;
  is_closed: boolean;
  closure_notes: string | null;
}

export interface AuditLog {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  operator: string | null;
  created_at: Date;
}

export interface Rule extends BaseEntity {
  rule_code: string;
  rule_name: string;
  rule_type: string;
  rule_config: Record<string, unknown>;
  is_enabled: boolean;
  priority: number;
  description: string | null;
}

export * from './disinfection-area.model';
export * from './execution-plan.model';
export * from './disinfection-material.model';
export * from './trace-record.model';
export * from './review-task.model';
export * from './anomaly-photo.model';
export * from './rectification-item.model';
export * from './rule.model';
export * from './audit-log.model';
