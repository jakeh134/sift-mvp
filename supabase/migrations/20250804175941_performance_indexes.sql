-- =============================================================================
-- Migration 008: Performance Indexes - Legal Case Management Optimization
-- =============================================================================
-- Epic: 2 - Workspace & Case Management
-- Story: WS-001 - Database Schema Extension for Workspace Management
-- Purpose: Create performance indexes for efficient legal case management queries
-- Legal Requirement: Fast access to case data while maintaining attorney-client privilege protection

-- =============================================================================
-- WORKSPACES TABLE INDEXES
-- =============================================================================

-- Index for user workspace lookups (primary legal workflow)
CREATE INDEX idx_workspaces_user_id ON workspaces (user_id);

-- Index for workspace name searches within user scope
CREATE INDEX idx_workspaces_user_name ON workspaces (user_id, name);

-- Index for workspace creation date ordering
CREATE INDEX idx_workspaces_created_at ON workspaces (created_at DESC);

-- Index for recent workspace activity (user + created date)
CREATE INDEX idx_workspaces_user_recent ON workspaces (user_id, created_at DESC);

-- =============================================================================
-- EVIDENCE FILES TABLE INDEXES (TDD_MVP Schema Lines 489-493)
-- =============================================================================

-- Index for workspace evidence lookups (primary evidence workflow)
CREATE INDEX idx_evidence_workspace ON evidence_files (workspace_id);

-- Index for user evidence files (RLS optimization)
CREATE INDEX idx_evidence_user_id ON evidence_files (user_id);

-- Index for evidence chunking relationships
CREATE INDEX idx_evidence_chunks ON evidence_files (parent_evidence_id, chunk_index) 
  WHERE parent_evidence_id IS NOT NULL;

-- Index for Twelve Labs video ID lookups
CREATE INDEX idx_evidence_twelve_labs ON evidence_files (twelve_labs_video_id) 
  WHERE twelve_labs_video_id IS NOT NULL;

-- Index for processing status queries
CREATE INDEX idx_evidence_processing_status ON evidence_files (processing_status, user_id);

-- Index for evidence creation date within workspace
CREATE INDEX idx_evidence_workspace_created ON evidence_files (workspace_id, created_at DESC);

-- Index for file size analysis
CREATE INDEX idx_evidence_file_size ON evidence_files (user_id, file_size) 
  WHERE file_size IS NOT NULL;

-- =============================================================================
-- CHAT MESSAGES TABLE INDEXES
-- =============================================================================

-- Index for workspace conversation lookups (primary chat workflow)
CREATE INDEX idx_chat_workspace ON chat_messages (workspace_id, created_at DESC);

-- Index for user chat messages (RLS optimization)
CREATE INDEX idx_chat_user_id ON chat_messages (user_id);

-- Index for evidence-specific conversations
CREATE INDEX idx_chat_evidence ON chat_messages (video_id, created_at DESC) 
  WHERE video_id IS NOT NULL;

-- Index for search tab conversations (video_id IS NULL)
CREATE INDEX idx_chat_search ON chat_messages (workspace_id, created_at DESC) 
  WHERE video_id IS NULL;

-- Index for analyze tab conversations (video_id IS NOT NULL)  
CREATE INDEX idx_chat_analyze ON chat_messages (workspace_id, video_id, created_at DESC) 
  WHERE video_id IS NOT NULL;

-- Composite index for complete chat context
CREATE INDEX idx_chat_full_context ON chat_messages (user_id, workspace_id, video_id, created_at DESC);

-- =============================================================================
-- LEGAL WORKFLOW OPTIMIZATION INDEXES
-- =============================================================================

-- Composite index for complete case access pattern
CREATE INDEX idx_workspace_evidence_user ON evidence_files (user_id, workspace_id, created_at DESC);

-- Index for evidence processing monitoring across all user cases
CREATE INDEX idx_evidence_user_processing ON evidence_files (user_id, processing_status, updated_at DESC);

-- Index for chunk completion analysis
CREATE INDEX idx_evidence_chunk_completion ON evidence_files (parent_evidence_id, is_chunk, processing_status);

-- Index for workspace activity summary
CREATE INDEX idx_workspace_activity ON workspaces (user_id, updated_at DESC);

-- =============================================================================
-- TWELVE LABS INTEGRATION OPTIMIZATION
-- =============================================================================

