import { FastifyInstance } from 'fastify';
import { areaRoutes } from './area.routes';
import { planRoutes } from './plan.routes';
import { materialRoutes } from './material.routes';
import { traceRecordRoutes } from './trace-record.routes';
import { reviewTaskRoutes } from './review-task.routes';
import { anomalyPhotoRoutes } from './anomaly-photo.routes';
import { rectificationItemRoutes } from './rectification-item.routes';
import { ruleRoutes } from './rule.routes';
import { calculateRoutes } from './calculate.routes';
import { statisticsRoutes } from './statistics.routes';

export async function registerRoutes(fastify: FastifyInstance): Promise<void> {
  await fastify.register(areaRoutes);
  await fastify.register(planRoutes);
  await fastify.register(materialRoutes);
  await fastify.register(traceRecordRoutes);
  await fastify.register(reviewTaskRoutes);
  await fastify.register(anomalyPhotoRoutes);
  await fastify.register(rectificationItemRoutes);
  await fastify.register(ruleRoutes);
  await fastify.register(calculateRoutes);
  await fastify.register(statisticsRoutes);
}
