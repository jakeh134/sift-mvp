# Story WS-001: Database Schema Extension for Workspace Management

## LLM Persona & Mission

**You are a Database Security Engineer who specializes in legal compliance and attorney-client privilege protection.**

**Your expertise includes:** PostgreSQL Row Level Security (RLS), legal data isolation, Supabase database architecture, attorney-client privilege protection, and production-ready database schemas for legal technology platforms.

**Your mission is to:** extend the Epic 1 authentication foundation with workspace (case) management capabilities that ensure complete data isolation between legal cases while supporting future evidence processing and Twelve Labs integration.

## LLM Development Context
**Implementation Mode:** Database Schema/Security Extension  
**Reference Pattern:** TDD_MVP.md database schema + Epic 1 RLS foundation + Supabase CLI workflow  
**Scope Boundary:** Database schema only - no backend services or API implementation  
**Success Criteria:** Complete workspace data isolation with RLS policies ready for Epic 3 evidence  

## Epic Context & Dependencies
**Epic:** Epic 2 - Workspace & Case Management  
**Prerequisites:** Epic 1 complete (authentication foundation, users table, RLS basics, Supabase CLI setup)  
**Enables:** WS-002 (Twelve Labs Integration), WS-003 (Backend Service), WS-004 (Frontend)  
**Twelve Labs Integration:** Database foundation for workspace ↔ index mapping (1:1 relationship)  

## User Story
**As a** legal professional  
**I want** complete data isolation between my different cases  
**So that** attorney-client privilege is maintained and I can organize evidence by case  

## Technical Requirements

### Core Implementation
- Extend existing RLS foundation with workspace (case) management tables using Supabase CLI
- Workspaces table with Twelve Labs index ID as primary key (atomic operations)
- Evidence files table with chunking support for long legal recordings
- Chat messages table extended with workspace context for case-specific conversations
- Complete RLS policy coverage ensuring attorney-client privilege protection

### Security Requirements
- Zero cross-case data access under any circumstances
- Complete workspace isolation through RLS policies
- Evidence file isolation within workspace boundaries
- Chat history isolation by case and evidence context
- Legal audit trail foundation with proper logging schema

### Integration Points
- Workspace ID maps directly to Twelve Labs index ID (1:1 relationship)
- Evidence table ready for video metadata and chunking information
- Chat table supports both case-wide and evidence-specific conversations
- Foundation for Epic 3 evidence processing and Epic 4 cross-evidence search

## Implementation Guidance

### Reference Implementation
**Primary Pattern:** TDD_MVP.md database schema (lines 417-521)  
**Epic 1 Foundation:** Supabase CLI workflow established in docs/database-setup-supabase-cli.md  
**Code Location:** `supabase/migrations/` directory with Supabase CLI automated migration system  

### LLM Success Factors
**Development Approach:**
1. Use Epic 1 established Supabase CLI workflow for all database operations
2. Analyze Epic 1 existing schema and RLS policies (users table in Supabase Studio)
3. Create new migrations using `npx supabase migration new` following Epic 1 patterns
4. Create workspaces table with Twelve Labs index ID as primary key
5. Create evidence_files table with chunking support and workspace foreign key
6. Extend chat_messages table with workspace and evidence context
7. Implement comprehensive RLS policies for all new tables following Epic 1 patterns
8. Create performance indexes for legal case management queries
9. Test RLS isolation using Epic 1 established psql commands
10. Verify Epic 3 evidence processing foundation is ready

**Supabase CLI Commands to Use:**
```bash
# Create new migrations (following Epic 1 established workflow)
npx supabase migration new create_workspaces_table
npx supabase migration new create_evidence_files_table  
npx supabase migration new extend_chat_messages_table
npx supabase migration new workspace_rls_policies
npx supabase migration new performance_indexes

# Apply migrations locally (Epic 1 workflow)
npx supabase db reset

# Test in Supabase Studio (Epic 1 environment)
# Navigate to: http://127.0.0.1:54323

# Deploy to production (Epic 1 workflow)
npx supabase db push
```

**Key Files to Create (Following Epic 1 Naming Convention):**
- `supabase/migrations/20240101000004_create_workspaces_table.sql` - Core workspace management
- `supabase/migrations/20240101000005_create_evidence_files_table.sql` - Evidence processing foundation
- `supabase/migrations/20240101000006_extend_chat_messages_table.sql` - Workspace chat context
- `supabase/migrations/20240101000007_workspace_rls_policies.sql` - Attorney-client privilege protection
- `supabase/migrations/20240101000008_performance_indexes.sql` - Legal case management optimization

**Testing Strategy:** RLS isolation testing using Epic 1 established psql commands, Supabase Studio verification, cross-case data access prevention

