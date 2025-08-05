import { analyzeDuration, validateVideoFile, DurationAnalysisResult } from '../utils/video-analysis';
import { chunkVideo, ChunkingResult, ChunkRecord } from './chunkingService';
import { 
  createChunkRecords, 
  updateParentEvidence, 
  markChunksAsFailed, 
  validateChunkIntegrity,
  prepareChunksForAI 
} from './chunkDatabaseService';
import { cleanupFailedChunking, cleanupSuccessfulChunking } from '../utils/file-cleanup';
import { validateTimestampIntegrity, generateLegalTimestampReport } from '../utils/timestamp-preservation';

// =============================================================================
// EVIDENCE PROCESSING SERVICE - Main Integration Layer for FFMPEG Pipeline
// =============================================================================

/**
 * Interface for evidence processing results
 */
export interface EvidenceProcessingResult {
  success: boolean;
  evidence_id: string;
  needs_chunking: boolean;
  processing_status: 'ready' | 'chunked' | 'failed';
  chunks_created?: number;
  total_duration_seconds?: number;
  processing_time_ms: number;
  error_message?: string;
  chunk_records?: ChunkRecord[];
  timeline_integrity?: boolean;
}

/**
 * Interface for processing options
 */
export interface ProcessingOptions {
  skipValidation?: boolean;
  forceReprocessing?: boolean;
  cleanupOnFailure?: boolean;
  generateTimestampReport?: boolean;
}

/**
 * Interface for processing status updates
 */
export interface ProcessingStatusUpdate {
  evidence_id: string;
  status: 'analyzing' | 'chunking' | 'creating_records' | 'validating' | 'completed' | 'failed';
  progress_percentage: number;
  current_step: string;
  estimated_time_remaining?: string;
}

// =============================================================================
// MAIN PROCESSING FUNCTION - EP-001 INTEGRATION HOOK
// =============================================================================

/**
 * Main evidence processing function called from EP-001 upload completion
 * Orchestrates the entire FFMPEG processing pipeline
 */
