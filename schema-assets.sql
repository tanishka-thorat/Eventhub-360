-- Asset Categories Master Table
CREATE TABLE asset_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    depreciation_rate NUMERIC(5, 2) DEFAULT 0.00,
    useful_life_years INT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Assets Master Table
CREATE TABLE assets (
    id SERIAL PRIMARY KEY,
    asset_id VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    asset_category_id INT NOT NULL REFERENCES asset_categories(id),
    description TEXT,
    serial_number VARCHAR(100) UNIQUE,
    purchase_date DATE,
    purchase_price NUMERIC(12, 2),
    supplier VARCHAR(150),
    warranty_expiry DATE,
    status VARCHAR(50) NOT NULL DEFAULT 'available', -- available, assigned, maintenance, damaged, disposed
    condition VARCHAR(50) DEFAULT 'good', -- excellent, good, fair, poor
    location VARCHAR(200),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT check_asset_status CHECK (status IN ('available', 'assigned', 'maintenance', 'damaged', 'disposed'))
);

-- Asset Assignments Table
CREATE TABLE asset_assignments (
    id SERIAL PRIMARY KEY,
    asset_id INT NOT NULL REFERENCES assets(id),
    employee_id INT NOT NULL,
    assigned_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expected_return_date DATE,
    actual_return_date DATE,
    return_condition VARCHAR(50), -- condition at time of return
    notes TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'active', -- active, returned, lost
    assigned_by INT NOT NULL,
    returned_by INT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT check_assignment_status CHECK (status IN ('active', 'returned', 'lost'))
);

-- Asset Maintenance History Table
CREATE TABLE asset_maintenance (
    id SERIAL PRIMARY KEY,
    asset_id INT NOT NULL REFERENCES assets(id),
    maintenance_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    maintenance_type VARCHAR(100), -- repair, service, inspection
    description TEXT,
    cost NUMERIC(10, 2),
    service_provider VARCHAR(150),
    completed_date DATE,
    next_maintenance_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Asset Audit/History Log Table
CREATE TABLE asset_audit_log (
    id SERIAL PRIMARY KEY,
    asset_id INT NOT NULL REFERENCES assets(id),
    action_type VARCHAR(50) NOT NULL, -- created, updated, assigned, returned, maintenance, status_change, deleted
    old_values JSONB,
    new_values JSONB,
    performed_by INT NOT NULL,
    action_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    description TEXT,
    metadata JSONB
);

-- Depreciation Schedule Table
CREATE TABLE asset_depreciation (
    id SERIAL PRIMARY KEY,
    asset_id INT NOT NULL REFERENCES assets(id),
    financial_year INT NOT NULL,
    opening_value NUMERIC(12, 2),
    depreciation_amount NUMERIC(12, 2),
    closing_value NUMERIC(12, 2),
    depreciation_rate NUMERIC(5, 2),
    calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create Indexes for Performance
CREATE INDEX idx_assets_category ON assets(asset_category_id);
CREATE INDEX idx_assets_status ON assets(status);
CREATE INDEX idx_assignments_asset ON asset_assignments(asset_id);
CREATE INDEX idx_assignments_employee ON asset_assignments(employee_id);
CREATE INDEX idx_assignments_status ON asset_assignments(status);
CREATE INDEX idx_maintenance_asset ON asset_maintenance(asset_id);
CREATE INDEX idx_audit_log_asset ON asset_audit_log(asset_id);
CREATE INDEX idx_depreciation_asset ON asset_depreciation(asset_id);

-- Create View for Asset Status Summary
CREATE VIEW asset_status_summary AS
SELECT 
    ac.name AS category_name,
    a.status,
    COUNT(*) AS count,
    COUNT(CASE WHEN a.status = 'available' THEN 1 END) AS available_count,
    COUNT(CASE WHEN a.status = 'assigned' THEN 1 END) AS assigned_count,
    COUNT(CASE WHEN a.status = 'maintenance' THEN 1 END) AS maintenance_count,
    COUNT(CASE WHEN a.status = 'damaged' THEN 1 END) AS damaged_count
FROM assets a
LEFT JOIN asset_categories ac ON a.asset_category_id = ac.id
GROUP BY ac.id, ac.name, a.status
ORDER BY ac.name, a.status;

-- Create View for Current Asset Assignments
CREATE VIEW current_asset_assignments AS
SELECT 
    aa.id,
    a.asset_id,
    a.name AS asset_name,
    ac.name AS category_name,
    aa.employee_id,
    e.name AS employee_name,
    e.email AS employee_email,
    aa.assigned_date,
    aa.expected_return_date,
    aa.status,
    a.serial_number
FROM asset_assignments aa
JOIN assets a ON aa.asset_id = a.id
JOIN asset_categories ac ON a.asset_category_id = ac.id
LEFT JOIN employees e ON aa.employee_id = e.id
WHERE aa.status = 'active'
ORDER BY aa.assigned_date DESC;
