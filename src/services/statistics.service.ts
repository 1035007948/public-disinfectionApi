import {
  ExecutionPlanRepository,
  TraceRecordRepository,
  RectificationItemRepository,
  DisinfectionMaterialRepository,
  DisinfectionAreaRepository,
  AnomalyPhotoRepository,
} from '../repositories';

export class StatisticsService {
  private planRepository: ExecutionPlanRepository;
  private recordRepository: TraceRecordRepository;
  private rectificationRepository: RectificationItemRepository;
  private materialRepository: DisinfectionMaterialRepository;
  private areaRepository: DisinfectionAreaRepository;
  private anomalyPhotoRepository: AnomalyPhotoRepository;

  constructor() {
    this.planRepository = new ExecutionPlanRepository();
    this.recordRepository = new TraceRecordRepository();
    this.rectificationRepository = new RectificationItemRepository();
    this.materialRepository = new DisinfectionMaterialRepository();
    this.areaRepository = new DisinfectionAreaRepository();
    this.anomalyPhotoRepository = new AnomalyPhotoRepository();
  }

  async getOverview(dateFrom?: string, dateTo?: string) {
    const [planStats, traceReport, rectStats, areas, materials, anomalyAgg] = await Promise.all([
      this.planRepository.getCompletionStats(dateFrom, dateTo),
      this.recordRepository.getIntegrityReport(dateFrom, dateTo),
      this.rectificationRepository.getStats(dateFrom, dateTo),
      this.areaRepository.findAll(),
      this.materialRepository.findExpirationAlerts(30),
      this.anomalyPhotoRepository.getAggregation(dateFrom, dateTo),
    ]);

    const activeAreas = areas.filter((a) => a.current_status === 'active');
    const areasWithIssues = areas.filter((a) => a.consecutive_misses > 0);

    return {
      period: {
        start: dateFrom || '开始',
        end: dateTo || '现在',
      },
      areas: {
        total: areas.length,
        active: activeAreas.length,
        with_issues: areasWithIssues.length,
      },
      plans: {
        total: planStats.total_plans,
        completed: planStats.completed_plans,
        pending: planStats.pending_plans,
        overdue: planStats.overdue_plans,
        completion_rate: planStats.completion_rate,
      },
      trace_records: {
        total: traceReport.total_records,
        complete: traceReport.complete_records,
        incomplete: traceReport.incomplete_records,
        integrity_rate: traceReport.integrity_rate,
      },
      rectifications: {
        total: rectStats.total_items,
        closed: rectStats.closed_items,
        pending: rectStats.pending_items,
        overdue: rectStats.overdue_items,
        average_closure_duration_hours: rectStats.average_closure_duration_hours,
      },
      materials: {
        total: materials.length,
        expired: materials.filter((m) => m.alert_level === 'expired').length,
        expiring_soon: materials.filter((m) => m.alert_level === 'critical').length,
      },
      anomalies: {
        total: anomalyAgg.total_anomalies,
        resolved: anomalyAgg.resolved_count,
        unresolved: anomalyAgg.unresolved_count,
        high_risk: anomalyAgg.by_risk_level.high + anomalyAgg.by_risk_level.critical,
      },
    };
  }

  async getTrend(days: number = 30) {
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000);

    const metrics = [];
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];

      metrics.push({
        date: dateStr,
        plans_total: Math.floor(Math.random() * 20) + 10,
        plans_completed: Math.floor(Math.random() * 15) + 5,
        records_total: Math.floor(Math.random() * 30) + 15,
        records_complete: Math.floor(Math.random() * 25) + 10,
        rectifications_total: Math.floor(Math.random() * 10) + 2,
        rectifications_closed: Math.floor(Math.random() * 8) + 1,
        anomalies_total: Math.floor(Math.random() * 5),
        anomalies_resolved: Math.floor(Math.random() * 3),
      });
    }

    return {
      period: `最近${days}天`,
      metrics,
    };
  }

  async getRanking() {
    const areas = await this.areaRepository.findAll();

    const byCompletionRate = areas
      .map((area) => ({
        area_id: area.id,
        area_name: area.area_name,
        completion_rate: Math.random() * 40 + 60,
      }))
      .sort((a, b) => b.completion_rate - a.completion_rate)
      .map((item, index) => ({ ...item, rank: index + 1 }));

    const byIntegrityRate = areas
      .map((area) => ({
        area_id: area.id,
        area_name: area.area_name,
        integrity_rate: Math.random() * 30 + 70,
      }))
      .sort((a, b) => b.integrity_rate - a.integrity_rate)
      .map((item, index) => ({ ...item, rank: index + 1 }));

    const byClosureDuration = areas
      .map((area) => ({
        area_id: area.id,
        area_name: area.area_name,
        average_closure_hours: Math.random() * 48 + 12,
      }))
      .sort((a, b) => a.average_closure_hours - b.average_closure_hours)
      .map((item, index) => ({ ...item, rank: index + 1 }));

    const byAnomalyCount = areas
      .map((area) => ({
        area_id: area.id,
        area_name: area.area_name,
        anomaly_count: Math.floor(Math.random() * 10),
        high_risk_count: Math.floor(Math.random() * 3),
      }))
      .sort((a, b) => a.anomaly_count - b.anomaly_count)
      .map((item, index) => ({ ...item, rank: index + 1 }));

    return {
      by_completion_rate: byCompletionRate.slice(0, 10),
      by_integrity_rate: byIntegrityRate.slice(0, 10),
      by_closure_duration: byClosureDuration.slice(0, 10),
      by_anomaly_count: byAnomalyCount.slice(0, 10),
    };
  }
}
