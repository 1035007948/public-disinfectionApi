import { ExecutionPlanRepository, DisinfectionAreaRepository } from '../repositories';
import {
  ExecutionPlan,
  CreateExecutionPlanInput,
  UpdateExecutionPlanInput,
  ExecutionPlanFilter,
  ExecutionPlanWithArea,
} from '../models';
import { AuditLogRepository } from '../repositories/audit-log.repository';

export class ExecutionPlanService {
  private planRepository: ExecutionPlanRepository;
  private areaRepository: DisinfectionAreaRepository;
  private auditLogRepository: AuditLogRepository;

  constructor() {
    this.planRepository = new ExecutionPlanRepository();
    this.areaRepository = new DisinfectionAreaRepository();
    this.auditLogRepository = new AuditLogRepository();
  }

  async create(input: CreateExecutionPlanInput, operator?: string): Promise<ExecutionPlan> {
    const area = await this.areaRepository.findById(input.area_id);
    if (!area) {
      throw new Error('消毒区域不存在');
    }

    const existing = await this.planRepository.findByCode(input.plan_code);
    if (existing) {
      throw new Error(`计划编号 ${input.plan_code} 已存在`);
    }

    const plan = await this.planRepository.create(input);

    await this.auditLogRepository.create({
      entity_type: 'execution_plan',
      entity_id: plan.id,
      action: 'create',
      new_values: plan as unknown as Record<string, unknown>,
      operator,
    });

    return plan;
  }

  async update(id: string, input: UpdateExecutionPlanInput, operator?: string): Promise<ExecutionPlan> {
    const existing = await this.planRepository.findById(id);
    if (!existing) {
      throw new Error('执行计划不存在');
    }

    const plan = await this.planRepository.update(id, input);
    if (!plan) {
      throw new Error('更新执行计划失败');
    }

    await this.auditLogRepository.create({
      entity_type: 'execution_plan',
      entity_id: id,
      action: 'update',
      old_values: existing as unknown as Record<string, unknown>,
      new_values: plan as unknown as Record<string, unknown>,
      operator,
    });

    return plan;
  }

  async getById(id: string): Promise<ExecutionPlanWithArea> {
    const plan = await this.planRepository.findWithArea(id);
    if (!plan) {
      throw new Error('执行计划不存在');
    }
    return plan;
  }

  async list(
    filter: ExecutionPlanFilter,
    page: number = 1,
    pageSize: number = 20,
    sortBy: string = 'plan_date',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ items: ExecutionPlanWithArea[]; total: number }> {
    return this.planRepository.findWithFilters(filter, page, pageSize, sortBy, sortOrder);
  }

  async batchImport(
    areaId: string,
    planDate: string,
    timeSlots: Array<{ time_window_start: string; time_window_end: string; plan_name?: string }>,
    responsiblePerson?: string,
    operator?: string
  ): Promise<ExecutionPlan[]> {
    const area = await this.areaRepository.findById(areaId);
    if (!area) {
      throw new Error('消毒区域不存在');
    }

    const plans: CreateExecutionPlanInput[] = [];
    const dateStr = planDate.replace(/-/g, '');

    for (let i = 0; i < timeSlots.length; i++) {
      const slot = timeSlots[i];
      const planCode = `PLAN-${area.area_code}-${dateStr}-${String(i + 1).padStart(2, '0')}`;
      const planName = slot.plan_name || `${area.area_name}消毒计划-${slot.time_window_start}`;

      plans.push({
        plan_code: planCode,
        plan_name: planName,
        area_id: areaId,
        plan_date: planDate,
        time_window_start: slot.time_window_start,
        time_window_end: slot.time_window_end,
        responsible_person: responsiblePerson || area.responsible_person || undefined,
      });
    }

    const results = await this.planRepository.batchCreate(plans);

    for (const plan of results) {
      await this.auditLogRepository.create({
        entity_type: 'execution_plan',
        entity_id: plan.id,
        action: 'create',
        new_values: plan as unknown as Record<string, unknown>,
        operator,
      });
    }

    return results;
  }

  async review(id: string, result: 'approved' | 'rejected', notes?: string, operator?: string): Promise<ExecutionPlan> {
    const existing = await this.planRepository.findById(id);
    if (!existing) {
      throw new Error('执行计划不存在');
    }

    if (existing.current_status !== 'pending') {
      throw new Error('只有待处理状态的计划才能复核');
    }

    let plan: ExecutionPlan | null;
    if (result === 'approved') {
      await this.planRepository.markCompleted(id);
      plan = await this.planRepository.findById(id);
    } else {
      plan = await this.planRepository.update(id, { current_status: 'inactive' });
    }

    if (!plan) {
      throw new Error('复核操作失败');
    }

    await this.auditLogRepository.create({
      entity_type: 'execution_plan',
      entity_id: id,
      action: result === 'approved' ? 'approve' : 'reject',
      old_values: { current_status: existing.current_status },
      new_values: { current_status: plan.current_status, review_notes: notes },
      operator,
    });

    return plan;
  }

  async getCompletionStats(dateFrom?: string, dateTo?: string) {
    return this.planRepository.getCompletionStats(dateFrom, dateTo);
  }

  async getOverduePlans(): Promise<ExecutionPlanWithArea[]> {
    return this.planRepository.findOverduePlans();
  }

  async delete(id: string, operator?: string): Promise<void> {
    const existing = await this.planRepository.findById(id);
    if (!existing) {
      throw new Error('执行计划不存在');
    }

    await this.planRepository.delete(id);

    await this.auditLogRepository.create({
      entity_type: 'execution_plan',
      entity_id: id,
      action: 'delete',
      old_values: existing as unknown as Record<string, unknown>,
      operator,
    });
  }
}
