import { Rule } from './index';

export interface CreateRuleInput {
  rule_code: string;
  rule_name: string;
  rule_type: string;
  rule_config: Record<string, unknown>;
  is_enabled?: boolean;
  priority?: number;
  description?: string;
}

export interface UpdateRuleInput {
  rule_name?: string;
  rule_config?: Record<string, unknown>;
  is_enabled?: boolean;
  priority?: number;
  description?: string;
}

export interface RuleFilter {
  rule_type?: string;
  is_enabled?: boolean;
}

export interface RuleValidationResult {
  rule_code: string;
  rule_name: string;
  is_valid: boolean;
  violations: Array<{
    field: string;
    message: string;
    severity: 'warning' | 'error';
  }>;
}

export const RULE_TYPES = {
  FREQUENCY: 'frequency',
  COMPLETENESS: 'completeness',
  MATERIAL_EXPIRATION: 'material_expiration',
  CLOSURE_TIME: 'closure_time',
  AREA_COVERAGE: 'area_coverage',
} as const;

export type RuleType = typeof RULE_TYPES[keyof typeof RULE_TYPES];

export const RULE_TYPE_NAMES: Record<RuleType, string> = {
  frequency: '频次规则',
  completeness: '完整性规则',
  material_expiration: '物料过期规则',
  closure_time: '闭环时长规则',
  area_coverage: '区域覆盖规则',
};
