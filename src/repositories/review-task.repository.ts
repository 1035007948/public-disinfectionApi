import { BaseRepository } from './base.repository';
import {
  ReviewTask,
  CreateReviewTaskInput,
  UpdateReviewTaskInput,
  ReviewTaskFilter,
  ReviewTaskWithDetails,
  ReviewTaskHistory,
  ReviewerWorkload,
} from '../models';

export class ReviewTaskRepository extends BaseRepository<ReviewTask> {
  constructor() {
    super('review_tasks');
  }

  async create(input: CreateReviewTaskInput): Promise<ReviewTask> {
    const sql = `
      INSERT INTO review_tasks (
        task_code, task_name, record_id, area_id, reviewer, scheduled_time, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    return (await this.queryOne<ReviewTask>(sql, [
      input.task_code,
      input.task_name,
      input.record_id || null,
      input.area_id || null,
      input.reviewer,
      input.scheduled_time || null,
      input.notes || null,
    ]))!;
  }

  async update(id: string, input: UpdateReviewTaskInput): Promise<ReviewTask | null> {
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
      UPDATE review_tasks
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;
    return this.queryOne<ReviewTask>(sql, values);
  }

  async findByCode(taskCode: string): Promise<ReviewTask | null> {
    return this.queryOne<ReviewTask>(
      'SELECT * FROM review_tasks WHERE task_code = $1',
      [taskCode]
    );
  }

  async findWithDetails(id: string): Promise<ReviewTaskWithDetails | null> {
    const sql = `
      SELECT 
        rt.*,
        da.area_name,
        tr.record_code,
        tr.executor
      FROM review_tasks rt
      LEFT JOIN disinfection_areas da ON rt.area_id = da.id
      LEFT JOIN trace_records tr ON rt.record_id = tr.id
      WHERE rt.id = $1
    `;
    return this.queryOne<ReviewTaskWithDetails>(sql, [id]);
  }

  async findWithFilters(
    filter: ReviewTaskFilter,
    page: number = 1,
    pageSize: number = 20,
    sortBy: string = 'created_at',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ items: ReviewTaskWithDetails[]; total: number }> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (filter.reviewer) {
      conditions.push(`rt.reviewer ILIKE $${paramIndex}`);
      params.push(`%${filter.reviewer}%`);
      paramIndex++;
    }

    if (filter.area_id) {
      conditions.push(`rt.area_id = $${paramIndex}`);
      params.push(filter.area_id);
      paramIndex++;
    }

    if (filter.record_id) {
      conditions.push(`rt.record_id = $${paramIndex}`);
      params.push(filter.record_id);
      paramIndex++;
    }

    if (filter.review_result) {
      conditions.push(`rt.review_result = $${paramIndex}`);
      params.push(filter.review_result);
      paramIndex++;
    }

    if (filter.current_status) {
      conditions.push(`rt.current_status = $${paramIndex}`);
      params.push(filter.current_status);
      paramIndex++;
    }

    if (filter.scheduled_time_from) {
      conditions.push(`rt.scheduled_time >= $${paramIndex}`);
      params.push(filter.scheduled_time_from);
      paramIndex++;
    }

    if (filter.scheduled_time_to) {
      conditions.push(`rt.scheduled_time <= $${paramIndex}`);
      params.push(filter.scheduled_time_to);
      paramIndex++;
    }

    const whereClause = this.buildWhereClause(conditions);
    const sortClause = this.buildSortClause(`rt.${sortBy}`, sortOrder);
    const paginationClause = this.buildPaginationClause(page, pageSize);

    const countSql = `SELECT COUNT(*) as count FROM review_tasks rt ${whereClause}`;
    const countResult = await this.queryOne<{ count: string }>(countSql, params);
    const total = parseInt(countResult?.count || '0', 10);

    const sql = `
      SELECT 
        rt.*,
        da.area_name,
        tr.record_code,
        tr.executor
      FROM review_tasks rt
      LEFT JOIN disinfection_areas da ON rt.area_id = da.id
      LEFT JOIN trace_records tr ON rt.record_id = tr.id
      ${whereClause}
      ${sortClause}
      ${paginationClause}
    `;
    const items = await this.query<ReviewTaskWithDetails>(sql, params);

    return { items, total };
  }

  async completeTask(id: string, result: string, notes?: string): Promise<void> {
    await this.execute(
      `UPDATE review_tasks 
       SET current_status = 'completed', review_result = $1, completed_time = CURRENT_TIMESTAMP, notes = $2
       WHERE id = $3`,
      [result, notes || null, id]
    );
  }

  async getHistory(reviewer?: string, limit: number = 50): Promise<ReviewTaskHistory[]> {
    const whereClause = reviewer ? 'WHERE rt.reviewer = $1' : '';
    const sql = `
      SELECT 
        rt.id as task_id,
        rt.task_code,
        rt.task_name,
        da.area_name,
        tr.record_code,
        tr.executor,
        rt.review_result,
        rt.scheduled_time,
        rt.completed_time,
        rt.notes,
        rt.created_at
      FROM review_tasks rt
      LEFT JOIN disinfection_areas da ON rt.area_id = da.id
      LEFT JOIN trace_records tr ON rt.record_id = tr.id
      ${whereClause}
      ORDER BY rt.created_at DESC
      LIMIT ${limit}
    `;
    return this.query<ReviewTaskHistory>(sql, reviewer ? [reviewer] : []);
  }

  async getReviewerWorkload(): Promise<ReviewerWorkload[]> {
    const sql = `
      SELECT 
        reviewer,
        COUNT(*) as total_tasks,
        COUNT(CASE WHEN current_status = 'pending' THEN 1 END) as pending_tasks,
        COUNT(CASE WHEN current_status = 'completed' THEN 1 END) as completed_tasks,
        COUNT(CASE WHEN review_result = 'timeout' THEN 1 END) as timeout_tasks,
        CASE 
          WHEN COUNT(*) > 0 
          THEN ROUND(COUNT(CASE WHEN current_status = 'completed' THEN 1 END)::numeric / COUNT(*)::numeric * 100, 2)
          ELSE 0 
        END as completion_rate,
        CASE 
          WHEN COUNT(CASE WHEN current_status = 'completed' AND completed_time IS NOT NULL THEN 1 END) > 0
          THEN ROUND(
            EXTRACT(EPOCH FROM AVG(completed_time - created_time)) / 3600, 2
          )
          ELSE 0 
        END as average_completion_time_hours
      FROM review_tasks
      GROUP BY reviewer
      ORDER BY total_tasks DESC
    `;
    return this.query<ReviewerWorkload>(sql);
  }

  async findPendingByReviewer(reviewer: string): Promise<ReviewTaskWithDetails[]> {
    const sql = `
      SELECT 
        rt.*,
        da.area_name,
        tr.record_code,
        tr.executor
      FROM review_tasks rt
      LEFT JOIN disinfection_areas da ON rt.area_id = da.id
      LEFT JOIN trace_records tr ON rt.record_id = tr.id
      WHERE rt.reviewer = $1 AND rt.current_status = 'pending'
      ORDER BY rt.scheduled_time ASC
    `;
    return this.query<ReviewTaskWithDetails>(sql, [reviewer]);
  }
}