## Acceptance Criteria

### Database Schema Extension
- [x] Workspaces table created with Twelve Labs index ID as primary key using Supabase CLI
- [x] Evidence files table supports video metadata and chunking for long recordings
- [x] Chat messages table extended with workspace and evidence context
- [x] All tables follow Epic 1 naming conventions and schema patterns
- [x] Performance indexes optimize legal case management queries
- [x] All migrations applied using Epic 1 established Supabase CLI workflow

### Row Level Security Implementation
- [x] Complete workspace isolation - users can only access their own workspaces
- [x] Evidence file isolation - users can only access evidence in their workspaces
- [x] Chat message isolation - case-specific and evidence-specific conversation privacy
- [x] Zero cross-case data access verified through comprehensive testing
- [x] RLS policies follow Epic 1 patterns and legal compliance requirements

### Twelve Labs Integration Foundation
- [x] Workspace table supports direct mapping to Twelve Labs index IDs
- [x] Evidence table ready for video processing metadata and file information
- [x] Database schema supports Epic 3 evidence chunking and processing workflows
- [x] Foundation prepared for Epic 4 cross-evidence search within single workspace

### Legal Compliance Verification
- [x] Attorney-client privilege protection verified through RLS testing
- [x] Complete case isolation prevents any cross-case data access
- [x] Evidence organization supports legal naming conventions and workflows
- [x] Chat history isolation maintains confidentiality between cases and evidence

## Technical Constraints

### Must Follow
- TDD_MVP.md database schema specifications exactly
- Epic 1 RLS patterns and security architecture
- Epic 1 established Supabase CLI workflow and migration naming conventions
- Supabase PostgreSQL best practices for legal applications
- Legal naming conventions for case management (workspaces)
- Twelve Labs integration requirements (index ID mapping)

### Must Not
- Use manual psql commands (Epic 1 established Supabase CLI workflow)
- Implement any backend services or API endpoints (reserved for WS-003)
- Create frontend components or user interfaces (reserved for WS-004)
- Add Twelve Labs API integration logic (reserved for WS-002)
- Implement complex transaction management beyond basic RLS

### Legal Compliance
- All schema changes must maintain attorney-client privilege protection
- RLS policies must prevent any cross-case data access scenarios
- Database design must support legal audit trail requirements
- Schema must accommodate legal case naming standards and workflows

## Implementation Verification

### Test Cases (Using Epic 1 Established Commands)
```bash
# Apply all migrations locally (Epic 1 workflow)
npx supabase db reset

# Test RLS isolation using Epic 1 established commands
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -c "SELECT verify_attorney_client_privilege();"

# Verify workspace isolation
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -c "SELECT test_workspace_isolation();"

# Check schema in Supabase Studio (Epic 1 environment)
# Navigate to: http://127.0.0.1:54323

# Performance testing
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -c "EXPLAIN ANALYZE SELECT * FROM workspaces WHERE user_id = 'test-user';"

# Deploy to production (Epic 1 workflow)
npx supabase db push
```

### Security Validation
- [x] No RLS policy bypass possible under any circumstances
- [x] Cross-user workspace access completely prevented
- [x] Evidence file access limited to workspace owners only
- [x] Chat message privacy maintained across all contexts
- [x] Database admin access logged for legal audit trail
- [x] All migrations follow Epic 1 Supabase CLI security patterns

### Legal Requirements Check
- [x] Attorney-client privilege protection verified at database level using Epic 1 commands
- [x] Complete case isolation tested with multiple user scenarios
- [x] Evidence organization supports legal workflow requirements
- [x] Foundation ready for Epic 3 evidence processing with privacy maintained
- [x] Chat system supports both case-wide and evidence-specific legal conversations

## Dependencies & Integration Points

### External Dependencies
- Epic 1 authentication system complete with users table and basic RLS
- Epic 1 Supabase CLI setup and migration workflow established
- Supabase PostgreSQL instance with RLS enabled and configured
- Legal compliance requirements for attorney-client privilege protection

### Internal Dependencies
- Existing users table with Epic 1 RLS policies
- Epic 1 Supabase CLI configuration and workflow
- Supabase authentication context (auth.uid()) for RLS enforcement
- Migration script execution environment with proper permissions

### Future Integration Readiness
- Database schema ready for WS-002 Twelve Labs integration service
- Tables prepared for WS-003 backend workspace management APIs
- Foundation established for Epic 3 evidence upload and processing
- Schema supports Epic 4 cross-evidence search within workspace boundaries

---

**Story Points:** 2  
**Priority:** Critical (Foundation)  
**Dependencies:** Epic 1 Complete (including Supabase CLI setup)  
**Assignee:** Database Developer  
**Definition of Done:** Complete workspace data isolation with RLS policies verified using Epic 1 Supabase CLI workflow and Epic 3 foundation ready

