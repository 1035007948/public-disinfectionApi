import { BaseRepository } from './base.repository';
import {
  ExecutionPlan,
  CreateExecutionPlanInput,
  UpdateExecutionPlanInput,
  ExecutionPlanFilter,
  ExecutionPlanWithArea,
  PlanCompletionStats,
} from '../models';

export class ExecutionPlanRepository extends BaseRepository<ExecutionPlan> {
  constructor() {
    super('execution_plans');
  }

  async create(input: CreateExecutionPlanInput): Promise<ExecutionPlan> {
    const sql = `
      INSERT INTO execution_plans (
        plan_code, plan_name, area_id, plan_date,
        time_window_start, time_window_end, required_materials, responsible_person
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    return (await this.queryOne<ExecutionPlan>(sql, [
      input.plan_code,
      input.plan_name,
      input.area_id,
      input.plan_date,
      input.time_window_start,
      input.time_window_end,
      input.required_materials || [],
      input.responsible_person || null,
    ]))!;
  }

  async update(id: string, input: UpdateExecutionPlanInput): Promise<ExecutionPlan | null> {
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
      UPDATE execution_plans
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;
    return this.queryOne<ExecutionPlan>(sql, values);
  }

  async findByCode(planCode: string): Promise<ExecutionPlan | null> {
    return this.queryOne<ExecutionPlan>(
      'SELECT * FROM execution_plans WHERE plan_code = $1',
      [planCode]
    );
  }

  async findWithArea(id: string): Promise<ExecutionPlanWithArea | null> {
    const sql = `
      SELECT ep.*, da.area_name, da.area_level
      FROM execution_plans ep
      JOIN disinfection_areas da ON ep.area_id = da.id
      WHERE ep.id = $1
    `;
    return this.queryOne<ExecutionPlanWithArea>(sql, [id]);
  }

  async findWithFilters(
    filter: ExecutionPlanFilter,
    page: number = 1,
    pageSize: number = 20,
    sortBy: string = 'plan_date',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ items: ExecutionPlanWithArea[]; total: number }> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (filter.area_id) {
      conditions.push(`ep.area_id = $${paramIndex}`);
      params.push(filter.area_id);
      paramIndex++;
    }

    if (filter.plan_date) {
      conditions.push(`ep.plan_date = $${paramIndex}`);
      params.push(filter.plan_date);
      paramIndex++;
    }

    if (filter.plan_date_from) {
      conditions.push(`ep.plan_date >= $${paramIndex}`);
      params.push(filter.plan_date_from);
      paramIndex++;
    }

    if (filter.plan_date_to) {
      conditions.push(`ep.plan_date <= $${paramIndex}`);
      params.push(filter.plan_date_to);
      paramIndex++;
    }

    if (filter.current_status) {
      conditions.push(`ep.current_status = $${paramIndex}`);
      params.push(filter.current_status);
      paramIndex++;
    }

    if (filter.responsible_person) {
      conditions.push(`ep.responsible_person ILIKE $${paramIndex}`);
      params.push(`%${filter.responsible_person}%`);
      paramIndex++;
    }

    const whereClause = this.buildWhereClause(conditions);
    const sortClause = this.buildSortClause(`ep.${sortBy}`, sortOrder);
    const paginationClause = this.buildPaginationClause(page, pageSize);

    const countSql = `SELECT COUNT(*) as count FROM execution_plans ep ${whereClause}`;
    const countResult = await this.queryOne<{ count: string }>(countSql, params);
    const total = parseInt(countResult?.count || '0', 10);

    const sql = `
      SELECT ep.*, da.area_name, da.area_level
      FROM execution_plans ep
      JOIN disinfection_areas da ON ep.area_id = da.id
      ${whereClause}
      ${sortClause}
      ${paginationClause}
    `;
    const items = await this.query<ExecutionPlanWithArea>(sql, params);

    return { items, total };
  }

  async markCompleted(id: string): Promise<void> {
    await this.execute(
      `UPDATE execution_plans 
       SET current_status = 'completed', completed_at = CURRENT_TIMESTAMP 
       WHERE id = $1`,
      [id]
    );
  }

  async findOverduePlans(): Promise<ExecutionPlanWithArea[]> {
    const sql = `
      SELECT ep.*, da.area_name, da.area_level
      FROM execution_plans ep
      JOIN disinfection_areas da ON ep.area_id = da.id
      WHERE ep.current_status = 'pending'
        AND ep.plan_date < CURRENT_DATE
      ORDER BY ep.plan_date ASC
    `;
    return this.query<ExecutionPlanWithArea>(sql);
  }

  async getCompletionStats(dateFrom?: string, dateTo?: string): Promise<PlanCompletionStats> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (dateFrom) {
      conditions.push(`plan_date >= $${paramIndex}`);
      params.push(dateFrom);
      paramIndex++;
    }

    if (dateTo) {
      conditions.push(`plan_date <= $${paramIndex}`);
      params.push(dateTo);
      paramIndex++;
    }

    const whereClause = this.buildWhereClause(conditions);

    const overallSql = `
      SELECT 
        COUNT(*) as total_plans,
        COUNT(CASE WHEN current_status = 'completed' THEN 1 END) as completed_plans,
        COUNT(CASE WHEN current_status = 'pending' THEN 1 END) as pending_plans,
        COUNT(CASE WHEN current_status = 'pending' AND plan_date < CURRENT_DATE THEN 1 END) as overdue_plans
      FROM execution_plans
      ${whereClause}
    `;
    const overall = await this.queryOne<{
      total_plans: string;
      completed_plans: string;
      pending_plans: string;
      overdue_plans: string;
    }>(overallSql, params);

    const byLevelSql = `
      SELECT 
        da.area_level,
        COUNT(*) as total,
        COUNT(CASE WHEN ep.current_status = 'completed' THEN 1 END) as completed
      FROM execution_plans ep
      JOIN disinfection_areas da ON ep.area_id = da.id
      ${whereClause}
      GROUP BY da.area_level
    `;
    const byLevelResults = await this.query<{
      area_level: string;
      total: string;
      completed: string;
    }>(byLevelSql, params);

    const byAreaLevel: Record<string, { total: number; completed: number; rate: number }> = {};
    byLevelResults.forEach((row) => {
      const total = parseInt(row.total, 10);
      const completed = parseInt(row.completed, 10);
      byAreaLevel[row.area_level] = {
        total,
        completed,
        rate: total > 0 ? Math.round((completed / total) * 10000) / 100 : 0,
      };
    });

    const totalPlans = parseInt(overall?.total_plans || '0', 10);
    const completedPlans = parseInt(overall?.completed_plans || '0', 10);

    return {
      total_plans: totalPlans,
      completed_plans: completedPlans,
      pending_plans: parseInt(overall?.pending_plans || '0', 10),
      overdue_plans: parseInt(overall?.overdue_plans || '0', 10),
      completion_rate: totalPlans > 0 ? Math.round((completedPlans / totalPlans) * 10000) / 100 : 0,
      by_area_level: byAreaLevel,
    };
  }

  async batchCreate(plans: CreateExecutionPlanInput[]): Promise<ExecutionPlan[]> {
    const results: ExecutionPlan[] = [];
    for (const plan of plans) {
      const result = await this.create(plan);
      results.push(result);
    }
    return results;
  }
}
