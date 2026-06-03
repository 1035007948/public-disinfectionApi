import { FastifyRequest, FastifyReply } from 'fastify';
import { DisinfectionMaterialService } from '../services';
import {
  CreateMaterialRequest,
  UpdateMaterialRequest,
  MaterialListQuery,
  ApiResponse,
} from '../schemas';

const materialService = new DisinfectionMaterialService();

export async function listMaterials(
  request: FastifyRequest<{ Querystring: MaterialListQuery }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { page = 1, pageSize = 20, sortBy = 'created_at', sortOrder = 'desc', ...filter } = request.query;
    const result = await materialService.list(filter, page, pageSize, sortBy, sortOrder as 'asc' | 'desc');

    const response: ApiResponse = {
      success: true,
      data: result.items.map((material) => materialService.formatMaterialResponse(material)),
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
      error: error instanceof Error ? error.message : '获取消毒物料列表失败',
    };
    reply.code(500).send(response);
  }
}

export async function getMaterial(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const material = await materialService.getById(request.params.id);
    const response: ApiResponse = {
      success: true,
      data: materialService.formatMaterialResponse(material),
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取消毒物料失败',
    };
    reply.code(404).send(response);
  }
}

export async function createMaterial(
  request: FastifyRequest<{ Body: CreateMaterialRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const material = await materialService.create(request.body);
    const response: ApiResponse = {
      success: true,
      data: material,
      message: '消毒物料创建成功',
    };
    reply.code(201).send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '创建消毒物料失败',
    };
    reply.code(400).send(response);
  }
}

export async function updateMaterial(
  request: FastifyRequest<{ Params: { id: string }; Body: UpdateMaterialRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const material = await materialService.update(request.params.id, request.body);
    const response: ApiResponse = {
      success: true,
      data: material,
      message: '消毒物料更新成功',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '更新消毒物料失败',
    };
    reply.code(400).send(response);
  }
}

export async function getMaterialExpirationAlerts(
  request: FastifyRequest<{ Querystring: { days_threshold?: number } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { days_threshold = 30 } = request.query;
    const alerts = await materialService.getExpirationAlerts(days_threshold);
    const response: ApiResponse = {
      success: true,
      data: alerts,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取物料过期提醒失败',
    };
    reply.code(500).send(response);
  }
}

export async function checkMaterialExpiration(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const result = await materialService.checkMaterialExpiration(request.params.id);
    const response: ApiResponse = {
      success: true,
      data: result,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '检查物料过期状态失败',
    };
    reply.code(400).send(response);
  }
}

export async function deleteMaterial(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    await materialService.delete(request.params.id);
    const response: ApiResponse = {
      success: true,
      message: '消毒物料删除成功',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '删除消毒物料失败',
    };
    reply.code(400).send(response);
  }
}
