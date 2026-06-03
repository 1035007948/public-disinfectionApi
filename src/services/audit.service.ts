import { AuditLogRepository } from '../repositories';
import { AuditLog, AuditLogFilter, AUDIT_ACTION_NAMES } from '../models';

export class AuditService {
  private auditLogRepository: AuditLogRepository;

  constructor() {
    this.auditLogRepository = new AuditLogRepository();
  }

  async list(
    filter: AuditLogFilter,
    page: number = 1,
    pageSize: number = 20,
    sortBy: string = 'created_at',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ items: AuditLog[]; total: number }> {
    return this.auditLogRepository.findWithFilters(filter, page, pageSize, sortBy, sortOrder);
  }

  async getByEntity(entityType: string, entityId: string): Promise<AuditLog[]> {
    return this.auditLogRepository.findByEntity(entityType, entityId);
  }

  formatAuditLogResponse(log: AuditLog): Record<string, unknown> {
    return {
      ...log,
      action_name: AUDIT_ACTION_NAMES[log.action as keyof typeof AUDIT_ACTION_NAMES] || log.action,
    };
  }
}
