export interface AuditLogListQuery {
  page?: number;
  pageSize?: number;
  entity_type?: string;
  entity_id?: string;
  action?: string;
  operator?: string;
  created_at_from?: string;
  created_at_to?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface AuditLogResponse {
  id: string;
  entity_type: string;
  entity_id: string;
  entity_name: string | null;
  action: string;
  action_name: string;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  operator: string | null;
  created_at: string;
}
