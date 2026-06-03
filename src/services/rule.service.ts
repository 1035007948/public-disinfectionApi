import { RuleRepository } from '../repositories';
import { Rule, CreateRuleInput, UpdateRuleInput, RuleFilter, RULE_TYPE_NAMES } from '../models';
import { AuditLogRepository } from '../repositories/audit-log.repository';

export class RuleService {
  private ruleRepository: RuleRepository;
  private auditLogRepository: AuditLogRepository;

  constructor() {
    this.ruleRepository = new RuleRepository();
    this.auditLogRepository = new AuditLogRepository();
  }

  async create(input: CreateRuleInput, operator?: string): Promise<Rule> {
    const existing = await this.ruleRepository.findByCode(input.rule_code);
    if (existing) {
      throw new Error(`规则编号 ${input.rule_code} 已存在`);
    }

    const rule = await this.ruleRepository.create(input);

    await this.auditLogRepository.create({
      entity_type: 'rule',
      entity_id: rule.id,
      action: 'create',
      new_values: rule as unknown as Record<string, unknown>,
      operator,
    });

    return rule;
  }

  async update(id: string, input: UpdateRuleInput, operator?: string): Promise<Rule> {
    const existing = await this.ruleRepository.findById(id);
    if (!existing) {
      throw new Error('规则不存在');
    }

    const rule = await this.ruleRepository.update(id, input);
    if (!rule) {
      throw new Error('更新规则失败');
    }

    await this.auditLogRepository.create({
      entity_type: 'rule',
      entity_id: id,
      action: 'update',
      old_values: existing as unknown as Record<string, unknown>,
      new_values: rule as unknown as Record<string, unknown>,
      operator,
    });

    return rule;
  }

  async getById(id: string): Promise<Rule> {
    const rule = await this.ruleRepository.findById(id);
    if (!rule) {
      throw new Error('规则不存在');
    }
    return rule;
  }

  async list(
    filter: RuleFilter,
    page: number = 1,
    pageSize: number = 20,
    sortBy: string = 'priority',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ items: Rule[]; total: number }> {
    return this.ruleRepository.findWithFilters(filter, page, pageSize, sortBy, sortOrder);
  }

  async toggle(id: string, isEnabled: boolean, operator?: string): Promise<Rule> {
    const existing = await this.ruleRepository.findById(id);
    if (!existing) {
      throw new Error('规则不存在');
    }

    await this.ruleRepository.toggle(id, isEnabled);

    const rule = await this.ruleRepository.findById(id);
    if (!rule) {
      throw new Error('切换规则状态失败');
    }

    await this.auditLogRepository.create({
      entity_type: 'rule',
      entity_id: id,
      action: 'update',
      old_values: { is_enabled: existing.is_enabled },
      new_values: { is_enabled: isEnabled },
      operator,
    });

    return rule;
  }

  async findByType(ruleType: string): Promise<Rule[]> {
    return this.ruleRepository.findByType(ruleType);
  }

  async findEnabled(): Promise<Rule[]> {
    return this.ruleRepository.findEnabled();
  }

  async delete(id: string, operator?: string): Promise<void> {
    const existing = await this.ruleRepository.findById(id);
    if (!existing) {
      throw new Error('规则不存在');
    }

    await this.ruleRepository.delete(id);

    await this.auditLogRepository.create({
      entity_type: 'rule',
      entity_id: id,
      action: 'delete',
      old_values: existing as unknown as Record<string, unknown>,
      operator,
    });
  }

  formatRuleResponse(rule: Rule): Record<string, unknown> {
    return {
      ...rule,
      rule_type_name: RULE_TYPE_NAMES[rule.rule_type as keyof typeof RULE_TYPE_NAMES] || rule.rule_type,
    };
  }
}
