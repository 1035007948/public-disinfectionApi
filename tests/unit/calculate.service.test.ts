import { CalculateService } from '../../src/services/calculate.service';
import { DisinfectionAreaRepository } from '../../src/repositories/disinfection-area.repository';
import { TraceRecordRepository } from '../../src/repositories/trace-record.repository';
import { RectificationItemRepository } from '../../src/repositories/rectification-item.repository';
import { ExecutionPlanRepository } from '../../src/repositories/execution-plan.repository';

jest.mock('../../src/repositories/disinfection-area.repository');
jest.mock('../../src/repositories/trace-record.repository');
jest.mock('../../src/repositories/rectification-item.repository');
jest.mock('../../src/repositories/execution-plan.repository');

describe('CalculateService', () => {
  let calculateService: CalculateService;
  let mockAreaRepo: jest.Mocked<DisinfectionAreaRepository>;
  let mockTraceRepo: jest.Mocked<TraceRecordRepository>;
  let mockRectificationRepo: jest.Mocked<RectificationItemRepository>;
  let mockPlanRepo: jest.Mocked<ExecutionPlanRepository>;

  beforeEach(() => {
    mockAreaRepo = new DisinfectionAreaRepository({} as any) as jest.Mocked<DisinfectionAreaRepository>;
    mockTraceRepo = new TraceRecordRepository({} as any) as jest.Mocked<TraceRecordRepository>;
    mockRectificationRepo = new RectificationItemRepository({} as any) as jest.Mocked<RectificationItemRepository>;
    mockPlanRepo = new ExecutionPlanRepository({} as any) as jest.Mocked<ExecutionPlanRepository>;
    
    calculateService = new CalculateService(
      mockAreaRepo,
      mockTraceRepo,
      mockRectificationRepo,
      mockPlanRepo
    );
  });

  describe('calculateCompletionRate', () => {
    it('should return 100% completion rate when all plans are completed', async () => {
      mockPlanRepo.findAll.mockResolvedValue([
        { id: '1', status: 'completed' } as any,
        { id: '2', status: 'completed' } as any,
      ]);

      const result = await calculateService.calculateCompletionRate({
        start_date: '2024-01-01',
        end_date: '2024-01-31',
      });

      expect(result.completion_rate).toBe(100);
      expect(result.hit_reasons).toContain('所有计划均已完成');
    });

    it('should return 0% completion rate when no plans are completed', async () => {
      mockPlanRepo.findAll.mockResolvedValue([
        { id: '1', status: 'pending' } as any,
        { id: '2', status: 'in_progress' } as any,
      ]);

      const result = await calculateService.calculateCompletionRate({
        start_date: '2024-01-01',
        end_date: '2024-01-31',
      });

      expect(result.completion_rate).toBe(0);
      expect(result.hit_reasons).toContain('存在待执行或执行中的计划');
    });

    it('should calculate partial completion rate correctly', async () => {
      mockPlanRepo.findAll.mockResolvedValue([
        { id: '1', status: 'completed' } as any,
        { id: '2', status: 'completed' } as any,
        { id: '3', status: 'pending' } as any,
        { id: '4', status: 'in_progress' } as any,
      ]);

      const result = await calculateService.calculateCompletionRate({
        start_date: '2024-01-01',
        end_date: '2024-01-31',
      });

      expect(result.completion_rate).toBe(50);
    });
  });

  describe('calculateIntegrityRate', () => {
    it('should return 100% integrity rate when all records are complete', async () => {
      mockTraceRepo.findAll.mockResolvedValue([
        { id: '1', executor: '张三', execution_time: '2024-01-01', material_batch: 'B001', review_result: 'passed' } as any,
        { id: '2', executor: '李四', execution_time: '2024-01-02', material_batch: 'B002', review_result: 'passed' } as any,
      ]);

      const result = await calculateService.calculateIntegrityRate({
        start_date: '2024-01-01',
        end_date: '2024-01-31',
      });

      expect(result.integrity_rate).toBe(100);
    });

    it('should detect missing fields and return lower integrity rate', async () => {
      mockTraceRepo.findAll.mockResolvedValue([
        { id: '1', executor: '张三', execution_time: '2024-01-01', material_batch: 'B001', review_result: 'passed' } as any,
        { id: '2', executor: null, execution_time: '2024-01-02', material_batch: 'B002', review_result: null } as any,
      ]);

      const result = await calculateService.calculateIntegrityRate({
        start_date: '2024-01-01',
        end_date: '2024-01-31',
      });

      expect(result.integrity_rate).toBeLessThan(100);
      expect(result.missing_fields).toContain('executor');
      expect(result.missing_fields).toContain('review_result');
    });
  });

  describe('calculateRectificationDuration', () => {
    it('should calculate duration correctly for closed rectification items', async () => {
      mockRectificationRepo.findAll.mockResolvedValue([
        {
          id: '1',
          discovery_time: '2024-01-01T10:00:00Z',
          review_passed_time: '2024-01-03T14:00:00Z',
          status: 'closed',
        } as any,
      ]);

      const result = await calculateService.calculateRectificationDuration({
        start_date: '2024-01-01',
        end_date: '2024-01-31',
      });

      expect(result.average_duration_hours).toBeGreaterThan(0);
      expect(result.items).toHaveLength(1);
    });

    it('should exclude items that are not closed', async () => {
      mockRectificationRepo.findAll.mockResolvedValue([
        {
          id: '1',
          discovery_time: '2024-01-01T10:00:00Z',
          review_passed_time: null,
          status: 'in_progress',
        } as any,
      ]);

      const result = await calculateService.calculateRectificationDuration({
        start_date: '2024-01-01',
        end_date: '2024-01-31',
      });

      expect(result.items).toHaveLength(0);
      expect(result.average_duration_hours).toBe(0);
    });
  });

  describe('calculateMaterialConsumption', () => {
    it('should calculate material consumption correctly', async () => {
      mockTraceRepo.findAll.mockResolvedValue([
        { id: '1', material_batch: 'B001', quantity_used: 10 } as any,
        { id: '2', material_batch: 'B001', quantity_used: 15 } as any,
        { id: '3', material_batch: 'B002', quantity_used: 20 } as any,
      ]);

      const result = await calculateService.calculateMaterialConsumption({
        start_date: '2024-01-01',
        end_date: '2024-01-31',
      });

      expect(result.total_records).toBe(3);
      expect(result.stats).toBeDefined();
    });
  });
});
