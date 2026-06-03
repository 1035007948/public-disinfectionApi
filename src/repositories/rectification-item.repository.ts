import { BaseRepository } from './base.repository';
import {
  RectificationItem,
  CreateRectificationItemInput,
  UpdateRectificationItemInput,
  RectificationItemFilter,
  RectificationItemWithDetails,
  RectificationClosureCalculation,
  RectificationStats,
  RectificationEscalation,
} from '../models';

export class RectificationItemRepository extends BaseRepository<RectificationItem> {
  constructor() {
    super('rectification_items');
  }

  async create(input: CreateRectificationItemInput): Promise<RectificationItem> {
    const sql = `
      INSERT INTO rectification_items (
        item_code, item_name, record_id, area_id, batch_number,
        discovery_time, rectification_level, responsible_person, deadline
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `;
    return (await this.queryOne<RectificationItem>(sql, [
      input.item_code,
      input.item_name,
      input.record_id || null,
      input.area_id || null,
      input.batch_number || null,
      input.discovery_time,
      input.rectification_level || 'minor',
      input.responsible_person || null,
      input.deadline || null,
    ]))!;
  }

  async update(id: string, input: UpdateRectificationItemInput): Promise<RectificationItem | null> {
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
      UPDATE rectification_items
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;
    return this.queryOne<RectificationItem>(sql, values);
  }

  async findByCode(itemCode: string): Promise<RectificationItem | null> {
    return this.queryOne<RectificationItem>(
      'SELECT * FROM rectification_items WHERE item_code = $1',
      [itemCode]
    );
  }

  async findWithDetails(id: string): Promise<RectificationItemWithDetails | null> {
    const sql = `
      SELECT 
        ri.*,
        da.area_name,
        tr.record_code
      FROM rectification_items ri
      LEFT JOIN disinfection_areas da ON ri.area_id = da.id
      LEFT JOIN trace_records tr ON ri.record_id = tr.id
      WHERE ri.id = $1
    `;
    return this.queryOne<RectificationItemWithDetails>(sql, [id]);
  }

  async findWithFilters(
    filter: RectificationItemFilter,
    page: number = 1,
    pageSize: number = 20,
    sortBy: string = 'discovery_time',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ items: RectificationItemWithDetails[]; total: number }> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (filter.area_id) {
      conditions.push(`ri.area_id = $${paramIndex}`);
      params.push(filter.area_id);
      paramIndex++;
    }

    if (filter.record_id) {
      conditions.push(`ri.record_id = $${paramIndex}`);
      params.push(filter.record_id);
      paramIndex++;
    }

    if (filter.rectification_level) {
      conditions.push(`ri.rectification_level = $${paramIndex}`);
      params.push(filter.rectification_level);
      paramIndex++;
    }

    if (filter.responsible_person) {
      conditions.push(`ri.responsible_person ILIKE $${paramIndex}`);
      params.push(`%${filter.responsible_person}%`);
      paramIndex++;
    }

    if (filter.is_closed !== undefined) {
      conditions.push(`ri.is_closed = $${paramIndex}`);
      params.push(filter.is_closed);
      paramIndex++;
    }

    if (filter.current_status) {
      conditions.push(`ri.current_status = $${paramIndex}`);
      params.push(filter.current_status);
      paramIndex++;
    }

    if (filter.discovery_time_from) {
      conditions.push(`ri.discovery_time >= $${paramIndex}`);
      params.push(filter.discovery_time_from);
      paramIndex++;
    }

    if (filter.discovery_time_to) {
      conditions.push(`ri.discovery_time <= $${paramIndex}`);
      params.push(filter.discovery_time_to);
      paramIndex++;
    }

    const whereClause = this.buildWhereClause(conditions);
    const sortClause = this.buildSortClause(`ri.${sortBy}`, sortOrder);
    const paginationClause = this.buildPaginationClause(page, pageSize);

    const countSql = `SELECT COUNT(*) as count FROM rectification_items ri ${whereClause}`;
    const countResult = await this.queryOne<{ count: string }>(countSql, params);
    const total = parseInt(countResult?.count || '0', 10);

    const sql = `
      SELECT 
        ri.*,
        da.area_name,
        tr.record_code
      FROM rectification_items ri
      LEFT JOIN disinfection_areas da ON ri.area_id = da.id
      LEFT JOIN trace_records tr ON ri.record_id = tr.id
      ${whereClause}
      ${sortClause}
      ${paginationClause}
    `;
    const items = await this.query<RectificationItemWithDetails>(sql, params);

