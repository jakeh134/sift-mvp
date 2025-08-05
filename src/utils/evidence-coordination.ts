/**
 * Evidence Coordination Utilities for Twelve Labs Integration
 * 
 * Handles database updates for task tracking, video ID storage, and 
 * coordination between chunked evidence processing and AI analysis.
 */

import { supabaseClient } from '../config/supabase';
import { ProcessingStatus } from '../types/evidence.types';
import { TaskStatus } from '../types/twelvelabs.types';
import { legalAuditLogger } from './aiErrorHandler';

/**
 * Interface for evidence task information updates
 */
export interface EvidenceTaskUpdate {
  evidenceId: string;
  taskId?: string;
  videoId?: string;
  processingStatus?: ProcessingStatus;
  errorMessage?: string;
}

/**
 * Interface for chunk processing coordination
 */
export interface ChunkCoordinationData {
  parentEvidenceId: string;
  chunks: Array<{
    evidenceId: string;
    chunkIndex: number;
    taskId?: string;
    videoId?: string;
    status: ProcessingStatus;
  }>;
}

/**
 * Update evidence record with Twelve Labs task information
 * @param evidenceId - Evidence record ID
 * @param taskId - Twelve Labs task ID
 * @param status - Processing status
 * @returns Promise<boolean> - Success status
 */
export async function updateEvidenceWithTaskInfo(
  evidenceId: string,
  taskId: string,
  status: ProcessingStatus = 'processing'
): Promise<boolean> {
  try {
    legalAuditLogger.info('Updating evidence with task information', {
      evidenceId,
      taskId,
      status
    });

    const { error } = await supabaseClient
      .from('evidence_files')
      .update({
        twelve_labs_task_id: taskId,
        processing_status: status,
        updated_at: new Date().toISOString()
      })
      .eq('id', evidenceId);

    if (error) {
      legalAuditLogger.error('Failed to update evidence with task info', {
        evidenceId,
        taskId,
        error
      });
      return false;
    }

    legalAuditLogger.info('Evidence updated with task information', {
      evidenceId,
      taskId,
      status
    });
    
    return true;

  } catch (error) {
    legalAuditLogger.error('Error updating evidence with task info', {
      evidenceId,
      taskId,
      error
    });
    return false;
  }
}

/**
 * Update evidence record with Twelve Labs video ID after processing completion
 * @param evidenceId - Evidence record ID
 * @param videoId - Twelve Labs video ID
 * @param status - Final processing status
 * @returns Promise<boolean> - Success status
 */
export async function updateEvidenceWithVideoId(
  evidenceId: string,
  videoId: string,
  status: ProcessingStatus = 'ready'
): Promise<boolean> {
  try {
    legalAuditLogger.info('Updating evidence with video ID', {
      evidenceId,
      videoId,
      status
    });

    const { error } = await supabaseClient
      .from('evidence_files')
      .update({
        twelve_labs_video_id: videoId,
        processing_status: status,
        updated_at: new Date().toISOString()
      })
      .eq('id', evidenceId);

    if (error) {
      legalAuditLogger.error('Failed to update evidence with video ID', {
        evidenceId,
        videoId,
        error
      });
      return false;
    }

    legalAuditLogger.info('Evidence updated with video ID', {
      evidenceId,
      videoId,
      status
    });
    
    return true;

  } catch (error) {
    legalAuditLogger.error('Error updating evidence with video ID', {
      evidenceId,
      videoId,
      error
    });
    return false;
  }
}

/**
 * Update evidence processing status
 * @param evidenceId - Evidence record ID
 * @param status - New processing status
 * @param errorMessage - Optional error message
 * @returns Promise<boolean> - Success status
 */
