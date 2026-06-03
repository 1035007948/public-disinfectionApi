import { FastifyRequest, FastifyReply } from 'fastify';
import { DisinfectionAreaService } from '../services';
import {
  CreateAreaRequest,
  UpdateAreaRequest,
  AreaStatusChangeRequest,
  AreaListQuery,
  ApiResponse,
} from '../schemas';

const areaService = new DisinfectionAreaService();

export async function listAreas(
  request: FastifyRequest<{ Querystring: AreaListQuery }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { page = 1, pageSize = 20, sortBy = 'created_at', sortOrder = 'desc', ...filter } = request.query;
    const result = await areaService.list(filter, page, pageSize, sortBy, sortOrder as 'asc' | 'desc');

    const response: ApiResponse = {
      success: true,
      data: result.items.map((area) => areaService.formatAreaResponse(area)),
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
      error: error instanceof Error ? error.message : '获取消毒区域列表失败',
    };
    reply.code(500).send(response);
  }
}

export async function getArea(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const area = await areaService.getById(request.params.id);
    const response: ApiResponse = {
      success: true,
      data: areaService.formatAreaResponse(area),
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取消毒区域失败',
    };
    reply.code(404).send(response);
  }
}

export async function createArea(
  request: FastifyRequest<{ Body: CreateAreaRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const area = await areaService.create(request.body);
    const response: ApiResponse = {
      success: true,
      data: areaService.formatAreaResponse(area),
      message: '消毒区域创建成功',
    };
    reply.code(201).send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '创建消毒区域失败',
    };
    reply.code(400).send(response);
  }
}

export async function updateArea(
  request: FastifyRequest<{ Params: { id: string }; Body: UpdateAreaRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const area = await areaService.update(request.params.id, request.body);
    const response: ApiResponse = {
      success: true,
      data: areaService.formatAreaResponse(area),
      message: '消毒区域更新成功',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '更新消毒区域失败',
    };
    reply.code(400).send(response);
  }
}

export async function changeAreaStatus(
  request: FastifyRequest<{ Params: { id: string }; Body: AreaStatusChangeRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const area = await areaService.changeStatus(request.params.id, request.body.status);
    const response: ApiResponse = {
      success: true,
      data: areaService.formatAreaResponse(area),
      message: '状态变更成功',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '状态变更失败',
    };
    reply.code(400).send(response);
  }
}

export async function deleteArea(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    await areaService.delete(request.params.id);
    const response: ApiResponse = {
      success: true,
      message: '消毒区域删除成功',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '删除消毒区域失败',
    };
    reply.code(400).send(response);
  }
}

export async function getAreaStats(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const stats = await areaService.getAreaStats();
    const response: ApiResponse = {
      success: true,
      data: stats,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取区域统计失败',
    };
    reply.code(500).send(response);
  }
}
