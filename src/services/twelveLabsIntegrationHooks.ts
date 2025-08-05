/**
 * Twelve Labs Integration Hooks for Evidence Processing
 * 
 * Integration hooks called from EP-001 (Upload Infrastructure) and EP-002 (FFMPEG Pipeline)
 * to trigger Twelve Labs AI processing after file upload or chunking completion.
 */

import { getTwelveLabsService } from './twelveLabsService';
import { 
  updateEvidenceWithTaskInfo, 
  updateEvidenceWithVideoId, 
  updateEvidenceStatus,
  getEvidenceChunks,
  mapTaskStatusToProcessingStatus
} from '../utils/evidence-coordination';
import { createLegalTaskMonitor, createLargeFileTaskMonitor } from '../utils/task-monitoring';
import { createLegalRateLimitHandler, mapToTwelveLabsError } from '../utils/twelve-labs-error-handler';
import { legalAuditLogger } from '../utils/aiErrorHandler';
import { ProcessingStatus } from '../types/evidence.types';

/**
 * Interface for single evidence processing result
 */
export interface SingleEvidenceProcessingResult {
  success: boolean;
  evidenceId: string;
  taskId?: string;
  videoId?: string;
  status: ProcessingStatus;
  error?: string;
  processingTimeMs: number;
}

/**
 * Interface for chunked evidence processing result
 */
export interface ChunkedEvidenceProcessingResult {
  success: boolean;
  parentEvidenceId: string;
  totalChunks: number;
  processedChunks: number;
  failedChunks: number;
  chunkResults: Array<{
    evidenceId: string;
    chunkIndex: number;
    success: boolean;
    taskId?: string;
    videoId?: string;
    error?: string;
  }>;
  processingTimeMs: number;
}

/**
 * EP-001 Integration Hook: Process single evidence file for AI analysis
 * Called after successful file upload completion
 * 
 * @param evidenceId - Evidence record ID
 * @param filePath - Path to uploaded evidence file
 * @param workspaceId - Workspace ID for index lookup
 * @returns Promise<SingleEvidenceProcessingResult>
 */
export async function processSingleEvidenceForAI(
  evidenceId: string,
  filePath: string,
  workspaceId: string
): Promise<SingleEvidenceProcessingResult> {
  const startTime = Date.now();
  
  const result: SingleEvidenceProcessingResult = {
    success: false,
    evidenceId,
    status: 'failed',
    processingTimeMs: 0
  };

  try {
    legalAuditLogger.info('Starting single evidence AI processing', {
      evidenceId,
      workspaceId,
      filePath: filePath.split('/').pop() // Log only filename for privacy
    });

    // Get Twelve Labs service
    const twelveLabsService = getTwelveLabsService();
    
    // Get workspace index ID
    const { getWorkspaceService } = await import('./workspaceService');
    const workspaceService = getWorkspaceService();
    const workspace = await workspaceService.getWorkspace(workspaceId);
    
    if (!workspace.twelve_labs_index_id) {
      throw new Error(`No Twelve Labs index configured for workspace ${workspaceId}`);
    }

    const indexId = workspace.twelve_labs_index_id;

    // Create rate limit handler for this operation
    const rateLimitHandler = createLegalRateLimitHandler();

    // Step 1: Upload evidence to Twelve Labs with rate limiting
    const taskId = await rateLimitHandler.executeWithRetry(
      () => twelveLabsService.uploadEvidence(filePath, indexId, evidenceId),
      {
        operation: 'uploadEvidence',
        evidenceId,
        attemptNumber: 1,
        totalAttempts: 5
      }
    );

    result.taskId = taskId;

    // Update evidence record with task ID
    await updateEvidenceWithTaskInfo(evidenceId, taskId, 'processing');

    legalAuditLogger.info('Evidence upload task created', {
      evidenceId,
      taskId,
      indexId
    });

    // Step 2: Monitor task completion
    const taskMonitor = createLegalTaskMonitor(evidenceId);
    const monitoringResult = await taskMonitor.monitorTask(
      taskId,
      evidenceId,
      async (taskId: string) => {
        const task = await twelveLabsService.client.task.retrieve(taskId);
        return { status: task.status };
      }
    );

    // Step 3: Update evidence based on task result
    if (monitoringResult.success) {
      // Get final task info to extract video ID
      const finalTask = await twelveLabsService.client.task.retrieve(taskId);
      result.videoId = finalTask.videoId;
      result.status = 'ready';
      result.success = true;

      // Update evidence with video ID
      await updateEvidenceWithVideoId(evidenceId, finalTask.videoId, 'ready');

      legalAuditLogger.info('Single evidence AI processing completed successfully', {
        evidenceId,
        taskId,
        videoId: finalTask.videoId,
        totalDuration: Date.now() - startTime
      });

    } else {
      result.status = 'failed';
      result.error = monitoringResult.error;

      // Update evidence status to failed
      await updateEvidenceStatus(evidenceId, 'failed', monitoringResult.error);

      legalAuditLogger.error('Single evidence AI processing failed', {
        evidenceId,
        taskId,
        error: monitoringResult.error,
        totalDuration: Date.now() - startTime
      });
    }

  } catch (error) {
    const twelveLabsError = mapToTwelveLabsError(error, { 
      operation: 'processSingleEvidenceForAI',
      evidenceId 
    });

    result.error = twelveLabsError.legalMessage;
    
    // Update evidence status to failed
    await updateEvidenceStatus(evidenceId, 'failed', twelveLabsError.legalMessage);

    legalAuditLogger.error('Single evidence AI processing encountered error', {
      evidenceId,
      error: twelveLabsError,
      totalDuration: Date.now() - startTime
    });
  }

  result.processingTimeMs = Date.now() - startTime;
  return result;
}