    return { items, total };
  }

  async close(id: string, completionTime: Date, notes?: string): Promise<void> {
    const item = await this.findById(id);
    if (!item) return;

    const closureDurationHours = item.discovery_time
      ? (completionTime.getTime() - new Date(item.discovery_time).getTime()) / (1000 * 60 * 60)
      : null;

    await this.execute(
      `UPDATE rectification_items 
       SET is_closed = true, completion_time = $1, closure_duration_hours = $2, 
           closure_notes = $3, current_status = 'closed'
       WHERE id = $4`,
      [completionTime, closureDurationHours, notes || null, id]
    );
  }

  async calculateClosureDuration(id: string): Promise<RectificationClosureCalculation | null> {
    const item = await this.findById(id);
    if (!item) return null;

    let status: 'pending' | 'in_progress' | 'completed' | 'overdue' = 'pending';
    let isWithinDeadline: boolean | null = null;

    if (item.is_closed && item.completion_time) {
      status = 'completed';
      if (item.deadline) {
        isWithinDeadline = new Date(item.completion_time) <= new Date(item.deadline);
      }
    } else if (item.deadline && new Date() > new Date(item.deadline)) {
      status = 'overdue';
    } else {
      status = 'in_progress';
    }

    return {
      item_id: id,
      item_code: item.item_code,
      item_name: item.item_name,
      discovery_time: new Date(item.discovery_time),
      completion_time: item.completion_time ? new Date(item.completion_time) : null,
      closure_duration_hours: item.closure_duration_hours,
      is_within_deadline: isWithinDeadline,
      deadline: item.deadline ? new Date(item.deadline) : null,
      status,
    };
  }

  async getStats(dateFrom?: string, dateTo?: string): Promise<RectificationStats> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (dateFrom) {
      conditions.push(`discovery_time >= $${paramIndex}`);
      params.push(dateFrom);
      paramIndex++;
    }

    if (dateTo) {
      conditions.push(`discovery_time <= $${paramIndex}`);
      params.push(dateTo);
      paramIndex++;
    }

    const whereClause = this.buildWhereClause(conditions);

    const overallSql = `
      SELECT 
        COUNT(*) as total_items,
        COUNT(CASE WHEN is_closed = true THEN 1 END) as closed_items,
        COUNT(CASE WHEN is_closed = false THEN 1 END) as pending_items,
        COUNT(CASE WHEN is_closed = false AND deadline < CURRENT_TIMESTAMP THEN 1 END) as overdue_items,
        AVG(CASE WHEN is_closed = true THEN closure_duration_hours END) as average_closure_duration_hours
      FROM rectification_items
      ${whereClause}
    `;
    const overall = await this.queryOne<{
      total_items: string;
      closed_items: string;
      pending_items: string;
      overdue_items: string;
      average_closure_duration_hours: string | null;
    }>(overallSql, params);

    const byLevelSql = `
      SELECT 
        rectification_level,
        COUNT(*) as total,
        COUNT(CASE WHEN is_closed = true THEN 1 END) as closed
      FROM rectification_items
      ${whereClause}
      GROUP BY rectification_level
    `;
    const byLevelResults = await this.query<{
      rectification_level: string;
      total: string;
      closed: string;
    }>(byLevelSql, params);

    const byLevel: Record<string, { total: number; closed: number; rate: number }> = {};
    byLevelResults.forEach((row) => {
      const total = parseInt(row.total, 10);
      const closed = parseInt(row.closed, 10);
      byLevel[row.rectification_level] = {
        total,
        closed,
        rate: total > 0 ? Math.round((closed / total) * 10000) / 100 : 0,
      };
    });

    const byAreaSql = `
      SELECT 
        da.id as area_id,
        da.area_name,
        COUNT(*) as total,
        COUNT(CASE WHEN ri.is_closed = true THEN 1 END) as closed
      FROM rectification_items ri
      LEFT JOIN disinfection_areas da ON ri.area_id = da.id
      ${whereClause.replace(/discovery_time/g, 'ri.discovery_time')}
      GROUP BY da.id, da.area_name
      ORDER BY total DESC
    `;
    const byArea = await this.query<{
      area_id: string;
      area_name: string;
      total: string;
      closed: string;
    }>(byAreaSql, params);

    const totalItems = parseInt(overall?.total_items || '0', 10);
    const closedItems = parseInt(overall?.closed_items || '0', 10);

    return {
      total_items: totalItems,
      closed_items: closedItems,
      pending_items: parseInt(overall?.pending_items || '0', 10),
      overdue_items: parseInt(overall?.overdue_items || '0', 10),
      closure_rate: totalItems > 0 ? Math.round((closedItems / totalItems) * 10000) / 100 : 0,
      average_closure_duration_hours: overall?.average_closure_duration_hours
        ? parseFloat(overall.average_closure_duration_hours)
        : 0,
      by_level: byLevel,
      by_area: byArea.map((row) => ({
        area_id: row.area_id,
        area_name: row.area_name,
        total: parseInt(row.total, 10),
        closed: parseInt(row.closed, 10),
        rate: parseInt(row.total, 10) > 0
          ? Math.round((parseInt(row.closed, 10) / parseInt(row.total, 10)) * 10000) / 100
          : 0,
      })),
    };
  }

  async getEscalations(): Promise<RectificationEscalation[]> {
    const sql = `
      SELECT 
        da.id as area_id,
        da.area_name,
        da.consecutive_misses,
        da.rectification_level as current_level,
        CASE 
          WHEN da.consecutive_misses >= 5 THEN 'critical'
          WHEN da.consecutive_misses >= 3 THEN 'major'
          WHEN da.consecutive_misses >= 2 THEN 'moderate'
          ELSE 'minor'
        END as escalated_level,
        CASE 
          WHEN da.consecutive_misses >= 5 THEN '连续遗漏5次以上'
          WHEN da.consecutive_misses >= 3 THEN '连续遗漏3次以上'
          WHEN da.consecutive_misses >= 2 THEN '连续遗漏2次'
          ELSE '正常'
        END as escalation_reason,
        CASE 
          WHEN da.consecutive_misses >= 5 THEN ARRAY['立即安排专项整改', '主管现场督导', '提交整改报告']
          WHEN da.consecutive_misses >= 3 THEN ARRAY['加强巡查频次', '指定专人负责', '限期整改']
          WHEN da.consecutive_misses >= 2 THEN ARRAY['增加提醒通知', '调整排班计划']
          ELSE ARRAY['继续保持']
        END as recommended_actions
      FROM disinfection_areas da
      WHERE da.consecutive_misses >= 2
      ORDER BY da.consecutive_misses DESC
    `;
    return this.query<RectificationEscalation>(sql);
  }
}
