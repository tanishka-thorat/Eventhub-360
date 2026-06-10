-- leave types
CREATE TABLE leave_types (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    default_entitlement_days INT NOT NULL DEFAULT 0,
    carry_forward_allowed BOOLEAN NOT NULL DEFAULT FALSE,
    max_continuous_days INT,
    requires_approval BOOLEAN NOT NULL DEFAULT TRUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- per-employee leave balances
CREATE TABLE leave_balances (
    id SERIAL PRIMARY KEY,
    employee_id INT NOT NULL,
    leave_type_id INT NOT NULL REFERENCES leave_types(id),
    year INT NOT NULL,
    entitlement_days NUMERIC(6,2) NOT NULL DEFAULT 0,
    used_days NUMERIC(6,2) NOT NULL DEFAULT 0,
    accrued_days NUMERIC(6,2) NOT NULL DEFAULT 0,
    remaining_days NUMERIC(6,2) NOT NULL DEFAULT 0,
    last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(employee_id, leave_type_id, year)
);

-- leave request workflow
CREATE TABLE leave_requests (
    id SERIAL PRIMARY KEY,
    employee_id INT NOT NULL,
    leave_type_id INT NOT NULL REFERENCES leave_types(id),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    partial_day BOOLEAN NOT NULL DEFAULT FALSE,
    partial_day_type TEXT, -- e.g. 'morning', 'afternoon', 'hours'
    requested_days NUMERIC(6,2) NOT NULL,
    reason TEXT,
    status TEXT NOT NULL DEFAULT 'pending', -- pending, approved, rejected, cancelled
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reviewed_by INT,
    reviewed_at TIMESTAMPTZ,
    approval_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- history/audit trail for request actions
CREATE TABLE leave_history (
    id SERIAL PRIMARY KEY,
    leave_request_id INT NOT NULL REFERENCES leave_requests(id),
    employee_id INT NOT NULL,
    action_type TEXT NOT NULL, -- e.g. 'submitted', 'approved', 'rejected', 'cancelled', 'modified'
    old_status TEXT,
    new_status TEXT,
    action_by INT NOT NULL,
    action_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    comment TEXT,
    metadata JSONB
);

-- Optional indexes for performance
CREATE INDEX idx_leave_balances_employee ON leave_balances(employee_id);
CREATE INDEX idx_leave_requests_employee ON leave_requests(employee_id);
CREATE INDEX idx_leave_requests_status ON leave_requests(status);
CREATE INDEX idx_leave_history_request ON leave_history(leave_request_id);