import { FastifyRequest, FastifyReply } from 'fastify';
import { AnomalyPhotoService, RectificationItemService } from '../services';
import {
  CreateAnomalyPhotoRequest,
  UpdateAnomalyPhotoRequest,
  ResolveAnomalyPhotoRequest,
  AnomalyPhotoListQuery,
  ApiResponse,
} from '../schemas';

const anomalyPhotoService = new AnomalyPhotoService();
const rectificationItemService = new RectificationItemService();

export async function listAnomalyPhotos(
  request: FastifyRequest<{ Querystring: AnomalyPhotoListQuery }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { page = 1, pageSize = 20, sortBy = 'created_at', sortOrder = 'desc', ...filter } = request.query;
    const result = await anomalyPhotoService.list(filter, page, pageSize, sortBy, sortOrder as 'asc' | 'desc');

    const response: ApiResponse = {
      success: true,
      data: result.items.map((photo) => anomalyPhotoService.formatPhotoResponse(photo)),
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
      error: error instanceof Error ? error.message : '获取异常照片列表失败',
    };
    reply.code(500).send(response);
  }
}

export async function getAnomalyPhoto(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const photo = await anomalyPhotoService.getById(request.params.id);
    const response: ApiResponse = {
      success: true,
      data: anomalyPhotoService.formatPhotoResponse(photo),
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取异常照片失败',
    };
    reply.code(404).send(response);
  }
}

export async function createAnomalyPhoto(
  request: FastifyRequest<{ Body: CreateAnomalyPhotoRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const photo = await anomalyPhotoService.create(request.body);
    const response: ApiResponse = {
      success: true,
      data: photo,
      message: '异常照片创建成功',
    };
    reply.code(201).send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '创建异常照片失败',
    };
    reply.code(400).send(response);
  }
}

export async function updateAnomalyPhoto(
  request: FastifyRequest<{ Params: { id: string }; Body: UpdateAnomalyPhotoRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const photo = await anomalyPhotoService.update(request.params.id, request.body);
    const response: ApiResponse = {
      success: true,
      data: photo,
      message: '异常照片更新成功',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '更新异常照片失败',
    };
    reply.code(400).send(response);
  }
}

export async function resolveAnomalyPhoto(
  request: FastifyRequest<{ Params: { id: string }; Body: ResolveAnomalyPhotoRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { resolution_notes, resolved_by } = request.body;
    const photo = await anomalyPhotoService.resolve(request.params.id, resolution_notes, resolved_by);
    const response: ApiResponse = {
      success: true,
      data: photo,
      message: '异常照片已处理',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '处理异常照片失败',
    };
    reply.code(400).send(response);
  }
}

export async function getAnomalyAggregation(
  request: FastifyRequest<{ Querystring: { date_from?: string; date_to?: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { date_from, date_to } = request.query;
    const aggregation = await anomalyPhotoService.getAggregation(date_from, date_to);
    const response: ApiResponse = {
      success: true,
      data: aggregation,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取异常聚合数据失败',
    };
    reply.code(500).send(response);
  }
}

export async function getRectificationEscalations(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const escalations = await rectificationItemService.getEscalations();
    const response: ApiResponse = {
      success: true,
      data: escalations,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取整改升级数据失败',
    };
    reply.code(500).send(response);
  }
}
