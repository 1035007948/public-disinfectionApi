import { BaseRepository } from './base.repository';
import {
  DisinfectionMaterial,
  CreateDisinfectionMaterialInput,
  UpdateDisinfectionMaterialInput,
  MaterialFilter,
  MaterialWithUsage,
  MaterialExpirationAlert,
  MaterialConsumptionStats,
} from '../models';

export class DisinfectionMaterialRepository extends BaseRepository<DisinfectionMaterial> {
  constructor() {
    super('disinfection_materials');
  }

  async create(input: CreateDisinfectionMaterialInput): Promise<DisinfectionMaterial> {
    const sql = `
      INSERT INTO disinfection_materials (
        material_code, material_name, batch_number, production_date,
        expiration_date, quantity, unit, responsible_person, supplier, is_expired
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;
    const isExpired = new Date(input.expiration_date) < new Date();
    return (await this.queryOne<DisinfectionMaterial>(sql, [
      input.material_code,
      input.material_name,
      input.batch_number,
      input.production_date,
      input.expiration_date,
      input.quantity,
      input.unit,
      input.responsible_person || null,
      input.supplier || null,
      isExpired,
    ]))!;
  }

  async update(id: string, input: UpdateDisinfectionMaterialInput): Promise<DisinfectionMaterial | null> {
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
      UPDATE disinfection_materials
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;
    return this.queryOne<DisinfectionMaterial>(sql, values);
  }

  async findByCode(materialCode: string): Promise<DisinfectionMaterial | null> {
    return this.queryOne<DisinfectionMaterial>(
      'SELECT * FROM disinfection_materials WHERE material_code = $1',
      [materialCode]
    );
  }

  async findByBatch(batchNumber: string): Promise<DisinfectionMaterial | null> {
    return this.queryOne<DisinfectionMaterial>(
      'SELECT * FROM disinfection_materials WHERE batch_number = $1 AND current_status = $2',
      [batchNumber, 'active']
    );
  }

  async findWithFilters(
    filter: MaterialFilter,
    page: number = 1,
    pageSize: number = 20,
    sortBy: string = 'created_at',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ items: DisinfectionMaterial[]; total: number }> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (filter.current_status) {
      conditions.push(`current_status = $${paramIndex}`);
      params.push(filter.current_status);
      paramIndex++;
    }

    if (filter.is_expired !== undefined) {
      conditions.push(`is_expired = $${paramIndex}`);
      params.push(filter.is_expired);
      paramIndex++;
    }

    if (filter.expiration_date_from) {
      conditions.push(`expiration_date >= $${paramIndex}`);
      params.push(filter.expiration_date_from);
      paramIndex++;
    }

    if (filter.expiration_date_to) {
      conditions.push(`expiration_date <= $${paramIndex}`);
      params.push(filter.expiration_date_to);
      paramIndex++;
    }

    if (filter.responsible_person) {
      conditions.push(`responsible_person ILIKE $${paramIndex}`);
      params.push(`%${filter.responsible_person}%`);
      paramIndex++;
    }

    if (filter.search) {
      conditions.push(`(material_name ILIKE $${paramIndex} OR material_code ILIKE $${paramIndex} OR batch_number ILIKE $${paramIndex})`);
      params.push(`%${filter.search}%`);
      paramIndex++;
    }

    const whereClause = this.buildWhereClause(conditions);
    const sortClause = this.buildSortClause(sortBy, sortOrder);
    const paginationClause = this.buildPaginationClause(page, pageSize);

    const countSql = `SELECT COUNT(*) as count FROM disinfection_materials ${whereClause}`;
    const countResult = await this.queryOne<{ count: string }>(countSql, params);
    const total = parseInt(countResult?.count || '0', 10);

    const sql = `
      SELECT * FROM disinfection_materials
      ${whereClause}
      ${sortClause}
      ${paginationClause}
    `;
    const items = await this.query<DisinfectionMaterial>(sql, params);

    return { items, total };
  }

  async findWithUsage(id: string): Promise<MaterialWithUsage | null> {
    const sql = `
      SELECT 
        dm.*,
        COALESCE(SUM(tr.material_quantity_used), 0) as total_used,
        dm.quantity - COALESCE(SUM(tr.material_quantity_used), 0) as remaining_quantity,
        COUNT(tr.id) as usage_records_count
      FROM disinfection_materials dm
      LEFT JOIN trace_records tr ON dm.id = tr.material_id
      WHERE dm.id = $1
      GROUP BY dm.id
    `;
    return this.queryOne<MaterialWithUsage>(sql, [id]);
  }

  async findExpirationAlerts(daysThreshold: number = 30): Promise<MaterialExpirationAlert[]> {
    const sql = `
      SELECT 
        id as material_id,
        material_name,
        batch_number,
        expiration_date,
        EXTRACT(DAY FROM (expiration_date - CURRENT_DATE))::integer as days_until_expiration,
        quantity as remaining_quantity,
        CASE 
          WHEN expiration_date < CURRENT_DATE THEN 'expired'
          WHEN expiration_date <= CURRENT_DATE + INTERVAL '7 days' THEN 'critical'
          ELSE 'warning'
        END as alert_level
      FROM disinfection_materials
      WHERE current_status = 'active'
        AND expiration_date <= CURRENT_DATE + INTERVAL '${daysThreshold} days'
      ORDER BY expiration_date ASC
    `;
    return this.query<MaterialExpirationAlert>(sql);
  }

  async getConsumptionStats(materialId?: string): Promise<MaterialConsumptionStats[]> {
    const whereClause = materialId ? 'WHERE dm.id = $1' : '';
    const sql = `
      SELECT 
        dm.id as material_id,
        dm.material_name,
        dm.batch_number,
        COALESCE(SUM(tr.material_quantity_used), 0) as total_consumed,
        CASE 
          WHEN dm.quantity > 0 
          THEN ROUND(COALESCE(SUM(tr.material_quantity_used), 0)::numeric / dm.quantity::numeric * 100, 2)
          ELSE 0 
        END as consumption_rate,
        CASE 
          WHEN COUNT(tr.id) > 0 
          THEN ROUND(COALESCE(SUM(tr.material_quantity_used), 0)::numeric / COUNT(tr.id)::numeric, 2)
          ELSE 0 
        END as average_daily_consumption,
        CASE 
          WHEN COALESCE(SUM(tr.material_quantity_used), 0) > 0 AND COUNT(tr.id) > 0
          THEN ROUND(dm.quantity::numeric / (COALESCE(SUM(tr.material_quantity_used), 0)::numeric / COUNT(tr.id)), 0)
          ELSE 999999
        END as estimated_days_remaining
      FROM disinfection_materials dm
      LEFT JOIN trace_records tr ON dm.id = tr.material_id
      ${whereClause}
      GROUP BY dm.id
      ORDER BY consumption_rate DESC
    `;
    return this.query<MaterialConsumptionStats>(sql, materialId ? [materialId] : []);
  }

  async updateExpiredStatus(): Promise<void> {
    await this.execute(`
      UPDATE disinfection_materials
      SET is_expired = true
      WHERE expiration_date < CURRENT_DATE AND is_expired = false
    `);
  }

  async decreaseQuantity(id: string, amount: number): Promise<void> {
    await this.execute(
      'UPDATE disinfection_materials SET quantity = quantity - $1 WHERE id = $2',
      [amount, id]
    );
  }
}
