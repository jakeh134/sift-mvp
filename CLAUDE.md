# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Sift AI MVP is a specialized wrapper around Twelve Labs Video Understanding Platform designed for criminal defense attorneys. The system enables legal professionals to efficiently search, analyze, and document video evidence through AI-powered analysis while maintaining attorney-client privilege.

**Core Architecture**: Simple legal interface → Wrapper API layer → Twelve Labs Video AI → Legal database
**Reference Implementation**: Based on [Twelve Labs Security Analysis Tutorial](https://www.twelvelabs.io/blog/security-analysis)

## Tech Stack & Key Components

- **Frontend**: React with simple component architecture
- **Backend**: Node.js + Express (following Security Analysis tutorial pattern)  
- **Database**: Supabase PostgreSQL with Row Level Security (RLS)
- **AI Provider**: Twelve Labs Video Understanding Platform
  - Marengo 2.7 model for cross-evidence search
  - Pegasus 1.2 model for detailed evidence analysis
- **Deployment**: Railway (supports 20GB file uploads and FFMPEG processing)
- **Authentication**: Supabase Auth with pre-created accounts (no registration)

## Core Architecture Patterns

### Legal Workflow Architecture (Three-Domain System)
1. **Evidence Management**: File upload, FFMPEG chunking for long recordings, processing status
2. **Cross-Evidence Search**: Natural language search across all case evidence using single Twelve Labs index
3. **Focused Analysis**: Deep analysis of individual evidence files with legal prompt engineering

### Data Isolation Strategy
- **Workspace = Case**: Each legal case maps to one Twelve Labs index for cross-evidence search
- **Complete User Isolation**: Supabase RLS policies ensure attorney-client privilege compliance
- **Evidence Chunking**: Long recordings (>1 hour) automatically segmented while preserving timestamps

### Chat-Driven Interface
- **Search Tab**: Case-wide conversations stored with workspace_id only
- **Analyze Tab**: Evidence-specific conversations stored with workspace_id + video_id
- **Session Persistence**: Simple database CRUD operations, no real-time sync for MVP

## Common Development Commands

Since this is a documentation-only repository (no code yet), there are no build/test commands. The actual implementation will follow these patterns:

### When Implementation Begins
```bash
# Install dependencies (will follow Security Analysis tutorial)
npm install

# Environment setup
cp .env.example .env
# Configure: SUPABASE_URL, SUPABASE_ANON_KEY, TWELVE_LABS_API_KEY

# Development server
npm run dev

# Testing (when implemented)
npm test
npm run test:integration

# Production build
npm run build

# Database migrations (Supabase)
npx supabase migration up
```

## Database Schema Overview

### Core Tables
- **users**: Basic authentication (pre-created accounts only)
- **workspaces**: Case management (maps 1:1 with Twelve Labs indexes)  
- **evidence_files**: File tracking with chunking support for long recordings
- **chat_messages**: Simple conversation storage (user questions + AI responses)

### Critical RLS Policies
All tables implement Row Level Security to ensure complete user data isolation:
```sql
-- Example pattern used throughout
CREATE POLICY "Users can only access their own data" ON table_name
  FOR ALL USING (auth.uid() = user_id);
```

## Key Implementation Constraints

### Legal Compliance Requirements
- **Attorney-Client Privilege**: Complete data isolation between users via RLS
- **Pre-Created Accounts**: No user registration - admin-managed accounts only
- **Professional UX**: Legal-friendly error messages and professional interface
- **Evidence Integrity**: Preserve original timestamps when chunking long recordings

### Technical Boundaries
- **MVP Simplicity**: Follow Security Analysis tutorial pattern exactly
- **No Real-Time Features**: Basic page refresh for updates (MVP limitation)
- **Direct API Integration**: Minimal custom processing, maximum Twelve Labs leverage
- **20GB File Support**: Handle large legal evidence files via Railway platform

### AI Integration Patterns
- **Cross-Evidence Search**: Single API call searches all case evidence simultaneously
- **Evidence Analysis**: Context-aware legal prompt engineering for court-ready reports
- **Processing Status**: Basic async monitoring without complex queuing systems

## Epic-Based Development Structure

The project is organized into 8 epics following criminal defense workflows:

1. **Epic 1**: Authentication & User Management (foundation security)
2. **Epic 2**: Workspace/Case Management (attorney-client privilege isolation)
3. **Epic 3**: Evidence Processing (upload, chunking, Twelve Labs integration)
4. **Epic 4**: Cross-Evidence Search (natural language search across all case evidence)
5. **Epic 5**: Evidence Analysis (detailed legal analysis with AI)
6. **Epic 6**: Chat Interface (conversation persistence and professional UX)
7. **Epic 7**: Frontend UI (three-tab interface following Security Analysis pattern)
8. **Epic 8**: Deployment (Railway platform with legal compliance)

Each epic contains detailed implementation stories with specific acceptance criteria and legal compliance requirements.

## Twelve Labs Integration Guidance

### API Models Usage
- **Marengo 2.7**: Use for all search operations across evidence
- **Pegasus 1.2**: Use for detailed analysis and legal report generation
- **Index Strategy**: One index per case/workspace for cross-evidence search

### Evidence Processing Flow
1. File validation and duration check
2. FFMPEG chunking if duration > 1 hour (separate videos, not segments)
3. Parallel upload to single Twelve Labs index
4. Status monitoring with basic progress updates
5. Search/analysis availability once processing complete

### Legal Prompt Patterns
- Constitutional violation analysis (Fourth Amendment, Miranda rights)
- Timeline reconstruction with timestamp references
- Expert witness report generation
- Court-ready documentation formatting

## Error Handling Philosophy

### Legal Professional Context
Convert technical errors to legal professional language:
- "API rate limit" → "Processing temporarily unavailable - estimated wait time: 2 minutes"
- "Authentication failed" → "Session expired - please log in again to access your cases"
- "Upload failed" → "Evidence upload incomplete - please try again or contact support"

### Professional Standards
- Always provide support contact information
- Include unique error IDs for professional help
- Never expose technical stack traces to legal users
- Maintain professional tone in all user-facing messages

## Security Best Practices

### Authentication Flow
- Use Supabase Auth JWT tokens exclusively
- Implement authentication middleware on all protected routes
- Validate workspace access on every operation
- No client-side API key exposure (server-side only)

### Data Protection
- All database operations filtered by user_id via RLS
- Workspace isolation prevents cross-case access
- File uploads validated and virus-scanned
- Secure session management with appropriate token expiration

## Future Architecture Considerations

While MVP focuses on basic functionality, the architecture supports future enhancements:
- Real-time collaboration for legal teams
- Advanced export formats for court systems
- Integration with legal case management systems
- Mobile applications for field evidence review
- Advanced analytics and pattern recognition across cases

## Development Notes

- Reference the Security Analysis tutorial for all implementation patterns
- Prioritize legal compliance over technical sophistication
- Maintain simple, maintainable code for rapid iteration
- Focus on professional user experience appropriate for legal context
- All features must serve attorney-client privilege protection