import { FastifyInstance } from 'fastify';
import * as statisticsController from '../controllers/statistics.controller';

export async function statisticsRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get('/statistics/overview', statisticsController.getStatisticsOverview);
  fastify.get('/statistics/trend', statisticsController.getStatisticsTrend);
  fastify.get('/statistics/ranking', statisticsController.getStatisticsRanking);
  fastify.get('/export', statisticsController.exportData);
  fastify.get('/audit', statisticsController.listAuditLogs);
  fastify.get('/audit/:entity_type/:entity_id', statisticsController.getEntityAuditLogs);
}
