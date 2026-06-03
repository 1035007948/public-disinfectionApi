import { FastifyRequest, FastifyReply } from 'fastify';
import { TraceRecordService } from '../services';
import {
  CreateTraceRecordRequest,
  UpdateTraceRecordRequest,
  TraceRecordListQuery,
  ApiResponse,
} from '../schemas';

const traceRecordService = new TraceRecordService();

export async function listTraceRecords(
  request: FastifyRequest<{ Querystring: TraceRecordListQuery }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { page = 1, pageSize = 20, sortBy = 'execution_time', sortOrder = 'desc', ...filter } = request.query;
    const result = await traceRecordService.list(filter, page, pageSize, sortBy, sortOrder as 'asc' | 'desc');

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
      error: error instanceof Error ? error.message : '获取留痕记录列表失败',
    };
    reply.code(500).send(response);
  }
}

export async function getTraceRecord(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const record = await traceRecordService.getById(request.params.id);
    const response: ApiResponse = {
      success: true,
      data: record,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取留痕记录失败',
    };
    reply.code(404).send(response);
  }
}

export async function createTraceRecord(
  request: FastifyRequest<{ Body: CreateTraceRecordRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const record = await traceRecordService.create(request.body);
    const response: ApiResponse = {
      success: true,
      data: record,
      message: '留痕记录创建成功',
    };
    reply.code(201).send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '创建留痕记录失败',
    };
    reply.code(400).send(response);
  }
}

export async function updateTraceRecord(
  request: FastifyRequest<{ Params: { id: string }; Body: UpdateTraceRecordRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const record = await traceRecordService.update(request.params.id, request.body);
    const response: ApiResponse = {
      success: true,
      data: record,
      message: '留痕记录更新成功',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '更新留痕记录失败',
    };
    reply.code(400).send(response);
  }
}

export async function checkTraceIntegrity(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const result = await traceRecordService.checkIntegrity(request.params.id);
    const response: ApiResponse = {
      success: true,
      data: result,
      message: result.is_complete ? '留痕完整性校验通过' : '留痕完整性校验未通过',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '完整性校验失败',
    };
    reply.code(400).send(response);
  }
}

export async function getTraceIntegrityReport(
  request: FastifyRequest<{ Querystring: { date_from?: string; date_to?: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { date_from, date_to } = request.query;
    const report = await traceRecordService.getIntegrityReport(date_from, date_to);
    const response: ApiResponse = {
      success: true,
      data: report,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取完整性报告失败',
    };
    reply.code(500).send(response);
  }
}

export async function deleteTraceRecord(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    await traceRecordService.delete(request.params.id);
    const response: ApiResponse = {
      success: true,
      message: '留痕记录删除成功',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '删除留痕记录失败',
    };
    reply.code(400).send(response);
  }
}
