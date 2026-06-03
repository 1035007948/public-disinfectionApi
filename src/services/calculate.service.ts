import {
  ExecutionPlanRepository,
  TraceRecordRepository,
  RectificationItemRepository,
  DisinfectionMaterialRepository,
  DisinfectionAreaRepository,
} from '../repositories';
import {
  CalculateResult,
  PlanCompletionRateResult,
  TraceIntegrityRateResult,
  RectificationClosureDurationResult,
  MaterialConsumptionResult,
  AreaCoverageResult,
} from '../schemas';
import { AREA_LEVEL_NAMES, RECTIFICATION_LEVEL_NAMES } from '../models';

export class CalculateService {
  private planRepository: ExecutionPlanRepository;
  private recordRepository: TraceRecordRepository;
  private rectificationRepository: RectificationItemRepository;
  private materialRepository: DisinfectionMaterialRepository;
  private areaRepository: DisinfectionAreaRepository;

  constructor() {
    this.planRepository = new ExecutionPlanRepository();
    this.recordRepository = new TraceRecordRepository();
    this.rectificationRepository = new RectificationItemRepository();
    this.materialRepository = new DisinfectionMaterialRepository();
    this.areaRepository = new DisinfectionAreaRepository();
  }

  async calculate(
    calculationType: string,
    filters?: {
      area_id?: string;
      area_level?: string;
      date_from?: string;
      date_to?: string;
      responsible_person?: string;
    }
  ): Promise<CalculateResult> {
    switch (calculationType) {
      case 'plan_completion_rate':
        return this.calculatePlanCompletionRate(filters);
      case 'trace_integrity_rate':
        return this.calculateTraceIntegrityRate(filters);
      case 'rectification_closure_duration':
        return this.calculateRectificationClosureDuration(filters);
      case 'material_consumption':
        return this.calculateMaterialConsumption(filters);
      case 'area_coverage':
        return this.calculateAreaCoverage(filters);
      default:
        throw new Error(`未知的计算类型: ${calculationType}`);
    }
  }

  private async calculatePlanCompletionRate(filters?: {
    area_id?: string;
    area_level?: string;
    date_from?: string;
    date_to?: string;
  }): Promise<PlanCompletionRateResult> {
    const stats = await this.planRepository.getCompletionStats(filters?.date_from, filters?.date_to);

    const overallReason = stats.completion_rate >= 90
      ? '计划完成率良好，继续保持'
      : stats.completion_rate >= 70
        ? '计划完成率一般，需要关注未完成计划'
        : '计划完成率较低，需要立即整改';

    const byAreaLevel: PlanCompletionRateResult['by_area_level'] = [];
    for (const [level, data] of Object.entries(stats.by_area_level)) {
      byAreaLevel.push({
        area_level: level,
        area_level_name: AREA_LEVEL_NAMES[level as keyof typeof AREA_LEVEL_NAMES] || level,
        total_plans: data.total,
        completed_plans: data.completed,
        completion_rate: data.rate,
        reason: data.rate >= 90
          ? `${AREA_LEVEL_NAMES[level as keyof typeof AREA_LEVEL_NAMES]}完成率良好`
          : `${AREA_LEVEL_NAMES[level as keyof typeof AREA_LEVEL_NAMES]}完成率需要提升`,
      });
    }

    return {
      calculation_type: 'plan_completion_rate',
      period: {
        start: filters?.date_from || '开始',
        end: filters?.date_to || '现在',
      },
      overall: {
        total_plans: stats.total_plans,
        completed_plans: stats.completed_plans,
        completion_rate: stats.completion_rate,
        reason: overallReason,
      },
      by_area_level: byAreaLevel,
      by_area: [],
    };
  }

  private async calculateTraceIntegrityRate(filters?: {
    area_id?: string;
    date_from?: string;
    date_to?: string;
  }): Promise<TraceIntegrityRateResult> {
    const report = await this.recordRepository.getIntegrityReport(filters?.date_from, filters?.date_to);

    const overallReason = report.integrity_rate >= 95
      ? '留痕完整性良好，记录规范'
      : report.integrity_rate >= 80
        ? '留痕完整性一般，存在部分缺项'
        : '留痕完整性较差，需要加强记录管理';

    return {
      calculation_type: 'trace_integrity_rate',
      period: {
        start: filters?.date_from || '开始',
        end: filters?.date_to || '现在',
      },
      overall: {
        total_records: report.total_records,
        complete_records: report.complete_records,
        integrity_rate: report.integrity_rate,
        reason: overallReason,
      },
      by_area: [],
      common_issues: report.common_issues,
    };
  }