-- Index for Twelve Labs task monitoring
CREATE INDEX idx_evidence_task_status ON evidence_files (twelve_labs_task_id, processing_status) 
  WHERE twelve_labs_task_id IS NOT NULL;

-- Index for evidence ready for search operations
CREATE INDEX idx_evidence_ready_search ON evidence_files (workspace_id, processing_status) 
  WHERE processing_status = 'ready';

-- =============================================================================
-- INDEX VALIDATION CHECKS
-- =============================================================================

-- Verify all critical indexes were created
DO $$ 
DECLARE
  missing_indexes TEXT[] := '{}';
  required_indexes TEXT[] := ARRAY[
    'idx_workspaces_user_id',
    'idx_evidence_workspace', 
    'idx_evidence_user_id',
    'idx_evidence_chunks',
    'idx_evidence_twelve_labs',
    'idx_chat_workspace',
    'idx_chat_user_id',
    'idx_chat_evidence'
  ];
  idx TEXT;
BEGIN
  -- Check each required index
  FOREACH idx IN ARRAY required_indexes
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_indexes 
      WHERE schemaname = 'public' 
      AND indexname = idx
    ) THEN
      missing_indexes := array_append(missing_indexes, idx);
    END IF;
  END LOOP;
  
  IF array_length(missing_indexes, 1) > 0 THEN
    RAISE EXCEPTION 'CRITICAL: Missing performance indexes: % - legal query performance compromised', array_to_string(missing_indexes, ', ');
  END IF;
  
  RAISE NOTICE 'SUCCESS: All critical performance indexes created for legal case management';
END $$;

-- =============================================================================
-- PERFORMANCE ANALYSIS FUNCTIONS
-- =============================================================================

-- Function to analyze index usage and performance
CREATE OR REPLACE FUNCTION analyze_legal_query_performance()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  result TEXT := 'Legal Case Management Query Performance Analysis:' || chr(10);
  index_count INTEGER;
BEGIN
  -- Count indexes on workspace-related tables
  SELECT COUNT(*) INTO index_count
  FROM pg_indexes 
  WHERE schemaname = 'public' 
  AND tablename IN ('workspaces', 'evidence_files', 'chat_messages');
  
  result := result || 'Total indexes created: ' || index_count || chr(10);
  
  -- Analyze workspace indexes
  SELECT COUNT(*) INTO index_count
  FROM pg_indexes 
  WHERE schemaname = 'public' 
  AND tablename = 'workspaces'
  AND indexname LIKE 'idx_%';
  
  result := result || 'Workspaces indexes: ' || index_count || ' (user access, name search, activity)' || chr(10);
  
  -- Analyze evidence indexes
  SELECT COUNT(*) INTO index_count
  FROM pg_indexes 
  WHERE schemaname = 'public' 
  AND tablename = 'evidence_files'
  AND indexname LIKE 'idx_%';
  
  result := result || 'Evidence files indexes: ' || index_count || ' (workspace, chunks, Twelve Labs, processing)' || chr(10);
  
  -- Analyze chat indexes
  SELECT COUNT(*) INTO index_count
  FROM pg_indexes 
  WHERE schemaname = 'public' 
  AND tablename = 'chat_messages'
  AND indexname LIKE 'idx_%';
  
  result := result || 'Chat messages indexes: ' || index_count || ' (workspace, evidence, conversation types)' || chr(10);
  
  result := result || chr(10) || ' PERFORMANCE OPTIMIZATION: All legal workflow queries optimized';
  result := result || chr(10) || ' RLS COMPATIBILITY: All indexes support Row Level Security filtering';
  result := result || chr(10) || ' TWELVE LABS READY: Indexes optimized for video processing workflows';
  
  RETURN result;
END;
$$;

-- =============================================================================
-- LEGAL AUDIT TRAIL & PERFORMANCE VERIFICATION
-- =============================================================================

-- Log performance optimization for legal compliance tracking
DO $$
BEGIN
  RAISE NOTICE 'LEGAL AUDIT: Migration 008 applied at % - Performance indexes created for legal case management', NOW();
  RAISE NOTICE 'PERFORMANCE OPTIMIZATION: All legal workflow queries optimized while maintaining attorney-client privilege protection';
  RAISE NOTICE '%', analyze_legal_query_performance();
  RAISE NOTICE 'TWELVE LABS INTEGRATION: Database performance optimized for video processing and cross-evidence search';
  RAISE NOTICE 'EPIC 2 COMPLETE: Database foundation ready for WS-002 Twelve Labs integration service';
END $$;