/**
 * EP-002 Integration Hook: Process chunked evidence for AI analysis
 * Called after successful FFMPEG chunking completion
 * 
 * @param parentEvidenceId - Parent evidence record ID
 * @returns Promise<ChunkedEvidenceProcessingResult>
 */
export async function processChunkedEvidenceForAI(
  parentEvidenceId: string
): Promise<ChunkedEvidenceProcessingResult> {
  const startTime = Date.now();
  
  const result: ChunkedEvidenceProcessingResult = {
    success: false,
    parentEvidenceId,
    totalChunks: 0,
    processedChunks: 0,
    failedChunks: 0,
    chunkResults: [],
    processingTimeMs: 0
  };

  try {
    legalAuditLogger.info('Starting chunked evidence AI processing', {
      parentEvidenceId
    });

    // Get Twelve Labs service
    const twelveLabsService = getTwelveLabsService();
    
    // Use the service's processChunkedEvidence method
    const processingResult = await twelveLabsService.processChunkedEvidence(parentEvidenceId);

    // Map service result to hook result
    result.totalChunks = processingResult.totalChunks;
    result.processedChunks = processingResult.completedChunks;
    result.failedChunks = processingResult.failedChunks;
    result.success = processingResult.overallStatus === 'completed';

    // Map chunk results
    result.chunkResults = processingResult.chunkResults.map(chunkResult => ({
      evidenceId: chunkResult.evidenceId,
      chunkIndex: chunkResult.chunkIndex,
      success: chunkResult.status === 'ready',
      taskId: chunkResult.taskId,
      videoId: chunkResult.videoId,
      error: chunkResult.error
    }));

    legalAuditLogger.info('Chunked evidence AI processing completed', {
      parentEvidenceId,
      totalChunks: result.totalChunks,
      processedChunks: result.processedChunks,
      failedChunks: result.failedChunks,
      success: result.success,
      totalDuration: Date.now() - startTime
    });

  } catch (error) {
    const twelveLabsError = mapToTwelveLabsError(error, { 
      operation: 'processChunkedEvidenceForAI',
      evidenceId: parentEvidenceId 
    });

    result.chunkResults = [{
      evidenceId: parentEvidenceId,
      chunkIndex: 0,
      success: false,
      error: twelveLabsError.legalMessage
    }];

    legalAuditLogger.error('Chunked evidence AI processing encountered error', {
      parentEvidenceId,
      error: twelveLabsError,
      totalDuration: Date.now() - startTime
    });
  }

  result.processingTimeMs = Date.now() - startTime;
  return result;
}

