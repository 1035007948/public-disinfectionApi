import { FastifyInstance } from 'fastify';
import * as anomalyPhotoController from '../controllers/anomaly-photo.controller';

export async function anomalyPhotoRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get('/anomaly-photos', anomalyPhotoController.listAnomalyPhotos);
  fastify.get('/anomaly-photos/aggregation', anomalyPhotoController.getAnomalyAggregation);
  fastify.get('/anomaly-photos/escalations', anomalyPhotoController.getRectificationEscalations);
  fastify.get('/anomaly-photos/:id', anomalyPhotoController.getAnomalyPhoto);
  fastify.post('/anomaly-photos', anomalyPhotoController.createAnomalyPhoto);
  fastify.put('/anomaly-photos/:id', anomalyPhotoController.updateAnomalyPhoto);
  fastify.post('/anomaly-photos/:id/resolve', anomalyPhotoController.resolveAnomalyPhoto);
}
