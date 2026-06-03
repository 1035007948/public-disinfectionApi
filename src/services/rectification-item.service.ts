import { RectificationItemRepository, DisinfectionAreaRepository } from '../repositories';
import {
  RectificationItem,
  CreateRectificationItemInput,
  UpdateRectificationItemInput,
  RectificationItemFilter,
  RectificationItemWithDetails,
  RectificationClosureCalculation,
  RectificationStats,
  RectificationEscalation,
  RECTIFICATION_LEVEL_NAMES,
} from '../models';
import { AuditLogRepository } from '../repositories/audit-log.repository';

export class RectificationItemService {
  private itemRepository: RectificationItemRepository;
  private areaRepository: DisinfectionAreaRepository;
  private auditLogRepository: AuditLogRepository;

  constructor() {
    this.itemRepository = new RectificationItemRepository();
    this.areaRepository = new DisinfectionAreaRepository();
    this.auditLogRepository = new AuditLogRepository();
  }

  async create(input: CreateRectificationItemInput, operator?: string): Promise<RectificationItem> {
    const existing = await this.itemRepository.findByCode(input.item_code);
    if (existing) {
      throw new Error(`整改项编号 ${input.item_code} 已存在`);
    }

    const item = await this.itemRepository.create(input);

    await this.auditLogRepository.create({
      entity_type: 'rectification_item',
      entity_id: item.id,
      action: 'create',
      new_values: item as unknown as Record<string, unknown>,
      operator,
    });

    return item;
  }

  async update(id: string, input: UpdateRectificationItemInput, operator?: string): Promise<RectificationItem> {
    const existing = await this.itemRepository.findById(id);
    if (!existing) {
      throw new Error('整改项不存在');
    }

    const item = await this.itemRepository.update(id, input);
    if (!item) {
      throw new Error('更新整改项失败');
    }

    await this.auditLogRepository.create({
      entity_type: 'rectification_item',
      entity_id: id,
      action: 'update',
      old_values: existing as unknown as Record<string, unknown>,
      new_values: item as unknown as Record<string, unknown>,
      operator,
    });

    return item;
  }

  async getById(id: string): Promise<RectificationItemWithDetails> {
    const item = await this.itemRepository.findWithDetails(id);
    if (!item) {
      throw new Error('整改项不存在');
    }
    return item;
  }

  async list(
    filter: RectificationItemFilter,
    page: number = 1,
    pageSize: number = 20,
    sortBy: string = 'discovery_time',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ items: RectificationItemWithDetails[]; total: number }> {
    return this.itemRepository.findWithFilters(filter, page, pageSize, sortBy, sortOrder);
  }

  async close(id: string, completionTime: Date, notes?: string, operator?: string): Promise<RectificationItem> {
    const existing = await this.itemRepository.findById(id);
    if (!existing) {
      throw new Error('整改项不存在');
    }

    if (existing.is_closed) {
      throw new Error('整改项已关闭');
    }

    await this.itemRepository.close(id, completionTime, notes);

    const item = await this.itemRepository.findById(id);
    if (!item) {
      throw new Error('关闭整改项失败');
    }

    await this.auditLogRepository.create({
      entity_type: 'rectification_item',
      entity_id: id,
      action: 'close',
      old_values: { is_closed: false },
      new_values: { is_closed: true, completion_time: completionTime, closure_notes: notes },
      operator,
    });

    return item;
  }

  async calculateClosureDuration(id: string): Promise<RectificationClosureCalculation> {
    const result = await this.itemRepository.calculateClosureDuration(id);
    if (!result) {
      throw new Error('整改项不存在');
    }
    return result;
  }

  async getStats(dateFrom?: string, dateTo?: string): Promise<RectificationStats> {
    return this.itemRepository.getStats(dateFrom, dateTo);
  }

  async getEscalations(): Promise<RectificationEscalation[]> {
    return this.itemRepository.getEscalations();
  }

  async checkAndEscalate(areaId: string): Promise<{
    escalated: boolean;
    currentLevel: string;
    newLevel: string;
    reason: string;
  }> {
    const area = await this.areaRepository.findById(areaId);
    if (!area) {
      throw new Error('消毒区域不存在');
    }

    const misses = area.consecutive_misses;
    let newLevel = area.rectification_level;
    let escalated = false;
    let reason = '';

    if (misses >= 5 && area.rectification_level !== 'critical') {
      newLevel = 'critical';
      escalated = true;
      reason = '连续遗漏5次以上，整改等级提升为紧急';
    } else if (misses >= 3 && misses < 5 && !['major', 'critical'].includes(area.rectification_level)) {
      newLevel = 'major';
      escalated = true;
      reason = '连续遗漏3次以上，整改等级提升为严重';
    } else if (misses >= 2 && misses < 3 && !['moderate', 'major', 'critical'].includes(area.rectification_level)) {
      newLevel = 'moderate';
      escalated = true;
      reason = '连续遗漏2次，整改等级提升为中等';
    }

    if (escalated) {
      await this.areaRepository.updateRectificationLevel(areaId, newLevel);

      await this.auditLogRepository.create({
        entity_type: 'disinfection_area',
        entity_id: areaId,
        action: 'update',
        old_values: { rectification_level: area.rectification_level },
        new_values: { rectification_level: newLevel },
      });
    }

    return {
      escalated,
      currentLevel: area.rectification_level,
      newLevel,
      reason,
    };
  }

  async delete(id: string, operator?: string): Promise<void> {
    const existing = await this.itemRepository.findById(id);
    if (!existing) {
      throw new Error('整改项不存在');
    }

    await this.itemRepository.delete(id);

    await this.auditLogRepository.create({
      entity_type: 'rectification_item',
      entity_id: id,
      action: 'delete',
      old_values: existing as unknown as Record<string, unknown>,
      operator,
    });
  }

  formatItemResponse(item: RectificationItemWithDetails): Record<string, unknown> {
    return {
      ...item,
      rectification_level_name: RECTIFICATION_LEVEL_NAMES[item.rectification_level] || item.rectification_level,
    };
  }
}
