export interface CreateRuleRequest {
  rule_code: string;
  rule_name: string;
  rule_type: string;
  rule_config: Record<string, unknown>;
  is_enabled?: boolean;
  priority?: number;
  description?: string;
}

export interface UpdateRuleRequest {
  rule_name?: string;
  rule_config?: Record<string, unknown>;
  is_enabled?: boolean;
  priority?: number;
  description?: string;
}

export interface ToggleRuleRequest {
  is_enabled: boolean;
}

export interface RuleListQuery {
  page?: number;
  pageSize?: number;
  rule_type?: string;
  is_enabled?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface RuleResponse {
  id: string;
  rule_code: string;
  rule_name: string;
  rule_type: string;
  rule_type_name: string;
  rule_config: Record<string, unknown>;
  is_enabled: boolean;
  priority: number;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface RuleValidationResponse {
  rule_code: string;
  rule_name: string;
  is_valid: boolean;
  violations: Array<{
    field: string;
    message: string;
    severity: 'warning' | 'error';
  }>;
}
