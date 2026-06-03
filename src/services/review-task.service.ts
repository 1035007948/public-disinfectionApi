import { ReviewTaskRepository } from '../repositories';
import {
  ReviewTask,
  CreateReviewTaskInput,
  UpdateReviewTaskInput,
  ReviewTaskFilter,
  ReviewTaskWithDetails,
} from '../models';
import { AuditLogRepository } from '../repositories/audit-log.repository';

export class ReviewTaskService {
  private taskRepository: ReviewTaskRepository;
  private auditLogRepository: AuditLogRepository;

  constructor() {
    this.taskRepository = new ReviewTaskRepository();
    this.auditLogRepository = new AuditLogRepository();
  }

  async create(input: CreateReviewTaskInput, operator?: string): Promise<ReviewTask> {
    const existing = await this.taskRepository.findByCode(input.task_code);
    if (existing) {
      throw new Error(`复核任务编号 ${input.task_code} 已存在`);
    }

    const task = await this.taskRepository.create(input);

    await this.auditLogRepository.create({
      entity_type: 'review_task',
      entity_id: task.id,
      action: 'create',
      new_values: task as unknown as Record<string, unknown>,
      operator,
    });

    return task;
  }

  async update(id: string, input: UpdateReviewTaskInput, operator?: string): Promise<ReviewTask> {
    const existing = await this.taskRepository.findById(id);
    if (!existing) {
      throw new Error('复核任务不存在');
    }

    const task = await this.taskRepository.update(id, input);
    if (!task) {
      throw new Error('更新复核任务失败');
    }

    await this.auditLogRepository.create({
      entity_type: 'review_task',
      entity_id: id,
      action: 'update',
      old_values: existing as unknown as Record<string, unknown>,
      new_values: task as unknown as Record<string, unknown>,
      operator,
    });

    return task;
  }

  async getById(id: string): Promise<ReviewTaskWithDetails> {
    const task = await this.taskRepository.findWithDetails(id);
    if (!task) {
      throw new Error('复核任务不存在');
    }
    return task;
  }

  async list(
    filter: ReviewTaskFilter,
    page: number = 1,
    pageSize: number = 20,
    sortBy: string = 'created_at',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<{ items: ReviewTaskWithDetails[]; total: number }> {
    return this.taskRepository.findWithFilters(filter, page, pageSize, sortBy, sortOrder);
  }

  async complete(
    id: string,
    result: 'approved' | 'rejected' | 'timeout',
    notes?: string,
    operator?: string
  ): Promise<ReviewTask> {
    const existing = await this.taskRepository.findById(id);
    if (!existing) {
      throw new Error('复核任务不存在');
    }

    if (existing.current_status === 'completed') {
      throw new Error('复核任务已完成');
    }

    await this.taskRepository.completeTask(id, result, notes);

    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new Error('完成复核任务失败');
    }

    await this.auditLogRepository.create({
      entity_type: 'review_task',
      entity_id: id,
      action: result === 'approved' ? 'approve' : result === 'rejected' ? 'reject' : 'close',
      old_values: { current_status: existing.current_status, review_result: existing.review_result },
      new_values: { current_status: 'completed', review_result: result, notes },
      operator,
    });

    return task;
  }

  async getHistory(reviewer?: string, limit: number = 50) {
    return this.taskRepository.getHistory(reviewer, limit);
  }

  async getReviewerWorkload() {
    return this.taskRepository.getReviewerWorkload();
  }

  async getPendingByReviewer(reviewer: string): Promise<ReviewTaskWithDetails[]> {
    return this.taskRepository.findPendingByReviewer(reviewer);
  }

  async delete(id: string, operator?: string): Promise<void> {
    const existing = await this.taskRepository.findById(id);
    if (!existing) {
      throw new Error('复核任务不存在');
    }

    await this.taskRepository.delete(id);

    await this.auditLogRepository.create({
      entity_type: 'review_task',
      entity_id: id,
      action: 'delete',
      old_values: existing as unknown as Record<string, unknown>,
      operator,
    });
  }
}
