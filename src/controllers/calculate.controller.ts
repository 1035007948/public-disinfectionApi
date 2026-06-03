import { FastifyRequest, FastifyReply } from 'fastify';
import { CalculateService } from '../services';
import { CalculateRequest, ApiResponse } from '../schemas';

const calculateService = new CalculateService();

export async function calculate(
  request: FastifyRequest<{ Body: CalculateRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { calculation_type, filters } = request.body;
    const result = await calculateService.calculate(calculation_type, filters);
    const response: ApiResponse = {
      success: true,
      data: result,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '计算失败',
    };
    reply.code(400).send(response);
  }
}

export async function calculatePlanCompletionRate(
  request: FastifyRequest<{ Querystring: { area_id?: string; date_from?: string; date_to?: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const result = await calculateService.calculate('plan_completion_rate', request.query);
    const response: ApiResponse = {
      success: true,
      data: result,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '计算计划完成率失败',
    };
    reply.code(500).send(response);
  }
}

export async function calculateTraceIntegrityRate(
  request: FastifyRequest<{ Querystring: { area_id?: string; date_from?: string; date_to?: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const result = await calculateService.calculate('trace_integrity_rate', request.query);
    const response: ApiResponse = {
      success: true,
      data: result,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '计算留痕完整率失败',
    };
    reply.code(500).send(response);
  }
}

export async function calculateRectificationClosureDuration(
  request: FastifyRequest<{ Querystring: { area_id?: string; date_from?: string; date_to?: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const result = await calculateService.calculate('rectification_closure_duration', request.query);
    const response: ApiResponse = {
      success: true,
      data: result,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '计算整改闭环时长失败',
    };
    reply.code(500).send(response);
  }
}

export async function calculateMaterialConsumption(
  request: FastifyRequest<{ Querystring: { date_from?: string; date_to?: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const result = await calculateService.calculate('material_consumption', request.query);
    const response: ApiResponse = {
      success: true,
      data: result,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '计算物料消耗失败',
    };
    reply.code(500).send(response);
  }
}

export async function calculateAreaCoverage(
  request: FastifyRequest<{ Querystring: { area_level?: string; date_from?: string; date_to?: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const result = await calculateService.calculate('area_coverage', request.query);
    const response: ApiResponse = {
      success: true,
      data: result,
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '计算区域覆盖率失败',
    };
    reply.code(500).send(response);
  }
}
