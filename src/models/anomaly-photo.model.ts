import { EntityStatus, RiskLevel, AnomalyPhoto } from './index';

export interface CreateAnomalyPhotoInput {
  photo_code: string;
  record_id: string;
  photo_url: string;
  description?: string;
  risk_level?: RiskLevel;
}

export interface UpdateAnomalyPhotoInput {
  description?: string;
  risk_level?: RiskLevel;
  resolved?: boolean;
  resolution_notes?: string;
  resolved_by?: string;
  current_status?: EntityStatus;
}

export interface AnomalyPhotoFilter {
  record_id?: string;
  risk_level?: RiskLevel;
  resolved?: boolean;
  current_status?: EntityStatus;
}

export interface AnomalyPhotoWithRecord extends AnomalyPhoto {
  record_code: string;
  area_name: string;
  executor: string;
}

export interface AnomalyAggregation {
  total_anomalies: number;
  by_risk_level: Record<RiskLevel, number>;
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

export interface AnomalyTrend {
  date: string;
  total: number;
  low: number;
  medium: number;
  high: number;
  critical: number;
}

export const RISK_LEVEL_NAMES: Record<RiskLevel, string> = {
  low: '低风险',
  medium: '中风险',
  high: '高风险',
  critical: '紧急',
};

export const RISK_LEVEL_PRIORITY: Record<RiskLevel, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};
