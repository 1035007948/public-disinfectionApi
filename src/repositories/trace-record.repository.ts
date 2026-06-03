import { BaseRepository } from './base.repository';
import {
  TraceRecord,
  CreateTraceRecordInput,
  UpdateTraceRecordInput,
  TraceRecordFilter,
  TraceRecordWithDetails,
  TraceIntegrityCheck,
  TraceIntegrityReport,
} from '../models';

export class TraceRecordRepository extends BaseRepository<TraceRecord> {
  constructor() {
    super('trace_records');
  }

  async create(input: CreateTraceRecordInput): Promise<TraceRecord> {
    const sql = `
      INSERT INTO trace_records (
        record_code, plan_id, area_id, executor, execution_time,
        time_window_start, time_window_end, material_id, material_batch,
        material_quantity_used
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;
    return (await this.queryOne<TraceRecord>(sql, [
      input.record_code,
      input.plan_id || null,
      input.area_id,
      input.executor,
      input.execution_time,
      input.time_window_start || null,
      input.time_window_end || null,
      input.material_id || null,
      input.material_batch || null,
      input.material_quantity_used || 0,
    ]))!;
  }

  async update(id: string, input: UpdateTraceRecordInput): Promise<TraceRecord | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    Object.entries(input).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }
    });

    if (fields.length === 0) return this.findById(id);

    values.push(id);
    const sql = `
      UPDATE trace_records
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;
    return this.queryOne<TraceRecord>(sql, values);
  }

  async findByCode(recordCode: string): Promise<TraceRecord | null> {
    return this.queryOne<TraceRecord>(
      'SELECT * FROM trace_records WHERE record_code = $1',
      [recordCode]
    );
  }

  async findWithDetails(id: string): Promise<TraceRecordWithDetails | null> {
    const sql = `
      SELECT 
        tr.*,
        da.area_name,
        da.area_level,
        ep.plan_name,
        dm.material_name
      FROM trace_records tr
      JOIN disinfection_areas da ON tr.area_id = da.id
      LEFT JOIN execution_plans ep ON tr.plan_id = ep.id
      LEFT JOIN disinfection_materials dm ON tr.material_id = dm.id
      WHERE tr.id = $1
    `;
    return this.queryOne<TraceRecordWithDetails>(sql, [id]);
  }

  async findWithFilters(
    filter: TraceRecordFilter,
    page: number = 1,
    pageSize: number = 20,
    sortBy: string = 'execution_time',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ items: TraceRecordWithDetails[]; total: number }> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (filter.area_id) {
      conditions.push(`tr.area_id = $${paramIndex}`);
      params.push(filter.area_id);
      paramIndex++;
    }

    if (filter.plan_id) {
      conditions.push(`tr.plan_id = $${paramIndex}`);
      params.push(filter.plan_id);
      paramIndex++;
    }

    if (filter.executor) {
      conditions.push(`tr.executor ILIKE $${paramIndex}`);
      params.push(`%${filter.executor}%`);
      paramIndex++;
    }

    if (filter.review_status) {
      conditions.push(`tr.review_status = $${paramIndex}`);
      params.push(filter.review_status);
      paramIndex++;
    }

    if (filter.execution_time_from) {
      conditions.push(`tr.execution_time >= $${paramIndex}`);
      params.push(filter.execution_time_from);
      paramIndex++;
    }

    if (filter.execution_time_to) {
      conditions.push(`tr.execution_time <= $${paramIndex}`);
      params.push(filter.execution_time_to);
      paramIndex++;
    }

    if (filter.is_complete !== undefined) {
      conditions.push(`tr.is_complete = $${paramIndex}`);
      params.push(filter.is_complete);
      paramIndex++;
    }

    const whereClause = this.buildWhereClause(conditions);
    const sortClause = this.buildSortClause(`tr.${sortBy}`, sortOrder);
    const paginationClause = this.buildPaginationClause(page, pageSize);

    const countSql = `SELECT COUNT(*) as count FROM trace_records tr ${whereClause}`;
    const countResult = await this.queryOne<{ count: string }>(countSql, params);
    const total = parseInt(countResult?.count || '0', 10);

    const sql = `
      SELECT 
        tr.*,
        da.area_name,
        da.area_level,
        ep.plan_name,
        dm.material_name
      FROM trace_records tr
      JOIN disinfection_areas da ON tr.area_id = da.id
      LEFT JOIN execution_plans ep ON tr.plan_id = ep.id
      LEFT JOIN disinfection_materials dm ON tr.material_id = dm.id
      ${whereClause}
      ${sortClause}
      ${paginationClause}
    `;
    const items = await this.query<TraceRecordWithDetails>(sql, params);

