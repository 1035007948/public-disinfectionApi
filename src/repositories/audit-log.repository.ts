import { BaseRepository } from './base.repository';
import { AuditLog, CreateAuditLogInput, AuditLogFilter } from '../models';

export class AuditLogRepository extends BaseRepository<AuditLog> {
  constructor() {
    super('audit_logs');
  }

  async create(input: CreateAuditLogInput): Promise<AuditLog> {
    const sql = `
      INSERT INTO audit_logs (
        entity_type, entity_id, action, old_values, new_values, operator
      ) VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    return (await this.queryOne<AuditLog>(sql, [
      input.entity_type,
      input.entity_id,
      input.action,
      input.old_values ? JSON.stringify(input.old_values) : null,
      input.new_values ? JSON.stringify(input.new_values) : null,
      input.operator || null,
    ]))!;
  }

  async findWithFilters(
    filter: AuditLogFilter,
    page: number = 1,
    pageSize: number = 20,
    sortBy: string = 'created_at',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ items: AuditLog[]; total: number }> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (filter.entity_type) {
      conditions.push(`entity_type = $${paramIndex}`);
      params.push(filter.entity_type);
      paramIndex++;
    }

    if (filter.entity_id) {
      conditions.push(`entity_id = $${paramIndex}`);
      params.push(filter.entity_id);
      paramIndex++;
    }

    if (filter.action) {
      conditions.push(`action = $${paramIndex}`);
      params.push(filter.action);
      paramIndex++;
    }

    if (filter.operator) {
      conditions.push(`operator ILIKE $${paramIndex}`);
      params.push(`%${filter.operator}%`);
      paramIndex++;
    }

    if (filter.created_at_from) {
      conditions.push(`created_at >= $${paramIndex}`);
      params.push(filter.created_at_from);
      paramIndex++;
    }

    if (filter.created_at_to) {
      conditions.push(`created_at <= $${paramIndex}`);
      params.push(filter.created_at_to);
      paramIndex++;
    }

    const whereClause = this.buildWhereClause(conditions);
    const sortClause = this.buildSortClause(sortBy, sortOrder);
    const paginationClause = this.buildPaginationClause(page, pageSize);

    const countSql = `SELECT COUNT(*) as count FROM audit_logs ${whereClause}`;
    const countResult = await this.queryOne<{ count: string }>(countSql, params);
    const total = parseInt(countResult?.count || '0', 10);

    const sql = `
      SELECT * FROM audit_logs
      ${whereClause}
      ${sortClause}
      ${paginationClause}
    `;
    const items = await this.query<AuditLog>(sql, params);

    return { items, total };
  }

  async findByEntity(entityType: string, entityId: string): Promise<AuditLog[]> {
    return this.query<AuditLog>(
      'SELECT * FROM audit_logs WHERE entity_type = $1 AND entity_id = $2 ORDER BY created_at DESC',
      [entityType, entityId]
    );
  }
}
