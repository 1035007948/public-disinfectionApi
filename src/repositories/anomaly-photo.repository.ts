import { BaseRepository } from './base.repository';
import {
  AnomalyPhoto,
  CreateAnomalyPhotoInput,
  UpdateAnomalyPhotoInput,
  AnomalyPhotoFilter,
  AnomalyPhotoWithRecord,
  AnomalyAggregation,
  AnomalyTrend,
} from '../models';

export class AnomalyPhotoRepository extends BaseRepository<AnomalyPhoto> {
  constructor() {
    super('anomaly_photos');
  }

  async create(input: CreateAnomalyPhotoInput): Promise<AnomalyPhoto> {
    const sql = `
      INSERT INTO anomaly_photos (
        photo_code, record_id, photo_url, description, risk_level
      ) VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    return (await this.queryOne<AnomalyPhoto>(sql, [
      input.photo_code,
      input.record_id,
      input.photo_url,
      input.description || null,
      input.risk_level || 'low',
    ]))!;
  }

  async update(id: string, input: UpdateAnomalyPhotoInput): Promise<AnomalyPhoto | null> {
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
      UPDATE anomaly_photos
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;
    return this.queryOne<AnomalyPhoto>(sql, values);
  }

  async findByCode(photoCode: string): Promise<AnomalyPhoto | null> {
    return this.queryOne<AnomalyPhoto>(
      'SELECT * FROM anomaly_photos WHERE photo_code = $1',
      [photoCode]
    );
  }

  async findWithRecord(id: string): Promise<AnomalyPhotoWithRecord | null> {
    const sql = `
      SELECT 
        ap.*,
        tr.record_code,
        da.area_name,
        tr.executor
      FROM anomaly_photos ap
      JOIN trace_records tr ON ap.record_id = tr.id
      JOIN disinfection_areas da ON tr.area_id = da.id
      WHERE ap.id = $1
    `;
    return this.queryOne<AnomalyPhotoWithRecord>(sql, [id]);
  }

  async findWithFilters(
    filter: AnomalyPhotoFilter,
    page: number = 1,
    pageSize: number = 20,
    sortBy: string = 'created_at',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ items: AnomalyPhotoWithRecord[]; total: number }> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (filter.record_id) {
      conditions.push(`ap.record_id = $${paramIndex}`);
      params.push(filter.record_id);
      paramIndex++;
    }

    if (filter.risk_level) {
      conditions.push(`ap.risk_level = $${paramIndex}`);
      params.push(filter.risk_level);
      paramIndex++;
    }

    if (filter.resolved !== undefined) {
      conditions.push(`ap.resolved = $${paramIndex}`);
      params.push(filter.resolved);
      paramIndex++;
    }

    if (filter.current_status) {
      conditions.push(`ap.current_status = $${paramIndex}`);
      params.push(filter.current_status);
      paramIndex++;
    }

    const whereClause = this.buildWhereClause(conditions);
    const sortClause = this.buildSortClause(`ap.${sortBy}`, sortOrder);
    const paginationClause = this.buildPaginationClause(page, pageSize);

    const countSql = `SELECT COUNT(*) as count FROM anomaly_photos ap ${whereClause}`;
    const countResult = await this.queryOne<{ count: string }>(countSql, params);
    const total = parseInt(countResult?.count || '0', 10);

    const sql = `
      SELECT 
        ap.*,
        tr.record_code,
        da.area_name,
        tr.executor
      FROM anomaly_photos ap
      JOIN trace_records tr ON ap.record_id = tr.id
      JOIN disinfection_areas da ON tr.area_id = da.id
      ${whereClause}
      ${sortClause}
      ${paginationClause}
    `;
    const items = await this.query<AnomalyPhotoWithRecord>(sql, params);

    return { items, total };
  }

  async resolve(id: string, notes: string, resolvedBy: string): Promise<void> {
    await this.execute(
      `UPDATE anomaly_photos 
       SET resolved = true, resolution_notes = $1, resolved_by = $2, resolved_at = CURRENT_TIMESTAMP
       WHERE id = $3`,
      [notes, resolvedBy, id]
    );
  }

  async getAggregation(dateFrom?: string, dateTo?: string): Promise<AnomalyAggregation> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (dateFrom) {
      conditions.push(`ap.created_at >= $${paramIndex}`);
      params.push(dateFrom);
      paramIndex++;
    }

    if (dateTo) {
      conditions.push(`ap.created_at <= $${paramIndex}`);
      params.push(dateTo);
      paramIndex++;
    }

    const whereClause = this.buildWhereClause(conditions);

    const overallSql = `
      SELECT 
        COUNT(*) as total_anomalies,
        COUNT(CASE WHEN resolved = true THEN 1 END) as resolved_count,
        COUNT(CASE WHEN resolved = false THEN 1 END) as unresolved_count
      FROM anomaly_photos ap
      ${whereClause}
    `;
    const overall = await this.queryOne<{
      total_anomalies: string;
      resolved_count: string;
      unresolved_count: string;
    }>(overallSql, params);

    const byLevelSql = `
      SELECT risk_level, COUNT(*) as count
      FROM anomaly_photos ap
      ${whereClause}
      GROUP BY risk_level
    `;
    const byLevelResults = await this.query<{ risk_level: string; count: string }>(byLevelSql, params);

    const byRiskLevel: Record<string, number> = {
      low: 0,
      medium: 0,
      high: 0,
      critical: 0,
    };
    byLevelResults.forEach((row) => {
      byRiskLevel[row.risk_level] = parseInt(row.count, 10);
    });

    const byAreaSql = `
      SELECT 
        da.id as area_id,
        da.area_name,
        COUNT(*) as anomaly_count,
        COUNT(CASE WHEN ap.risk_level IN ('high', 'critical') THEN 1 END) as high_risk_count
      FROM anomaly_photos ap
      JOIN trace_records tr ON ap.record_id = tr.id
      JOIN disinfection_areas da ON tr.area_id = da.id
      ${whereClause.replace('ap.', 'ap.')}
      GROUP BY da.id, da.area_name
      ORDER BY anomaly_count DESC
    `;
    const byArea = await this.query<{
      area_id: string;
      area_name: string;
      anomaly_count: string;
      high_risk_count: string;
    }>(byAreaSql, params);

    const totalAnomalies = parseInt(overall?.total_anomalies || '0', 10);
    const resolvedCount = parseInt(overall?.resolved_count || '0', 10);

    return {
      total_anomalies: totalAnomalies,
      by_risk_level: byRiskLevel,
      resolved_count: resolvedCount,
      unresolved_count: parseInt(overall?.unresolved_count || '0', 10),
      resolution_rate: totalAnomalies > 0 ? Math.round((resolvedCount / totalAnomalies) * 10000) / 100 : 0,
      by_area: byArea.map((row) => ({
        area_id: row.area_id,
        area_name: row.area_name,
        anomaly_count: parseInt(row.anomaly_count, 10),
        high_risk_count: parseInt(row.high_risk_count, 10),
      })),
    };
  }

  async getTrend(days: number = 30): Promise<AnomalyTrend[]> {
    const sql = `
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as total,
        COUNT(CASE WHEN risk_level = 'low' THEN 1 END) as low,
        COUNT(CASE WHEN risk_level = 'medium' THEN 1 END) as medium,
        COUNT(CASE WHEN risk_level = 'high' THEN 1 END) as high,
        COUNT(CASE WHEN risk_level = 'critical' THEN 1 END) as critical
      FROM anomaly_photos
      WHERE created_at >= CURRENT_DATE - INTERVAL '${days} days'
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `;
    return this.query<AnomalyTrend>(sql);
  }
}