  private async calculateRectificationClosureDuration(filters?: {
    area_id?: string;
    date_from?: string;
    date_to?: string;
  }): Promise<RectificationClosureDurationResult> {
    const stats = await this.rectificationRepository.getStats(filters?.date_from, filters?.date_to);

    const overallReason = stats.average_closure_duration_hours <= 24
      ? '整改闭环效率高，问题处理及时'
      : stats.average_closure_duration_hours <= 72
        ? '整改闭环效率一般，可以优化流程'
        : '整改闭环效率较低，需要改进';

    const byLevel: RectificationClosureDurationResult['by_level'] = [];
    for (const [level, data] of Object.entries(stats.by_level)) {
      byLevel.push({
        rectification_level: level,
        rectification_level_name: RECTIFICATION_LEVEL_NAMES[level as keyof typeof RECTIFICATION_LEVEL_NAMES] || level,
        total_items: data.total,
        closed_items: data.closed,
        average_closure_duration_hours: stats.average_closure_duration_hours,
        within_deadline_rate: data.rate,
        reason: data.rate >= 90
          ? `${RECTIFICATION_LEVEL_NAMES[level as keyof typeof RECTIFICATION_LEVEL_NAMES]}整改及时`
          : `${RECTIFICATION_LEVEL_NAMES[level as keyof typeof RECTIFICATION_LEVEL_NAMES]}整改需要加速`,
      });
    }

    return {
      calculation_type: 'rectification_closure_duration',
      period: {
        start: filters?.date_from || '开始',
        end: filters?.date_to || '现在',
      },
      overall: {
        total_items: stats.total_items,
        closed_items: stats.closed_items,
        average_closure_duration_hours: stats.average_closure_duration_hours,
        within_deadline_rate: stats.closure_rate,
        reason: overallReason,
      },
      by_level: byLevel,
      by_area: stats.by_area.map((area) => ({
        area_id: area.area_id,
        area_name: area.area_name,
        total_items: area.total,
        closed_items: area.closed,
        average_closure_duration_hours: stats.average_closure_duration_hours,
        reason: area.rate >= 90 ? `${area.area_name}整改及时` : `${area.area_name}整改需要加速`,
      })),
    };
  }

  private async calculateMaterialConsumption(filters?: {
    date_from?: string;
    date_to?: string;
  }): Promise<MaterialConsumptionResult> {
    const consumptionStats = await this.materialRepository.getConsumptionStats();
    const expirationAlerts = await this.materialRepository.findExpirationAlerts(30);

    const totalConsumed = consumptionStats.reduce((sum, stat) => sum + stat.total_consumed, 0);
    const avgDailyConsumption = consumptionStats.length > 0
      ? consumptionStats.reduce((sum, stat) => sum + stat.average_daily_consumption, 0) / consumptionStats.length
      : 0;

    return {
      calculation_type: 'material_consumption',
      period: {
        start: filters?.date_from || '开始',
        end: filters?.date_to || '现在',
      },
      overall: {
        total_materials: consumptionStats.length,
        total_consumed: totalConsumed,
        average_daily_consumption: avgDailyConsumption,
        reason: avgDailyConsumption > 0
          ? '物料消耗正常'
          : '暂无物料消耗记录',
      },
      by_material: consumptionStats.map((stat) => ({
        material_id: stat.material_id,
        material_name: stat.material_name,
        batch_number: stat.batch_number,
        total_consumed: stat.total_consumed,
        consumption_rate: stat.consumption_rate,
        average_daily_consumption: stat.average_daily_consumption,
        remaining_quantity: 0,
        estimated_days_remaining: stat.estimated_days_remaining,
        reason: stat.consumption_rate >= 80
          ? `${stat.material_name}消耗较高，需要补充库存`
          : `${stat.material_name}消耗正常`,
      })),
      expiration_alerts: expirationAlerts.map((alert) => ({
        material_id: alert.material_id,
        material_name: alert.material_name,
        batch_number: alert.batch_number,
        days_until_expiration: alert.days_until_expiration,
        remaining_quantity: alert.remaining_quantity,
        alert_level: alert.alert_level,
        reason: alert.alert_level === 'expired'
          ? `${alert.material_name}已过期，请立即处理`
          : alert.alert_level === 'critical'
            ? `${alert.material_name}即将过期，请尽快使用`
            : `${alert.material_name}将在${alert.days_until_expiration}天后过期`,
      })),
    };
  }

  private async calculateAreaCoverage(filters?: {
    area_level?: string;
    date_from?: string;
    date_to?: string;
  }): Promise<AreaCoverageResult> {
    const areas = await this.areaRepository.findAll();
    const areasWithMisses = await this.areaRepository.findAreasWithMisses();

    const totalAreas = areas.length;
    const coveredAreas = areas.filter((a) => a.last_disinfection_time).length;
    const missedAreas = areasWithMisses.filter((a) => a.consecutive_misses > 0);

    const coverageRate = totalAreas > 0 ? Math.round((coveredAreas / totalAreas) * 10000) / 100 : 0;

    return {
      calculation_type: 'area_coverage',
      period: {
        start: filters?.date_from || '开始',
        end: filters?.date_to || '现在',
      },
      overall: {
        total_areas: totalAreas,
        covered_areas: coveredAreas,
        coverage_rate: coverageRate,
        duplicate_coverages: 0,
        missed_areas: missedAreas.length,
        reason: coverageRate >= 95
          ? '区域覆盖良好，无遗漏'
          : coverageRate >= 80
            ? '区域覆盖一般，存在部分遗漏'
            : '区域覆盖较差，需要立即整改',
      },
      by_area_level: [],
      missed_areas: missedAreas.map((area) => ({
        area_id: area.area_id,
        area_name: area.area_name,
        area_level: area.current_rectification_level,
        expected_frequency: 1,
        actual_frequency: 0,
        consecutive_misses: area.consecutive_misses,
        reason: area.reason,
      })),
      duplicate_coverages: [],
    };
  }
}
