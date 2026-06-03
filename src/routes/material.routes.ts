import { FastifyInstance } from 'fastify';
import * as materialController from '../controllers/material.controller';

export async function materialRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get('/materials', materialController.listMaterials);
  fastify.get('/materials/alerts/expiration', materialController.getMaterialExpirationAlerts);
  fastify.get('/materials/:id', materialController.getMaterial);
  fastify.get('/materials/:id/expiration-check', materialController.checkMaterialExpiration);
  fastify.post('/materials', materialController.createMaterial);
  fastify.put('/materials/:id', materialController.updateMaterial);
  fastify.delete('/materials/:id', materialController.deleteMaterial);
}
