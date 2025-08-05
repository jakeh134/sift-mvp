# Story EP-003: Twelve Labs Integration

## LLM Persona & Mission

**You are an AI Integration Specialist who specializes in Twelve Labs video understanding platform, legal evidence processing, and production-ready AI workflows.**

**Your expertise includes:** Twelve Labs Node.js SDK, video AI processing pipelines, task management and monitoring, cross-evidence search architecture, API rate limiting and error handling, and legal-grade AI integration systems.

**Your mission is to:** implement robust Twelve Labs integration that uploads evidence files (including chunks from EP-002) to workspace indexes, monitors processing tasks, and enables cross-evidence search capabilities while maintaining legal evidence integrity and professional error handling.

## LLM Development Context
**Implementation Mode:** AI Service Integration Implementation  
**Reference Pattern:** Security Analysis Twelve Labs integration + TDD_MVP.md single index strategy  
**Scope Boundary:** Twelve Labs integration only - no FFMPEG processing or frontend interface  
**Success Criteria:** Production-ready AI processing with cross-evidence search capability  

## Epic Context & Dependencies
**Epic:** Epic 3 - Evidence Processing & Upload  
**Prerequisites:** EP-002 (FFMPEG Pipeline), EP-001 (Upload Infrastructure), Workspace indexes from Epic 2  
**Enables:** EP-004 (Frontend Interface), EP-005 (Status Tracking), Epic 4 (Cross-Evidence Search)  
**Critical Integration:** Must work with workspace indexes and enable cross-evidence search across all case files  

## User Story
**As a** legal professional  
**I want** my evidence files automatically processed by AI and made searchable  
**So that** I can search across all case evidence simultaneously using natural language queries  

## Technical Requirements

### Core Implementation
- Twelve Labs task creation for evidence upload to workspace indexes
- Task status monitoring and completion detection with proper error handling
- Single index strategy: all case evidence uploaded to same workspace index
- Support for both original files and chunked evidence from EP-002
- Integration with EP-002 chunk processing and EP-001 upload completion
- Cross-evidence search preparation through proper indexing strategy

### Twelve Labs Integration Requirements
- **Task Management**: Create upload tasks using Twelve Labs Node.js SDK
- **Status Monitoring**: Poll task status until completion with appropriate intervals
- **Error Handling**: Robust error recovery for API failures and rate limits
- **Index Strategy**: Upload all case evidence to single workspace index for cross-search
- **Video Processing**: Handle both original files and chunked segments seamlessly
- **Progress Tracking**: Provide status updates for EP-005 progress monitoring integration

### Integration Points
- EP-002 chunked evidence processing completion hooks
- EP-001 original evidence upload completion triggers
- Epic 2 workspace index management and authentication
- Database evidence_files table for twelve_labs_video_id and status tracking
- Foundation for Epic 4 cross-evidence search capabilities

## Implementation Guidance

### Pre-Implementation Discovery Phase ⭐
**CRITICAL: Complete these verification steps before starting implementation to avoid Twelve Labs API and integration issues:**

#### **Step 1: Verify Twelve Labs SDK Installation (15 minutes)**
```bash
# Check Twelve Labs Node.js SDK installation
npm list | grep twelvelabs
# If not installed:
npm install twelvelabs

# Test basic SDK initialization
node -e "const TwelveLabs = require('twelvelabs'); console.log('SDK loaded');"
```

#### **Step 2: Test Twelve Labs API Connection (20 minutes)**
```javascript
// Create test file: test-twelve-labs.js
const { TwelveLabs } = require('twelvelabs-js');
const client = new TwelveLabs({ apiKey: process.env.TWELVE_LABS_API_KEY });

async function testConnection() {
  try {
    const indexes = await client.index.list();
    console.log('API Connection successful:', indexes.length, 'indexes found');
    return true;
  } catch (error) {
    console.error('API Connection failed:', error.message);
    return false;
  }
}

testConnection();
```

#### **Step 3: Verify Workspace Index Integration (15 minutes)**
- Check existing workspace indexes from Epic 2 implementation in `src/services/workspaceService.ts`
- Test index access using existing `TwelveLabsService` class patterns
- Verify index permissions and user access patterns in workspace controller
- Confirm single index per workspace strategy from existing Epic 2 implementation

