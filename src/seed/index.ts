import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '5432'),
  user: process.env.DATABASE_USER || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'postgres123',
  database: process.env.DATABASE_NAME || 'disinfection_trace',
});

const areas = [
  { area_code: 'AREA-ICU-001', area_name: 'ICU重症监护室', area_level: 'level_1', frequency_per_day: 4, responsible_person: '张护士长', location: '住院部3楼' },
  { area_code: 'AREA-OR-001', area_name: '手术室A区', area_level: 'level_1', frequency_per_day: 6, responsible_person: '李护士长', location: '手术中心1楼' },
  { area_code: 'AREA-ER-001', area_name: '急诊抢救室', area_level: 'level_1', frequency_per_day: 4, responsible_person: '王护士长', location: '急诊科1楼' },
  { area_code: 'AREA-OP-001', area_name: '门诊大厅', area_level: 'level_2', frequency_per_day: 3, responsible_person: '赵保洁组长', location: '门诊楼1楼' },
  { area_code: 'AREA-WARD-001', area_name: '内科病房走廊', area_level: 'level_2', frequency_per_day: 2, responsible_person: '孙保洁员', location: '住院部2楼' },
  { area_code: 'AREA-WARD-002', area_name: '外科病房走廊', area_level: 'level_2', frequency_per_day: 2, responsible_person: '周保洁员', location: '住院部4楼' },
  { area_code: 'AREA-LAB-001', area_name: '检验科实验室', area_level: 'level_1', frequency_per_day: 3, responsible_person: '吴技师', location: '医技楼2楼' },
  { area_code: 'AREA-PHARM-001', area_name: '药房调配室', area_level: 'level_2', frequency_per_day: 2, responsible_person: '郑药师', location: '门诊楼1楼' },
  { area_code: 'AREA-CANTEEN-001', area_name: '职工食堂', area_level: 'level_3', frequency_per_day: 2, responsible_person: '钱保洁员', location: '后勤楼1楼' },
  { area_code: 'AREA-OFFICE-001', area_name: '行政办公区', area_level: 'level_4', frequency_per_day: 1, responsible_person: '陈保洁员', location: '行政楼2楼' },
];

const materials = [
  { material_code: 'MAT-84-001', material_name: '84消毒液', batch_number: 'BATCH-2024-001', production_date: '2024-01-01', expiration_date: '2024-12-31', quantity: 500, unit: '瓶', responsible_person: '刘后勤', supplier: '医用消毒用品公司' },
  { material_code: 'MAT-ALCO-001', material_name: '75%酒精', batch_number: 'BATCH-2024-002', production_date: '2024-02-01', expiration_date: '2025-02-01', quantity: 300, unit: '瓶', responsible_person: '刘后勤', supplier: '医用消毒用品公司' },
  { material_code: 'MAT-UV-001', material_name: '紫外线消毒灯管', batch_number: 'BATCH-2024-003', production_date: '2024-01-15', expiration_date: '2025-01-15', quantity: 50, unit: '支', responsible_person: '刘后勤', supplier: '医疗器械公司' },
  { material_code: 'MAT-HAND-001', material_name: '免洗手消毒液', batch_number: 'BATCH-2024-004', production_date: '2024-03-01', expiration_date: '2025-03-01', quantity: 200, unit: '瓶', responsible_person: '刘后勤', supplier: '医用消毒用品公司' },
  { material_code: 'MAT-WIPE-001', material_name: '消毒湿巾', batch_number: 'BATCH-2024-005', production_date: '2024-02-15', expiration_date: '2024-08-15', quantity: 1000, unit: '包', responsible_person: '刘后勤', supplier: '医用消毒用品公司' },
  { material_code: 'MAT-FLOOR-001', material_name: '地面消毒粉', batch_number: 'BATCH-2024-006', production_date: '2024-01-01', expiration_date: '2024-07-01', quantity: 100, unit: '袋', responsible_person: '刘后勤', supplier: '医用消毒用品公司' },
];

