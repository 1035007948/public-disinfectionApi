import { TraceRecordRepository, DisinfectionAreaRepository, DisinfectionMaterialRepository } from '../repositories';
import {
  TraceRecord,
  CreateTraceRecordInput,
  UpdateTraceRecordInput,
  TraceRecordFilter,
  TraceRecordWithDetails,
  TraceIntegrityCheck,
  TraceIntegrityReport,
} from '../models';
import { AuditLogRepository } from '../repositories/audit-log.repository';

export class TraceRecordService {
  private recordRepository: TraceRecordRepository;
  private areaRepository: DisinfectionAreaRepository;
  private materialRepository: DisinfectionMaterialRepository;
  private auditLogRepository: AuditLogRepository;

  constructor() {
    this.recordRepository = new TraceRecordRepository();
    this.areaRepository = new DisinfectionAreaRepository();
    this.materialRepository = new DisinfectionMaterialRepository();
    this.auditLogRepository = new AuditLogRepository();
  }

  async create(input: CreateTraceRecordInput, operator?: string): Promise<TraceRecord> {
    const area = await this.areaRepository.findById(input.area_id);
    if (!area) {
      throw new Error('消毒区域不存在');
    }

    if (input.material_id) {
      const materialCheck = await this.materialRepository.findById(input.material_id);
      if (!materialCheck) {
        throw new Error('消毒物料不存在');
      }

      if (materialCheck.is_expired || new Date(materialCheck.expiration_date) < new Date()) {
        throw new Error(`物料批次 ${materialCheck.batch_number} 已过期，不能绑定到执行记录`);
      }
    }

    const existing = await this.recordRepository.findByCode(input.record_code);
    if (existing) {
      throw new Error(`留痕记录编号 ${input.record_code} 已存在`);
    }

    const record = await this.recordRepository.create(input);

    await this.areaRepository.updateLastDisinfectionTime(input.area_id, new Date(input.execution_time));

    await this.auditLogRepository.create({
      entity_type: 'trace_record',
      entity_id: record.id,
      action: 'create',
      new_values: record as unknown as Record<string, unknown>,
      operator,
    });

    return record;
  }

  async update(id: string, input: UpdateTraceRecordInput, operator?: string): Promise<TraceRecord> {
    const existing = await this.recordRepository.findById(id);
    if (!existing) {
      throw new Error('留痕记录不存在');
    }

    if (input.material_id) {
      const materialCheck = await this.materialRepository.findById(input.material_id);
      if (!materialCheck) {
        throw new Error('消毒物料不存在');
      }

      if (materialCheck.is_expired || new Date(materialCheck.expiration_date) < new Date()) {
        throw new Error(`物料批次 ${materialCheck.batch_number} 已过期，不能绑定到执行记录`);
      }
    }

    const record = await this.recordRepository.update(id, input);
    if (!record) {
      throw new Error('更新留痕记录失败');
    }

    await this.auditLogRepository.create({
      entity_type: 'trace_record',
      entity_id: id,
      action: 'update',
      old_values: existing as unknown as Record<string, unknown>,
      new_values: record as unknown as Record<string, unknown>,
      operator,
    });

    return record;
  }

  async getById(id: string): Promise<TraceRecordWithDetails> {
    const record = await this.recordRepository.findWithDetails(id);
    if (!record) {
      throw new Error('留痕记录不存在');
    }
    return record;
  }

  async list(
    filter: TraceRecordFilter,
    page: number = 1,
    pageSize: number = 20,
    sortBy: string = 'execution_time',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ items: TraceRecordWithDetails[]; total: number }> {
    return this.recordRepository.findWithFilters(filter, page, pageSize, sortBy, sortOrder);
  }

  async checkIntegrity(id: string): Promise<TraceIntegrityCheck> {
    const result = await this.recordRepository.checkIntegrity(id);
    if (!result) {
      throw new Error('留痕记录不存在');
    }

    await this.auditLogRepository.create({
      entity_type: 'trace_record',
      entity_id: id,
      action: 'review',
      new_values: { is_complete: result.is_complete, missing_items: result.missing_items },
    });

    return result;
  }

  async getIntegrityReport(dateFrom?: string, dateTo?: string): Promise<TraceIntegrityReport> {
    return this.recordRepository.getIntegrityReport(dateFrom, dateTo);
  }

  async updateReviewStatus(
    id: string,
    status: 'approved' | 'rejected' | 'timeout',
    reviewer: string,
    notes?: string
  ): Promise<TraceRecord> {
    const existing = await this.recordRepository.findById(id);
    if (!existing) {
      throw new Error('留痕记录不存在');
    }

    await this.recordRepository.updateReviewStatus(id, status, reviewer, notes);

    const record = await this.recordRepository.findById(id);
    if (!record) {
      throw new Error('更新复核状态失败');
    }

    await this.auditLogRepository.create({
      entity_type: 'trace_record',
      entity_id: id,
      action: status === 'approved' ? 'approve' : 'reject',
      old_values: { review_status: existing.review_status },
      new_values: { review_status: status, reviewer, review_notes: notes },
      operator: reviewer,
    });

    return record;
  }

  async delete(id: string, operator?: string): Promise<void> {
    const existing = await this.recordRepository.findById(id);
    if (!existing) {
      throw new Error('留痕记录不存在');
    }

    await this.recordRepository.delete(id);

    await this.auditLogRepository.create({
      entity_type: 'trace_record',
      entity_id: id,
      action: 'delete',
      old_values: existing as unknown as Record<string, unknown>,
      operator,
    });
  }

  validateTraceCompleteness(record: TraceRecord): {
    isComplete: boolean;
    missingItems: string[];
    issues: string[];
  } {
    const missingItems: string[] = [];
    const issues: string[] = [];

    if (!record.executor) {
      missingItems.push('executor');
      issues.push('缺少执行人信息');
    }

    if (!record.execution_time) {
      missingItems.push('execution_time');
      issues.push('缺少执行时间');
    }

    if (!record.material_batch) {
      missingItems.push('material_batch');
      issues.push('缺少物料批次信息');
    }

    if (record.review_status === 'pending') {
      issues.push('尚未完成复核');
    }

    return {
      isComplete: missingItems.length === 0 && record.review_status !== 'pending',
      missingItems,
      issues,
    };
  }
}
