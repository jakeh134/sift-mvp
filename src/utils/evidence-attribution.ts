/**
 * Evidence Attribution Utility - CES-002 Implementation
 * 
 * Handles mapping of Twelve Labs video_id results to original evidence files
 * with legal chain of custody preservation and metadata enhancement.
 * Maintains attorney-client privilege through workspace isolation.
 */

import { supabaseClient as supabase } from '../config/supabase';
import { legalAuditLogger } from './aiErrorHandler';

// =============================================================================
// EVIDENCE ATTRIBUTION TYPES
// =============================================================================

/**
 * Evidence file information from database
 */
export interface EvidenceFileInfo {
  id: string;
  original_evidence_name: string;
  evidence_type: 'video' | 'audio' | 'mixed';
  twelve_labs_video_id: string;
  twelve_labs_index_id: string;
  workspace_id: string;
  is_chunk: boolean;
  chunk_index?: number;
  chunk_start_seconds?: number;
  chunk_end_seconds?: number;
  parent_evidence_id?: string;
  uploaded_by: string;
  created_at: string;
  updated_at: string;
  file_size?: number;
  duration_seconds?: number;
  processing_status: 'pending' | 'processing' | 'ready' | 'failed';
  chain_of_custody: string;
}

/**
 * Enhanced evidence attribution result
 */
export interface EvidenceAttributionResult {
  evidenceId: string;
  originalFilename: string;
  evidenceType: 'video' | 'audio' | 'mixed';
  videoId: string;
  indexId: string;
  workspaceId: string;
  
  // Chunking information
  isChunk: boolean;
  chunkIndex?: number;
  chunkStartSeconds?: number;
  chunkEndSeconds?: number;
  parentEvidenceId?: string;
  
  // Legal metadata
  uploadedBy: string;
  processedAt: string;
  chainOfCustody: string;
  fileSize?: number;
  duration?: number;
  
  // Timeline calculation for chunked evidence
  originalStartTime: number;
  originalEndTime: number;
}

/**
 * Batch attribution result for multiple video IDs
 */
export interface BatchAttributionResult {
  successful: EvidenceAttributionResult[];
  failed: Array<{
    videoId: string;
    error: string;
  }>;
  summary: {
    totalRequested: number;
    successfulCount: number;
    failedCount: number;
    chunkCount: number;
    originalFileCount: number;
  };
}

// =============================================================================
// EVIDENCE ATTRIBUTION SERVICE
// =============================================================================

/**
 * Evidence Attribution Service
 * Handles all video_id to evidence file mapping operations
 */
export class EvidenceAttributionService {
  private readonly logger = legalAuditLogger;

  /**
   * Get evidence attribution for a single video_id with workspace isolation
   * @param videoId - Twelve Labs video_id from search results
   * @param workspaceId - Workspace ID for attorney-client privilege
   * @returns Promise<EvidenceAttributionResult> - Complete evidence attribution
   */
  async getEvidenceAttribution(
    videoId: string, 
    workspaceId: string
  ): Promise<EvidenceAttributionResult> {
    const startTime = Date.now();

    try {
      this.logger.info('Getting evidence attribution', {
        videoId,
        workspaceId
      });

      // Query evidence file with workspace isolation
      const { data: evidenceFile, error } = await supabase
        .from('evidence_files')
        .select(`
          id,
          original_evidence_name,
          evidence_type,
          twelve_labs_video_id,
          twelve_labs_index_id,
          workspace_id,
          is_chunk,
          chunk_index,
          chunk_start_seconds,
          chunk_end_seconds,
          parent_evidence_id,
          uploaded_by,
          created_at,
          updated_at,
          file_size,
          duration_seconds,
          processing_status,
          chain_of_custody
        `)
        .eq('twelve_labs_video_id', videoId)
        .eq('workspace_id', workspaceId) // Critical: Attorney-client privilege isolation
        .single();

      if (error || !evidenceFile) {
        throw new Error(
          `Evidence file not found for video_id ${videoId} in workspace ${workspaceId}: ${error?.message || 'No data'}`
        );
      }

      // Build attribution result with timeline calculations
      const attribution = await this.buildAttributionResult(evidenceFile);

      const duration = Date.now() - startTime;
      
      this.logger.info('Evidence attribution completed', {
        videoId,
        workspaceId,
        evidenceId: attribution.evidenceId,
        originalFilename: attribution.originalFilename,
        isChunk: attribution.isChunk,
        duration
      });

      return attribution;

    } catch (error) {
      const duration = Date.now() - startTime;
      
      this.logger.error('Evidence attribution failed', {
        videoId,
        workspaceId,
        error: error instanceof Error ? error.message : 'Unknown error',
        duration
      });

      throw error;
    }
  }

