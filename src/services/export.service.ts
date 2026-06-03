import {
  ExecutionPlanRepository,
  TraceRecordRepository,
  RectificationItemRepository,
  DisinfectionMaterialRepository,
  DisinfectionAreaRepository,
  AnomalyPhotoRepository,
  AuditLogRepository,
} from '../repositories';

export class ExportService {
  private planRepository: ExecutionPlanRepository;
  private recordRepository: TraceRecordRepository;
  private rectificationRepository: RectificationItemRepository;
  private materialRepository: DisinfectionMaterialRepository;
  private areaRepository: DisinfectionAreaRepository;
  private anomalyPhotoRepository: AnomalyPhotoRepository;
  private auditLogRepository: AuditLogRepository;

  constructor() {
    this.planRepository = new ExecutionPlanRepository();
    this.recordRepository = new TraceRecordRepository();
    this.rectificationRepository = new RectificationItemRepository();
    this.materialRepository = new DisinfectionMaterialRepository();
    this.areaRepository = new DisinfectionAreaRepository();
    this.anomalyPhotoRepository = new AnomalyPhotoRepository();
    this.auditLogRepository = new AuditLogRepository();
  }

  async export(
    entityType: string,
    format: 'csv' | 'json',
    filters?: {
      date_from?: string;
      date_to?: string;
      area_id?: string;
      status?: string;
    }
  ): Promise<{ data: unknown[]; filename: string }> {
    let data: unknown[] = [];
    let filename = '';

    switch (entityType) {
      case 'areas':
        data = await this.areaRepository.findAll();
        filename = `消毒区域_${this.getDateStr()}`;
        break;

      case 'plans':
        const planResult = await this.planRepository.findWithFilters({
          plan_date_from: filters?.date_from,
          plan_date_to: filters?.date_to,
          area_id: filters?.area_id,
        }, 1, 10000);
        data = planResult.items;
        filename = `执行计划_${this.getDateStr()}`;
        break;

      case 'materials':
        const materialResult = await this.materialRepository.findWithFilters({}, 1, 10000);
        data = materialResult.items;
        filename = `消毒物料_${this.getDateStr()}`;
        break;

      case 'records':
        const recordResult = await this.recordRepository.findWithFilters({
          execution_time_from: filters?.date_from,
          execution_time_to: filters?.date_to,
          area_id: filters?.area_id,
        }, 1, 10000);
        data = recordResult.items;
        filename = `留痕记录_${this.getDateStr()}`;
        break;

      case 'rectifications':
        const rectResult = await this.rectificationRepository.findWithFilters({
          discovery_time_from: filters?.date_from,
          discovery_time_to: filters?.date_to,
          area_id: filters?.area_id,
        }, 1, 10000);
        data = rectResult.items;
        filename = `整改项_${this.getDateStr()}`;
        break;

      case 'anomalies':
        const anomalyResult = await this.anomalyPhotoRepository.findWithFilters({}, 1, 10000);
        data = anomalyResult.items;
        filename = `异常照片_${this.getDateStr()}`;
        break;

      case 'audit_logs':
        const auditResult = await this.auditLogRepository.findWithFilters({
          created_at_from: filters?.date_from,
          created_at_to: filters?.date_to,
        }, 1, 10000);
        data = auditResult.items;
        filename = `审计日志_${this.getDateStr()}`;
        break;

      default:
        throw new Error(`不支持的导出类型: ${entityType}`);
    }

    filename = `${filename}.${format}`;

    return { data, filename };
  }

  private getDateStr(): string {
    return new Date().toISOString().split('T')[0].replace(/-/g, '');
  }

  convertToCSV(data: unknown[]): string {
    if (data.length === 0) return '';

    const headers = Object.keys(data[0] as Record<string, unknown>);
    const csvRows = [headers.join(',')];

    for (const row of data) {
      const values = headers.map((header) => {
        const value = (row as Record<string, unknown>)[header];
        if (value === null || value === undefined) return '';
        if (typeof value === 'object') return `"${JSON.stringify(value).replace(/"/g, '""')}"`;
        return `"${String(value).replace(/"/g, '""')}"`;
      });
      csvRows.push(values.join(','));
    }

    return csvRows.join('\n');
  }
}