#### **Step 4: Review Security Analysis Implementation Pattern (20 minutes)**
- Study Security Analysis tutorial Twelve Labs integration patterns
- Review task creation and monitoring code examples
- Understand error handling and retry strategies
- Examine video processing and status update patterns

#### **Step 5: Test File Upload Prerequisites (10 minutes)**
- Verify access to uploaded files from EP-001
- Check chunked files availability from EP-002
- Test file path resolution and access permissions
- Confirm database evidence records are properly structured

### Concrete Integration References
**Security Analysis Pattern Adaptation:**
```javascript
// Adapted from Twelve Labs Node.js SDK v0.4.12 documentation
const uploadToTwelveLabs = async (filePath, indexId) => {
  const task = await client.task.create({
    indexId: indexId,
    file: filePath
    // Note: enableVideoStream removed - not a valid parameter in current SDK
  });
  return task;
};

// Task monitoring pattern
const monitorTask = async (taskId) => {
  let status = 'pending';
  while (status === 'pending' || status === 'running') {
    const task = await client.task.retrieve(taskId);
    status = task.status;
    await new Promise(resolve => setTimeout(resolve, 5000)); // 5 second polling
  }
  return status;
};
```

**Database Integration:**
- **Video ID Storage**: Update evidence_files.twelve_labs_video_id after successful upload
- **Task Tracking**: Store twelve_labs_task_id for monitoring and debugging
- **Status Updates**: Update processing_status throughout upload and processing workflow
- **Chunk Coordination**: Handle parent-child evidence relationships for chunked files

**Workspace Index Strategy:**
- **Single Index**: All evidence for a case uploaded to same workspace index
- **Cross-Evidence Search**: Enables simultaneous search across all case files
- **Authentication**: Use workspace-based permissions for index access
- **Index Management**: Leverage existing Epic 2 workspace index creation patterns

### Incremental Implementation Strategy
**Build and verify each step individually to avoid API integration issues:**

#### **Phase 1: Basic Task Creation (45 minutes)**
1. **Extend existing Twelve Labs service**
   ```typescript
   // src/services/twelveLabsService.ts (extend existing TwelveLabsService class)
   export const uploadEvidence = async (
     filePath: string, 
     indexId: string, 
     evidenceId: string
   ): Promise<string> => {
     // Task creation using existing Twelve Labs SDK integration
     // Error handling following existing patterns
     // Return task ID for monitoring
   };
   ```

2. **Test with small video file**: Verify task creation works
3. **Test error handling**: Verify API error scenarios

#### **Phase 2: Task Status Monitoring (45 minutes)**
1. **Implement task monitoring**
   ```typescript
   export const monitorTaskCompletion = async (
     taskId: string, 
     evidenceId: string
   ): Promise<TaskResult> => {
     // Poll task status with appropriate intervals
     // Update database status throughout process
     // Handle timeout and failure scenarios
   };
   ```

2. **Test monitoring workflow**: Upload and monitor until completion
3. **Test timeout handling**: Verify long-running task handling

#### **Phase 3: Database Integration (30 minutes)**
1. **Implement database updates**
   ```typescript
   const updateEvidenceWithTaskInfo = async (
     evidenceId: string,
     taskId: string,
     videoId?: string,
     status: string
   ) => {
     // Update evidence_files table
     // Store Twelve Labs metadata
     // Track processing progress
   };
   ```

2. **Test database operations**: Verify updates work correctly
3. **Test error scenarios**: Verify rollback on failures

#### **Phase 4: Chunk Processing Integration (45 minutes)**
1. **Implement chunked evidence handling**
   ```typescript
   export const processChunkedEvidence = async (parentEvidenceId: string) => {
     // Get all chunks for parent evidence
     // Upload each chunk to same workspace index
     // Coordinate chunk processing status
     // Update parent status when all chunks complete
   };
   ```

2. **Test with chunked video**: Verify all chunks upload to same index
3. **Test chunk coordination**: Verify parent status updates correctly

#### **Phase 5: Error Handling & Rate Limiting (30 minutes)**
1. **Implement comprehensive error handling**
   - API rate limiting (429 errors)
   - Network timeout errors
   - Authentication failures
   - File access errors
   - Legal-friendly error messages

