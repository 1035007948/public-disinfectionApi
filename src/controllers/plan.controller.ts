import { FastifyRequest, FastifyReply } from 'fastify';
import { ExecutionPlanService } from '../services';
import {
  CreatePlanRequest,
  UpdatePlanRequest,
  BatchImportPlansRequest,
  ReviewPlanRequest,
  PlanListQuery,
  ApiResponse,
} from '../schemas';

const planService = new ExecutionPlanService();

export async function listPlans(
  request: FastifyRequest<{ Querystring: PlanListQuery }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { page = 1, pageSize = 20, sortBy = 'plan_date', sortOrder = 'desc', ...filter } = request.query;
    const result = await planService.list(filter, page, pageSize, sortBy, sortOrder as 'asc' | 'desc');

    const response: ApiResponse = {
      success: true,
      data: result.items,
      meta: {
        total: result.total,
        page,
        pageSize,
        totalPages: Math.ceil(result.total / pageSize),
      },
    };

    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取执行计划列表失败',
    };
    reply.code(500).send(response);
  }
}

export async function getPlan(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const plan = await planService.getById(request.params.id);
    const response: ApiResponse = {
      success: true,
      data: plan,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取执行计划失败',
    };
    reply.code(404).send(response);
  }
}

export async function createPlan(
  request: FastifyRequest<{ Body: CreatePlanRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const plan = await planService.create(request.body);
    const response: ApiResponse = {
      success: true,
      data: plan,
      message: '执行计划创建成功',
    };
    reply.code(201).send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '创建执行计划失败',
    };
    reply.code(400).send(response);
  }
}

export async function updatePlan(
  request: FastifyRequest<{ Params: { id: string }; Body: UpdatePlanRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const plan = await planService.update(request.params.id, request.body);
    const response: ApiResponse = {
      success: true,
      data: plan,
      message: '执行计划更新成功',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '更新执行计划失败',
    };
    reply.code(400).send(response);
  }
}

export async function batchImportPlans(
  request: FastifyRequest<{ Body: BatchImportPlansRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { area_id, plan_date, time_slots, responsible_person } = request.body;
    const plans = await planService.batchImport(area_id, plan_date, time_slots, responsible_person);
    const response: ApiResponse = {
      success: true,
      data: plans,
      message: `成功导入 ${plans.length} 条执行计划`,
    };
    reply.code(201).send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '批量导入失败',
    };
    reply.code(400).send(response);
  }
}

export async function reviewPlan(
  request: FastifyRequest<{ Params: { id: string }; Body: ReviewPlanRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { review_result, notes } = request.body;
    const plan = await planService.review(request.params.id, review_result, notes);
    const response: ApiResponse = {
      success: true,
      data: plan,
      message: review_result === 'approved' ? '计划已批准' : '计划已驳回',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '复核失败',
    };
    reply.code(400).send(response);
  }
}

export async function deletePlan(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    await planService.delete(request.params.id);
    const response: ApiResponse = {
      success: true,
      message: '执行计划删除成功',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '删除执行计划失败',
    };
    reply.code(400).send(response);
  }
}

export async function getPlanCompletionStats(
  request: FastifyRequest<{ Querystring: { date_from?: string; date_to?: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { date_from, date_to } = request.query;
    const stats = await planService.getCompletionStats(date_from, date_to);
    const response: ApiResponse = {
      success: true,
      data: stats,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取计划完成统计失败',
    };
    reply.code(500).send(response);
  }
}
