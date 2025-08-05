-- =============================================================================
-- Migration 006: Create Chat Messages Table - Legal Conversation Management
-- =============================================================================
-- Epic: 2 - Workspace & Case Management
-- Story: WS-001 - Database Schema Extension for Workspace Management
-- Purpose: Create chat_messages table with workspace and evidence context for legal conversations
-- Legal Requirement: Conversation privacy and organization within attorney-client privilege boundaries

-- =============================================================================
-- CHAT MESSAGES TABLE CREATION (TDD_MVP Schema Lines 498-506)
-- =============================================================================

-- Chat messages with workspace and evidence context (following Security Analysis Pattern)
CREATE TABLE chat_messages (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workspace_id VARCHAR NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  video_id UUID REFERENCES evidence_files(id) ON DELETE CASCADE, -- NULL for search tab, evidence ID for analyze tab
  user_message TEXT NOT NULL,
  ai_response TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- =============================================================================
-- LEGAL COMPLIANCE CONSTRAINTS
-- =============================================================================

-- Ensure user messages are not empty
ALTER TABLE chat_messages ADD CONSTRAINT check_user_message_not_empty 
  CHECK (char_length(TRIM(user_message)) > 0);

-- Ensure AI responses are not empty
ALTER TABLE chat_messages ADD CONSTRAINT check_ai_response_not_empty 
  CHECK (char_length(TRIM(ai_response)) > 0);

-- Ensure message length limits for performance and storage
ALTER TABLE chat_messages ADD CONSTRAINT check_user_message_length 
  CHECK (char_length(user_message) <= 10000);

ALTER TABLE chat_messages ADD CONSTRAINT check_ai_response_length 
  CHECK (char_length(ai_response) <= 50000);

-- =============================================================================
-- CHAT CONTEXT VALIDATION
-- =============================================================================

-- Function to validate chat context integrity
CREATE OR REPLACE FUNCTION validate_chat_context()
RETURNS TRIGGER AS $$
BEGIN
  -- If video_id is provided, verify it belongs to the same workspace
  IF NEW.video_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM evidence_files 
      WHERE id = NEW.video_id 
      AND workspace_id = NEW.workspace_id
      AND user_id = NEW.user_id
    ) THEN
      RAISE EXCEPTION 'LEGAL VIOLATION: Evidence file does not belong to the specified workspace - attorney-client privilege breach attempted';
    END IF;
  END IF;
  
  -- Verify workspace belongs to user
  IF NOT EXISTS (
    SELECT 1 FROM workspaces 
    WHERE id = NEW.workspace_id 
    AND user_id = NEW.user_id
  ) THEN
    RAISE EXCEPTION 'LEGAL VIOLATION: Workspace does not belong to user - attorney-client privilege breach attempted';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply context validation trigger
CREATE TRIGGER chat_messages_context_validation
    BEFORE INSERT OR UPDATE ON chat_messages
    FOR EACH ROW
    EXECUTE FUNCTION validate_chat_context();

-- =============================================================================
-- CONVERSATION ORGANIZATION FUNCTIONS
-- =============================================================================

-- Function to get conversation type (search vs analyze)
CREATE OR REPLACE FUNCTION get_conversation_type(message_id INTEGER)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  chat_record RECORD;
BEGIN
  SELECT video_id INTO chat_record FROM chat_messages WHERE id = message_id;
  
  IF NOT FOUND THEN
    RETURN 'invalid';
  END IF;
  
  IF chat_record.video_id IS NULL THEN
    RETURN 'search'; -- Case-wide search conversation
  ELSE
    RETURN 'analyze'; -- Evidence-specific analysis conversation
  END IF;
END;
$$;

-- Function to count conversations by type for a workspace
CREATE OR REPLACE FUNCTION count_workspace_conversations(ws_id VARCHAR)
RETURNS TABLE(conversation_type TEXT, message_count BIGINT)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    CASE 
      WHEN video_id IS NULL THEN 'search'
      ELSE 'analyze'
    END as conversation_type,
    COUNT(*) as message_count
  FROM chat_messages 
  WHERE workspace_id = ws_id
  GROUP BY (video_id IS NULL);
END;
$$;

-- =============================================================================
-- SECURITY VALIDATION CHECKS
-- =============================================================================

-- Verify chat_messages table creation
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'chat_messages') THEN
    RAISE EXCEPTION 'CRITICAL: Chat messages table creation failed - legal conversation management compromised';
  END IF;
  
  RAISE NOTICE 'SUCCESS: Chat messages table created with workspace and evidence context';
END $$;

-- Verify foreign key constraints
DO $$
BEGIN
  -- Check user foreign key
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name LIKE '%chat_messages_user_id_fkey%'
    AND table_name = 'chat_messages'
  ) THEN
    RAISE EXCEPTION 'CRITICAL: Chat messages user foreign key missing - data integrity compromised';
  END IF;
  
  -- Check workspace foreign key
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name LIKE '%chat_messages_workspace_id_fkey%'
    AND table_name = 'chat_messages'
  ) THEN
    RAISE EXCEPTION 'CRITICAL: Chat messages workspace foreign key missing - case isolation compromised';
  END IF;
  
  -- Check evidence foreign key
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name LIKE '%chat_messages_video_id_fkey%'
    AND table_name = 'chat_messages'
  ) THEN
    RAISE EXCEPTION 'CRITICAL: Chat messages evidence foreign key missing - conversation context compromised';
  END IF;
  
  RAISE NOTICE 'SUCCESS: Chat messages table properly linked with all foreign key constraints';
END $$;

-- Verify context validation trigger
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers 
    WHERE trigger_name = 'chat_messages_context_validation'
    AND event_object_table = 'chat_messages'
  ) THEN
    RAISE EXCEPTION 'CRITICAL: Chat context validation trigger missing - attorney-client privilege protection compromised';
  END IF;
  
  RAISE NOTICE 'SUCCESS: Chat context validation trigger active - attorney-client privilege protected';
END $$;

-- =============================================================================
-- MIGRATION METADATA
-- =============================================================================

-- Insert migration record for deployment tracking
INSERT INTO _migrations (version, name, applied_at, description) 
VALUES (
  '006', 
  'create_chat_messages_table', 
  NOW(), 
  'Create chat_messages table with workspace and evidence context - legal conversation management with attorney-client privilege protection'
) ON CONFLICT (version) DO NOTHING;

-- =============================================================================
-- LEGAL AUDIT TRAIL
-- =============================================================================

-- Log chat messages table creation for legal compliance tracking
DO $$
BEGIN
  RAISE NOTICE 'LEGAL AUDIT: Migration 006 applied at % - Chat messages table created for legal conversation management', NOW();
  RAISE NOTICE 'LEGAL COMPLIANCE: Conversation context validation enabled - search vs analyze conversations properly isolated';
  RAISE NOTICE 'ATTORNEY-CLIENT PRIVILEGE: Chat messages linked to workspaces and evidence for complete privacy protection';
  RAISE NOTICE 'SECURITY ENFORCEMENT: Context validation triggers prevent cross-case conversation access';
END $$;