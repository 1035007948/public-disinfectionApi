import Fastify from 'fastify';
import { pool, initializeDatabase, resetDatabase } from '../../src/db';
import { registerRoutes } from '../../src/routes';

describe('API Integration Tests', () => {
  let fastify: ReturnType<typeof Fastify>;

  beforeAll(async () => {
    fastify = Fastify({ logger: false });
    await initializeDatabase();
    await registerRoutes(fastify);
    await fastify.ready();
  });

  afterAll(async () => {
    await fastify.close();
    await pool.end();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  describe('Health Check', () => {
    it('should return health status', async () => {
      const response = await fastify.inject({
        method: 'GET',
        url: '/health',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.status).toBe('ok');
    });
  });

  describe('Areas API', () => {
    describe('GET /api/areas', () => {
      it('should return empty array when no areas exist', async () => {
        const response = await fastify.inject({
          method: 'GET',
          url: '/api/areas',
        });

        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(body.data).toEqual([]);
      });
    });

    describe('POST /api/areas', () => {
      it('should create a new area', async () => {
        const newArea = {
          area_code: 'AREA-TEST-001',
          area_name: '测试区域',
          area_level: 'level_2',
          frequency_per_day: 3,
          responsible_person: '测试负责人',
          location: '测试位置',
        };

        const response = await fastify.inject({
          method: 'POST',
          url: '/api/areas',
          payload: newArea,
        });

        expect(response.statusCode).toBe(201);
        const body = JSON.parse(response.body);
        expect(body.area_code).toBe(newArea.area_code);
        expect(body.area_name).toBe(newArea.area_name);
      });

      it('should reject invalid area data', async () => {
        const invalidArea = {
          area_code: '',
          area_name: '',
        };

        const response = await fastify.inject({
          method: 'POST',
          url: '/api/areas',
          payload: invalidArea,
        });

        expect(response.statusCode).toBe(400);
      });
    });

    describe('GET /api/areas/:id', () => {
      it('should return area by id', async () => {
        const createResponse = await fastify.inject({
          method: 'POST',
          url: '/api/areas',
          payload: {
            area_code: 'AREA-TEST-002',
            area_name: '测试区域2',
            area_level: 'level_2',
            frequency_per_day: 2,
            responsible_person: '测试负责人',
            location: '测试位置',
          },
        });

        const created = JSON.parse(createResponse.body);

        const response = await fastify.inject({
          method: 'GET',
          url: `/api/areas/${created.id}`,
        });

        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(body.id).toBe(created.id);
      });

      it('should return 404 for non-existent area', async () => {
        const response = await fastify.inject({
          method: 'GET',
          url: '/api/areas/non-existent-id',
        });

        expect(response.statusCode).toBe(404);
      });
    });

    describe('PUT /api/areas/:id', () => {
      it('should update an existing area', async () => {
        const createResponse = await fastify.inject({
          method: 'POST',
          url: '/api/areas',
          payload: {
            area_code: 'AREA-TEST-003',
            area_name: '测试区域3',
            area_level: 'level_2',
            frequency_per_day: 2,
            responsible_person: '测试负责人',
            location: '测试位置',
          },
        });

        const created = JSON.parse(createResponse.body);

        const updateResponse = await fastify.inject({
          method: 'PUT',
          url: `/api/areas/${created.id}`,
          payload: {
            area_name: '更新后的区域名称',
            frequency_per_day: 4,
          },
        });

        expect(updateResponse.statusCode).toBe(200);
        const body = JSON.parse(updateResponse.body);
        expect(body.area_name).toBe('更新后的区域名称');
        expect(body.frequency_per_day).toBe(4);
      });
    });

    describe('PATCH /api/areas/:id/status', () => {
      it('should update area status', async () => {
        const createResponse = await fastify.inject({
          method: 'POST',
          url: '/api/areas',
          payload: {
            area_code: 'AREA-TEST-004',
            area_name: '测试区域4',
            area_level: 'level_2',
            frequency_per_day: 2,
            responsible_person: '测试负责人',
            location: '测试位置',
          },
        });

        const created = JSON.parse(createResponse.body);

        const statusResponse = await fastify.inject({
          method: 'PATCH',
          url: `/api/areas/${created.id}/status`,
          payload: {
            status: 'inactive',
          },
        });

        expect(statusResponse.statusCode).toBe(200);
        const body = JSON.parse(statusResponse.body);
        expect(body.status).toBe('inactive');
      });
    });
  });

  describe('Materials API', () => {
    describe('POST /api/materials', () => {
      it('should create a new material', async () => {
        const newMaterial = {
          material_code: 'MAT-TEST-001',
          material_name: '测试消毒液',
          batch_number: 'BATCH-TEST-001',
          production_date: '2024-01-01',
          expiration_date: '2024-12-31',
          quantity: 100,
          unit: '瓶',
          responsible_person: '测试负责人',
          supplier: '测试供应商',
        };

        const response = await fastify.inject({
          method: 'POST',
          url: '/api/materials',
          payload: newMaterial,
        });

        expect(response.statusCode).toBe(201);
        const body = JSON.parse(response.body);
        expect(body.material_code).toBe(newMaterial.material_code);
      });
    });

    describe('GET /api/materials', () => {
      it('should filter materials by status', async () => {
        await fastify.inject({
          method: 'POST',
          url: '/api/materials',
          payload: {
            material_code: 'MAT-TEST-002',
            material_name: '测试消毒液2',
            batch_number: 'BATCH-TEST-002',
            production_date: '2024-01-01',
            expiration_date: '2024-12-31',
            quantity: 100,
            unit: '瓶',
            responsible_person: '测试负责人',
            supplier: '测试供应商',
          },
        });

        const response = await fastify.inject({
          method: 'GET',
          url: '/api/materials?status=active',
        });

        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(Array.isArray(body.data)).toBe(true);
      });
    });
  });

  describe('Plans API', () => {
    describe('POST /api/plans', () => {
      it('should create a new execution plan', async () => {
        const areaResponse = await fastify.inject({
          method: 'POST',
          url: '/api/areas',
          payload: {
            area_code: 'AREA-PLAN-001',
            area_name: '计划测试区域',
            area_level: 'level_2',
            frequency_per_day: 2,
            responsible_person: '测试负责人',
            location: '测试位置',
          },
        });

        const area = JSON.parse(areaResponse.body);

        const newPlan = {
          area_id: area.id,
          plan_date: '2024-01-15',
          time_slot: 'morning',
          executor: '测试执行人',
        };

        const response = await fastify.inject({
          method: 'POST',
          url: '/api/plans',
          payload: newPlan,
        });

        expect(response.statusCode).toBe(201);
        const body = JSON.parse(response.body);
        expect(body.area_id).toBe(area.id);
      });
    });

    describe('POST /api/plans/batch-import', () => {
      it('should batch import plans', async () => {
        const areaResponse = await fastify.inject({
          method: 'POST',
          url: '/api/areas',
          payload: {
            area_code: 'AREA-BATCH-001',
            area_name: '批量导入测试区域',
            area_level: 'level_2',
            frequency_per_day: 2,
            responsible_person: '测试负责人',
            location: '测试位置',
          },
        });

        const area = JSON.parse(areaResponse.body);

        const batchData = {
          plans: [
            {
              area_id: area.id,
              plan_date: '2024-01-16',
              time_slot: 'morning',
              executor: '测试执行人1',
            },
            {
              area_id: area.id,
              plan_date: '2024-01-16',
              time_slot: 'afternoon',
              executor: '测试执行人2',
            },
          ],
        };

        const response = await fastify.inject({
          method: 'POST',
          url: '/api/plans/batch-import',
          payload: batchData,
        });

        expect(response.statusCode).toBe(201);
        const body = JSON.parse(response.body);
        expect(body.created_count).toBe(2);
      });
    });
  });

  describe('Rules API', () => {
    describe('POST /api/rules', () => {
      it('should create a new rule', async () => {
        const newRule = {
          rule_code: 'RULE-TEST-001',
          rule_name: '测试规则',
          rule_type: 'completeness',
          description: '测试规则描述',
          parameters: { threshold: 100 },
        };

        const response = await fastify.inject({
          method: 'POST',
          url: '/api/rules',
          payload: newRule,
        });

        expect(response.statusCode).toBe(201);
        const body = JSON.parse(response.body);
        expect(body.rule_code).toBe(newRule.rule_code);
      });
    });

    describe('PATCH /api/rules/:id/toggle', () => {
      it('should toggle rule status', async () => {
        const createResponse = await fastify.inject({
          method: 'POST',
          url: '/api/rules',
          payload: {
            rule_code: 'RULE-TOGGLE-001',
            rule_name: '切换测试规则',
            rule_type: 'completeness',
            description: '测试规则描述',
            parameters: { threshold: 100 },
          },
        });

        const created = JSON.parse(createResponse.body);

        const toggleResponse = await fastify.inject({
          method: 'PATCH',
          url: `/api/rules/${created.id}/toggle`,
        });

        expect(toggleResponse.statusCode).toBe(200);
        const body = JSON.parse(toggleResponse.body);
        expect(body.is_active).toBe(false);
      });
    });
  });

  describe('Calculate API', () => {
    describe('POST /api/calculate/completion-rate', () => {
      it('should calculate completion rate', async () => {
        const response = await fastify.inject({
          method: 'POST',
          url: '/api/calculate/completion-rate',
          payload: {
            date_from: '2024-01-01',
            date_to: '2024-01-31',
          },
        });

        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(body).toHaveProperty('completion_rate');
        expect(body).toHaveProperty('total_plans');
        expect(body).toHaveProperty('completed_plans');
      });
    });

    describe('POST /api/calculate/integrity-rate', () => {
      it('should calculate integrity rate', async () => {
        const response = await fastify.inject({
          method: 'POST',
          url: '/api/calculate/integrity-rate',
          payload: {
            date_from: '2024-01-01',
            date_to: '2024-01-31',
          },
        });

        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(body).toHaveProperty('integrity_rate');
        expect(body).toHaveProperty('total_records');
        expect(body).toHaveProperty('complete_records');
      });
    });
  });

  describe('Statistics API', () => {
    describe('GET /api/statistics/overview', () => {
      it('should return overview statistics', async () => {
        const response = await fastify.inject({
          method: 'GET',
          url: '/api/statistics/overview',
        });

        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(body).toHaveProperty('total_areas');
        expect(body).toHaveProperty('total_plans');
        expect(body).toHaveProperty('total_materials');
      });
    });
  });

  describe('Export API', () => {
    describe('GET /api/export/json', () => {
      it('should export data as JSON', async () => {
        const response = await fastify.inject({
          method: 'GET',
          url: '/api/export/json?type=areas',
        });

        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(body).toHaveProperty('data');
        expect(body).toHaveProperty('exported_at');
      });
    });
  });
});
