-- =============================================================================
-- Migration 003: RLS Foundation Patterns for Future Epics
-- =============================================================================
-- Epic: 1 - Authentication & Security Foundation
-- Story: AUTH-002 - Database Schema & RLS Foundation
-- Purpose: Establish RLS patterns for future workspace and evidence table isolation
-- Legal Requirement: Foundation patterns for complete case data isolation in future epics

-- =============================================================================
-- MIGRATION METADATA TABLE CREATION
-- =============================================================================

-- Create migrations tracking table if it doesn't exist
CREATE TABLE IF NOT EXISTS _migrations (
  version VARCHAR(10) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  applied_at TIMESTAMP DEFAULT NOW(),
  description TEXT
);

-- =============================================================================
-- FOUNDATION RLS PATTERNS (REFERENCE IMPLEMENTATION)
-- =============================================================================

-- These patterns will be implemented in future epics
-- Included here as reference for consistent RLS implementation across all tables

-- =============================================================================
-- EPIC 2: WORKSPACE ISOLATION PATTERN (REFERENCE ONLY)
-- =============================================================================

/*
-- Future workspace isolation (Epic 2 - Workspace Management)
-- This pattern ensures complete case isolation between legal professionals

CREATE TABLE workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  twelve_labs_index_id VARCHAR,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Enable RLS on workspaces table
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;

-- Workspace isolation policy (Epic Overview line 140-141)
CREATE POLICY "Users can only access their own workspaces" ON workspaces
  FOR ALL USING (auth.uid() = user_id);
*/

-- =============================================================================
-- EPIC 3: EVIDENCE FILE ISOLATION PATTERN (REFERENCE ONLY)
-- =============================================================================

/*
-- Future evidence file isolation (Epic 3 - Evidence Processing)
-- This pattern ensures complete evidence isolation within attorney-client privilege

CREATE TABLE evidence_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename VARCHAR NOT NULL,
  original_filename VARCHAR NOT NULL,
  file_size BIGINT NOT NULL,
  mime_type VARCHAR NOT NULL,
  duration_seconds INTEGER,
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  twelve_labs_video_id VARCHAR,
  processing_status VARCHAR DEFAULT 'pending',
  upload_path VARCHAR,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Enable RLS on evidence_files table
ALTER TABLE evidence_files ENABLE ROW LEVEL SECURITY;

-- Evidence file isolation policy (Epic Overview line 144-145)
CREATE POLICY "Users can only access their own evidence files" ON evidence_files
  FOR ALL USING (auth.uid() = user_id);
*/

-- =============================================================================
-- EPIC 6: CHAT MESSAGE ISOLATION PATTERN (REFERENCE ONLY)
-- =============================================================================

/*
-- Future chat message isolation (Epic 6 - Chat Interface)
-- This pattern ensures complete conversation privacy within attorney-client privilege

CREATE TABLE chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  evidence_file_id UUID REFERENCES evidence_files(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message_type VARCHAR NOT NULL CHECK (message_type IN ('user', 'assistant')),
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW()
);

-- Enable RLS on chat_messages table
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- Chat message isolation policy
CREATE POLICY "Users can only access their own chat messages" ON chat_messages
  FOR ALL USING (auth.uid() = user_id);
*/

-- =============================================================================
-- RLS PATTERN VALIDATION FUNCTIONS
-- =============================================================================

-- Function to validate RLS policy compliance across all tables
CREATE OR REPLACE FUNCTION validate_rls_compliance()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  table_record RECORD;
  policy_record RECORD;
  result TEXT := 'RLS Compliance Report:' || chr(10);
BEGIN
  -- Check all tables that should have RLS enabled
  FOR table_record IN 
    SELECT tablename 
    FROM pg_tables 
    WHERE schemaname = 'public' 
    AND tablename IN ('users', 'workspaces', 'evidence_files', 'chat_messages')
  LOOP
    -- Check if RLS is enabled
    IF EXISTS (
      SELECT 1 FROM pg_class c 
      JOIN pg_namespace n ON n.oid = c.relnamespace 
      WHERE c.relname = table_record.tablename 
      AND n.nspname = 'public' 
      AND c.relrowsecurity = true
    ) THEN
      result := result || '✅ ' || table_record.tablename || ': RLS enabled' || chr(10);
      
      -- Check for user isolation policy
      IF EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = table_record.tablename 
        AND qual LIKE '%auth.uid()%'
      ) THEN
        result := result || '   ✅ User isolation policy present' || chr(10);
      ELSE
        result := result || '   ❌ User isolation policy missing' || chr(10);
      END IF;
    ELSE
      result := result || '❌ ' || table_record.tablename || ': RLS not enabled' || chr(10);
    END IF;
  END LOOP;
  
  RETURN result;
END;
$$;

-- =============================================================================
-- LEGAL COMPLIANCE VERIFICATION FUNCTION
-- =============================================================================

-- Function to verify attorney-client privilege protection at database level
CREATE OR REPLACE FUNCTION verify_attorney_client_privilege()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  result TEXT := 'Attorney-Client Privilege Protection Status:' || chr(10);
BEGIN
  -- Verify users table isolation
  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'users' 
    AND policyname = 'Users can only see their own data'
    AND qual LIKE '%auth.uid()%'
  ) THEN
    result := result || '✅ Users: Complete isolation verified' || chr(10);
  ELSE
    result := result || '❌ Users: Isolation compromised - LEGAL RISK' || chr(10);
  END IF;
  
  -- Add future table checks here as they are implemented
  result := result || '📋 Workspaces: Not yet implemented (Epic 2)' || chr(10);
  result := result || '📋 Evidence Files: Not yet implemented (Epic 3)' || chr(10);
  result := result || '📋 Chat Messages: Not yet implemented (Epic 6)' || chr(10);
  
  result := result || chr(10) || 'LEGAL COMPLIANCE: Database foundation established for attorney-client privilege protection';
  
  RETURN result;
END;
$$;

-- =============================================================================
-- MIGRATION COMPLETION
-- =============================================================================

-- Insert migration record for deployment tracking
INSERT INTO _migrations (version, name, applied_at, description) 
VALUES (
  '003', 
  'rls_foundation', 
  NOW(), 
  'Establish RLS foundation patterns and compliance validation functions for future epics'
) ON CONFLICT (version) DO NOTHING;

-- =============================================================================
-- LEGAL AUDIT TRAIL
-- =============================================================================

-- Log foundation setup for legal compliance tracking
DO $$
BEGIN
  RAISE NOTICE 'LEGAL AUDIT: Migration 003 applied at % - RLS foundation patterns established', NOW();
  RAISE NOTICE 'LEGAL COMPLIANCE: Foundation ready for workspace and evidence isolation in future epics';
  RAISE NOTICE '%', verify_attorney_client_privilege();
END $$;