import { FastifyInstance } from 'fastify';
import * as traceRecordController from '../controllers/trace-record.controller';

export async function traceRecordRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get('/trace-records', traceRecordController.listTraceRecords);
  fastify.get('/trace-records/integrity-report', traceRecordController.getTraceIntegrityReport);
  fastify.get('/trace-records/:id', traceRecordController.getTraceRecord);
  fastify.get('/trace-records/:id/integrity-check', traceRecordController.checkTraceIntegrity);
  fastify.post('/trace-records', traceRecordController.createTraceRecord);
  fastify.put('/trace-records/:id', traceRecordController.updateTraceRecord);
  fastify.delete('/trace-records/:id', traceRecordController.deleteTraceRecord);
}