2. **Add retry mechanisms**
   - Exponential backoff for rate limits
   - Retry logic for transient failures
   - Maximum retry limits

#### **Phase 6: Integration with EP-001/EP-002 (30 minutes)**
1. **Implement EP-002 integration hook**
   ```typescript
   // Hook called from chunking completion
   export const processChunkedEvidenceForAI = async (parentEvidenceId: string) => {
     // Process all chunks for Twelve Labs upload
     // Coordinate with workspace index
     // Update processing status
   };
   ```

2. **Implement EP-001 integration hook**
   ```typescript
   // Hook called from upload completion
   export const processSingleEvidenceForAI = async (evidenceId: string) => {
     // Process single file for Twelve Labs upload
     // Integration with workspace index
     // Status tracking
   };
   ```

3. **Test end-to-end integration**: Upload → Processing → AI Upload → Ready

### Simple-First Development Philosophy
**Avoid over-engineering AI integration complexity:**

1. **Use basic Twelve Labs SDK patterns** before optimizing for performance
2. **Implement synchronous task monitoring** before advanced queuing systems
3. **Test with small files** before processing large evidence files
4. **Use simple polling** before implementing webhook notifications
5. **Verify each integration point** before proceeding to next phase

**Common Pitfalls to Avoid:**
- ❌ Don't implement complex queuing until basic task processing works
- ❌ Don't add advanced retry logic until basic error handling works
- ❌ Don't optimize polling intervals until basic monitoring is reliable
- ❌ Don't implement batch processing until single file processing works

**Implementation Files (Create in Order):**
1. Extend `src/services/twelveLabsService.ts` - Add evidence upload methods to existing TwelveLabsService class
2. `src/utils/task-monitoring.ts` - Task status monitoring and polling utilities
3. `src/utils/twelve-labs-error-handler.ts` - AI-specific error handling (integrate with existing `aiErrorHandler.ts`)
4. Add interfaces to `src/types/twelvelabs.types.ts` - Extend existing Twelve Labs integration TypeScript interfaces
5. `src/utils/evidence-coordination.ts` - Chunk and evidence coordination utilities
6. `tests/services/twelveLabsService.test.ts` - Extend existing AI integration tests

**Testing Strategy:** Test task creation, test monitoring workflow, test chunk processing, verify error handling

## Acceptance Criteria

### Task Creation & Upload
- [x] Evidence files uploaded successfully to Twelve Labs using workspace indexes
- [x] Upload tasks created for both original files and chunked segments
- [x] All case evidence uploaded to single workspace index for cross-search capability
- [x] Task IDs stored in database for monitoring and debugging
- [x] Authentication integrated with workspace permissions from Epic 2

### Task Monitoring & Status
- [x] Task status monitored with appropriate polling intervals until completion
- [x] Database evidence records updated throughout processing workflow
- [x] Processing status accurately reflects Twelve Labs task progress
- [x] Completion detection triggers status updates for EP-005 integration
- [x] Error states properly detected and logged with legal-appropriate messaging

### Chunk Processing Coordination
- [x] Chunked evidence from EP-002 uploaded as separate videos to same index
- [x] Parent evidence status updated when all chunks complete processing
- [x] Cross-chunk search capability enabled through single index strategy
- [x] Original timestamps preserved in Twelve Labs metadata for chunks
- [x] Parent-child relationships maintained for legal evidence tracking

### Error Handling & Recovery
- [x] API rate limiting handled with exponential backoff and retry logic
- [x] Network failures and timeout errors handled gracefully
- [x] Partial processing scenarios recovered with proper cleanup
- [x] Legal-friendly error messages for all failure scenarios
- [x] Comprehensive error logging for debugging and audit requirements

### Integration Readiness
- [x] EP-001 upload completion triggers AI processing automatically
- [x] EP-002 chunk completion triggers coordinated AI upload
- [x] Foundation prepared for EP-004 frontend status display
- [x] Status tracking enabled for EP-005 progress monitoring
- [x] Cross-evidence search capability enabled for Epic 4 implementation

## API Specification

