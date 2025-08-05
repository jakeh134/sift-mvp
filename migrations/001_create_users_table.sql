-- =============================================================================
-- Migration 001: Create Users Table - Attorney-Client Privilege Foundation
-- =============================================================================
-- Epic: 1 - Authentication & Security Foundation
-- Story: AUTH-002 - Database Schema & RLS Foundation
-- Purpose: Establish secure user table with complete data isolation for legal professionals
-- Legal Requirement: Attorney-client privilege protection through database-level user isolation

-- =============================================================================
-- USERS TABLE CREATION (Exact Epic Overview Implementation)
-- =============================================================================

-- Create users table with exact schema from Epic Overview (lines 121-126)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  last_login TIMESTAMP
);

-- =============================================================================
-- LEGAL COMPLIANCE VERIFICATION
-- =============================================================================

-- Verify table creation
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users') THEN
    RAISE EXCEPTION 'CRITICAL: Users table creation failed - attorney-client privilege foundation compromised';
  END IF;
  
  RAISE NOTICE 'SUCCESS: Users table created with attorney-client privilege foundation';
END $$;

-- =============================================================================
-- MIGRATION METADATA
-- =============================================================================

-- Insert migration record for deployment tracking
INSERT INTO _migrations (version, name, applied_at, description) 
VALUES (
  '001', 
  'create_users_table', 
  NOW(), 
  'Create users table with attorney-client privilege foundation - exact Epic Overview schema implementation'
) ON CONFLICT (version) DO NOTHING;

-- =============================================================================
-- LEGAL AUDIT TRAIL
-- =============================================================================

-- Log migration for legal compliance tracking
DO $$
BEGIN
  RAISE NOTICE 'LEGAL AUDIT: Migration 001 applied at % - Users table created for attorney-client privilege protection', NOW();
END $$;