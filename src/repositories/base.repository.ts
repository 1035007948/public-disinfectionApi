import { Pool } from 'pg';
import { pool } from '../db';

export abstract class BaseRepository<T> {
  protected pool: Pool;
  protected tableName: string;

  constructor(tableName: string) {
    this.pool = pool;
    this.tableName = tableName;
  }

  protected async query<R = T>(sql: string, params?: unknown[]): Promise<R[]> {
    const result = await this.pool.query(sql, params);
    return result.rows;
  }

  protected async queryOne<R = T>(sql: string, params?: unknown[]): Promise<R | null> {
    const result = await this.pool.query(sql, params);
    return result.rows[0] || null;
  }

  protected async execute(sql: string, params?: unknown[]): Promise<void> {
    await this.pool.query(sql, params);
  }

  async findById(id: string): Promise<T | null> {
    return this.queryOne<T>(`SELECT * FROM ${this.tableName} WHERE id = $1`, [id]);
  }

  async findAll(): Promise<T[]> {
    return this.query<T>(`SELECT * FROM ${this.tableName} ORDER BY created_at DESC`);
  }

  async delete(id: string): Promise<void> {
    await this.execute(`DELETE FROM ${this.tableName} WHERE id = $1`, [id]);
  }

  async count(conditions?: string, params?: unknown[]): Promise<number> {
    const sql = conditions
      ? `SELECT COUNT(*) as count FROM ${this.tableName} WHERE ${conditions}`
      : `SELECT COUNT(*) as count FROM ${this.tableName}`;
    const result = await this.queryOne<{ count: string }>(sql, params);
    return parseInt(result?.count || '0', 10);
  }

  protected buildPaginationClause(page: number, pageSize: number): string {
    const offset = (page - 1) * pageSize;
    return `LIMIT ${pageSize} OFFSET ${offset}`;
  }

  protected buildSortClause(sortBy: string, sortOrder: 'asc' | 'desc'): string {
    return `ORDER BY ${sortBy} ${sortOrder.toUpperCase()}`;
  }

  protected buildWhereClause(conditions: string[]): string {
    return conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  }
}
