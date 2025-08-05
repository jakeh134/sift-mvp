-- =============================================================================
-- Migration 005: Create Evidence Files Table - Legal Evidence Processing Foundation
-- =============================================================================
-- Epic: 2 - Workspace & Case Management
-- Story: WS-001 - Database Schema Extension for Workspace Management
-- Purpose: Create evidence_files table with chunking support for long legal recordings
-- Legal Requirement: Evidence organization and integrity within attorney-client privilege boundaries

-- =============================================================================
-- EVIDENCE FILES TABLE CREATION (TDD_MVP Schema Lines 453-479)
-- =============================================================================

-- Evidence files with comprehensive chunking support for long legal recordings
CREATE TABLE evidence_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workspace_id VARCHAR NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  
  -- Evidence identification  
  original_evidence_name VARCHAR NOT NULL, -- Simple filename storage only
  
  -- Chunking support (essential for legal evidence exceeding Twelve Labs limits)
  parent_evidence_id UUID REFERENCES evidence_files(id), -- NULL for original files
  is_chunk BOOLEAN DEFAULT FALSE,
  chunk_index INTEGER, -- 0, 1, 2... for this evidence file
  chunk_start_seconds INTEGER, -- Start time in original file
  total_chunks_for_evidence INTEGER, -- Total chunks from original
  
  -- Twelve Labs integration (single index per case enables cross-evidence search)
  twelve_labs_video_id VARCHAR, -- Unique ID in Twelve Labs
  twelve_labs_task_id VARCHAR,  -- Upload task ID
  processing_status VARCHAR DEFAULT 'pending', -- pending, processing, ready, failed
  
  -- Basic metadata only
  file_size BIGINT,
  total_duration_seconds INTEGER,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- =============================================================================
-- LEGAL COMPLIANCE CONSTRAINTS
-- =============================================================================

-- Ensure evidence names are meaningful for legal organization
ALTER TABLE evidence_files ADD CONSTRAINT check_evidence_name_length 
  CHECK (char_length(original_evidence_name) >= 1 AND char_length(original_evidence_name) <= 500);

-- Ensure processing status values are valid
ALTER TABLE evidence_files ADD CONSTRAINT check_processing_status 
  CHECK (processing_status IN ('pending', 'processing', 'ready', 'failed', 'error'));

-- Chunking integrity constraints
ALTER TABLE evidence_files ADD CONSTRAINT check_chunk_integrity
  CHECK (
    (is_chunk = FALSE AND parent_evidence_id IS NULL AND chunk_index IS NULL) OR
    (is_chunk = TRUE AND parent_evidence_id IS NOT NULL AND chunk_index >= 0)
  );

-- Chunk index must be within total chunks range
ALTER TABLE evidence_files ADD CONSTRAINT check_chunk_index_range
  CHECK (
    (is_chunk = FALSE) OR 
    (chunk_index >= 0 AND chunk_index < total_chunks_for_evidence)
  );

-- File size must be positive
ALTER TABLE evidence_files ADD CONSTRAINT check_file_size_positive
  CHECK (file_size IS NULL OR file_size > 0);

-- Duration must be positive
ALTER TABLE evidence_files ADD CONSTRAINT check_duration_positive
  CHECK (total_duration_seconds IS NULL OR total_duration_seconds > 0);

-- =============================================================================
-- EVIDENCE AUDIT TRIGGERS
-- =============================================================================

-- Update timestamp trigger function (reuse from workspaces)
CREATE OR REPLACE FUNCTION update_evidence_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply timestamp trigger to evidence_files
CREATE TRIGGER evidence_files_update_timestamp
    BEFORE UPDATE ON evidence_files
    FOR EACH ROW
    EXECUTE FUNCTION update_evidence_timestamp();

-- =============================================================================
-- LEGAL EVIDENCE INTEGRITY FUNCTIONS
-- =============================================================================