export async function updateEvidenceStatus(
  evidenceId: string,
  status: ProcessingStatus,
  errorMessage?: string
): Promise<boolean> {
  try {
    legalAuditLogger.info('Updating evidence status', {
      evidenceId,
      status,
      errorMessage
    });

    const updateData: any = {
      processing_status: status,
      updated_at: new Date().toISOString()
    };

    // Only add error message field if provided and status indicates failure
    if (errorMessage && (status === 'failed' || status === 'error')) {
      // Note: This assumes there's an error_message field in the schema
      // If not available, we would log it instead
      updateData.error_message = errorMessage;
    }

    const { error } = await supabaseClient
      .from('evidence_files')
      .update(updateData)
      .eq('id', evidenceId);

    if (error) {
      legalAuditLogger.error('Failed to update evidence status', {
        evidenceId,
        status,
        error
      });
      return false;
    }

    legalAuditLogger.info('Evidence status updated successfully', {
      evidenceId,
      status
    });
    
    return true;

  } catch (error) {
    legalAuditLogger.error('Error updating evidence status', {
      evidenceId,
      status,
      error
    });
    return false;
  }
}

/**
 * Get all chunks for a parent evidence record
 * @param parentEvidenceId - Parent evidence ID
 * @returns Promise<Array> - Array of chunk evidence records
 */
export async function getEvidenceChunks(parentEvidenceId: string): Promise<any[]> {
  try {
    legalAuditLogger.info('Retrieving evidence chunks', {
      parentEvidenceId
    });

    const { data, error } = await supabaseClient
      .from('evidence_files')
      .select('*')
      .eq('parent_evidence_id', parentEvidenceId)
      .eq('is_chunk', true)
      .order('chunk_index', { ascending: true });

    if (error) {
      legalAuditLogger.error('Failed to retrieve evidence chunks', {
        parentEvidenceId,
        error
      });
      return [];
    }

    legalAuditLogger.info('Evidence chunks retrieved', {
      parentEvidenceId,
      chunkCount: data?.length || 0
    });

    return data || [];

  } catch (error) {
    legalAuditLogger.error('Error retrieving evidence chunks', {
      parentEvidenceId,
      error
    });
    return [];
  }
}

/**
 * Update parent evidence status based on chunk completion
 * @param parentEvidenceId - Parent evidence ID
 * @returns Promise<boolean> - Success status
 */
export async function updateParentEvidenceFromChunks(parentEvidenceId: string): Promise<boolean> {
  try {
    legalAuditLogger.info('Updating parent evidence from chunks', {
      parentEvidenceId
    });

    // Get all chunks for this parent
    const chunks = await getEvidenceChunks(parentEvidenceId);
    
    if (chunks.length === 0) {
      legalAuditLogger.warn('No chunks found for parent evidence', {
        parentEvidenceId
      });
      return false;
    }

    // Analyze chunk statuses
    const readyChunks = chunks.filter(chunk => chunk.processing_status === 'ready');
    const failedChunks = chunks.filter(chunk => 
      chunk.processing_status === 'failed' || chunk.processing_status === 'error'
    );
    const processingChunks = chunks.filter(chunk => 
      chunk.processing_status === 'processing' || chunk.processing_status === 'pending'
    );

    // Determine parent status
    let parentStatus: ProcessingStatus;
    if (failedChunks.length > 0) {
      parentStatus = 'failed';
    } else if (readyChunks.length === chunks.length) {
      parentStatus = 'ready';
    } else if (processingChunks.length > 0) {
      parentStatus = 'processing';
    } else {
      parentStatus = 'pending';
    }

    // Update parent evidence
    const success = await updateEvidenceStatus(parentEvidenceId, parentStatus);

    legalAuditLogger.info('Parent evidence updated from chunks', {
      parentEvidenceId,
      totalChunks: chunks.length,
      readyChunks: readyChunks.length,
      failedChunks: failedChunks.length,
      processingChunks: processingChunks.length,
      parentStatus,
      success
    });

    return success;

  } catch (error) {
    legalAuditLogger.error('Error updating parent evidence from chunks', {
      parentEvidenceId,
      error
    });
    return false;
  }
}

/**
 * Get evidence files ready for AI processing (with file paths)
 * @param workspaceId - Workspace ID
 * @param limit - Maximum number of files to retrieve
 * @returns Promise<Array> - Array of evidence files ready for processing
 */
