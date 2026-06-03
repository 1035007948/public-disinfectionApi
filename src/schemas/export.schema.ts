export interface ExportQuery {
  entity_type: 'areas' | 'plans' | 'materials' | 'records' | 'rectifications' | 'anomalies' | 'audit_logs';
  format: 'csv' | 'json';
  date_from?: string;
  date_to?: string;
  area_id?: string;
  status?: string;
}

export interface ExportResponse {
  download_url: string;
  filename: string;
  format: string;
  record_count: number;
  generated_at: string;
  expires_at: string;
}