/**
 * Get evidence processing status for EP-005 integration
 * 
 * @param evidenceId - Evidence record ID
 * @returns Promise<Object> - Processing status information
 */
export async function getEvidenceProcessingStatus(evidenceId: string): Promise<{
  evidenceId: string;
  status: ProcessingStatus;
  taskId?: string;
  videoId?: string;
  progressPercentage: number;
  estimatedTimeRemaining?: string;
  errorMessage?: string;
}> {
  try {
    legalAuditLogger.info('Retrieving evidence processing status', {
      evidenceId
    });

    // Get evidence record from database
    const { supabaseClient } = await import('../config/supabase');
    const { data: evidence, error } = await supabaseClient
      .from('evidence_files')
      .select('*')
      .eq('id', evidenceId)
      .single();

    if (error || !evidence) {
      throw new Error(`Evidence ${evidenceId} not found`);
    }

    let progressPercentage = 0;
    let estimatedTimeRemaining: string | undefined;

    // Calculate progress based on status
    switch (evidence.processing_status) {
      case 'pending':
        progressPercentage = 10;
        estimatedTimeRemaining = '5-10 minutes';
        break;
      case 'processing':
        progressPercentage = 50;
        estimatedTimeRemaining = '2-5 minutes';
        break;
      case 'ready':
        progressPercentage = 100;
        break;
      case 'failed':
      case 'error':
        progressPercentage = 0;
        break;
    }

    // If task ID exists and status is processing, try to get more precise status
    if (evidence.twelve_labs_task_id && evidence.processing_status === 'processing') {
      try {
        const twelveLabsService = getTwelveLabsService();
        const task = await twelveLabsService.client.task.retrieve(evidence.twelve_labs_task_id);
        
        // Map task status to progress
        switch (task.status) {
          case 'validating':
            progressPercentage = 20;
            estimatedTimeRemaining = '3-5 minutes';
            break;
          case 'pending':
            progressPercentage = 30;
            estimatedTimeRemaining = '2-4 minutes';
            break;
          case 'queued':
            progressPercentage = 40;
            estimatedTimeRemaining = '1-3 minutes';
            break;
          case 'indexing':
            progressPercentage = 70;
            estimatedTimeRemaining = '1-2 minutes';
            break;
          case 'ready':
            progressPercentage = 100;
            // Update database if not already updated
            if (evidence.processing_status !== 'ready') {
              await updateEvidenceWithVideoId(evidenceId, task.videoId, 'ready');
            }
            break;
          case 'failed':
            progressPercentage = 0;
            // Update database if not already updated
            if (evidence.processing_status !== 'failed') {
              await updateEvidenceStatus(evidenceId, 'failed', 'Processing failed');
            }
            break;
        }
      } catch (taskError) {
        legalAuditLogger.warn('Failed to retrieve task status', {
          evidenceId,
          taskId: evidence.twelve_labs_task_id,
          error: taskError
        });
      }
    }

    const status = {
      evidenceId,
      status: evidence.processing_status,
      taskId: evidence.twelve_labs_task_id || undefined,
      videoId: evidence.twelve_labs_video_id || undefined,
      progressPercentage,
      estimatedTimeRemaining,
      errorMessage: evidence.processing_status === 'failed' ? 'Processing failed - please contact support' : undefined
    };

    legalAuditLogger.info('Evidence processing status retrieved', {
      evidenceId,
      status: status.status,
      progressPercentage: status.progressPercentage
    });

    return status;

  } catch (error) {
    legalAuditLogger.error('Failed to retrieve evidence processing status', {
      evidenceId,
      error
    });

    return {
      evidenceId,
      status: 'error',
      progressPercentage: 0,
      errorMessage: 'Unable to retrieve processing status'
    };
  }
}

