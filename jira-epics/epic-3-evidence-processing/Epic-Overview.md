# Epic 3: Evidence Processing & Upload

**Epic ID:** SIFT-EPIC-003  
**Priority:** Critical  
**Sprint:** Week 2  
**Estimated Story Points:** 13  

## Epic Summary

Implement basic evidence upload and processing system with FFMPEG chunking for long legal recordings, supporting multiple evidence types per case with simple progress tracking and cross-evidence search integration.

## Business Value

**Primary Objectives:**
- Enable efficient upload and processing of multiple evidence types per legal case
- Handle long legal recordings (8+ hours) exceeding Twelve Labs processing limits
- Provide basic progress tracking for evidence processing workflows
- Support common legal evidence formats with simple file management

**Legal Impact:**
- Streamlines evidence intake process for criminal defense workflows
- Handles body camera footage, surveillance videos, and interview recordings
- Maintains evidence integrity through proper segmentation and timestamp preservation
- Enables cross-evidence search capability across all case evidence files

## Technical Requirements

### Core Upload Features
- **Multi-Evidence Support:** Multiple audio and video files per case
- **Large File Handling:** Support up to 20GB evidence files with automatic segmentation for full-day recordings
- **FFMPEG Chunking:** Transparent 1-hour segmentation for files exceeding Twelve Labs limits
- **Format Support:** MP4, AVI, MOV, MP3, WAV and other FFmpeg-supported formats
- **Basic Progress Tracking:** Simple status updates during processing ("Processing...", "Complete")

### Processing Architecture
- **Transparent Chunking:** Long recordings automatically segmented while preserving timestamps
- **Sequential Processing:** Evidence files processed one at a time for MVP simplicity
- **Basic Status Tracking:** Simple progress indicators with clear status messages
- **Error Handling:** Basic error recovery with legal-friendly messaging
- **Simple Metadata:** Basic file information tracking (name, size, duration)

### Twelve Labs Integration
- **Single Index Strategy:** All case evidence uploaded to same Twelve Labs index
- **Cross-Evidence Search:** Enable simultaneous search across all evidence files
- **Task Management:** Monitor Twelve Labs processing status and completion
- **Chunk Coordination:** Seamless handling of segmented evidence files

## Key Components

### 1. Upload Service (Backend)
- Basic file upload handler with 20GB support for full-day legal recordings
- FFMPEG integration for video duration analysis and segmentation
- Twelve Labs task creation and monitoring
- Simple evidence metadata tracking and database integration

### 2. FFMPEG Processing Pipeline
- Video duration analysis and chunking decision logic
- Lossless 1-hour segmentation with timestamp preservation
- Sequential chunk processing and upload
- Basic temporary file management and cleanup

### 3. Basic Status Tracking
- Simple progress updates via database polling
- Basic processing status indicators (validation, chunking, upload, indexing)
- Basic error detection and user messaging
- Simple status messaging for legal professionals

### 4. Frontend Upload Interface
- Drag-and-drop file upload with multiple file support
- Basic progress indicators for individual files
- Simple error handling with retry capabilities
- Basic file information display

### 5. Database Schema
- Evidence files table with chunking support and RLS policies
- Parent-child relationships for chunked evidence
- Processing status tracking and basic metadata storage
- Twelve Labs integration fields

## Acceptance Criteria

### File Upload & Processing
- [ ] Users can upload multiple evidence files simultaneously via drag-and-drop
- [ ] Large files (up to 20GB) processed seamlessly without user intervention
- [ ] Long recordings automatically segmented into 1-hour chunks transparently
- [ ] All evidence files processed and ready for search across the case
- [ ] Evidence deletion requires confirmation with proper cleanup

### Progress & Status Monitoring
- [ ] Basic progress updates throughout processing pipeline
- [ ] Clear status indicators for each processing stage
- [ ] Error states display legal-friendly messages with recovery options
- [ ] Users receive completion notifications when evidence is ready
- [ ] Simple processing status communication

### Technical Integration
- [ ] All evidence uploaded to single Twelve Labs index per case
- [ ] Cross-evidence search capability verified across chunked files
- [ ] Original timestamps preserved in chunked evidence segments
- [ ] Evidence processing integrates seamlessly with workspace management
- [ ] Basic error logging for evidence processing operations

## Technical Stories Breakdown

### Backend Upload Infrastructure (5 SP)
- Basic file upload handler with 20GB support for full-day legal recordings
- FFMPEG integration for duration analysis and chunking
- Evidence database schema with chunking support

### Twelve Labs Integration (4 SP)
- Task creation and monitoring for evidence upload
- Single index strategy implementation
- Basic status polling and completion detection
- Error handling for Twelve Labs API operations

### FFMPEG Processing Pipeline (3 SP)
- Video segmentation with 1-hour chunk strategy
- Timestamp preservation and basic coordination
- Sequential chunk processing and upload
- Basic temporary file management and cleanup