export async function getEvidenceReadyForAI(
  workspaceId: string,
  limit: number = 10
): Promise<any[]> {
  try {
    legalAuditLogger.info('Retrieving evidence ready for AI processing', {
      workspaceId,
      limit
    });

    const { data, error } = await supabaseClient
      .from('evidence_files')
      .select('*')
      .eq('workspace_id', workspaceId)
      .eq('processing_status', 'pending')
      .is('twelve_labs_task_id', null)
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error) {
      legalAuditLogger.error('Failed to retrieve evidence ready for AI', {
        workspaceId,
        error
      });
      return [];
    }

    legalAuditLogger.info('Evidence ready for AI processing retrieved', {
      workspaceId,
      count: data?.length || 0
    });

    return data || [];

  } catch (error) {
    legalAuditLogger.error('Error retrieving evidence ready for AI', {
      workspaceId,
      error
    });
    return [];
  }
}

/**
 * Get processing statistics for a workspace
 * @param workspaceId - Workspace ID
 * @returns Promise<Object> - Processing statistics
 */
export async function getWorkspaceProcessingStats(workspaceId: string): Promise<{
  total: number;
  pending: number;
  processing: number;
  ready: number;
  failed: number;
  chunks: number;
}> {
  try {
    const { data, error } = await supabaseClient
      .from('evidence_files')
      .select('processing_status, is_chunk')
      .eq('workspace_id', workspaceId);

    if (error) {
      legalAuditLogger.error('Failed to retrieve workspace processing stats', {
        workspaceId,
        error
      });
      return { total: 0, pending: 0, processing: 0, ready: 0, failed: 0, chunks: 0 };
    }

    const stats = {
      total: data?.length || 0,
      pending: 0,
      processing: 0,
      ready: 0,
      failed: 0,
      chunks: 0
    };

    if (data) {
      for (const record of data) {
        if (record.is_chunk) {
          stats.chunks++;
        }
        
        switch (record.processing_status) {
          case 'pending':
            stats.pending++;
            break;
          case 'processing':
            stats.processing++;
            break;
          case 'ready':
            stats.ready++;
            break;
          case 'failed':
          case 'error':
            stats.failed++;
            break;
        }
      }
    }

    legalAuditLogger.info('Workspace processing stats retrieved', {
      workspaceId,
      stats
    });

    return stats;

  } catch (error) {
    legalAuditLogger.error('Error retrieving workspace processing stats', {
      workspaceId,
      error
    });
    return { total: 0, pending: 0, processing: 0, ready: 0, failed: 0, chunks: 0 };
  }
}

/**
 * Map Twelve Labs task status to evidence processing status
 * @param taskStatus - Twelve Labs task status
 * @returns ProcessingStatus - Corresponding evidence status
 */
export function mapTaskStatusToProcessingStatus(taskStatus: TaskStatus): ProcessingStatus {
  switch (taskStatus) {
    case 'validating':
    case 'pending':
    case 'queued':
    case 'indexing':
      return 'processing';
    case 'ready':
      return 'ready';
    case 'failed':
      return 'failed';
    default:
      return 'error';
  }
}

/**
 * Batch update evidence records with task results
 * @param updates - Array of evidence updates
 * @returns Promise<number> - Number of successful updates
 */
export async function batchUpdateEvidenceWithTasks(
  updates: EvidenceTaskUpdate[]
): Promise<number> {
  let successCount = 0;

  try {
    legalAuditLogger.info('Starting batch evidence task updates', {
      updateCount: updates.length
    });

    // Process updates sequentially to avoid database conflicts
    for (const update of updates) {
      let success = false;

      if (update.taskId && !update.videoId) {
        // Task creation update
        success = await updateEvidenceWithTaskInfo(
          update.evidenceId,
          update.taskId,
          update.processingStatus || 'processing'
        );
      } else if (update.videoId) {
        // Task completion update
        success = await updateEvidenceWithVideoId(
          update.evidenceId,
          update.videoId,
          update.processingStatus || 'ready'
        );
      } else if (update.processingStatus) {
        // Status-only update
        success = await updateEvidenceStatus(
          update.evidenceId,
          update.processingStatus,
          update.errorMessage
        );
      }

      if (success) {
        successCount++;
      }
    }

    legalAuditLogger.info('Batch evidence task updates completed', {
      totalUpdates: updates.length,
      successCount,
      failureCount: updates.length - successCount
    });

    return successCount;

  } catch (error) {
    legalAuditLogger.error('Error in batch evidence task updates', {
      updateCount: updates.length,
      successCount,
      error
    });
    return successCount;
  }
}