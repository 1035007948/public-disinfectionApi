import { FastifyRequest, FastifyReply } from 'fastify';
import { RectificationItemService } from '../services';
import {
  CreateRectificationItemRequest,
  UpdateRectificationItemRequest,
  CloseRectificationItemRequest,
  RectificationItemListQuery,
  ApiResponse,
} from '../schemas';

const rectificationItemService = new RectificationItemService();

export async function listRectificationItems(
  request: FastifyRequest<{ Querystring: RectificationItemListQuery }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { page = 1, pageSize = 20, sortBy = 'discovery_time', sortOrder = 'desc', ...filter } = request.query;
    const result = await rectificationItemService.list(filter, page, pageSize, sortBy, sortOrder as 'asc' | 'desc');

    const response: ApiResponse = {
      success: true,
      data: result.items.map((item) => rectificationItemService.formatItemResponse(item)),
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
      error: error instanceof Error ? error.message : '获取整改项列表失败',
    };
    reply.code(500).send(response);
  }
}

export async function getRectificationItem(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const item = await rectificationItemService.getById(request.params.id);
    const response: ApiResponse = {
      success: true,
      data: rectificationItemService.formatItemResponse(item),
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取整改项失败',
    };
    reply.code(404).send(response);
  }
}

export async function createRectificationItem(
  request: FastifyRequest<{ Body: CreateRectificationItemRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const item = await rectificationItemService.create(request.body);
    const response: ApiResponse = {
      success: true,
      data: item,
      message: '整改项创建成功',
    };
    reply.code(201).send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '创建整改项失败',
    };
    reply.code(400).send(response);
  }
}

export async function updateRectificationItem(
  request: FastifyRequest<{ Params: { id: string }; Body: UpdateRectificationItemRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const item = await rectificationItemService.update(request.params.id, request.body);
    const response: ApiResponse = {
      success: true,
      data: item,
      message: '整改项更新成功',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '更新整改项失败',
    };
    reply.code(400).send(response);
  }
}

export async function closeRectificationItem(
  request: FastifyRequest<{ Params: { id: string }; Body: CloseRectificationItemRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { completion_time, closure_notes } = request.body;
    const item = await rectificationItemService.close(
      request.params.id,
      completion_time ? new Date(completion_time) : new Date(),
      closure_notes
    );
    const response: ApiResponse = {
      success: true,
      data: item,
      message: '整改项已关闭',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '关闭整改项失败',
    };
    reply.code(400).send(response);
  }
}

export async function getRectificationStats(
  request: FastifyRequest<{ Querystring: { date_from?: string; date_to?: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { date_from, date_to } = request.query;
    const stats = await rectificationItemService.getStats(date_from, date_to);
    const response: ApiResponse = {
      success: true,
      data: stats,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取整改统计失败',
    };
    reply.code(500).send(response);
  }
}

export async function deleteRectificationItem(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    await rectificationItemService.delete(request.params.id);
    const response: ApiResponse = {
      success: true,
      message: '整改项删除成功',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '删除整改项失败',
    };
    reply.code(400).send(response);
  }
}