/**
 * Prepare workspace video IDs for cross-evidence search (Epic 4 preparation)
 * 
 * @param workspaceId - Workspace ID
 * @returns Promise<string[]> - Array of video IDs ready for search
 */
export async function getWorkspaceVideoIds(workspaceId: string): Promise<string[]> {
  try {
    legalAuditLogger.info('Retrieving workspace video IDs for cross-evidence search', {
      workspaceId
    });

    // Get all ready evidence files with video IDs
    const { supabaseClient } = await import('../config/supabase');
    const { data: evidenceFiles, error } = await supabaseClient
      .from('evidence_files')
      .select('twelve_labs_video_id')
      .eq('workspace_id', workspaceId)
      .eq('processing_status', 'ready')
      .not('twelve_labs_video_id', 'is', null);

    if (error) {
      legalAuditLogger.error('Failed to retrieve workspace video IDs', {
        workspaceId,
        error
      });
      return [];
    }

    const videoIds = evidenceFiles
      ?.map(evidence => evidence.twelve_labs_video_id)
      .filter(videoId => videoId !== null) || [];

    legalAuditLogger.info('Workspace video IDs retrieved', {
      workspaceId,
      videoCount: videoIds.length
    });

    return videoIds;

  } catch (error) {
    legalAuditLogger.error('Error retrieving workspace video IDs', {
      workspaceId,
      error
    });
    return [];
  }
}

/**
 * Batch process multiple evidence files for AI analysis
 * Used for bulk processing scenarios
 * 
 * @param evidenceFiles - Array of evidence file information
 * @returns Promise with batch processing results
 */
export async function batchProcessEvidenceForAI(
  evidenceFiles: Array<{
    evidenceId: string;
    filePath: string;
    workspaceId: string;
    isChunked: boolean;
    parentEvidenceId?: string;
  }>
): Promise<{
  successes: number;
  failures: number;
  results: Array<SingleEvidenceProcessingResult | ChunkedEvidenceProcessingResult>;
}> {
  const startTime = Date.now();
  
  legalAuditLogger.info('Starting batch evidence AI processing', {
    totalFiles: evidenceFiles.length
  });

  const results: Array<SingleEvidenceProcessingResult | ChunkedEvidenceProcessingResult> = [];
  let successes = 0;
  let failures = 0;

  // Process files with rate limiting to avoid overwhelming the API
  const rateLimitHandler = createLegalRateLimitHandler();
  
  for (const file of evidenceFiles) {
    try {
      let result: SingleEvidenceProcessingResult | ChunkedEvidenceProcessingResult;

      if (file.isChunked && file.parentEvidenceId) {
        // Process as chunked evidence
        result = await processChunkedEvidenceForAI(file.parentEvidenceId);
      } else {
        // Process as single evidence
        result = await processSingleEvidenceForAI(
          file.evidenceId,
          file.filePath,
          file.workspaceId
        );
      }

      results.push(result);
      
      if (result.success) {
        successes++;
      } else {
        failures++;
      }

      // Add delay between files to respect rate limits
      if (results.length < evidenceFiles.length) {
        await new Promise(resolve => setTimeout(resolve, 1000)); // 1 second delay
      }

    } catch (error) {
      failures++;
      
      const errorResult: SingleEvidenceProcessingResult = {
        success: false,
        evidenceId: file.evidenceId,
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        processingTimeMs: 0
      };
      
      results.push(errorResult);

      legalAuditLogger.error('Batch processing failed for evidence', {
        evidenceId: file.evidenceId,
        error
      });
    }
  }

  const totalDuration = Date.now() - startTime;

  legalAuditLogger.info('Batch evidence AI processing completed', {
    totalFiles: evidenceFiles.length,
    successes,
    failures,
    totalDuration,
    averageDurationPerFile: totalDuration / evidenceFiles.length
  });

  return {
    successes,
    failures,
    results
  };
}