  /**
   * Get evidence attribution for multiple video_ids in batch
   * @param videoIds - Array of Twelve Labs video_ids
   * @param workspaceId - Workspace ID for attorney-client privilege
   * @returns Promise<BatchAttributionResult> - Batch attribution results
   */
  async getBatchEvidenceAttribution(
    videoIds: string[], 
    workspaceId: string
  ): Promise<BatchAttributionResult> {
    const startTime = Date.now();

    try {
      this.logger.info('Starting batch evidence attribution', {
        videoIdCount: videoIds.length,
        workspaceId
      });

      const result: BatchAttributionResult = {
        successful: [],
        failed: [],
        summary: {
          totalRequested: videoIds.length,
          successfulCount: 0,
          failedCount: 0,
          chunkCount: 0,
          originalFileCount: 0
        }
      };

      // Process attributions in parallel for performance
      const attributionPromises = videoIds.map(async (videoId) => {
        try {
          const attribution = await this.getEvidenceAttribution(videoId, workspaceId);
          result.successful.push(attribution);
          result.summary.successfulCount++;
          
          if (attribution.isChunk) {
            result.summary.chunkCount++;
          } else {
            result.summary.originalFileCount++;
          }
          
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          result.failed.push({ videoId, error: errorMessage });
          result.summary.failedCount++;
          
          this.logger.warn('Individual attribution failed in batch', {
            videoId,
            workspaceId,
            error: errorMessage
          });
        }
      });

      await Promise.all(attributionPromises);

      const duration = Date.now() - startTime;

      this.logger.info('Batch evidence attribution completed', {
        workspaceId,
        totalRequested: result.summary.totalRequested,
        successfulCount: result.summary.successfulCount,
        failedCount: result.summary.failedCount,
        chunkCount: result.summary.chunkCount,
        originalFileCount: result.summary.originalFileCount,
        duration
      });

      return result;

    } catch (error) {
      const duration = Date.now() - startTime;
      
      this.logger.error('Batch evidence attribution failed', {
        videoIds: videoIds.length,
        workspaceId,
        error: error instanceof Error ? error.message : 'Unknown error',
        duration
      });

      throw error;
    }
  }

  /**
   * Get all evidence files for a workspace (for cross-evidence search preparation)
   * @param workspaceId - Workspace identifier
   * @returns Promise<EvidenceFileInfo[]> - All evidence files in workspace
   */
  async getWorkspaceEvidenceFiles(workspaceId: string): Promise<EvidenceFileInfo[]> {
    const startTime = Date.now();

    try {
      this.logger.info('Getting workspace evidence files', { workspaceId });

      const { data: evidenceFiles, error } = await supabase
        .from('evidence_files')
        .select(`
          id,
          original_evidence_name,
          evidence_type,
          twelve_labs_video_id,
          twelve_labs_index_id,
          workspace_id,
          is_chunk,
          chunk_index,
          chunk_start_seconds,
          chunk_end_seconds,
          parent_evidence_id,
          uploaded_by,
          created_at,
          updated_at,
          file_size,
          duration_seconds,
          processing_status,
          chain_of_custody
        `)
        .eq('workspace_id', workspaceId)
        .eq('processing_status', 'ready') // Only include successfully processed evidence
        .order('created_at', { ascending: true });

      if (error) {
        throw new Error(`Failed to get workspace evidence files: ${error.message}`);
      }

      const duration = Date.now() - startTime;

      this.logger.info('Workspace evidence files retrieved', {
        workspaceId,
        fileCount: evidenceFiles?.length || 0,
        duration
      });

      return evidenceFiles || [];

    } catch (error) {
      const duration = Date.now() - startTime;
      
      this.logger.error('Failed to get workspace evidence files', {
        workspaceId,
        error: error instanceof Error ? error.message : 'Unknown error',
        duration
      });

      throw error;
    }
  }

