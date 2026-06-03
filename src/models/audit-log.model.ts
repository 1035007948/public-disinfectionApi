import { AuditLog } from './index';

export interface CreateAuditLogInput {
  entity_type: string;
  entity_id: string;
  action: string;
  old_values?: Record<string, unknown>;
  new_values?: Record<string, unknown>;
  operator?: string;
}

export interface AuditLogFilter {
  entity_type?: string;
  entity_id?: string;
  action?: string;
  operator?: string;
  created_at_from?: string;
  created_at_to?: string;
}

export interface AuditLogWithDetails extends AuditLog {
  entity_name?: string;
}

export const AUDIT_ACTIONS = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  STATUS_CHANGE: 'status_change',
  REVIEW: 'review',
  APPROVE: 'approve',
  REJECT: 'reject',
  CLOSE: 'close',
  REOPEN: 'reopen',
} as const;

export type AuditAction = typeof AUDIT_ACTIONS[keyof typeof AUDIT_ACTIONS];

export const AUDIT_ACTION_NAMES: Record<AuditAction, string> = {
  create: '创建',
  update: '更新',
  delete: '删除',
  status_change: '状态变更',
  review: '复核',
  approve: '批准',
  reject: '驳回',
  close: '关闭',
  reopen: '重新打开',
};
