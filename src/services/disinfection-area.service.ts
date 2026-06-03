import { DisinfectionAreaRepository } from '../repositories';
import {
  DisinfectionArea,
  CreateDisinfectionAreaInput,
  UpdateDisinfectionAreaInput,
  DisinfectionAreaFilter,
  DisinfectionAreaWithStats,
  AREA_LEVEL_NAMES,
  RECTIFICATION_LEVEL_NAMES,
} from '../models';
import { AuditLogRepository } from '../repositories/audit-log.repository';

export class DisinfectionAreaService {
  private areaRepository: DisinfectionAreaRepository;
  private auditLogRepository: AuditLogRepository;

  constructor() {
    this.areaRepository = new DisinfectionAreaRepository();
    this.auditLogRepository = new AuditLogRepository();
  }

  async create(input: CreateDisinfectionAreaInput, operator?: string): Promise<DisinfectionArea> {
    const existing = await this.areaRepository.findByCode(input.area_code);
    if (existing) {
      throw new Error(`区域编号 ${input.area_code} 已存在`);
    }

    const area = await this.areaRepository.create(input);

    await this.auditLogRepository.create({
      entity_type: 'disinfection_area',
      entity_id: area.id,
      action: 'create',
      new_values: area as unknown as Record<string, unknown>,
      operator,
    });

    return area;
  }

  async update(id: string, input: UpdateDisinfectionAreaInput, operator?: string): Promise<DisinfectionArea> {
    const existing = await this.areaRepository.findById(id);
    if (!existing) {
      throw new Error('消毒区域不存在');
    }

    const area = await this.areaRepository.update(id, input);
    if (!area) {
      throw new Error('更新消毒区域失败');
    }

    await this.auditLogRepository.create({
      entity_type: 'disinfection_area',
      entity_id: id,
      action: 'update',
      old_values: existing as unknown as Record<string, unknown>,
      new_values: area as unknown as Record<string, unknown>,
      operator,
    });

    return area;
  }

  async getById(id: string): Promise<DisinfectionArea> {
    const area = await this.areaRepository.findById(id);
    if (!area) {
      throw new Error('消毒区域不存在');
    }
    return area;
  }

  async getWithStats(id: string): Promise<DisinfectionAreaWithStats> {
    const area = await this.areaRepository.findWithStats(id);
    if (!area) {
      throw new Error('消毒区域不存在');
    }
    return area;
  }

  async list(
    filter: DisinfectionAreaFilter,
    page: number = 1,
    pageSize: number = 20,
    sortBy: string = 'created_at',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ items: DisinfectionArea[]; total: number }> {
    return this.areaRepository.findWithFilters(filter, page, pageSize, sortBy, sortOrder);
  }

  async changeStatus(id: string, status: string, operator?: string): Promise<DisinfectionArea> {
    const existing = await this.areaRepository.findById(id);
    if (!existing) {
      throw new Error('消毒区域不存在');
    }

    const area = await this.areaRepository.update(id, { current_status: status as any });
    if (!area) {
      throw new Error('状态变更失败');
    }

    await this.auditLogRepository.create({
      entity_type: 'disinfection_area',
      entity_id: id,
      action: 'status_change',
      old_values: { current_status: existing.current_status },
      new_values: { current_status: status },
      operator,
    });

    return area;
  }

  async delete(id: string, operator?: string): Promise<void> {
    const existing = await this.areaRepository.findById(id);
    if (!existing) {
      throw new Error('消毒区域不存在');
    }

    await this.areaRepository.delete(id);

    await this.auditLogRepository.create({
      entity_type: 'disinfection_area',
      entity_id: id,
      action: 'delete',
      old_values: existing as unknown as Record<string, unknown>,
      operator,
    });
  }

  async getAreaStats(): Promise<{
    total: number;
    active: number;
    byLevel: Record<string, { count: number; percentage: number }>;
    byStatus: Record<string, { count: number; percentage: number }>;
  }> {
    const total = await this.areaRepository.count();
    const active = await this.areaRepository.count('current_status = $1', ['active']);
    const byLevel = await this.areaRepository.countByLevel();
    const byStatus = await this.areaRepository.countByStatus();

    const byLevelWithPercentage: Record<string, { count: number; percentage: number }> = {};
    Object.entries(byLevel).forEach(([level, count]) => {
      byLevelWithPercentage[level] = {
        count,
        percentage: total > 0 ? Math.round((count / total) * 10000) / 100 : 0,
      };
    });

    const byStatusWithPercentage: Record<string, { count: number; percentage: number }> = {};
    Object.entries(byStatus).forEach(([status, count]) => {
      byStatusWithPercentage[status] = {
        count,
        percentage: total > 0 ? Math.round((count / total) * 10000) / 100 : 0,
      };
    });

    return {
      total,
      active,
      byLevel: byLevelWithPercentage,
      byStatus: byStatusWithPercentage,
    };
  }

  formatAreaResponse(area: DisinfectionArea): Record<string, unknown> {
    return {
      ...area,
      area_level_name: AREA_LEVEL_NAMES[area.area_level] || area.area_level,
      rectification_level_name: RECTIFICATION_LEVEL_NAMES[area.rectification_level] || area.rectification_level,
    };
  }
}