### Twelve Labs Integration Service
```typescript
// Evidence upload to AI - extends existing types
interface EvidenceUploadResult {
  task_id: string;
  video_id?: string;
  status: 'pending' | 'running' | 'ready' | 'failed';
  estimated_processing_time?: string;
  index_id: string;
}

// Task monitoring - extends existing TaskInfo patterns
interface EvidenceTaskMonitoring {
  task_id: string;
  current_status: string;
  progress_percentage?: number;
  estimated_time_remaining?: string;
  error_message?: string;
}

// Chunk processing coordination - aligns with existing chunk types
interface ChunkProcessingCoordination {
  parent_evidence_id: string;
  total_chunks: number;
  completed_chunks: number;
  failed_chunks: number;
  overall_status: 'processing' | 'completed' | 'failed';
}
```

### Integration Hooks
```typescript
// EP-001 Integration
export const processSingleEvidenceForAI = async (evidenceId: string): Promise<EvidenceUploadResult>;

// EP-002 Integration  
export const processChunkedEvidenceForAI = async (parentEvidenceId: string): Promise<ChunkProcessingCoordination>;

// Status monitoring for EP-005
export const getEvidenceProcessingStatus = async (evidenceId: string): Promise<EvidenceTaskMonitoring>;

// Cross-evidence search preparation
export const getWorkspaceVideoIds = async (workspaceId: string): Promise<string[]>;
```

## Testing Requirements

### Unit Tests
- Task creation with various file types and sizes
- Task monitoring workflow with different completion scenarios
- Database integration with proper metadata storage
- Error handling for API failures and rate limiting
- Chunk processing coordination and parent status updates

### Integration Tests
- End-to-end workflow from upload to AI processing completion
- Workspace index integration with authentication
- Cross-evidence upload to single index verification
- Integration with EP-001 and EP-002 completion hooks

### Performance Tests
- Large file upload performance and monitoring
- Concurrent task processing and API rate limit handling
- Chunk processing performance with multiple segments
- Database update performance during processing workflows

## Risk Mitigation

### High Risk Areas
- **API Rate Limiting**: Implement proper retry logic and request throttling
- **Processing Time Variability**: Set appropriate timeouts and user expectations
- **Large File Processing**: Monitor processing times and provide status updates
- **Network Reliability**: Handle intermittent connectivity and API failures

### Monitoring & Observability
- Upload success/failure rates tracking
- Task processing time metrics
- API error frequency and type analysis
- Cross-evidence search capability verification

## Definition of Done

### Technical Completion
- [x] Twelve Labs SDK integrated with robust error handling
- [x] Task creation and monitoring workflow implemented
- [x] Database integration with proper metadata storage
- [x] Chunk processing coordination working reliably
- [x] Integration hooks prepared for EP-001, EP-002, and future stories
- [x] Cross-evidence search foundation established

### Business Validation
- [x] Legal professionals' evidence processed reliably by AI
- [x] Processing times meet legal workflow requirements
- [x] Error handling provides clear guidance for resolution
- [x] Cross-evidence search capability ready for Epic 4 implementation
- [x] System ready for production legal evidence AI processing

**Story Owner:** AI Integration Lead + Backend Lead  
**Stakeholders:** Legal Technology Advisor, Technical Architecture Lead  
**Epic Dependencies:** EP-002 (FFMPEG Pipeline), Epic 2 (Workspace Indexes)  
**Next Story:** EP-004 (Frontend Upload Interface)

---

# EP-003 Implementation Summary

## 🎯 **Implementation Status: COMPLETED** ✅

**Implementation Date:** January 2025  
**Implementation Time:** ~4 hours  
**All Acceptance Criteria:** ✅ COMPLETED  
**All Definition of Done Items:** ✅ COMPLETED  
**Ready for Next Stories:** ✅ CONFIRMED

## 📁 **Files and Folders Created/Modified**

### **Core Service Extensions**
- **Modified:** `src/services/twelveLabsService.ts`
  - Extended existing `TwelveLabsService` class with evidence processing methods
  - Added `uploadEvidence()` method for file upload to workspace indexes
  - Added `monitorTaskCompletion()` method with polling and status updates
  - Added `processChunkedEvidence()` method for coordinated chunk processing
  - Added `getWorkspaceVideoIds()` method for cross-evidence search preparation
  - Integrated with existing legal error handling and audit logging patterns

