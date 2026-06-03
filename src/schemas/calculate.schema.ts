export interface CalculateRequest {
  calculation_type: 'plan_completion_rate' | 'trace_integrity_rate' | 'rectification_closure_duration' | 'material_consumption' | 'area_coverage';
  filters?: {
    area_id?: string;
    area_level?: string;
    date_from?: string;
    date_to?: string;
    responsible_person?: string;
  };
}

export interface PlanCompletionRateResult {
  calculation_type: 'plan_completion_rate';
  period: {
    start: string;
    end: string;
  };
  overall: {
    total_plans: number;
    completed_plans: number;
    completion_rate: number;
    reason: string;
  };
  by_area_level: Array<{
    area_level: string;
    area_level_name: string;
    total_plans: number;
    completed_plans: number;
    completion_rate: number;
    reason: string;
  }>;
  by_area: Array<{
    area_id: string;
    area_name: string;
    total_plans: number;
    completed_plans: number;
    completion_rate: number;
    missed_plans: number;
    reason: string;
  }>;
}

export interface TraceIntegrityRateResult {
  calculation_type: 'trace_integrity_rate';
  period: {
    start: string;
    end: string;
  };
  overall: {
    total_records: number;
    complete_records: number;
    integrity_rate: number;
    reason: string;
  };
  by_area: Array<{
    area_id: string;
    area_name: string;
    total_records: number;
    complete_records: number;
    integrity_rate: number;
    missing_items: string[];
    reason: string;
  }>;
  common_issues: Array<{
    issue: string;
    count: number;
    percentage: number;
  }>;
}

export interface RectificationClosureDurationResult {
  calculation_type: 'rectification_closure_duration';
  period: {
    start: string;
    end: string;
  };
  overall: {
    total_items: number;
    closed_items: number;
    average_closure_duration_hours: number;
    within_deadline_rate: number;
    reason: string;
  };
  by_level: Array<{
    rectification_level: string;
    rectification_level_name: string;
    total_items: number;
    closed_items: number;
    average_closure_duration_hours: number;
    within_deadline_rate: number;
    reason: string;
  }>;
  by_area: Array<{
    area_id: string;
    area_name: string;
    total_items: number;
    closed_items: number;
    average_closure_duration_hours: number;
    reason: string;
  }>;
}

export interface MaterialConsumptionResult {
  calculation_type: 'material_consumption';
  period: {
    start: string;
    end: string;
  };
  overall: {
    total_materials: number;
    total_consumed: number;
    average_daily_consumption: number;
    reason: string;
  };
  by_material: Array<{
    material_id: string;
    material_name: string;
    batch_number: string;
    total_consumed: number;
    consumption_rate: number;
    average_daily_consumption: number;
    remaining_quantity: number;
    estimated_days_remaining: number;
    reason: string;
  }>;
  expiration_alerts: Array<{
    material_id: string;
    material_name: string;
    batch_number: string;
    days_until_expiration: number;
    remaining_quantity: number;
    alert_level: string;
    reason: string;
  }>;
}

export interface AreaCoverageResult {
  calculation_type: 'area_coverage';
  period: {
    start: string;
    end: string;
  };
  overall: {
    total_areas: number;
    covered_areas: number;
    coverage_rate: number;
    duplicate_coverages: number;
    missed_areas: number;
    reason: string;
  };
  by_area_level: Array<{
    area_level: string;
    area_level_name: string;
    total_areas: number;
    covered_areas: number;
    coverage_rate: number;
    reason: string;
  }>;
  missed_areas: Array<{
    area_id: string;
    area_name: string;
    area_level: string;
    expected_frequency: number;
    actual_frequency: number;
    consecutive_misses: number;
    reason: string;
  }>;
  duplicate_coverages: Array<{
    area_id: string;
    area_name: string;
    date: string;
    count: number;
    executors: string[];
    reason: string;
  }>;
}

export type CalculateResult =
  | PlanCompletionRateResult
  | TraceIntegrityRateResult
  | RectificationClosureDurationResult
  | MaterialConsumptionResult
  | AreaCoverageResult;
