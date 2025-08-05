-- =============================================================================
-- Migration 004: Create Workspaces Table - Case Management Foundation
-- =============================================================================
-- Epic: 2 - Workspace & Case Management
-- Story: WS-001 - Database Schema Extension for Workspace Management
-- Purpose: Create workspaces table with Twelve Labs index ID mapping for case management
-- Legal Requirement: Complete case isolation for attorney-client privilege protection

-- =============================================================================
-- WORKSPACES TABLE CREATION (TDD_MVP Schema Lines 438-443)
-- =============================================================================

-- Workspaces map to Twelve Labs AI analysis indexes (one per case)
-- Using Twelve Labs index ID as primary key for atomic operations
CREATE TABLE workspaces (
  id VARCHAR PRIMARY KEY,  -- Twelve Labs index identifier (atomic operations)
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- =============================================================================
-- LEGAL COMPLIANCE CONSTRAINTS
-- =============================================================================

-- Ensure workspace names are meaningful for legal case organization
ALTER TABLE workspaces ADD CONSTRAINT check_workspace_name_length 
  CHECK (char_length(name) >= 3 AND char_length(name) <= 200);

-- Ensure Twelve Labs index ID format compliance
ALTER TABLE workspaces ADD CONSTRAINT check_workspace_id_format 
  CHECK (char_length(id) >= 10 AND char_length(id) <= 100);

-- =============================================================================
-- WORKSPACE AUDIT TRIGGERS
-- =============================================================================

-- Update timestamp trigger function
CREATE OR REPLACE FUNCTION update_workspace_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply timestamp trigger to workspaces
CREATE TRIGGER workspace_update_timestamp
    BEFORE UPDATE ON workspaces
    FOR EACH ROW
    EXECUTE FUNCTION update_workspace_timestamp();

-- =============================================================================
-- SECURITY VALIDATION CHECKS
-- =============================================================================

-- Verify workspaces table creation
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'workspaces') THEN
    RAISE EXCEPTION 'CRITICAL: Workspaces table creation failed - case management foundation compromised';
  END IF;
  
  RAISE NOTICE 'SUCCESS: Workspaces table created with Twelve Labs index mapping';
END $$;

-- Verify foreign key constraint to users table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name LIKE '%workspaces_user_id_fkey%'
    AND table_name = 'workspaces'
  ) THEN
    RAISE EXCEPTION 'CRITICAL: Workspaces user foreign key missing - data integrity compromised';
  END IF;
  
  RAISE NOTICE 'SUCCESS: Workspaces table properly linked to users with foreign key constraint';
END $$;

-- =============================================================================
-- MIGRATION METADATA
-- =============================================================================

-- Insert migration record for deployment tracking
INSERT INTO _migrations (version, name, applied_at, description) 
VALUES (
  '004', 
  'create_workspaces_table', 
  NOW(), 
  'Create workspaces table with Twelve Labs index ID mapping - case management foundation for attorney-client privilege'
) ON CONFLICT (version) DO NOTHING;

-- =============================================================================
-- LEGAL AUDIT TRAIL
-- =============================================================================

-- Log workspaces table creation for legal compliance tracking
DO $$
BEGIN
  RAISE NOTICE 'LEGAL AUDIT: Migration 004 applied at % - Workspaces table created for case management', NOW();
  RAISE NOTICE 'LEGAL COMPLIANCE: Twelve Labs index mapping established - foundation for cross-evidence search within cases';
  RAISE NOTICE 'ATTORNEY-CLIENT PRIVILEGE: Workspace isolation foundation ready for RLS implementation in next migration';
END $$;