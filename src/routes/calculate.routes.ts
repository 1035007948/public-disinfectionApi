import { FastifyInstance } from 'fastify';
import * as calculateController from '../controllers/calculate.controller';

export async function calculateRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.post('/calculate', calculateController.calculate);
  fastify.get('/calculate/plan-completion-rate', calculateController.calculatePlanCompletionRate);
  fastify.get('/calculate/trace-integrity-rate', calculateController.calculateTraceIntegrityRate);
  fastify.get('/calculate/rectification-closure-duration', calculateController.calculateRectificationClosureDuration);
  fastify.get('/calculate/material-consumption', calculateController.calculateMaterialConsumption);
  fastify.get('/calculate/area-coverage', calculateController.calculateAreaCoverage);
}