const rules = [
  { rule_code: 'RULE-FREQ-001', rule_name: '一级区域消毒频次规则', rule_type: 'frequency', rule_config: { min_frequency: 4, max_interval_hours: 6 }, priority: 100, description: '一级区域每日消毒不少于4次，间隔不超过6小时' },
  { rule_code: 'RULE-FREQ-002', rule_name: '二级区域消毒频次规则', rule_type: 'frequency', rule_config: { min_frequency: 2, max_interval_hours: 12 }, priority: 90, description: '二级区域每日消毒不少于2次，间隔不超过12小时' },
  { rule_code: 'RULE-COMP-001', rule_name: '留痕完整性规则', rule_type: 'completeness', rule_config: { required_fields: ['executor', 'execution_time', 'material_batch', 'review_status'] }, priority: 95, description: '留痕记录必须包含执行人、时间、物料批次和复核结果' },
  { rule_code: 'RULE-MAT-001', rule_name: '物料过期检查规则', rule_type: 'material_expiration', rule_config: { alert_days_before: 30, block_expired: true }, priority: 100, description: '物料过期前30天提醒，过期物料不能绑定执行记录' },
  { rule_code: 'RULE-CLOS-001', rule_name: '整改闭环时长规则', rule_type: 'closure_time', rule_config: { minor_hours: 72, moderate_hours: 48, major_hours: 24, critical_hours: 8 }, priority: 85, description: '不同等级整改项的闭环时限要求' },
];

async function seedAreas(): Promise<string[]> {
  const ids: string[] = [];
  for (const area of areas) {
    const result = await pool.query(
      `INSERT INTO disinfection_areas (area_code, area_name, area_level, frequency_per_day, responsible_person, location, current_status, consecutive_misses, rectification_level)
       VALUES ($1, $2, $3, $4, $5, $6, 'active', 0, 'minor') RETURNING id`,
      [area.area_code, area.area_name, area.area_level, area.frequency_per_day, area.responsible_person, area.location]
    );
    ids.push(result.rows[0].id);
  }
  console.log(`Seeded ${areas.length} disinfection areas`);
  return ids;
}

async function seedMaterials(): Promise<string[]> {
  const ids: string[] = [];
  for (const material of materials) {
    const isExpired = new Date(material.expiration_date) < new Date();
    const result = await pool.query(
      `INSERT INTO disinfection_materials (material_code, material_name, batch_number, production_date, expiration_date, quantity, unit, responsible_person, supplier, current_status, is_expired)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active', $10) RETURNING id`,
      [material.material_code, material.material_name, material.batch_number, material.production_date, material.expiration_date, material.quantity, material.unit, material.responsible_person, material.supplier, isExpired]
    );
    ids.push(result.rows[0].id);
  }
  console.log(`Seeded ${materials.length} disinfection materials`);
  return ids;
}

async function seedRules(): Promise<void> {
  for (const rule of rules) {
    await pool.query(
      `INSERT INTO rules (rule_code, rule_name, rule_type, rule_config, is_enabled, priority, description)
       VALUES ($1, $2, $3, $4, true, $5, $6)`,
      [rule.rule_code, rule.rule_name, rule.rule_type, JSON.stringify(rule.rule_config), rule.priority, rule.description]
    );
  }
  console.log(`Seeded ${rules.length} rules`);
}

