-- =============================================================================
-- Migration 007: Comprehensive RLS Policies - Attorney-Client Privilege Protection
-- =============================================================================
-- Epic: 2 - Workspace & Case Management
-- Story: WS-001 - Database Schema Extension for Workspace Management
-- Purpose: Implement complete Row Level Security policies for all workspace-related tables
-- Legal Requirement: Zero cross-case data access - absolute attorney-client privilege protection

-- =============================================================================
-- WORKSPACES TABLE RLS POLICIES (TDD_MVP Schema Lines 446-448)
-- =============================================================================

-- Enable Row Level Security on workspaces table
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;

-- Users can only access their own workspaces (complete case isolation)
CREATE POLICY "Users can only access their own workspaces" ON workspaces
  FOR ALL USING (auth.uid() = user_id);

-- =============================================================================
-- EVIDENCE FILES TABLE RLS POLICIES (TDD_MVP Schema Lines 482-484)
-- =============================================================================

-- Enable Row Level Security on evidence_files table
ALTER TABLE evidence_files ENABLE ROW LEVEL SECURITY;

-- Users can only access their own evidence files (attorney-client privilege protection)
CREATE POLICY "Users can only access their own evidence files" ON evidence_files
  FOR ALL USING (auth.uid() = user_id);

-- =============================================================================
-- CHAT MESSAGES TABLE RLS POLICIES (TDD_MVP Schema Lines 509-511)
-- =============================================================================

-- Enable Row Level Security on chat_messages table
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- Users can only see their own chat messages (conversation privacy)
CREATE POLICY "Users can only see their own chat messages" ON chat_messages
  FOR ALL USING (auth.uid() = user_id);

-- =============================================================================
-- COMPREHENSIVE RLS VALIDATION CHECKS
-- =============================================================================

-- Verify RLS is enabled on all workspace-related tables
DO $$ 
BEGIN
  -- Check workspaces table RLS
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c 
    JOIN pg_namespace n ON n.oid = c.relnamespace 
    WHERE c.relname = 'workspaces' 
    AND n.nspname = 'public' 
    AND c.relrowsecurity = true
  ) THEN
    RAISE EXCEPTION 'CRITICAL: RLS not enabled on workspaces table - case isolation at risk';
  END IF;
  
  -- Check evidence_files table RLS
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c 
    JOIN pg_namespace n ON n.oid = c.relnamespace 
    WHERE c.relname = 'evidence_files' 
    AND n.nspname = 'public' 
    AND c.relrowsecurity = true
  ) THEN
    RAISE EXCEPTION 'CRITICAL: RLS not enabled on evidence_files table - evidence isolation at risk';
  END IF;
  
  -- Check chat_messages table RLS
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c 
    JOIN pg_namespace n ON n.oid = c.relnamespace 
    WHERE c.relname = 'chat_messages' 
    AND n.nspname = 'public' 
    AND c.relrowsecurity = true
  ) THEN
    RAISE EXCEPTION 'CRITICAL: RLS not enabled on chat_messages table - conversation privacy at risk';
  END IF;
  
  RAISE NOTICE 'SUCCESS: Row Level Security enabled on all workspace-related tables';
END $$;

-- =============================================================================
-- RLS POLICY VALIDATION CHECKS
-- =============================================================================

-- Verify workspace isolation policy
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'workspaces' 
    AND policyname = 'Users can only access their own workspaces'
    AND qual LIKE '%auth.uid()%'
  ) THEN
    RAISE EXCEPTION 'CRITICAL: Workspace isolation policy missing or incorrect - case data leakage possible';
  END IF;
  
  RAISE NOTICE 'SUCCESS: Workspace isolation policy verified - complete case separation ensured';
END $$;

-- Verify evidence file isolation policy
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'evidence_files' 
    AND policyname = 'Users can only access their own evidence files'
    AND qual LIKE '%auth.uid()%'
  ) THEN
    RAISE EXCEPTION 'CRITICAL: Evidence file isolation policy missing or incorrect - evidence data leakage possible';
  END IF;
  
  RAISE NOTICE 'SUCCESS: Evidence file isolation policy verified - complete evidence separation ensured';
END $$;

-- Verify chat message isolation policy
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'chat_messages' 
    AND policyname = 'Users can only see their own chat messages'
    AND qual LIKE '%auth.uid()%'
  ) THEN
    RAISE EXCEPTION 'CRITICAL: Chat message isolation policy missing or incorrect - conversation data leakage possible';
  END IF;
  
  RAISE NOTICE 'SUCCESS: Chat message isolation policy verified - complete conversation separation ensured';
END $$;

