import { BaseRepository } from './base.repository';
import { Rule, CreateRuleInput, UpdateRuleInput, RuleFilter } from '../models';

export class RuleRepository extends BaseRepository<Rule> {
  constructor() {
    super('rules');
  }

  async create(input: CreateRuleInput): Promise<Rule> {
    const sql = `
      INSERT INTO rules (
        rule_code, rule_name, rule_type, rule_config, is_enabled, priority, description
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    return (await this.queryOne<Rule>(sql, [
      input.rule_code,
      input.rule_name,
      input.rule_type,
      JSON.stringify(input.rule_config),
      input.is_enabled ?? true,
      input.priority ?? 0,
      input.description || null,
    ]))!;
  }

  async update(id: string, input: UpdateRuleInput): Promise<Rule | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    Object.entries(input).forEach(([key, value]) => {
      if (value !== undefined) {
        if (key === 'rule_config') {
          fields.push(`${key} = $${paramIndex}::jsonb`);
          values.push(JSON.stringify(value));
        } else {
          fields.push(`${key} = $${paramIndex}`);
          values.push(value);
        }
        paramIndex++;
      }
    });

    if (fields.length === 0) return this.findById(id);

    values.push(id);
    const sql = `
      UPDATE rules
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;
    return this.queryOne<Rule>(sql, values);
  }

  async findByCode(ruleCode: string): Promise<Rule | null> {
    return this.queryOne<Rule>(
      'SELECT * FROM rules WHERE rule_code = $1',
      [ruleCode]
    );
  }

  async findWithFilters(
    filter: RuleFilter,
    page: number = 1,
    pageSize: number = 20,
    sortBy: string = 'priority',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ items: Rule[]; total: number }> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (filter.rule_type) {
      conditions.push(`rule_type = $${paramIndex}`);
      params.push(filter.rule_type);
      paramIndex++;
    }

    if (filter.is_enabled !== undefined) {
      conditions.push(`is_enabled = $${paramIndex}`);
      params.push(filter.is_enabled);
      paramIndex++;
    }

    const whereClause = this.buildWhereClause(conditions);
    const sortClause = this.buildSortClause(sortBy, sortOrder);
    const paginationClause = this.buildPaginationClause(page, pageSize);

    const countSql = `SELECT COUNT(*) as count FROM rules ${whereClause}`;
    const countResult = await this.queryOne<{ count: string }>(countSql, params);
    const total = parseInt(countResult?.count || '0', 10);

    const sql = `
      SELECT * FROM rules
      ${whereClause}
      ${sortClause}
      ${paginationClause}
    `;
    const items = await this.query<Rule>(sql, params);

    return { items, total };
  }

  async toggle(id: string, isEnabled: boolean): Promise<void> {
    await this.execute(
      'UPDATE rules SET is_enabled = $1 WHERE id = $2',
      [isEnabled, id]
    );
  }

  async findByType(ruleType: string): Promise<Rule[]> {
    return this.query<Rule>(
      'SELECT * FROM rules WHERE rule_type = $1 AND is_enabled = true ORDER BY priority DESC',
      [ruleType]
    );
  }

  async findEnabled(): Promise<Rule[]> {
    return this.query<Rule>(
      'SELECT * FROM rules WHERE is_enabled = true ORDER BY priority DESC'
    );
  }
}
