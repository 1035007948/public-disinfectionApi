export interface StatisticsQuery {
  period?: 'today' | 'week' | 'month' | 'quarter' | 'year';
  date_from?: string;
  date_to?: string;
  area_id?: string;
  area_level?: string;
}

export interface StatisticsOverviewResponse {
  period: {
    start: string;
    end: string;
  };
  areas: {
    total: number;
    active: number;
    with_issues: number;
  };
  plans: {
    total: number;
    completed: number;
    pending: number;
    overdue: number;
    completion_rate: number;
  };
  trace_records: {
    total: number;
    complete: number;
    incomplete: number;
    integrity_rate: number;
  };
  rectifications: {
    total: number;
    closed: number;
    pending: number;
    overdue: number;
    average_closure_duration_hours: number;
  };
  materials: {
    total: number;
    expired: number;
    expiring_soon: number;
  };
  anomalies: {
    total: number;
    resolved: number;
    unresolved: number;
    high_risk: number;
  };
}

export interface StatisticsTrendResponse {
  period: string;
  metrics: Array<{
    date: string;
    plans_total: number;
    plans_completed: number;
    records_total: number;
    records_complete: number;
    rectifications_total: number;
    rectifications_closed: number;
    anomalies_total: number;
    anomalies_resolved: number;
  }>;
}

export interface StatisticsRankingResponse {
  by_completion_rate: Array<{
    area_id: string;
    area_name: string;
    completion_rate: number;
    rank: number;
  }>;
  by_integrity_rate: Array<{
    area_id: string;
    area_name: string;
    integrity_rate: number;
    rank: number;
  }>;
  by_closure_duration: Array<{
    area_id: string;
    area_name: string;
    average_closure_hours: number;
    rank: number;
  }>;
  by_anomaly_count: Array<{
    area_id: string;
    area_name: string;
    anomaly_count: number;
    high_risk_count: number;
    rank: number;
  }>;
}
