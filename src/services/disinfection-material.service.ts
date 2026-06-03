import { DisinfectionMaterialRepository } from '../repositories';
import {
  DisinfectionMaterial,
  CreateDisinfectionMaterialInput,
  UpdateDisinfectionMaterialInput,
  MaterialFilter,
} from '../models';
import { AuditLogRepository } from '../repositories/audit-log.repository';

export class DisinfectionMaterialService {
  private materialRepository: DisinfectionMaterialRepository;
  private auditLogRepository: AuditLogRepository;

  constructor() {
    this.materialRepository = new DisinfectionMaterialRepository();
    this.auditLogRepository = new AuditLogRepository();
  }

  async create(input: CreateDisinfectionMaterialInput, operator?: string): Promise<DisinfectionMaterial> {
    const existing = await this.materialRepository.findByCode(input.material_code);
    if (existing) {
      throw new Error(`物料编号 ${input.material_code} 已存在`);
    }

    const material = await this.materialRepository.create(input);

    await this.auditLogRepository.create({
      entity_type: 'disinfection_material',
      entity_id: material.id,
      action: 'create',
      new_values: material as unknown as Record<string, unknown>,
      operator,
    });

    return material;
  }

  async update(id: string, input: UpdateDisinfectionMaterialInput, operator?: string): Promise<DisinfectionMaterial> {
    const existing = await this.materialRepository.findById(id);
    if (!existing) {
      throw new Error('消毒物料不存在');
    }

    const material = await this.materialRepository.update(id, input);
    if (!material) {
      throw new Error('更新消毒物料失败');
    }

    await this.auditLogRepository.create({
      entity_type: 'disinfection_material',
      entity_id: id,
      action: 'update',
      old_values: existing as unknown as Record<string, unknown>,
      new_values: material as unknown as Record<string, unknown>,
      operator,
    });

    return material;
  }

  async getById(id: string): Promise<DisinfectionMaterial> {
    const material = await this.materialRepository.findById(id);
    if (!material) {
      throw new Error('消毒物料不存在');
    }
    return material;
  }

  async list(
    filter: MaterialFilter,
    page: number = 1,
    pageSize: number = 20,
    sortBy: string = 'created_at',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ items: DisinfectionMaterial[]; total: number }> {
    await this.materialRepository.updateExpiredStatus();
    return this.materialRepository.findWithFilters(filter, page, pageSize, sortBy, sortOrder);
  }

  async getExpirationAlerts(daysThreshold: number = 30) {
    await this.materialRepository.updateExpiredStatus();
    return this.materialRepository.findExpirationAlerts(daysThreshold);
  }

  async getConsumptionStats(materialId?: string) {
    return this.materialRepository.getConsumptionStats(materialId);
  }

  async checkMaterialExpiration(materialId: string): Promise<{
    isExpired: boolean;
    daysUntilExpiration: number;
    canUse: boolean;
    message: string;
  }> {
    const material = await this.materialRepository.findById(materialId);
    if (!material) {
      throw new Error('消毒物料不存在');
    }

    const now = new Date();
    const expirationDate = new Date(material.expiration_date);
    const daysUntilExpiration = Math.ceil((expirationDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    const isExpired = daysUntilExpiration < 0;

    return {
      isExpired,
      daysUntilExpiration,
      canUse: !isExpired,
      message: isExpired
        ? `物料已过期 ${Math.abs(daysUntilExpiration)} 天，不能绑定到执行记录`
        : daysUntilExpiration <= 7
          ? `物料将在 ${daysUntilExpiration} 天后过期，请尽快使用`
          : '物料状态正常',
    };
  }

  async delete(id: string, operator?: string): Promise<void> {
    const existing = await this.materialRepository.findById(id);
    if (!existing) {
      throw new Error('消毒物料不存在');
    }

    await this.materialRepository.delete(id);

    await this.auditLogRepository.create({
      entity_type: 'disinfection_material',
      entity_id: id,
      action: 'delete',
      old_values: existing as unknown as Record<string, unknown>,
      operator,
    });
  }

  formatMaterialResponse(material: DisinfectionMaterial): Record<string, unknown> {
    const now = new Date();
    const expirationDate = new Date(material.expiration_date);
    const daysUntilExpiration = Math.ceil((expirationDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    return {
      ...material,
      days_until_expiration: daysUntilExpiration,
    };
  }
}