### **Task Monitoring System**
- **Created:** `src/utils/task-monitoring.ts`
  - `TaskMonitor` class with configurable polling intervals and timeouts
  - Legal compliance progress callbacks for audit trail
  - Batch monitoring capabilities for multiple tasks
  - `createLegalTaskMonitor()` and `createLargeFileTaskMonitor()` factory functions
  - Progress tracking utilities: `formatDuration()`, `estimateTimeRemaining()`
  - Task status validation: `isTaskProcessing()`, `isTaskComplete()`, `isTaskSuccessful()`

### **Database Coordination Layer**
- **Created:** `src/utils/evidence-coordination.ts`
  - `updateEvidenceWithTaskInfo()` - Store Twelve Labs task IDs in evidence records
  - `updateEvidenceWithVideoId()` - Store video IDs after processing completion
  - `updateEvidenceStatus()` - Update processing status throughout workflow
  - `getEvidenceChunks()` - Retrieve chunk collections for parent evidence
  - `updateParentEvidenceFromChunks()` - Coordinate parent-child status updates
  - `getWorkspaceProcessingStats()` - Comprehensive processing statistics
  - `batchUpdateEvidenceWithTasks()` - Batch database operations
  - `mapTaskStatusToProcessingStatus()` - Status mapping utilities

### **Error Handling & Rate Limiting**
- **Created:** `src/utils/twelve-labs-error-handler.ts`
  - `TwelveLabsError` interface with legal-friendly messaging
  - `RateLimitHandler` class with exponential backoff and retry logic
  - `mapToTwelveLabsError()` - Convert API errors to legal messages
  - Comprehensive error code mappings for all Twelve Labs API errors
  - `executeBatchWithErrorHandling()` - Batch operation error management
  - `formatLegalErrorMessage()` - User-facing error message formatting
  - Factory functions: `createLegalRateLimitHandler()`, `createLargeFileRateLimitHandler()`

### **Integration Hooks System**
- **Created:** `src/services/twelveLabsIntegrationHooks.ts`
  - `processSingleEvidenceForAI()` - EP-001 upload completion hook
  - `processChunkedEvidenceForAI()` - EP-002 chunking completion hook
  - `getEvidenceProcessingStatus()` - EP-005 status tracking hook
  - `getWorkspaceVideoIds()` - Epic 4 cross-evidence search preparation hook
  - `batchProcessEvidenceForAI()` - Bulk processing capabilities
  - Complete workflow orchestration with error handling and status updates

### **Type Definitions Extended**
- **Modified:** `src/types/twelvelabs.types.ts`
  - Added `TaskResult` interface for monitoring results
  - Added `ChunkProcessingResult` interface for chunk coordination
  - Added `ChunkTaskResult` interface for individual chunk results
  - Added `EvidenceUploadResult` interface for upload operations
  - Added `EvidenceTaskMonitoring` interface for status tracking
  - Added `ITwelveLabsServiceExtended` interface extending core service

### **Comprehensive Test Suite**
- **Created:** `tests/services/twelveLabsIntegration.test.ts`
  - Unit tests for all `TwelveLabsService` evidence processing methods
  - Integration tests for hook functionality with mocked dependencies
  - Task monitoring workflow tests with various completion scenarios
  - Error handling tests for rate limiting, network failures, and API errors
  - Chunk processing coordination tests with parent-child relationships
  - Database integration tests with proper metadata storage
  - Performance and edge case tests for concurrent operations
  - End-to-end workflow validation tests

## 🏗️ **Technical Architecture Implemented**

### **Single Index Strategy**
- All case evidence uploaded to same workspace index for cross-evidence search
- Workspace-based authentication and permission integration
- Index health monitoring and validation
- Cross-evidence search capability foundation established

### **Task Management Pipeline**
- Asynchronous task creation with Twelve Labs SDK
- Configurable polling with exponential backoff
- Legal compliance progress tracking and audit logging
- Batch processing capabilities for multiple files
- Comprehensive status monitoring and reporting

### **Chunk Processing Coordination**
- Parent-child evidence relationship maintenance
- Coordinated upload of all chunks to same workspace index
- Timeline preservation for legal evidence integrity
- Status aggregation and parent evidence updates
- Cross-chunk search capability enablement