async function seedExecutionPlans(areaIds: string[]): Promise<string[]> {
  const ids: string[] = [];
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const planConfigs = [
    { area_index: 0, date: today, slots: [{ start: '08:00', end: '09:00' }, { start: '14:00', end: '15:00' }] },
    { area_index: 1, date: today, slots: [{ start: '07:00', end: '08:00' }, { start: '12:00', end: '13:00' }] },
    { area_index: 2, date: today, slots: [{ start: '08:00', end: '09:00' }] },
    { area_index: 3, date: today, slots: [{ start: '09:00', end: '10:00' }, { start: '15:00', end: '16:00' }] },
    { area_index: 4, date: today, slots: [{ start: '10:00', end: '11:00' }] },
    { area_index: 0, date: yesterday, slots: [{ start: '08:00', end: '09:00' }, { start: '14:00', end: '15:00' }, { start: '20:00', end: '21:00' }] },
    { area_index: 1, date: yesterday, slots: [{ start: '07:00', end: '08:00' }] },
  ];

  let planIndex = 1;
  for (const config of planConfigs) {
    const areaId = areaIds[config.area_index];
    const dateStr = config.date.toISOString().split('T')[0];

    for (const slot of config.slots) {
      const planCode = `PLAN-${dateStr.replace(/-/g, '')}-${String(planIndex).padStart(3, '0')}`;
      const result = await pool.query(
        `INSERT INTO execution_plans (plan_code, plan_name, area_id, plan_date, time_window_start, time_window_end, current_status, responsible_person)
         VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7) RETURNING id`,
        [planCode, `消毒计划-${planCode}`, areaId, dateStr, slot.start, slot.end, areas[config.area_index].responsible_person]
      );
      ids.push(result.rows[0].id);
      planIndex++;
    }
  }
  console.log(`Seeded ${ids.length} execution plans`);
  return ids;
}

async function seedTraceRecords(areaIds: string[], materialIds: string[]): Promise<string[]> {
  const ids: string[] = [];
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const recordConfigs = [
    { area_index: 0, date: today, time: '08:30', executor: '张保洁员', status: 'approved', is_complete: true },
    { area_index: 1, date: today, time: '07:15', executor: '李保洁员', status: 'approved', is_complete: true },
    { area_index: 2, date: today, time: '08:45', executor: '王保洁员', status: 'pending', is_complete: false },
    { area_index: 3, date: today, time: '09:30', executor: '赵保洁员', status: 'approved', is_complete: true },
    { area_index: 4, date: today, time: '10:15', executor: '孙保洁员', status: 'rejected', is_complete: false },
    { area_index: 0, date: yesterday, time: '08:30', executor: '张保洁员', status: 'approved', is_complete: true },
    { area_index: 0, date: yesterday, time: '14:30', executor: '张保洁员', status: 'approved', is_complete: true },
    { area_index: 1, date: yesterday, time: '07:15', executor: '李保洁员', status: 'timeout', is_complete: false },
    { area_index: 5, date: today, time: '11:00', executor: '周保洁员', status: 'pending', is_complete: true },
    { area_index: 6, date: today, time: '09:00', executor: '吴保洁员', status: 'approved', is_complete: true },
  ];

  let recordIndex = 1;
  for (const config of recordConfigs) {
    const areaId = areaIds[config.area_index];
    const dateStr = config.date.toISOString().split('T')[0];
    const recordCode = `REC-${dateStr.replace(/-/g, '')}-${String(recordIndex).padStart(3, '0')}`;
    const materialId = materialIds[config.area_index % materialIds.length];

    const result = await pool.query(
      `INSERT INTO trace_records (record_code, area_id, executor, execution_time, material_id, material_batch, material_quantity_used, review_status, is_complete, current_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active') RETURNING id`,
      [
        recordCode,
        areaId,
        config.executor,
        `${dateStr} ${config.time}:00`,
        materialId,
        materials[config.area_index % materials.length].batch_number,
        Math.floor(Math.random() * 5) + 1,
        config.status,
        config.is_complete,
      ]
    );
    ids.push(result.rows[0].id);
    recordIndex++;
  }
  console.log(`Seeded ${ids.length} trace records`);
  return ids;
}

