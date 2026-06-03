import { BaseRepository } from './base.repository';
import {
  DisinfectionArea,
  CreateDisinfectionAreaInput,
  UpdateDisinfectionAreaInput,
  DisinfectionAreaFilter,
  DisinfectionAreaWithStats,
  AreaMissCalculation,
} from '../models';

export class DisinfectionAreaRepository extends BaseRepository<DisinfectionArea> {
  constructor() {
    super('disinfection_areas');
  }

  async create(input: CreateDisinfectionAreaInput): Promise<DisinfectionArea> {
    const sql = `
      INSERT INTO disinfection_areas (
        area_code, area_name, area_level, frequency_per_day,
        responsible_person, location
      ) VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    return (await this.queryOne<DisinfectionArea>(sql, [
      input.area_code,
      input.area_name,
      input.area_level || 'level_2',
      input.frequency_per_day || 1,
      input.responsible_person || null,
      input.location || null,
    ]))!;
  }

  async update(id: string, input: UpdateDisinfectionAreaInput): Promise<DisinfectionArea | null> {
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
      UPDATE disinfection_areas
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;
    return this.queryOne<DisinfectionArea>(sql, values);
  }

  async findByCode(areaCode: string): Promise<DisinfectionArea | null> {
    return this.queryOne<DisinfectionArea>(
      'SELECT * FROM disinfection_areas WHERE area_code = $1',
      [areaCode]
    );
  }

  async findWithFilters(
    filter: DisinfectionAreaFilter,
    page: number = 1,
    pageSize: number = 20,
    sortBy: string = 'created_at',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ items: DisinfectionArea[]; total: number }> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (filter.area_level) {
      conditions.push(`area_level = $${paramIndex}`);
      params.push(filter.area_level);
      paramIndex++;
    }

    if (filter.current_status) {
      conditions.push(`current_status = $${paramIndex}`);
      params.push(filter.current_status);
      paramIndex++;
    }

    if (filter.responsible_person) {
      conditions.push(`responsible_person ILIKE $${paramIndex}`);
      params.push(`%${filter.responsible_person}%`);
      paramIndex++;
    }

    if (filter.search) {
      conditions.push(`(area_name ILIKE $${paramIndex} OR area_code ILIKE $${paramIndex})`);
      params.push(`%${filter.search}%`);
      paramIndex++;
    }

    const whereClause = this.buildWhereClause(conditions);
    const sortClause = this.buildSortClause(sortBy, sortOrder);
    const paginationClause = this.buildPaginationClause(page, pageSize);

    const countSql = `SELECT COUNT(*) as count FROM disinfection_areas ${whereClause}`;
    const countResult = await this.queryOne<{ count: string }>(countSql, params);
    const total = parseInt(countResult?.count || '0', 10);

    const sql = `
      SELECT * FROM disinfection_areas
      ${whereClause}
      ${sortClause}
      ${paginationClause}
    `;
    const items = await this.query<DisinfectionArea>(sql, params);

    return { items, total };
  }

  async findWithStats(id: string): Promise<DisinfectionAreaWithStats | null> {
    const sql = `
      SELECT 
        da.*,
        COUNT(ep.id) as total_plans,
        COUNT(CASE WHEN ep.current_status = 'completed' THEN 1 END) as completed_plans,
        CASE 
          WHEN COUNT(ep.id) > 0 
          THEN ROUND(COUNT(CASE WHEN ep.current_status = 'completed' THEN 1 END)::numeric / COUNT(ep.id)::numeric * 100, 2)
          ELSE 0 
        END as completion_rate,
        COUNT(tr.id) as total_records,
        COUNT(CASE WHEN tr.is_complete = true THEN 1 END) as complete_records,
        CASE 
          WHEN COUNT(tr.id) > 0 
          THEN ROUND(COUNT(CASE WHEN tr.is_complete = true THEN 1 END)::numeric / COUNT(tr.id)::numeric * 100, 2)
          ELSE 0 
        END as trace_integrity_rate
      FROM disinfection_areas da
      LEFT JOIN execution_plans ep ON da.id = ep.area_id
      LEFT JOIN trace_records tr ON da.id = tr.area_id
      WHERE da.id = $1
      GROUP BY da.id
    `;
    return this.queryOne<DisinfectionAreaWithStats>(sql, [id]);
  }

  async updateConsecutiveMisses(id: string, misses: number): Promise<void> {
    await this.execute(
      'UPDATE disinfection_areas SET consecutive_misses = $1 WHERE id = $2',
      [misses, id]
    );
  }

  async updateRectificationLevel(id: string, level: string): Promise<void> {
    await this.execute(
      'UPDATE disinfection_areas SET rectification_level = $1 WHERE id = $2',
      [level, id]
    );
  }

  async updateLastDisinfectionTime(id: string, time: Date): Promise<void> {
    await this.execute(
      'UPDATE disinfection_areas SET last_disinfection_time = $1 WHERE id = $2',
      [time, id]
    );
  }

  async findAreasWithMisses(): Promise<AreaMissCalculation[]> {
    const sql = `
      SELECT 
        id as area_id,
        area_name,
        consecutive_misses,
        rectification_level as current_rectification_level,
        CASE 
          WHEN consecutive_misses >= 5 THEN 'critical'
          WHEN consecutive_misses >= 3 THEN 'major'
          WHEN consecutive_misses >= 2 THEN 'moderate'
          ELSE 'minor'
        END as recommended_rectification_level,
        CASE 
          WHEN consecutive_misses >= 5 THEN '连续遗漏5次以上，需紧急整改'
          WHEN consecutive_misses >= 3 THEN '连续遗漏3次以上，需重点整改'
          WHEN consecutive_misses >= 2 THEN '连续遗漏2次，需关注'
          ELSE '正常'
        END as reason
      FROM disinfection_areas
      WHERE consecutive_misses > 0
      ORDER BY consecutive_misses DESC
    `;
    return this.query<AreaMissCalculation>(sql);
  }

  async countByLevel(): Promise<Record<string, number>> {
    const sql = `
      SELECT area_level, COUNT(*) as count
      FROM disinfection_areas
      GROUP BY area_level
    `;
    const results = await this.query<{ area_level: string; count: string }>(sql);
    return results.reduce((acc, row) => {
      acc[row.area_level] = parseInt(row.count, 10);
      return acc;
    }, {} as Record<string, number>);
  }

  async countByStatus(): Promise<Record<string, number>> {
    const sql = `
      SELECT current_status, COUNT(*) as count
      FROM disinfection_areas
      GROUP BY current_status
    `;
    const results = await this.query<{ current_status: string; count: string }>(sql);
    return results.reduce((acc, row) => {
      acc[row.current_status] = parseInt(row.count, 10);
      return acc;
    }, {} as Record<string, number>);
  }
}
