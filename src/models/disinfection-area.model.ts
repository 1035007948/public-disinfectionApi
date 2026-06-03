import { EntityStatus, AreaLevel, RectificationLevel, DisinfectionArea } from './index';

export interface CreateDisinfectionAreaInput {
  area_code: string;
  area_name: string;
  area_level?: AreaLevel;
  frequency_per_day?: number;
  responsible_person?: string;
  location?: string;
}

export interface UpdateDisinfectionAreaInput {
  area_name?: string;
  area_level?: AreaLevel;
  frequency_per_day?: number;
  responsible_person?: string;
  location?: string;
  current_status?: EntityStatus;
}

export interface DisinfectionAreaFilter {
  area_level?: AreaLevel;
  current_status?: EntityStatus;
  responsible_person?: string;
  search?: string;
}

export interface DisinfectionAreaWithStats extends DisinfectionArea {
  total_plans: number;
  completed_plans: number;
  completion_rate: number;
  total_records: number;
  complete_records: number;
  trace_integrity_rate: number;
}

export interface AreaMissCalculation {
  area_id: string;
  area_name: string;
  consecutive_misses: number;
  current_rectification_level: RectificationLevel;
  recommended_rectification_level: RectificationLevel;
  reason: string;
}

export const AREA_LEVEL_NAMES: Record<AreaLevel, string> = {
  level_1: '一级区域（高风险）',
  level_2: '二级区域（中风险）',
  level_3: '三级区域（低风险）',
  level_4: '四级区域（普通区域）',
};

export const RECTIFICATION_LEVEL_NAMES: Record<RectificationLevel, string> = {
  minor: '轻微',
  moderate: '中等',
  major: '严重',
  critical: '紧急',
};
