import { FastifyInstance } from 'fastify';
import * as reviewTaskController from '../controllers/review-task.controller';

export async function reviewTaskRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get('/review-tasks', reviewTaskController.listReviewTasks);
  fastify.get('/review-tasks/history', reviewTaskController.getReviewTaskHistory);
  fastify.get('/review-tasks/:id', reviewTaskController.getReviewTask);
  fastify.post('/review-tasks', reviewTaskController.createReviewTask);
  fastify.put('/review-tasks/:id', reviewTaskController.updateReviewTask);
  fastify.post('/review-tasks/:id/complete', reviewTaskController.completeReviewTask);
  fastify.delete('/review-tasks/:id', reviewTaskController.deleteReviewTask);
}
