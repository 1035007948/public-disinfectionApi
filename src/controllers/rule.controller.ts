import { FastifyRequest, FastifyReply } from 'fastify';
import { RuleService } from '../services';
import {
  CreateRuleRequest,
  UpdateRuleRequest,
  ToggleRuleRequest,
  RuleListQuery,
  ApiResponse,
} from '../schemas';

const ruleService = new RuleService();

export async function listRules(
  request: FastifyRequest<{ Querystring: RuleListQuery }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const { page = 1, pageSize = 20, sortBy = 'priority', sortOrder = 'desc', ...filter } = request.query;
    const result = await ruleService.list(filter, page, pageSize, sortBy, sortOrder as 'asc' | 'desc');

    const response: ApiResponse = {
      success: true,
      data: result.items.map((rule) => ruleService.formatRuleResponse(rule)),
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
      error: error instanceof Error ? error.message : '获取规则列表失败',
    };
    reply.code(500).send(response);
  }
}

export async function getRule(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const rule = await ruleService.getById(request.params.id);
    const response: ApiResponse = {
      success: true,
      data: ruleService.formatRuleResponse(rule),
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '获取规则失败',
    };
    reply.code(404).send(response);
  }
}

export async function createRule(
  request: FastifyRequest<{ Body: CreateRuleRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const rule = await ruleService.create(request.body);
    const response: ApiResponse = {
      success: true,
      data: rule,
      message: '规则创建成功',
    };
    reply.code(201).send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '创建规则失败',
    };
    reply.code(400).send(response);
  }
}

export async function updateRule(
  request: FastifyRequest<{ Params: { id: string }; Body: UpdateRuleRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const rule = await ruleService.update(request.params.id, request.body);
    const response: ApiResponse = {
      success: true,
      data: rule,
      message: '规则更新成功',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '更新规则失败',
    };
    reply.code(400).send(response);
  }
}

export async function toggleRule(
  request: FastifyRequest<{ Params: { id: string }; Body: ToggleRuleRequest }>,
  reply: FastifyReply
): Promise<void> {
  try {
    const rule = await ruleService.toggle(request.params.id, request.body.is_enabled);
    const response: ApiResponse = {
      success: true,
      data: rule,
      message: request.body.is_enabled ? '规则已启用' : '规则已停用',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '切换规则状态失败',
    };
    reply.code(400).send(response);
  }
}

export async function deleteRule(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  try {
    await ruleService.delete(request.params.id);
    const response: ApiResponse = {
      success: true,
      message: '规则删除成功',
    };
    reply.send(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : '删除规则失败',
    };
    reply.code(400).send(response);
  }
}