async function seedReviewTasks(areaIds: string[], recordIds: string[]): Promise<string[]> {
  const ids: string[] = [];
  const reviewers = ['质控专员陈', '质控专员林', '质控专员黄'];

  for (let i = 0; i < recordIds.length; i++) {
    const taskCode = `TASK-${String(i + 1).padStart(4, '0')}`;
    const result = await pool.query(
      `INSERT INTO review_tasks (task_code, task_name, record_id, area_id, reviewer, current_status, review_result)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [
        taskCode,
        `复核任务-${taskCode}`,
        recordIds[i],
        areaIds[i % areaIds.length],
        reviewers[i % reviewers.length],
        i < 5 ? 'completed' : 'pending',
        i < 3 ? 'approved' : i < 5 ? 'rejected' : 'pending',
      ]
    );
    ids.push(result.rows[0].id);
  }
  console.log(`Seeded ${ids.length} review tasks`);
  return ids;
}

async function seedAnomalyPhotos(recordIds: string[]): Promise<string[]> {
  const ids: string[] = [];
  const anomalyConfigs = [
    { risk_level: 'high', description: '消毒区域存在明显污渍' },
    { risk_level: 'medium', description: '消毒记录不完整' },
    { risk_level: 'low', description: '消毒时间间隔过长' },
    { risk_level: 'critical', description: '发现未消毒区域' },
    { risk_level: 'medium', description: '物料使用量异常' },
  ];

  for (let i = 0; i < anomalyConfigs.length; i++) {
    const photoCode = `PHOTO-${String(i + 1).padStart(4, '0')}`;
    const config = anomalyConfigs[i];
    const result = await pool.query(
      `INSERT INTO anomaly_photos (photo_code, record_id, photo_url, description, risk_level, resolved, current_status)
       VALUES ($1, $2, $3, $4, $5, $6, 'active') RETURNING id`,
      [
        photoCode,
        recordIds[i % recordIds.length],
        `https://example.com/photos/${photoCode}.jpg`,
        config.description,
        config.risk_level,
        i < 2,
      ]
    );
    ids.push(result.rows[0].id);
  }
  console.log(`Seeded ${ids.length} anomaly photos`);
  return ids;
}

async function seedRectificationItems(areaIds: string[]): Promise<string[]> {
  const ids: string[] = [];
  const rectConfigs = [
    { level: 'major', name: 'ICU消毒遗漏整改', days_ago: 2, is_closed: false },
    { level: 'moderate', name: '手术室消毒频次不足整改', days_ago: 5, is_closed: true },
    { level: 'minor', name: '门诊大厅消毒记录不规范整改', days_ago: 7, is_closed: true },
    { level: 'critical', name: '急诊抢救室消毒不彻底整改', days_ago: 1, is_closed: false },
    { level: 'moderate', name: '检验科消毒时间超时整改', days_ago: 3, is_closed: false },
  ];

  for (let i = 0; i < rectConfigs.length; i++) {
    const config = rectConfigs[i];
    const itemCode = `RECT-${String(i + 1).padStart(4, '0')}`;
    const discoveryTime = new Date();
    discoveryTime.setDate(discoveryTime.getDate() - config.days_ago);

    const completionTime = config.is_closed ? new Date(discoveryTime.getTime() + 24 * 60 * 60 * 1000) : null;
    const closureDuration = config.is_closed ? 24 : null;

    const result = await pool.query(
      `INSERT INTO rectification_items (item_code, item_name, area_id, discovery_time, rectification_level, is_closed, completion_time, closure_duration_hours, current_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [
        itemCode,
        config.name,
        areaIds[i % areaIds.length],
        discoveryTime,
        config.level,
        config.is_closed,
        completionTime,
        closureDuration,
        config.is_closed ? 'closed' : 'pending',
      ]
    );
    ids.push(result.rows[0].id);
  }
  console.log(`Seeded ${ids.length} rectification items`);
  return ids;
}

async function main(): Promise<void> {
  try {
    console.log('Starting seed process...');

    await seedRules();
    const areaIds = await seedAreas();
    const materialIds = await seedMaterials();
    const planIds = await seedExecutionPlans(areaIds);
    const recordIds = await seedTraceRecords(areaIds, materialIds);
    const taskIds = await seedReviewTasks(areaIds, recordIds);
    const photoIds = await seedAnomalyPhotos(recordIds);
    const rectIds = await seedRectificationItems(areaIds);

    const totalRecords = rules.length + areas.length + materials.length + planIds.length + recordIds.length + taskIds.length + photoIds.length + rectIds.length;
    console.log(`\nSeed completed successfully! Total records: ${totalRecords}`);

    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    await pool.end();
    process.exit(1);
  }
}

main();
