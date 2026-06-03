import { FastifyRequest, FastifyReply } from 'fastify';
import { StatisticsService, ExportService, AuditService } from '../services';
import { StatisticsQuery, ExportQuery, AuditLogListQuery, ApiResponse } from '../schemas';

const statisticsService = new StatisticsService();
const exportService = new ExportService();
const auditService = new AuditService();

export async function getStatisticsOverview(
  request: FastifyRequest<{ Querystring: StatisticsQuery }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { date_from, date_to } = request.query;
    const overview = await statisticsService.getOverview(date_from, date_to);
    const response: ApiResponse = {
      success: true,
      data: overview,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取统计概览失败',
    };
    reply.code(500).send(response);
  }
}

export async function getStatisticsTrend(
  request: FastifyRequest<{ Querystring: { days?: number } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { days = 30 } = request.query;
    const trend = await statisticsService.getTrend(days);
    const response: ApiResponse = {
      success: true,
      data: trend,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取统计趋势失败',
    };
    reply.code(500).send(response);
  }
}

export async function getStatisticsRanking(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const ranking = await statisticsService.getRanking();
    const response: ApiResponse = {
      success: true,
      data: ranking,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取统计排名失败',
    };
    reply.code(500).send(response);
  }
}

export async function exportData(
  request: FastifyRequest<{ Querystring: ExportQuery }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { entity_type, format, ...filters } = request.query;
    const result = await exportService.export(entity_type, format, filters);

    if (format === 'csv') {
      const csv = exportService.convertToCSV(result.data);
      reply
        .header('Content-Type', 'text/csv; charset=utf-8')
        .header('Content-Disposition', `attachment; filename="${result.filename}"`)
        .send(csv);
    } else {
      reply
        .header('Content-Type', 'application/json')
        .header('Content-Disposition', `attachment; filename="${result.filename}"`)
        .send(result.data);
    }
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '导出数据失败',
    };
    reply.code(400).send(response);
  }
}

export async function listAuditLogs(
  request: FastifyRequest<{ Querystring: AuditLogListQuery }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { page = 1, pageSize = 20, sortBy = 'created_at', sortOrder = 'desc', ...filter } = request.query;
    const result = await auditService.list(filter, page, pageSize, sortBy, sortOrder as 'asc' | 'desc');

    const response: ApiResponse = {
      success: true,
      data: result.items.map((log) => auditService.formatAuditLogResponse(log)),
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
      error: error instanceof Error ? error.message : '获取审计日志失败',
    };
    reply.code(500).send(response);
  }
}

export async function getEntityAuditLogs(
  request: FastifyRequest<{ Params: { entity_type: string; entity_id: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const logs = await auditService.getByEntity(request.params.entity_type, request.params.entity_id);
    const response: ApiResponse = {
      success: true,
      data: logs.map((log) => auditService.formatAuditLogResponse(log)),
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取实体审计日志失败',
    };
    reply.code(500).send(response);
  }
}
