import { FastifyInstance } from 'fastify';
import * as rectificationItemController from '../controllers/rectification-item.controller';

export async function rectificationItemRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get('/rectification-items', rectificationItemController.listRectificationItems);
  fastify.get('/rectification-items/stats', rectificationItemController.getRectificationStats);
  fastify.get('/rectification-items/:id', rectificationItemController.getRectificationItem);
  fastify.post('/rectification-items', rectificationItemController.createRectificationItem);
  fastify.put('/rectification-items/:id', rectificationItemController.updateRectificationItem);
  fastify.post('/rectification-items/:id/close', rectificationItemController.closeRectificationItem);
  fastify.delete('/rectification-items/:id', rectificationItemController.deleteRectificationItem);
}
