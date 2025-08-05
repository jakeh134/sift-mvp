# Epic 3: Evidence Processing & Upload - Implementation Plan

## Epic Summary

**Epic ID:** SIFT-EPIC-003  
**Total Story Points:** 15 SP  
**Implementation Duration:** Week 2 (3-week MVP sprint)  
**Success Criteria:** Production-ready evidence processing pipeline with cross-evidence search foundation  

## Story Sequence & Dependencies

### Sequential Implementation Order
```
EP-001: Backend Upload Infrastructure (5 SP)
    ↓ (Foundation for file handling)
EP-002: FFMPEG Processing Pipeline (3 SP)  
    ↓ (Video analysis capabilities)
EP-003: Twelve Labs Integration (4 SP)
    ↓ (AI processing integration)
EP-004: Frontend Upload Interface (2 SP)
    ↓ (User interface layer)
EP-005: Status Tracking & Progress (1 SP)
```

**Critical Path:** All stories are sequential dependencies - each story builds on the previous foundation.

## Story Breakdown

### EP-001: Backend Upload Infrastructure (5 SP) ⭐ FOUNDATION
**Objective:** Robust file upload service handling 2GB legal evidence files  
**Key Deliverables:**
- Express.js upload endpoints with multipart/form-data support
- File validation for legal evidence formats (MP4, AVI, MOV, MP3, WAV)
- Database integration with evidence_files table and RLS policies
- Secure temporary file handling with automatic cleanup
- Integration hooks prepared for FFMPEG and Twelve Labs processing

**Integration Points:**
- Epic 1: Authentication middleware and user context
- Epic 2: Workspace validation and RLS policy enforcement  
- Database: Evidence_files table with chunking support

### EP-002: FFMPEG Processing Pipeline (3 SP) ⭐ VIDEO PROCESSING
**Objective:** Transparent video segmentation for long legal recordings  
**Key Deliverables:**
- FFMPEG duration analysis and chunking decision logic
- Lossless 1-hour segmentation with timestamp preservation
- Parent-child evidence relationships in database
- Sequential chunk processing and temporary file cleanup
- Integration with Railway FFMPEG deployment

**Integration Points:**
- EP-001: Upload completion hooks and file path access
- Database: Parent-child chunk relationships and status tracking
- EP-003: Chunk preparation for AI processing

### EP-003: Twelve Labs Integration (4 SP) ⭐ AI PROCESSING
**Objective:** AI processing integration with cross-evidence search capability  
**Key Deliverables:**
- Twelve Labs task creation and status monitoring
- Single index strategy for all case evidence
- Support for both original files and chunked segments
- Comprehensive error handling and retry logic
- Cross-evidence search foundation

**Integration Points:**
- EP-002: Chunked evidence processing completion
- Epic 2: Workspace index management and authentication
- Database: twelve_labs_video_id and task_id tracking
- Epic 4: Cross-evidence search capability preparation

### EP-004: Frontend Upload Interface (2 SP) ⭐ USER EXPERIENCE
**Objective:** Professional evidence upload interface for legal professionals  
**Key Deliverables:**
- Drag-and-drop upload with multiple file support
- Real-time upload progress with professional styling
- Legal-friendly error handling and recovery options
- Integration with workspace context and navigation
- Professional appearance consistent with legal technology standards

**Integration Points:**
- EP-001: Backend upload APIs and authentication
- Epic 1: Authentication context and protected routes
- Epic 2: Workspace selection and case-specific uploads
- EP-005: Progress monitoring integration foundation

### EP-005: Status Tracking & Progress (1 SP) ⭐ MONITORING
**Objective:** Comprehensive progress monitoring across entire processing pipeline  
**Key Deliverables:**
- Real-time status tracking through database polling
- Progress aggregation for chunked evidence files
- Professional status messaging for legal professionals
- Error state communication with recovery guidance
- Completion notifications and workflow continuation

**Integration Points:**
- All EP-001 through EP-004: Status aggregation from all processing stages
- Database: evidence_files status tracking and chunk coordination
- Epic 4: Analysis readiness detection and navigation

## Technical Architecture Overview

### Processing Pipeline Flow
```
Legal Evidence Upload → File Validation → Duration Analysis → Chunking Decision
    ↓
[If > 1 hour] FFMPEG Segmentation → Multiple Chunks
[If ≤ 1 hour] Single File Processing
    ↓
Twelve Labs Upload (All chunks to same workspace index)
    ↓
AI Processing & Task Monitoring
    ↓
Cross-Evidence Search Ready → Epic 4 Foundation
```

### Database Integration Pattern
```sql
-- Evidence files with chunking support
evidence_files {
  id: UUID (Primary Key)
  user_id: UUID (RLS enforcement)
  workspace_id: VARCHAR (Case organization)
  parent_evidence_id: UUID (Chunking relationships)
  is_chunk: BOOLEAN
  chunk_index: INTEGER
  original_evidence_name: VARCHAR
  twelve_labs_video_id: VARCHAR
  twelve_labs_task_id: VARCHAR
  processing_status: VARCHAR (pending|processing|ready|failed)
  -- Metadata and timestamps
}
```