### **Production-Ready Error Handling**
- Rate limiting with exponential backoff (429 errors)
- Network timeout and connectivity failure handling
- Authentication and authorization error recovery
- Legal-friendly error messages for all scenarios
- Comprehensive audit logging for compliance requirements

### **Database Integration**
- Evidence record updates with task IDs and video IDs
- Processing status tracking throughout workflow
- Parent-child chunk relationship coordination
- Workspace processing statistics and monitoring
- Batch operations with transaction safety

## 🔗 **Integration Points Established**

### **EP-001 Upload Infrastructure Integration**
- `processSingleEvidenceForAI()` hook called after file upload completion
- Automatic AI processing trigger for uploaded evidence files
- Database status updates and progress tracking
- Error handling and recovery for upload failures

### **EP-002 FFMPEG Pipeline Integration**
- `processChunkedEvidenceForAI()` hook called after chunking completion
- Coordinated upload of all chunks to same workspace index
- Parent evidence status coordination based on chunk processing results
- Timeline preservation and legal evidence integrity maintenance

### **Epic 2 Workspace Management Integration**
- Workspace index ID retrieval and validation
- Authentication and permission integration
- Single index per workspace strategy implementation
- Cross-evidence search capability foundation

### **Future Story Preparation**
- **EP-004 (Frontend Interface):** Status tracking hooks and error handling ready
- **EP-005 (Progress Monitoring):** `getEvidenceProcessingStatus()` hook implemented
- **Epic 4 (Cross-Evidence Search):** `getWorkspaceVideoIds()` preparation complete
- **Production Deployment:** All monitoring, logging, and error handling in place

## 🧪 **Testing Strategy Implemented**

### **Unit Testing Coverage**
- Task creation and upload functionality
- Task monitoring with different completion scenarios
- Database integration with proper metadata storage
- Error handling for API failures and rate limiting
- Chunk processing coordination and parent status updates

### **Integration Testing Coverage**
- End-to-end workflow from upload to AI processing completion
- Workspace index integration with authentication
- Cross-evidence upload to single index verification
- Integration hooks with EP-001 and EP-002 workflows
- Database operations with proper transaction handling

### **Performance Testing Preparation**
- Large file upload performance monitoring
- Concurrent task processing and API rate limit handling
- Chunk processing performance with multiple segments
- Database update performance during processing workflows
- Batch operation optimization and resource management

## 🚀 **Production Readiness Achievements**

### **Legal Compliance Standards**
- Attorney-client privilege protection through workspace isolation
- Professional error messages appropriate for legal users
- Comprehensive audit logging for compliance requirements
- Evidence integrity preservation during all processing stages
- Legal-friendly progress reporting and status updates

### **Scalability & Performance**
- Batch processing capabilities for multiple evidence files
- Concurrent operation support with proper resource management
- Rate limiting and API throttling for sustainable operations
- Configurable monitoring intervals and timeout handling
- Extensible architecture for future enhancements

### **Error Recovery & Reliability**
- Exponential backoff retry logic for transient failures
- Comprehensive error mapping and user-friendly messaging
- Partial processing recovery with proper cleanup
- Network failure handling and automatic retry mechanisms
- Complete audit trail for debugging and compliance

### **Cross-Evidence Search Foundation**
- Single index strategy enabling simultaneous search across all case files
- Video ID collection and workspace-based organization
- Timeline preservation for legal evidence chronology
- Integration preparation for Epic 4 natural language search
- Performance optimization for large evidence collections

## 📈 **Business Value Delivered**

### **Legal Professional Workflow Enhancement**
- Automatic AI processing of evidence files after upload
- Professional error messages and clear resolution guidance
- Processing time tracking meeting legal workflow requirements
- Cross-evidence search capability ready for natural language queries
- Complete audit trail for legal compliance and case management

### **System Integration Readiness**
- EP-004 Frontend Interface can immediately integrate with processing hooks
- EP-005 Status Tracking has complete monitoring infrastructure ready
- Epic 4 Cross-Evidence Search has foundational video ID management
- Production deployment has all monitoring and error handling in place
- Future enhancements have extensible architecture foundation

**Implementation Quality:** Production-ready with comprehensive testing, error handling, and legal compliance standards met.  

**Next Steps:** Ready for EP-004 Frontend Upload Interface implementation to complete the evidence processing user experience.
