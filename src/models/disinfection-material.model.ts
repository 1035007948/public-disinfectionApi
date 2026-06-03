import { EntityStatus, DisinfectionMaterial } from './index';

export interface CreateDisinfectionMaterialInput {
  material_code: string;
  material_name: string;
  batch_number: string;
  production_date: string;
  expiration_date: string;
  quantity: number;
  unit: string;
  responsible_person?: string;
  supplier?: string;
}

export interface UpdateDisinfectionMaterialInput {
  material_name?: string;
  quantity?: number;
  responsible_person?: string;
  supplier?: string;
  current_status?: EntityStatus;
}

export interface MaterialFilter {
  current_status?: EntityStatus;
  is_expired?: boolean;
  expiration_date_from?: string;
  expiration_date_to?: string;
  responsible_person?: string;
  search?: string;
}

export interface MaterialWithUsage extends DisinfectionMaterial {
  total_used: number;
  remaining_quantity: number;
  usage_records_count: number;
}

export interface MaterialExpirationAlert {
  material_id: string;
  material_name: string;
  batch_number: string;
  expiration_date: Date;
  days_until_expiration: number;
  remaining_quantity: number;
  alert_level: 'warning' | 'critical' | 'expired';
}

export interface MaterialConsumptionStats {
  material_id: string;
  material_name: string;
  batch_number: string;
  total_consumed: number;
  consumption_rate: number;
  average_daily_consumption: number;
  estimated_days_remaining: number;
}
