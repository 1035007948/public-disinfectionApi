import { FastifyRequest, FastifyReply } from 'fastify';
import { ReviewTaskService } from '../services';
import {
  CreateReviewTaskRequest,
  UpdateReviewTaskRequest,
  CompleteReviewTaskRequest,
  ReviewTaskListQuery,
  ApiResponse,
} from '../schemas';

const reviewTaskService = new ReviewTaskService();

export async function listReviewTasks(
  request: FastifyRequest<{ Querystring: ReviewTaskListQuery }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { page = 1, pageSize = 20, sortBy = 'created_at', sortOrder = 'desc', ...filter } = request.query;
    const result = await reviewTaskService.list(filter, page, pageSize, sortBy, sortOrder as 'asc' | 'desc');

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
      error: error instanceof Error ? error.message : '获取复核任务列表失败',
    };
    reply.code(500).send(response);
  }
}

export async function getReviewTask(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const task = await reviewTaskService.getById(request.params.id);
    const response: ApiResponse = {
      success: true,
      data: task,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取复核任务失败',
    };
    reply.code(404).send(response);
  }
}

export async function createReviewTask(
  request: FastifyRequest<{ Body: CreateReviewTaskRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const task = await reviewTaskService.create(request.body);
    const response: ApiResponse = {
      success: true,
      data: task,
      message: '复核任务创建成功',
    };
    reply.code(201).send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '创建复核任务失败',
    };
    reply.code(400).send(response);
  }
}

export async function updateReviewTask(
  request: FastifyRequest<{ Params: { id: string }; Body: UpdateReviewTaskRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const task = await reviewTaskService.update(request.params.id, request.body);
    const response: ApiResponse = {
      success: true,
      data: task,
      message: '复核任务更新成功',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '更新复核任务失败',
    };
    reply.code(400).send(response);
  }
}

export async function completeReviewTask(
  request: FastifyRequest<{ Params: { id: string }; Body: CompleteReviewTaskRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { review_result, notes } = request.body;
    const task = await reviewTaskService.complete(request.params.id, review_result, notes);
    const response: ApiResponse = {
      success: true,
      data: task,
      message: '复核任务已完成',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '完成复核任务失败',
    };
    reply.code(400).send(response);
  }
}

export async function getReviewTaskHistory(
  request: FastifyRequest<{ Querystring: { reviewer?: string; limit?: number } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { reviewer, limit = 50 } = request.query;
    const history = await reviewTaskService.getHistory(reviewer, limit);
    const response: ApiResponse = {
      success: true,
      data: history,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取复核历史失败',
    };
    reply.code(500).send(response);
  }
}

export async function deleteReviewTask(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    await reviewTaskService.delete(request.params.id);
    const response: ApiResponse = {
      success: true,
      message: '复核任务删除成功',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '删除复核任务失败',
    };
    reply.code(400).send(response);
  }
}
