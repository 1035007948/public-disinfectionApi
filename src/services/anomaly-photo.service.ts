import { AnomalyPhotoRepository } from '../repositories';
import {
  AnomalyPhoto,
  CreateAnomalyPhotoInput,
  UpdateAnomalyPhotoInput,
  AnomalyPhotoFilter,
  AnomalyPhotoWithRecord,
  RISK_LEVEL_NAMES,
} from '../models';
import { AuditLogRepository } from '../repositories/audit-log.repository';

export class AnomalyPhotoService {
  private photoRepository: AnomalyPhotoRepository;
  private auditLogRepository: AuditLogRepository;

  constructor() {
    this.photoRepository = new AnomalyPhotoRepository();
    this.auditLogRepository = new AuditLogRepository();
  }

  async create(input: CreateAnomalyPhotoInput, operator?: string): Promise<AnomalyPhoto> {
    const existing = await this.photoRepository.findByCode(input.photo_code);
    if (existing) {
      throw new Error(`异常照片编号 ${input.photo_code} 已存在`);
    }

    const photo = await this.photoRepository.create(input);

    await this.auditLogRepository.create({
      entity_type: 'anomaly_photo',
      entity_id: photo.id,
      action: 'create',
      new_values: photo as unknown as Record<string, unknown>,
      operator,
    });

    return photo;
  }

  async update(id: string, input: UpdateAnomalyPhotoInput, operator?: string): Promise<AnomalyPhoto> {
    const existing = await this.photoRepository.findById(id);
    if (!existing) {
      throw new Error('异常照片不存在');
    }

    const photo = await this.photoRepository.update(id, input);
    if (!photo) {
      throw new Error('更新异常照片失败');
    }

    await this.auditLogRepository.create({
      entity_type: 'anomaly_photo',
      entity_id: id,
      action: 'update',
      old_values: existing as unknown as Record<string, unknown>,
      new_values: photo as unknown as Record<string, unknown>,
      operator,
    });

    return photo;
  }

  async getById(id: string): Promise<AnomalyPhotoWithRecord> {
    const photo = await this.photoRepository.findWithRecord(id);
    if (!photo) {
      throw new Error('异常照片不存在');
    }
    return photo;
  }

  async list(
    filter: AnomalyPhotoFilter,
    page: number = 1,
    pageSize: number = 20,
    sortBy: string = 'created_at',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ items: AnomalyPhotoWithRecord[]; total: number }> {
    return this.photoRepository.findWithFilters(filter, page, pageSize, sortBy, sortOrder);
  }

  async resolve(id: string, notes: string, resolvedBy: string): Promise<AnomalyPhoto> {
    const existing = await this.photoRepository.findById(id);
    if (!existing) {
      throw new Error('异常照片不存在');
    }

    if (existing.resolved) {
      throw new Error('异常照片已处理');
    }

    await this.photoRepository.resolve(id, notes, resolvedBy);

    const photo = await this.photoRepository.findById(id);
    if (!photo) {
      throw new Error('处理异常照片失败');
    }

    await this.auditLogRepository.create({
      entity_type: 'anomaly_photo',
      entity_id: id,
      action: 'close',
      old_values: { resolved: false },
      new_values: { resolved: true, resolution_notes: notes, resolved_by: resolvedBy },
      operator: resolvedBy,
    });

    return photo;
  }

  async getAggregation(dateFrom?: string, dateTo?: string) {
    return this.photoRepository.getAggregation(dateFrom, dateTo);
  }

  async getTrend(days: number = 30) {
    return this.photoRepository.getTrend(days);
  }

  async delete(id: string, operator?: string): Promise<void> {
    const existing = await this.photoRepository.findById(id);
    if (!existing) {
      throw new Error('异常照片不存在');
    }

    await this.photoRepository.delete(id);

    await this.auditLogRepository.create({
      entity_type: 'anomaly_photo',
      entity_id: id,
      action: 'delete',
      old_values: existing as unknown as Record<string, unknown>,
      operator,
    });
  }

  formatPhotoResponse(photo: AnomalyPhotoWithRecord): Record<string, unknown> {
    return {
      ...photo,
      risk_level_name: RISK_LEVEL_NAMES[photo.risk_level] || photo.risk_level,
    };
  }
}