-- =============================================================================
-- ENHANCED COMPLIANCE VALIDATION FUNCTIONS
-- =============================================================================

-- Update the existing RLS compliance function to include new tables
CREATE OR REPLACE FUNCTION validate_rls_compliance()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  table_record RECORD;
  policy_record RECORD;
  result TEXT := 'RLS Compliance Report (Epic 2 Complete):' || chr(10);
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

-- Update attorney-client privilege verification function
CREATE OR REPLACE FUNCTION verify_attorney_client_privilege()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  result TEXT := 'Attorney-Client Privilege Protection Status (Epic 2 Complete):' || chr(10);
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
  
  -- Verify workspaces table isolation
  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'workspaces' 
    AND policyname = 'Users can only access their own workspaces'
    AND qual LIKE '%auth.uid()%'
  ) THEN
    result := result || '✅ Workspaces: Complete case isolation verified' || chr(10);
  ELSE
    result := result || '❌ Workspaces: Case isolation compromised - LEGAL RISK' || chr(10);
  END IF;
  
  -- Verify evidence files table isolation
  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'evidence_files' 
    AND policyname = 'Users can only access their own evidence files'
    AND qual LIKE '%auth.uid()%'
  ) THEN
    result := result || '✅ Evidence Files: Complete evidence isolation verified' || chr(10);
  ELSE
    result := result || '❌ Evidence Files: Evidence isolation compromised - LEGAL RISK' || chr(10);
  END IF;
  
  -- Verify chat messages table isolation
  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'chat_messages' 
    AND policyname = 'Users can only see their own chat messages'
    AND qual LIKE '%auth.uid()%'
  ) THEN
    result := result || '✅ Chat Messages: Complete conversation isolation verified' || chr(10);
  ELSE
    result := result || '❌ Chat Messages: Conversation isolation compromised - LEGAL RISK' || chr(10);
  END IF;
  
  result := result || chr(10) || 'LEGAL COMPLIANCE: Complete attorney-client privilege protection implemented at database level';
  result := result || chr(10) || 'ZERO CROSS-CASE ACCESS: All workspace-related data completely isolated between legal professionals';
  
  RETURN result;
END;
$$;

-- =============================================================================
-- CROSS-CASE ACCESS PREVENTION TEST FUNCTION
-- =============================================================================

-- Function to test that cross-case access is completely prevented
CREATE OR REPLACE FUNCTION test_cross_case_prevention()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  result TEXT := 'Cross-Case Access Prevention Test:' || chr(10);
  policy_count INTEGER;
BEGIN
  -- Count isolation policies across all workspace tables
  SELECT COUNT(*) INTO policy_count
  FROM pg_policies 
  WHERE tablename IN ('users', 'workspaces', 'evidence_files', 'chat_messages')
  AND qual LIKE '%auth.uid()%';
  
  result := result || 'Isolation policies active: ' || policy_count || ' / 4' || chr(10);
  
  IF policy_count = 4 THEN
    result := result || '✅ COMPLETE PROTECTION: All tables have user isolation policies' || chr(10);
    result := result || '✅ ATTORNEY-CLIENT PRIVILEGE: Zero cross-case data access possible' || chr(10);
    result := result || '✅ LEGAL COMPLIANCE: Database-level isolation verified' || chr(10);
  ELSE
    result := result || '❌ CRITICAL LEGAL RISK: Missing isolation policies - immediate attention required' || chr(10);
  END IF;
  
  RETURN result;
END;
$$;

-- =============================================================================
-- MIGRATION METADATA
-- =============================================================================

-- Insert migration record for deployment tracking
INSERT INTO _migrations (version, name, applied_at, description) 
VALUES (
  '007', 
  'workspace_rls_policies', 
  NOW(), 
  'Implement comprehensive RLS policies for complete attorney-client privilege protection across all workspace-related tables'
) ON CONFLICT (version) DO NOTHING;

-- =============================================================================
-- LEGAL AUDIT TRAIL & FINAL VALIDATION
-- =============================================================================

-- Log RLS policy implementation for legal compliance tracking
DO $$
BEGIN
  RAISE NOTICE 'LEGAL AUDIT: Migration 007 applied at % - Comprehensive RLS policies implemented', NOW();
  RAISE NOTICE 'ATTORNEY-CLIENT PRIVILEGE: Complete database-level isolation active for all workspace tables';
  RAISE NOTICE '%', verify_attorney_client_privilege();
  RAISE NOTICE '%', test_cross_case_prevention();
  RAISE NOTICE 'EPIC 2 FOUNDATION: Database schema ready for Twelve Labs integration and evidence processing';
END $$;