### Basic Status Tracking (1 SP)
- Simple database polling for status updates
- Basic progress indicators and error display
- Simple completion messaging

## Dependencies

### External Dependencies
- **Epic 2 Completion:** Workspace management and Twelve Labs indexes
- **FFMPEG Installation:** Railway deployment with FFMPEG support
- **Twelve Labs API:** Upload task management and status monitoring
- **Large File Support:** Railway 20GB upload capability for full-day evidence

### Internal Dependencies
- **Database Schema:** Evidence files table with chunking relationships
- **Authentication System:** User context for evidence ownership
- **Error Handling Framework:** Legal-friendly error messaging system
- **Basic Status System:** Simple database polling for progress updates

## Risk Assessment

### High Risk - Mitigated
- **Large File Upload Failures:** Basic error handling and retry mechanisms
- **FFMPEG Processing Errors:** Basic error detection and recovery
- **Twelve Labs API Limits:** Proper chunking strategy within limits
- **Evidence Integrity Loss:** Careful timestamp preservation and validation

### Medium Risk - Monitored
- **Processing Time Variability:** Clear user expectations and simple progress indicators
- **Storage and Bandwidth Costs:** Basic monitoring strategies
- **Sequential Processing Limits:** Simple queue management and basic user feedback
- **File Format Compatibility:** Basic validation and error messaging for unsupported formats

### Low Risk
- **Standard Upload Patterns:** Well-understood file upload implementation
- **Database Operations:** Standard CRUD with established patterns

## Success Metrics

### Technical Metrics
- [ ] 95%+ successful processing rate for supported file formats
- [ ] Reasonable processing time for standard evidence files
- [ ] Successful handling of 8+ hour legal recordings through chunking
- [ ] Zero evidence integrity loss during segmentation process

### Business Metrics
- [ ] Legal professionals can upload all common evidence types efficiently
- [ ] Processing times meet legal workflow requirements and deadlines
- [ ] User satisfaction with progress monitoring and status communication
- [ ] Evidence ready for search and analysis workflows within expected timeframes

## Implementation Notes

### MVP Simplifications
- **Fixed Chunking Strategy:** 1-hour segments for all long recordings
- **Standard File Validation:** Basic format and size checking
- **Simple Progress Indicators:** Basic status updates ("Processing...", "Complete") without real-time features
- **Basic Error Recovery:** Simple retry capabilities without advanced recovery workflows
- **Sequential Processing:** Process files one at a time instead of parallel processing
- **Database Polling:** Simple status checking without real-time subscriptions
- **Basic Metadata:** Simple file information tracking without comprehensive audit trails

### Post-MVP Enhancements
- **Intelligent Chunking:** Content-aware segmentation at natural break points
- **Real-time Progress Monitoring:** Live status updates via WebSocket subscriptions
- **Parallel Processing:** Simultaneous processing of multiple evidence files
- **Advanced Progress Analytics:** Detailed processing metrics and time estimates
- **Batch Processing:** Queue management for multiple large file uploads
- **Chain of Custody Tracking:** Advanced metadata and legal compliance tracking
- **Comprehensive Audit Trail:** Complete evidence processing operation logging
- **Advanced Error Recovery:** Sophisticated retry logic and failure recovery workflows

### FFMPEG Configuration
```bash
# Standard chunking command for legal evidence
ffmpeg -i "${inputPath}" 
  -c copy 
  -segment_time 3600 
  -f segment 
  -reset_timestamps 1
  "${outputDir}/chunk_%03d.mp4"
```

### Twelve Labs Upload Pattern
```javascript
// Upload all chunks to same index for cross-evidence search
const uploadChunk = async (chunkPath, workspaceIndexId) => {
  const task = await client.task.create({
    indexId: workspaceIndexId,  // Same index for all case evidence
    file: chunkPath,
    enableVideoStream: true
  });
  return task;
};
```

## Epic Completion Criteria

### Technical Completion
- [ ] All evidence upload and processing workflows implemented and tested
- [ ] FFMPEG chunking system operational with timestamp preservation
- [ ] Basic progress tracking fully functional
- [ ] Twelve Labs integration handles all evidence types and sizes

### Business Completion
- [ ] Legal professionals can upload and process all common evidence types
- [ ] Long recordings handled transparently with proper user communication
- [ ] Evidence processing integrates seamlessly with case management workflows
- [ ] System ready to support cross-evidence search and analysis capabilities

**Epic Owner:** Backend Lead + DevOps Lead  
**Stakeholders:** Legal Technology Advisor, AI Integration Lead  
**Epic Dependencies:** Epic 2 (Workspace Management), FFMPEG Setup, Railway Configuration  
**Next Epic:** Epic 4 - Cross-Evidence Search