-- Function to validate chunking integrity for legal evidence
CREATE OR REPLACE FUNCTION validate_evidence_chunking(evidence_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  evidence_record RECORD;
  chunk_count INTEGER;
  result TEXT := '';
BEGIN
  -- Get evidence record
  SELECT * INTO evidence_record FROM evidence_files WHERE id = evidence_id;
  
  IF NOT FOUND THEN
    RETURN 'Evidence file not found';
  END IF;
  
  -- If not a parent file, return chunk info
  IF evidence_record.is_chunk = TRUE THEN
    RETURN 'Chunk ' || evidence_record.chunk_index || ' of parent evidence ' || evidence_record.parent_evidence_id;
  END IF;
  
  -- Count actual chunks
  SELECT COUNT(*) INTO chunk_count 
  FROM evidence_files 
  WHERE parent_evidence_id = evidence_id;
  
  result := 'Evidence: ' || evidence_record.original_evidence_name || chr(10);
  result := result || 'Chunks declared: ' || COALESCE(evidence_record.total_chunks_for_evidence, 0) || chr(10);
  result := result || 'Chunks found: ' || chunk_count || chr(10);
  
  IF evidence_record.total_chunks_for_evidence = chunk_count THEN
    result := result || '✅ Chunking integrity verified';
  ELSE
    result := result || '❌ Chunking integrity compromised';
  END IF;
  
  RETURN result;
END;
$$;

-- =============================================================================
-- SECURITY VALIDATION CHECKS
-- =============================================================================

-- Verify evidence_files table creation
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'evidence_files') THEN
    RAISE EXCEPTION 'CRITICAL: Evidence files table creation failed - legal evidence processing compromised';
  END IF;
  
  RAISE NOTICE 'SUCCESS: Evidence files table created with chunking support';
END $$;

-- Verify foreign key constraints
DO $$
BEGIN
  -- Check user foreign key
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name LIKE '%evidence_files_user_id_fkey%'
    AND table_name = 'evidence_files'
  ) THEN
    RAISE EXCEPTION 'CRITICAL: Evidence files user foreign key missing - data integrity compromised';
  END IF;
  
  -- Check workspace foreign key
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name LIKE '%evidence_files_workspace_id_fkey%'
    AND table_name = 'evidence_files'
  ) THEN
    RAISE EXCEPTION 'CRITICAL: Evidence files workspace foreign key missing - case isolation compromised';
  END IF;
  
  -- Check parent evidence foreign key
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name LIKE '%evidence_files_parent_evidence_id_fkey%'
    AND table_name = 'evidence_files'
  ) THEN
    RAISE EXCEPTION 'CRITICAL: Evidence files parent foreign key missing - chunking integrity compromised';
  END IF;
  
  RAISE NOTICE 'SUCCESS: Evidence files table properly linked with all foreign key constraints';
END $$;

-- =============================================================================
-- MIGRATION METADATA
-- =============================================================================

-- Insert migration record for deployment tracking
INSERT INTO _migrations (version, name, applied_at, description) 
VALUES (
  '005', 
  'create_evidence_files_table', 
  NOW(), 
  'Create evidence_files table with chunking support and workspace integration - legal evidence processing foundation'
) ON CONFLICT (version) DO NOTHING;

-- =============================================================================
-- LEGAL AUDIT TRAIL
-- =============================================================================

-- Log evidence files table creation for legal compliance tracking
DO $$
BEGIN
  RAISE NOTICE 'LEGAL AUDIT: Migration 005 applied at % - Evidence files table created for legal evidence management', NOW();
  RAISE NOTICE 'LEGAL COMPLIANCE: Chunking support enabled for long legal recordings - evidence integrity maintained';
  RAISE NOTICE 'ATTORNEY-CLIENT PRIVILEGE: Evidence files linked to workspaces for complete case isolation';
  RAISE NOTICE 'TWELVE LABS INTEGRATION: Foundation ready for video processing and cross-evidence search within cases';
END $$;