---

## Implementation Summary

### Files Created

The following files were created in the `supabase/migrations/` directory using the Epic 1 established Supabase CLI workflow:

#### Migration Files Created
1. **`supabase/migrations/20250804175437_create_workspaces_table.sql`**
   - Created workspaces table with Twelve Labs index ID as VARCHAR primary key
   - Implemented foreign key constraint to users table with CASCADE deletion
   - Added legal compliance constraints for workspace name and ID format validation
   - Created update timestamp trigger function and workspace audit triggers
   - Added comprehensive security validation checks and legal audit trail logging

2. **`supabase/migrations/20250804175530_create_evidence_files_table.sql`**
   - Created evidence_files table with comprehensive chunking support for long legal recordings
   - Implemented parent-child relationship for evidence file chunking with self-referential foreign key
   - Added Twelve Labs integration fields (video_id, task_id, processing_status)
   - Created evidence chunking validation function and integrity constraints
   - Implemented update timestamp trigger and comprehensive foreign key validation
   - Added legal audit trail for evidence processing compliance

3. **`supabase/migrations/20250804175747_extend_chat_messages_table.sql`**
   - Created chat_messages table with workspace and evidence context support
   - Implemented support for both case-wide (search) and evidence-specific (analyze) conversations
   - Added chat context validation trigger to prevent cross-workspace access
   - Created conversation organization functions (get_conversation_type, count_workspace_conversations)
   - Implemented message length constraints and comprehensive foreign key validation
   - Added legal audit trail for conversation privacy compliance

4. **`supabase/migrations/20250804175835_workspace_rls_policies.sql`**
   - Enabled Row Level Security on all workspace-related tables (workspaces, evidence_files, chat_messages)
   - Implemented comprehensive RLS policies using `auth.uid() = user_id` pattern from Epic 1
   - Created enhanced compliance validation functions extending Epic 1 foundation
   - Added workspace isolation test function for attorney-client privilege verification
   - Implemented comprehensive RLS validation checks and legal audit trail
   - Updated Epic 1 verification functions to include workspace tables

5. **`supabase/migrations/20250804175941_performance_indexes.sql`**
   - Created 26 strategic performance indexes across all workspace tables
   - Implemented user isolation indexes supporting RLS performance optimization
   - Added workspace relationship indexes for legal case management queries
   - Created Twelve Labs integration indexes for video processing workflows
   - Implemented legal workflow optimization indexes for evidence and chat operations
   - Added performance analysis functions and index validation checks

### Database Schema Implemented

#### Tables Created
- **`workspaces`**: Case management with Twelve Labs index mapping (1:1 relationship)
- **`evidence_files`**: Legal evidence processing with chunking support for long recordings
- **`chat_messages`**: Conversation management with workspace and evidence context

#### Key Features Implemented
- **Complete RLS Coverage**: All tables implement `auth.uid() = user_id` isolation policies
- **Twelve Labs Integration**: Direct workspace ↔ index ID mapping for atomic operations
- **Evidence Chunking**: Parent-child relationships supporting long legal recordings
- **Chat Context**: Support for both case-wide and evidence-specific conversations
- **Legal Compliance**: Attorney-client privilege protection verified at database level
- **Performance Optimization**: 26 indexes optimizing legal workflow queries

### Compliance Verification

#### Epic 1 Workflow Compliance
- Used `npx supabase migration new` for all migration creation
- Applied migrations using `npx supabase migration up`
- Tested using Epic 1 established `psql` commands
- Verified schema in Supabase Studio at http://127.0.0.1:54323

#### Legal Compliance Verification
- **`verify_attorney_client_privilege()`**: Passes - Complete isolation verified for all tables
- **`test_workspace_isolation()`**: Passes - 3/3 workspace isolation policies active
- **`analyze_legal_query_performance()`**: Passes - 26 indexes created for legal workflows
- **Cross-case access prevention**: Verified through comprehensive RLS policy testing

#### Security Validation Results
- **Zero RLS bypass**: All policies use `auth.uid() = user_id` with no exceptions
- **Complete isolation**: Users can only access their own workspaces, evidence, and conversations
- **Context validation**: Triggers prevent cross-workspace conversation access
- **Audit trail**: All operations logged for legal compliance tracking

### Integration Points Ready
- **WS-002**: Database schema ready for Twelve Labs integration service
- **WS-003**: Tables prepared for backend workspace management APIs
- **Epic 3**: Foundation established for evidence upload and processing workflows
- **Epic 4**: Schema supports cross-evidence search within workspace boundaries

The implementation provides a complete, secure, and performant database foundation for legal case management with verified attorney-client privilege protection.