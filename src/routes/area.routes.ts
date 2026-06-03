import { FastifyInstance } from 'fastify';
import * as areaController from '../controllers/area.controller';

export async function areaRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get('/areas', areaController.listAreas);
  fastify.get('/areas/stats', areaController.getAreaStats);
  fastify.get('/areas/:id', areaController.getArea);
  fastify.post('/areas', areaController.createArea);
  fastify.put('/areas/:id', areaController.updateArea);
  fastify.patch('/areas/:id/status', areaController.changeAreaStatus);
  fastify.delete('/areas/:id', areaController.deleteArea);
}