### API Architecture Pattern
```typescript
// Upload evidence
POST /api/workspaces/:workspaceId/evidence/upload

// Monitor processing status  
GET /api/evidence/:evidenceId/status

// Workspace evidence overview
GET /api/workspaces/:workspaceId/evidence/status
```

## LLM Implementation Strategy

### Success Factors Applied to All Stories
1. **Pre-Implementation Discovery Phase (⭐)** - 15-20 minute verification before coding
2. **Incremental Implementation Strategy** - Phase-by-phase with testing at each step
3. **Simple-First Development Philosophy** - Basic functionality before optimization
4. **Concrete Integration References** - Specific APIs, patterns, and existing code
5. **Scope Boundary Enforcement** - Clear definition of what NOT to implement

### Risk Mitigation Based on WS-003 Lessons
- **TypeScript Compilation Checks** at each phase to avoid 24 compilation errors
- **Import/Export Verification** before creating new modules  
- **Express Integration Testing** with simple examples first
- **Database Pattern Consistency** with existing RLS and transaction patterns

### Common Pitfall Prevention
- ❌ **Don't over-engineer** - Start simple, add complexity incrementally
- ❌ **Don't skip integration testing** - Verify each connection point works
- ❌ **Don't implement multiple files simultaneously** - One file at a time
- ❌ **Don't optimize prematurely** - Get basic functionality working first

## Implementation Timeline

### Week 2 Schedule (5 working days)
- **Day 1:** EP-001 Backend Upload Infrastructure (5 SP)
- **Day 2:** EP-002 FFMPEG Processing Pipeline (3 SP)  
- **Day 3:** EP-003 Twelve Labs Integration (4 SP)
- **Day 4:** EP-004 Frontend Upload Interface (2 SP)
- **Day 5:** EP-005 Status Tracking & Progress (1 SP)

### Daily Success Criteria
Each day should result in **working, tested functionality** that integrates with previous work:
- **Day 1 Complete:** Legal professionals can upload evidence files successfully
- **Day 2 Complete:** Long evidence files automatically segmented transparently  
- **Day 3 Complete:** Evidence processed by AI and indexed for search
- **Day 4 Complete:** Professional upload interface ready for user testing
- **Day 5 Complete:** Complete evidence processing pipeline with status monitoring

## Epic Completion Criteria

### Technical Validation ✅
- [ ] 2GB evidence files upload and process successfully
- [ ] Long recordings (8+ hours) automatically chunked with timestamp preservation
- [ ] All evidence uploaded to single workspace index for cross-search capability
- [ ] Professional upload interface with real-time progress tracking
- [ ] Comprehensive status monitoring throughout processing pipeline

### Business Validation ✅
- [ ] Legal professionals can upload all common evidence types efficiently
- [ ] Processing pipeline handles body camera footage, surveillance videos, interview recordings
- [ ] Cross-evidence search foundation prepared for Epic 4 implementation
- [ ] Professional user experience maintains confidence throughout processing
- [ ] Error handling provides clear guidance appropriate for legal professionals

### Integration Readiness ✅
- [ ] Epic 4 (Cross-Evidence Search) can immediately leverage processed evidence
- [ ] Evidence integrity maintained throughout chunking and AI processing
- [ ] Attorney-client privilege protected through RLS policies and workspace isolation
- [ ] Production-ready performance for legal workflow requirements
- [ ] Comprehensive error logging and monitoring for legal compliance

## Post-Epic 3 Capabilities

### Immediate Epic 4 Enablement
- **Cross-Evidence Search:** All case evidence in single Twelve Labs index
- **Natural Language Queries:** "Miranda rights warning" searches across all evidence  
- **Timestamp Preservation:** Original time references maintained through chunking
- **Multi-Source Results:** Body camera + interview + surveillance in single search

### Foundation for Legal Workflows
- **Evidence Integrity:** Transparent processing maintains legal evidence standards
- **Professional Interface:** Legal technology appearance and terminology throughout
- **Audit Trail:** Comprehensive logging for legal compliance and case documentation
- **Scalability:** Architecture supports multiple legal professionals and concurrent cases

## Epic Owner & Stakeholders

**Epic Owner:** Backend Lead + DevOps Lead  
**Stakeholders:** Legal Technology Advisor, AI Integration Lead  
**Critical Dependencies:** Epic 2 (Workspace Management), FFMPEG Setup, Railway Configuration  
**Success Metrics:** 95%+ processing success rate, cross-evidence search readiness, legal professional user satisfaction

---

**Epic 3 Status:** ✅ **READY FOR IMPLEMENTATION**  
**Confidence Level:** 95% - All architectural decisions made, dependencies mapped, LLM success strategies defined  
**Next Epic:** Epic 4 - Cross-Evidence Search (enabled by Epic 3 foundation) 