  /**
   * Validate that video_id exists in workspace (security check)
   * @param videoId - Twelve Labs video_id
   * @param workspaceId - Workspace ID for attorney-client privilege
   * @returns Promise<boolean> - True if video_id is valid for workspace
   */
  async validateVideoIdAccess(videoId: string, workspaceId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('evidence_files')
        .select('id')
        .eq('twelve_labs_video_id', videoId)
        .eq('workspace_id', workspaceId)
        .single();

      return !error && Boolean(data);

    } catch (error) {
      this.logger.warn('Video ID access validation failed', {
        videoId,
        workspaceId,
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return false;
    }
  }

  // =============================================================================
  // PRIVATE HELPER METHODS
  // =============================================================================

  /**
   * Build complete attribution result from evidence file data
   */
  private async buildAttributionResult(evidenceFile: EvidenceFileInfo): Promise<EvidenceAttributionResult> {
    // Calculate original timeline positions for chunked evidence
    let originalStartTime = 0;
    let originalEndTime = evidenceFile.duration_seconds || 0;

    if (evidenceFile.is_chunk && evidenceFile.chunk_start_seconds !== undefined) {
      originalStartTime = evidenceFile.chunk_start_seconds;
      originalEndTime = evidenceFile.chunk_end_seconds || originalStartTime;
    }

    const attribution: EvidenceAttributionResult = {
      evidenceId: evidenceFile.id,
      originalFilename: evidenceFile.original_evidence_name,
      evidenceType: evidenceFile.evidence_type,
      videoId: evidenceFile.twelve_labs_video_id,
      indexId: evidenceFile.twelve_labs_index_id,
      workspaceId: evidenceFile.workspace_id,
      
      // Chunking information
      isChunk: evidenceFile.is_chunk,
      chunkIndex: evidenceFile.chunk_index,
      chunkStartSeconds: evidenceFile.chunk_start_seconds,
      chunkEndSeconds: evidenceFile.chunk_end_seconds,
      parentEvidenceId: evidenceFile.parent_evidence_id,
      
      // Legal metadata
      uploadedBy: evidenceFile.uploaded_by,
      processedAt: evidenceFile.created_at,
      chainOfCustody: evidenceFile.chain_of_custody,
      fileSize: evidenceFile.file_size,
      duration: evidenceFile.duration_seconds,
      
      // Timeline calculation
      originalStartTime,
      originalEndTime
    };

    return attribution;
  }
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Calculate original timestamp for chunked evidence result
 * @param searchResultTimestamp - Timestamp from Twelve Labs search result
 * @param attribution - Evidence attribution information
 * @returns number - Original timeline timestamp
 */
export function calculateOriginalTimestamp(
  searchResultTimestamp: number,
  attribution: EvidenceAttributionResult
): number {
  if (!attribution.isChunk) {
    return searchResultTimestamp;
  }

  // For chunked evidence, add the search result timestamp to the chunk start time
  const chunkStartSeconds = attribution.chunkStartSeconds || 0;
  return chunkStartSeconds + searchResultTimestamp;
}

/**
 * Format evidence source name for legal display
 * @param attribution - Evidence attribution information
 * @returns string - Formatted evidence source name
 */
export function formatEvidenceSourceName(attribution: EvidenceAttributionResult): string {
  if (!attribution.isChunk) {
    return attribution.originalFilename;
  }

  const chunkIndex = attribution.chunkIndex ?? 0;
  return `${attribution.originalFilename} (Part ${chunkIndex + 1})`;
}

/**
 * Group attributions by original evidence file
 * @param attributions - Array of evidence attributions
 * @returns Map<string, EvidenceAttributionResult[]> - Grouped by original filename
 */
export function groupAttributionsByOriginalFile(
  attributions: EvidenceAttributionResult[]
): Map<string, EvidenceAttributionResult[]> {
  const grouped = new Map<string, EvidenceAttributionResult[]>();

  for (const attribution of attributions) {
    const originalFilename = attribution.originalFilename;
    
    if (!grouped.has(originalFilename)) {
      grouped.set(originalFilename, []);
    }
    
    grouped.get(originalFilename)!.push(attribution);
  }

  return grouped;
}

// =============================================================================
// SERVICE FACTORY AND EXPORT
// =============================================================================

/**
 * Singleton instance for application use
 */
let evidenceAttributionServiceInstance: EvidenceAttributionService | null = null;

/**
 * Get evidence attribution service instance (singleton pattern)
 */
export function getEvidenceAttributionService(): EvidenceAttributionService {
  if (!evidenceAttributionServiceInstance) {
    evidenceAttributionServiceInstance = new EvidenceAttributionService();
  }
  return evidenceAttributionServiceInstance;
}

/**
 * Create new evidence attribution service instance (for testing)
 */
export function createEvidenceAttributionService(): EvidenceAttributionService {
  return new EvidenceAttributionService();
}

/**
 * Reset singleton instance (for testing)
 */
export function resetEvidenceAttributionService(): void {
  evidenceAttributionServiceInstance = null;
}

export default EvidenceAttributionService;