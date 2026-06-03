import { FastifyInstance } from 'fastify';
import * as ruleController from '../controllers/rule.controller';

export async function ruleRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get('/rules', ruleController.listRules);
  fastify.get('/rules/:id', ruleController.getRule);
  fastify.post('/rules', ruleController.createRule);
  fastify.put('/rules/:id', ruleController.updateRule);
  fastify.patch('/rules/:id/toggle', ruleController.toggleRule);
  fastify.delete('/rules/:id', ruleController.deleteRule);
}
