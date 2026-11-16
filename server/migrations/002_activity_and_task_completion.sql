-- TeamForge Activity Tracking and Task Completion Migration
-- Compatible with PostgreSQL 17

-- 1. Add completed_at column to project_tasks table
ALTER TABLE project_tasks
ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_tasks_completed_at ON project_tasks(completed_at);

-- 2. Create user_activities table for tracking meaningful student contributions
CREATE TABLE IF NOT EXISTS user_activities (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    action_type VARCHAR(50) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id INTEGER,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for efficient streak calculations and history queries
CREATE INDEX IF NOT EXISTS idx_user_activities_user ON user_activities(user_id);
CREATE INDEX IF NOT EXISTS idx_user_activities_user_date ON user_activities(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_activities_action ON user_activities(user_id, action_type);
CREATE INDEX IF NOT EXISTS idx_user_activities_dedup ON user_activities(user_id, action_type, entity_type, entity_id);