    return { items, total };
  }

  async updateReviewStatus(
    id: string,
    status: string,
    reviewer: string,
    notes?: string
  ): Promise<void> {
    await this.execute(
      `UPDATE trace_records 
       SET review_status = $1, reviewer = $2, review_time = CURRENT_TIMESTAMP, review_notes = $3
       WHERE id = $4`,
      [status, reviewer, notes || null, id]
    );
  }

  async checkIntegrity(id: string): Promise<TraceIntegrityCheck | null> {
    const record = await this.findById(id);
    if (!record) return null;

    const missingItems: string[] = [];
    const issues: Array<{ field: string; issue: string; severity: 'warning' | 'error' }> = [];

    if (!record.executor) {
      missingItems.push('executor');
      issues.push({ field: 'executor', issue: '缺少执行人信息', severity: 'error' });
    }

    if (!record.execution_time) {
      missingItems.push('execution_time');
      issues.push({ field: 'execution_time', issue: '缺少执行时间', severity: 'error' });
    }

    if (!record.material_batch) {
      missingItems.push('material_batch');
      issues.push({ field: 'material_batch', issue: '缺少物料批次信息', severity: 'error' });
    }

    if (record.review_status === 'pending') {
      issues.push({ field: 'review_status', issue: '尚未完成复核', severity: 'warning' });
    }

    const completenessScore = Math.max(0, 100 - issues.length * 25);
    const isComplete = missingItems.length === 0 && record.review_status !== 'pending';

    await this.execute(
      'UPDATE trace_records SET is_complete = $1, missing_items = $2 WHERE id = $3',
      [isComplete, missingItems.length > 0 ? missingItems : null, id]
    );

    return {
      record_id: id,
      record_code: record.record_code,
      is_complete: isComplete,
      missing_items: missingItems,
      completeness_score: completenessScore,
      issues,
    };
  }

  async getIntegrityReport(dateFrom?: string, dateTo?: string): Promise<TraceIntegrityReport> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (dateFrom) {
      conditions.push(`execution_time >= $${paramIndex}`);
      params.push(dateFrom);
      paramIndex++;
    }

    if (dateTo) {
      conditions.push(`execution_time <= $${paramIndex}`);
      params.push(dateTo);
      paramIndex++;
    }

    const whereClause = this.buildWhereClause(conditions);

    const overallSql = `
      SELECT 
        COUNT(*) as total_records,
        COUNT(CASE WHEN is_complete = true THEN 1 END) as complete_records,
        COUNT(CASE WHEN is_complete = false THEN 1 END) as incomplete_records
      FROM trace_records
      ${whereClause}
    `;
    const overall = await this.queryOne<{
      total_records: string;
      complete_records: string;
      incomplete_records: string;
    }>(overallSql, params);

    const issuesSql = `
      SELECT 
        unnest(missing_items) as issue,
        COUNT(*) as count
      FROM trace_records
      ${whereClause}
      AND missing_items IS NOT NULL
      GROUP BY issue
      ORDER BY count DESC
    `;
    const issuesResults = await this.query<{ issue: string; count: string }>(issuesSql, params);

    const totalRecords = parseInt(overall?.total_records || '0', 10);
    const completeRecords = parseInt(overall?.complete_records || '0', 10);

    return {
      total_records: totalRecords,
      complete_records: completeRecords,
      incomplete_records: parseInt(overall?.incomplete_records || '0', 10),
      integrity_rate: totalRecords > 0 ? Math.round((completeRecords / totalRecords) * 10000) / 100 : 0,
      common_issues: issuesResults.map((row) => ({
        issue: row.issue,
        count: parseInt(row.count, 10),
        percentage: totalRecords > 0 ? Math.round((parseInt(row.count, 10) / totalRecords) * 10000) / 100 : 0,
      })),
    };
  }

  async findByAreaAndDate(areaId: string, date: string): Promise<TraceRecord[]> {
    const sql = `
      SELECT * FROM trace_records
      WHERE area_id = $1 AND DATE(execution_time) = $2
      ORDER BY execution_time ASC
    `;
    return this.query<TraceRecord>(sql, [areaId, date]);
  }
}
