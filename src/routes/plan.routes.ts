import { FastifyInstance } from 'fastify';
import * as planController from '../controllers/plan.controller';

export async function planRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get('/plans', planController.listPlans);
  fastify.get('/plans/stats/completion', planController.getPlanCompletionStats);
  fastify.get('/plans/:id', planController.getPlan);
  fastify.post('/plans', planController.createPlan);
  fastify.post('/plans/batch-import', planController.batchImportPlans);
  fastify.put('/plans/:id', planController.updatePlan);
  fastify.post('/plans/:id/review', planController.reviewPlan);
  fastify.delete('/plans/:id', planController.deletePlan);
}
