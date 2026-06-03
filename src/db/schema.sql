CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TYPE entity_status AS ENUM ('active', 'inactive', 'pending', 'completed', 'closed');
CREATE TYPE review_status AS ENUM ('pending', 'approved', 'rejected', 'timeout');
CREATE TYPE risk_level AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE area_level AS ENUM ('level_1', 'level_2', 'level_3', 'level_4');
CREATE TYPE rectification_level AS ENUM ('minor', 'moderate', 'major', 'critical');

CREATE TABLE disinfection_areas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    area_code VARCHAR(50) NOT NULL UNIQUE,
    area_name VARCHAR(200) NOT NULL,
    area_level area_level NOT NULL DEFAULT 'level_2',
    frequency_per_day INTEGER NOT NULL DEFAULT 1,
    responsible_person VARCHAR(100),
    location VARCHAR(500),
    current_status entity_status NOT NULL DEFAULT 'active',
    last_disinfection_time TIMESTAMP WITH TIME ZONE,
    consecutive_misses INTEGER DEFAULT 0,
    rectification_level rectification_level DEFAULT 'minor',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE execution_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    plan_code VARCHAR(50) NOT NULL UNIQUE,
    plan_name VARCHAR(200) NOT NULL,
    area_id UUID NOT NULL REFERENCES disinfection_areas(id),
    plan_date DATE NOT NULL,
    time_window_start TIME NOT NULL,
    time_window_end TIME NOT NULL,
    required_materials TEXT[],
    responsible_person VARCHAR(100),
    current_status entity_status NOT NULL DEFAULT 'pending',
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE disinfection_materials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    material_code VARCHAR(50) NOT NULL UNIQUE,
    material_name VARCHAR(200) NOT NULL,
    batch_number VARCHAR(100) NOT NULL,
    production_date DATE NOT NULL,
    expiration_date DATE NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0,
    unit VARCHAR(50) NOT NULL,
    responsible_person VARCHAR(100),
    supplier VARCHAR(200),
    current_status entity_status NOT NULL DEFAULT 'active',
    is_expired BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE trace_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    record_code VARCHAR(50) NOT NULL UNIQUE,
    plan_id UUID REFERENCES execution_plans(id),
    area_id UUID NOT NULL REFERENCES disinfection_areas(id),
    executor VARCHAR(100) NOT NULL,
    execution_time TIMESTAMP WITH TIME ZONE NOT NULL,
    time_window_start TIME,
    time_window_end TIME,
    material_id UUID REFERENCES disinfection_materials(id),
    material_batch VARCHAR(100),
    material_quantity_used INTEGER DEFAULT 0,
    review_status review_status NOT NULL DEFAULT 'pending',
    reviewer VARCHAR(100),
    review_time TIMESTAMP WITH TIME ZONE,
    review_notes TEXT,
    is_complete BOOLEAN DEFAULT FALSE,
    missing_items TEXT[],
    current_status entity_status NOT NULL DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE review_tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_code VARCHAR(50) NOT NULL UNIQUE,
    task_name VARCHAR(200) NOT NULL,
    record_id UUID REFERENCES trace_records(id),
    area_id UUID REFERENCES disinfection_areas(id),
    reviewer VARCHAR(100) NOT NULL,
    scheduled_time TIMESTAMP WITH TIME ZONE,
    completed_time TIMESTAMP WITH TIME ZONE,
    review_result review_status DEFAULT 'pending',
    notes TEXT,
    current_status entity_status NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE anomaly_photos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    photo_code VARCHAR(50) NOT NULL UNIQUE,
    record_id UUID NOT NULL REFERENCES trace_records(id),
    photo_url VARCHAR(500) NOT NULL,
    description TEXT,
    risk_level risk_level NOT NULL DEFAULT 'low',
    resolved BOOLEAN DEFAULT FALSE,
    resolution_notes TEXT,
    resolved_by VARCHAR(100),
    resolved_at TIMESTAMP WITH TIME ZONE,
    current_status entity_status NOT NULL DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE rectification_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    item_code VARCHAR(50) NOT NULL UNIQUE,
    item_name VARCHAR(200) NOT NULL,
    record_id UUID REFERENCES trace_records(id),
    area_id UUID REFERENCES disinfection_areas(id),
    batch_number VARCHAR(100),
    discovery_time TIMESTAMP WITH TIME ZONE NOT NULL,
    rectification_level rectification_level NOT NULL DEFAULT 'minor',
    responsible_person VARCHAR(100),
    deadline TIMESTAMP WITH TIME ZONE,
    completion_time TIMESTAMP WITH TIME ZONE,
    closure_duration_hours DECIMAL(10, 2),
    is_closed BOOLEAN DEFAULT FALSE,
    closure_notes TEXT,
    current_status entity_status NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    action VARCHAR(50) NOT NULL,
    old_values JSONB,
    new_values JSONB,
    operator VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rule_code VARCHAR(50) NOT NULL UNIQUE,
    rule_name VARCHAR(200) NOT NULL,
    rule_type VARCHAR(50) NOT NULL,
    rule_config JSONB NOT NULL,
    is_enabled BOOLEAN DEFAULT TRUE,
    priority INTEGER DEFAULT 0,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_disinfection_areas_status ON disinfection_areas(current_status);
CREATE INDEX idx_disinfection_areas_level ON disinfection_areas(area_level);
CREATE INDEX idx_execution_plans_date ON execution_plans(plan_date);
CREATE INDEX idx_execution_plans_status ON execution_plans(current_status);
CREATE INDEX idx_execution_plans_area ON execution_plans(area_id);
CREATE INDEX idx_disinfection_materials_status ON disinfection_materials(current_status);
CREATE INDEX idx_disinfection_materials_expiration ON disinfection_materials(expiration_date);
CREATE INDEX idx_trace_records_time ON trace_records(execution_time);
CREATE INDEX idx_trace_records_status ON trace_records(review_status);
CREATE INDEX idx_trace_records_area ON trace_records(area_id);
CREATE INDEX idx_trace_records_plan ON trace_records(plan_id);
CREATE INDEX idx_review_tasks_status ON review_tasks(current_status);
CREATE INDEX idx_review_tasks_reviewer ON review_tasks(reviewer);
CREATE INDEX idx_anomaly_photos_record ON anomaly_photos(record_id);
CREATE INDEX idx_anomaly_photos_risk ON anomaly_photos(risk_level);
CREATE INDEX idx_rectification_items_status ON rectification_items(current_status);
CREATE INDEX idx_rectification_items_area ON rectification_items(area_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_time ON audit_logs(created_at);

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_disinfection_areas_updated_at BEFORE UPDATE ON disinfection_areas FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_execution_plans_updated_at BEFORE UPDATE ON execution_plans FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_disinfection_materials_updated_at BEFORE UPDATE ON disinfection_materials FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_trace_records_updated_at BEFORE UPDATE ON trace_records FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_review_tasks_updated_at BEFORE UPDATE ON review_tasks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_anomaly_photos_updated_at BEFORE UPDATE ON anomaly_photos FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_rectification_items_updated_at BEFORE UPDATE ON rectification_items FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_rules_updated_at BEFORE UPDATE ON rules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
