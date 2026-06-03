import { EntityStatus } from '../models';

export interface CreateMaterialRequest {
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

export interface UpdateMaterialRequest {
  material_name?: string;
  quantity?: number;
  responsible_person?: string;
  supplier?: string;
}

export interface MaterialListQuery {
  page?: number;
  pageSize?: number;
  current_status?: EntityStatus;
  is_expired?: boolean;
  expiration_date_from?: string;
  expiration_date_to?: string;
  responsible_person?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface MaterialResponse {
  id: string;
  material_code: string;
  material_name: string;
  batch_number: string;
  production_date: string;
  expiration_date: string;
  quantity: number;
  unit: string;
  responsible_person: string | null;
  supplier: string | null;
  current_status: string;
  is_expired: boolean;
  days_until_expiration: number;
  created_at: string;
  updated_at: string;
}

export interface MaterialExpirationAlertResponse {
  material_id: string;
  material_name: string;
  batch_number: string;
  expiration_date: string;
  days_until_expiration: number;
  remaining_quantity: number;
  alert_level: 'warning' | 'critical' | 'expired';
}

export interface MaterialConsumptionStatsResponse {
  material_id: string;
  material_name: string;
  batch_number: string;
  total_consumed: number;
  consumption_rate: number;
  average_daily_consumption: number;
  estimated_days_remaining: number;
}