export async function processEvidenceChunking(
  evidenceId: string,
  filePath: string,
  userId: string,
  workspaceId: string,
  options: ProcessingOptions = {}
): Promise<EvidenceProcessingResult> {
  const startTime = Date.now();
  let chunkingResult: ChunkingResult | null = null;

  const result: EvidenceProcessingResult = {
    success: false,
    evidence_id: evidenceId,
    needs_chunking: false,
    processing_status: 'failed',
    processing_time_ms: 0,
  };

  try {
    console.log(`[EVIDENCE PROCESSING] Starting processing for evidence ${evidenceId}`);

    // Status update: Analyzing
    await updateProcessingStatus(evidenceId, {
      evidence_id: evidenceId,
      status: 'analyzing',
      progress_percentage: 10,
      current_step: 'Analyzing video duration and format',
    });

    // Step 1: Validate video file
    if (!options.skipValidation) {
      const validation = await validateVideoFile(filePath);
      if (!validation.isValid) {
        result.error_message = validation.error || 'Video file validation failed';
        await markProcessingFailed(evidenceId, userId, result.error_message);
        return result;
      }
    }

    // Step 2: Analyze duration and determine chunking needs
    let analysisResult: DurationAnalysisResult;
    try {
      analysisResult = await analyzeDuration(filePath);
      result.total_duration_seconds = analysisResult.duration_seconds;
      result.needs_chunking = analysisResult.needs_chunking;
    } catch (error) {
      result.error_message = `Duration analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      await markProcessingFailed(evidenceId, userId, result.error_message);
      return result;
    }

    console.log(`[EVIDENCE PROCESSING] Analysis complete - Duration: ${analysisResult.duration_seconds}s, Needs chunking: ${analysisResult.needs_chunking}`);

    // Step 3: Handle non-chunking case
    if (!analysisResult.needs_chunking) {
      await updateParentEvidence(evidenceId, userId, {
        total_chunks_for_evidence: 0,
        processing_status: 'ready',
        total_duration_seconds: analysisResult.duration_seconds,
      });

      result.success = true;
      result.processing_status = 'ready';
      result.processing_time_ms = Date.now() - startTime;

      console.log(`[EVIDENCE PROCESSING] Processing complete - No chunking required for evidence ${evidenceId}`);
      return result;
    }

    // Status update: Chunking
    await updateProcessingStatus(evidenceId, {
      evidence_id: evidenceId,
      status: 'chunking',
      progress_percentage: 30,
      current_step: `Creating ${analysisResult.estimated_chunks} video chunks`,
      estimated_time_remaining: analysisResult.processing_time_estimate,
    });

    // Step 4: Perform video chunking
    try {
      chunkingResult = await chunkVideo(filePath, evidenceId);
      
      if (chunkingResult.status === 'failed') {
        result.error_message = chunkingResult.error_message || 'Video chunking operation failed';
        await markProcessingFailed(evidenceId, userId, result.error_message);
        await cleanupFailedChunking(evidenceId, chunkingResult.chunk_file_paths, filePath);
        return result;
      }

      if (chunkingResult.chunk_records.length === 0) {
        result.error_message = 'No chunks were created during segmentation';
        await markProcessingFailed(evidenceId, userId, result.error_message);
        return result;
      }

    } catch (error) {
      result.error_message = `Chunking failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      await markProcessingFailed(evidenceId, userId, result.error_message);
      return result;
    }

    console.log(`[EVIDENCE PROCESSING] Chunking complete - ${chunkingResult.chunk_records.length} chunks created`);

    // Status update: Creating database records
    await updateProcessingStatus(evidenceId, {
      evidence_id: evidenceId,
      status: 'creating_records',
      progress_percentage: 60,
      current_step: 'Creating database records for chunks',
    });

    // Step 5: Create database records for chunks
    try {
      const dbResult = await createChunkRecords(chunkingResult.chunk_records, userId, workspaceId);
      
      if (!dbResult.success) {
        result.error_message = `Database record creation failed: ${dbResult.error}`;
        await markProcessingFailed(evidenceId, userId, result.error_message);
        await cleanupFailedChunking(evidenceId, chunkingResult.chunk_file_paths);
        return result;
      }

      result.chunk_records = chunkingResult.chunk_records;
      result.chunks_created = dbResult.created_chunks.length;

    } catch (error) {
      result.error_message = `Database integration failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      await markProcessingFailed(evidenceId, userId, result.error_message);
      await cleanupFailedChunking(evidenceId, chunkingResult.chunk_file_paths);
      return result;
    }

    // Status update: Validating
    await updateProcessingStatus(evidenceId, {
      evidence_id: evidenceId,
      status: 'validating',
      progress_percentage: 80,
      current_step: 'Validating chunk integrity and timestamps',
    });

    // Step 6: Validate chunk integrity and timestamps
    if (result.chunk_records) {
      const integrityResult = validateTimestampIntegrity(result.chunk_records);
      result.timeline_integrity = integrityResult.is_valid;

      if (!integrityResult.is_valid) {
        console.warn(`[EVIDENCE PROCESSING] Timeline integrity issues detected for evidence ${evidenceId}:`, integrityResult.issues);
        // Note: We don't fail the processing for integrity warnings, but log them
      }

      // Generate legal timestamp report if requested
      if (options.generateTimestampReport) {
        try {
          // Generate legal timestamp report (stored in logs)
          generateLegalTimestampReport(
            result.chunk_records,
            `Evidence_${evidenceId}`,
            { include_milliseconds: true }
          );
          console.log(`[EVIDENCE PROCESSING] Generated legal timestamp report for evidence ${evidenceId}`);
        } catch (reportError) {
          console.warn(`[EVIDENCE PROCESSING] Failed to generate timestamp report:`, reportError);
        }
      }
    }

    // Step 7: Clean up temporary files
    await cleanupSuccessfulChunking(evidenceId, []);

    // Status update: Completed
    await updateProcessingStatus(evidenceId, {
      evidence_id: evidenceId,
      status: 'completed',
      progress_percentage: 100,
      current_step: 'Processing completed successfully',
    });

    // Final success state
    result.success = true;
    result.processing_status = 'chunked';
    result.processing_time_ms = Date.now() - startTime;

    console.log(`[EVIDENCE PROCESSING] Processing completed successfully for evidence ${evidenceId} - ${result.chunks_created} chunks in ${result.processing_time_ms}ms`);

    return result;

  } catch (error) {
    console.error(`[EVIDENCE PROCESSING] Unexpected error processing evidence ${evidenceId}:`, error);
    
    result.error_message = `Processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
    result.processing_time_ms = Date.now() - startTime;

    // Cleanup on unexpected failure
    if (chunkingResult) {
      await cleanupFailedChunking(evidenceId, chunkingResult.chunk_file_paths, filePath);
    }

    await markProcessingFailed(evidenceId, userId, result.error_message);

    return result;
  }
}

// =============================================================================
// EP-003 INTEGRATION HOOKS - TWELVE LABS PREPARATION
// =============================================================================

/**
 * Prepare chunks for Twelve Labs AI processing
 * Called by EP-003 to get ready-to-process chunk information
 */
export async function prepareChunksForTwelveLabsProcessing(
  parentEvidenceId: string,
  userId: string
): Promise<{
  success: boolean;
  parent_evidence_id: string;
  chunks: Array<{
    id: string;
    chunk_index: number;
    start_seconds: number;
    duration_seconds: number;
    file_path: string;
    legal_reference: string;
  }>;
  timeline_verified: boolean;
  error?: string;
}> {
  try {
    console.log(`[EVIDENCE PROCESSING] Preparing chunks for Twelve Labs processing - Evidence ${parentEvidenceId}`);

    // Get chunks from database
    const prepResult = await prepareChunksForAI(parentEvidenceId, userId);
    
    if (!prepResult.success) {
      return {
        success: false,
        parent_evidence_id: parentEvidenceId,
        chunks: [],
        timeline_verified: false,
        error: prepResult.error || 'Failed to prepare chunks for AI processing',
      };
    }

    // Validate chunk integrity
    const integrityResult = await validateChunkIntegrity(parentEvidenceId, userId);
    
    if (!integrityResult.success) {
      return {
        success: false,
        parent_evidence_id: parentEvidenceId,
        chunks: [],
        timeline_verified: false,
        error: 'Failed to validate chunk integrity',
      };
    }

    // Prepare chunks with legal references
    const processedChunks = prepResult.chunks.map(chunk => ({
      id: chunk.id,
      chunk_index: chunk.chunk_index,
      start_seconds: chunk.start_seconds,
      duration_seconds: chunk.duration_seconds,
      file_path: chunk.file_path,
      legal_reference: `Chunk ${(chunk.chunk_index + 1).toString().padStart(2, '0')}: ${formatSecondsToTime(chunk.start_seconds)} - ${formatSecondsToTime(chunk.start_seconds + chunk.duration_seconds)}`,
    }));

    console.log(`[EVIDENCE PROCESSING] Prepared ${processedChunks.length} chunks for Twelve Labs processing`);

    return {
      success: true,
      parent_evidence_id: parentEvidenceId,
      chunks: processedChunks,
      timeline_verified: integrityResult.is_valid,
    };

  } catch (error) {
    console.error(`[EVIDENCE PROCESSING] Error preparing chunks for Twelve Labs:`, error);
    return {
      success: false,
      parent_evidence_id: parentEvidenceId,
      chunks: [],
      timeline_verified: false,
      error: error instanceof Error ? error.message : 'Unknown preparation error',
    };
  }
}

/**
 * Get processing progress for status tracking (EP-005 integration)
 */
export async function getProcessingProgress(evidenceId: string): Promise<{
  success: boolean;
  evidence_id: string;
  current_status: string;
  progress_percentage: number;
  estimated_time_remaining?: string;
  error?: string;
}> {
  try {
    // TODO: In EP-005, this will connect to actual status tracking system
    // For now, return a placeholder response
    
    console.log(`[EVIDENCE PROCESSING] Progress tracking not yet implemented for evidence: ${evidenceId}`);
    
    return {
      success: true,
      evidence_id: evidenceId,
      current_status: 'pending',
      progress_percentage: 0,
    };

  } catch (error) {
    return {
      success: false,
      evidence_id: evidenceId,
      current_status: 'error',
      progress_percentage: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Mark evidence processing as failed in database
 */
async function markProcessingFailed(
  evidenceId: string,
  userId: string,
  errorMessage: string
): Promise<void> {
  try {
    await markChunksAsFailed(evidenceId, userId);
    console.error(`[EVIDENCE PROCESSING] Marked evidence ${evidenceId} as failed: ${errorMessage}`);
  } catch (error) {
    console.error(`[EVIDENCE PROCESSING] Failed to mark evidence ${evidenceId} as failed:`, error);
  }
}

/**
 * Update processing status (placeholder for EP-005 integration)
 */
async function updateProcessingStatus(
  evidenceId: string,
  statusUpdate: ProcessingStatusUpdate
): Promise<void> {
  try {
    // TODO: In EP-005, this will update real-time status tracking
    console.log(`[EVIDENCE PROCESSING] Status update for ${evidenceId}: ${statusUpdate.status} (${statusUpdate.progress_percentage}%) - ${statusUpdate.current_step}`);
  } catch (error) {
    console.warn(`[EVIDENCE PROCESSING] Failed to update status for evidence ${evidenceId}:`, error);
  }
}

/**
 * Format seconds to HH:MM:SS format
 */
function formatSecondsToTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
}

// =============================================================================
// UPDATED EP-001 INTEGRATION HOOKS
// =============================================================================

/**
 * Updated hook for EP-001 evidence controller integration
 * Replaces the placeholder triggerFFMPEGProcessing function
 */
export async function triggerEvidenceProcessing(
  evidenceId: string,
  filePath: string,
  userId: string,
  workspaceId: string
): Promise<void> {
  try {
    console.log(`[EVIDENCE PROCESSING] Triggering background processing for evidence ${evidenceId}`);

    // Start processing in background (don't await to avoid blocking upload response)
    processEvidenceChunking(evidenceId, filePath, userId, workspaceId, {
      cleanupOnFailure: true,
      generateTimestampReport: true,
    }).then((result) => {
      if (result.success) {
        console.log(`[EVIDENCE PROCESSING] Background processing completed for evidence ${evidenceId}`);
      } else {
        console.error(`[EVIDENCE PROCESSING] Background processing failed for evidence ${evidenceId}: ${result.error_message}`);
      }
    }).catch((error) => {
      console.error(`[EVIDENCE PROCESSING] Unexpected error in background processing for evidence ${evidenceId}:`, error);
    });

  } catch (error) {
    console.error(`[EVIDENCE PROCESSING] Failed to trigger processing for evidence ${evidenceId}:`, error);
  }
}

/**
 * Synchronous processing option for immediate feedback
 * Used when user needs to wait for processing completion
 */
export async function processEvidenceSync(
  evidenceId: string,
  filePath: string,
  userId: string,
  workspaceId: string,
  options: ProcessingOptions = {}
): Promise<EvidenceProcessingResult> {
  console.log(`[EVIDENCE PROCESSING] Starting synchronous processing for evidence ${evidenceId}`);
  
  return await processEvidenceChunking(evidenceId, filePath, userId, workspaceId, {
    ...options,
    cleanupOnFailure: true,
  });
}

// =============================================================================
// TESTING AND VALIDATION UTILITIES
// =============================================================================

/**
 * Test FFMPEG processing pipeline with sample file
 * Used for system validation and testing
 */
export async function testProcessingPipeline(
  testFilePath: string
): Promise<{
  success: boolean;
  test_results: {
    duration_analysis: boolean;
    chunking: boolean;
    timestamp_validation: boolean;
    cleanup: boolean;
  };
  error?: string;
}> {
  const testResults = {
    duration_analysis: false,
    chunking: false,
    timestamp_validation: false,
    cleanup: false,
  };

  try {
    console.log(`[EVIDENCE PROCESSING] Running pipeline test with file: ${testFilePath}`);

    // Test duration analysis
    try {
      const analysisResult = await analyzeDuration(testFilePath);
      testResults.duration_analysis = analysisResult.duration_seconds > 0;
    } catch (error) {
      console.error('[EVIDENCE PROCESSING] Duration analysis test failed:', error);
    }

    // Test chunking if duration is long enough
    if (testResults.duration_analysis) {
      try {
        const chunkResult = await chunkVideo(testFilePath, 'test-evidence-id');
        testResults.chunking = chunkResult.status === 'completed' || chunkResult.status === 'partial';
        
        // Test timestamp validation
        if (chunkResult.chunk_records.length > 0) {
          const integrityResult = validateTimestampIntegrity(chunkResult.chunk_records);
          testResults.timestamp_validation = integrityResult.is_valid;
        }

        // Test cleanup
        if (chunkResult.chunk_file_paths.length > 0) {
          const cleanupResult = await cleanupFailedChunking('test-evidence-id', chunkResult.chunk_file_paths);
          testResults.cleanup = cleanupResult.success;
        }

      } catch (error) {
        console.error('[EVIDENCE PROCESSING] Chunking test failed:', error);
      }
    }

    const overallSuccess = Object.values(testResults).every(result => result === true);

    return {
      success: overallSuccess,
      test_results: testResults,
    };

  } catch (error) {
    return {
      success: false,
      test_results: testResults,
      error: error instanceof Error ? error.message : 'Unknown test error',
    };
  }
}