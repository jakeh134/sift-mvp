/**
 * Status Messaging Utilities - Professional Legal Status Messages
 * 
 * Utility functions for converting technical status information into 
 * professional, legal-appropriate messaging for attorney users
 */

import { EvidenceStatusResponse, ChunkProgressInfo } from '../types/evidence';

/**
 * Professional status messages for legal professionals
 */
export const LEGAL_STATUS_MESSAGES = {
  // Processing stages
  UPLOAD_STAGE: 'Evidence file upload and validation',
  FFMPEG_STAGE: 'Video analysis and preparation',
  AI_STAGE: 'AI processing and indexing', 
  READY_STAGE: 'Analysis complete - ready for review',

  // Status descriptions
  PENDING_STATUS: 'Evidence queued for processing',
  PROCESSING_STATUS: 'Evidence currently being processed',
  READY_STATUS: 'Evidence ready for legal analysis',
  FAILED_STATUS: 'Processing encountered an error',

  // Completion messages
  ANALYSIS_READY: 'Evidence successfully processed and ready for case analysis',
  SEARCH_READY: 'Evidence indexed and available for cross-reference search',
  ALL_COMPLETE: 'All evidence in case processed and ready for analysis',

  // Error guidance
  CONTACT_SUPPORT: 'Please contact technical support with reference ID for assistance',
  RETRY_GUIDANCE: 'You may retry processing or contact support if the issue persists',
  UPLOAD_GUIDANCE: 'Please verify file format and try uploading again',

  // Time estimates
  SMALL_FILE_TIME: '2-5 minutes for processing completion',
  MEDIUM_FILE_TIME: '5-15 minutes for processing completion', 
  LARGE_FILE_TIME: '15-30 minutes for processing completion',
  CHUNKED_FILE_TIME: 'Extended processing time due to file segmentation',

  // Professional terminology
  EVIDENCE_TERM: 'evidence file',
  CASE_TERM: 'case',
  ANALYSIS_TERM: 'legal analysis',
  PROCESSING_TERM: 'technical processing'
} as const;

/**
 * Convert technical processing stage to professional description
 */
export function formatProcessingStage(
  stage: EvidenceStatusResponse['current_stage']
): string {
  switch (stage) {
    case 'upload':
      return LEGAL_STATUS_MESSAGES.UPLOAD_STAGE;
    case 'ffmpeg_processing':
      return LEGAL_STATUS_MESSAGES.FFMPEG_STAGE;
    case 'ai_processing':
      return LEGAL_STATUS_MESSAGES.AI_STAGE;
    case 'ready':
      return LEGAL_STATUS_MESSAGES.READY_STAGE;
    default:
      return LEGAL_STATUS_MESSAGES.PROCESSING_TERM;
  }
}

/**
 * Convert technical processing status to professional description
 */
export function formatProcessingStatus(
  status: EvidenceStatusResponse['processing_status']
): string {
  switch (status) {
    case 'pending':
      return LEGAL_STATUS_MESSAGES.PENDING_STATUS;
    case 'processing':
      return LEGAL_STATUS_MESSAGES.PROCESSING_STATUS;
    case 'ready':
      return LEGAL_STATUS_MESSAGES.READY_STATUS;
    case 'failed':
      return LEGAL_STATUS_MESSAGES.FAILED_STATUS;
    default:
      return LEGAL_STATUS_MESSAGES.PROCESSING_STATUS;
  }
}

/**
 * Generate professional completion message based on status
 */
export function getCompletionMessage(
  status: EvidenceStatusResponse,
  isWorkspaceComplete?: boolean
): string {
  if (status.ready_for_analysis) {
    if (isWorkspaceComplete) {
      return LEGAL_STATUS_MESSAGES.ALL_COMPLETE;
    }
    return LEGAL_STATUS_MESSAGES.ANALYSIS_READY;
  }

  if (status.processing_status === 'processing') {
    const stage = formatProcessingStage(status.current_stage);
    if (status.estimated_time_remaining) {
      return `${stage} - estimated completion: ${status.estimated_time_remaining}`;
    }
    return stage;
  }

  return formatProcessingStatus(status.processing_status);
}

/**
 * Generate professional error guidance message
 */
export function getErrorGuidance(
  errorMessage?: string,
  supportId?: string
): string {
  let guidance = errorMessage || 'An error occurred during processing.';
  
  // Add professional guidance
  guidance += ` ${LEGAL_STATUS_MESSAGES.RETRY_GUIDANCE}`;
  
  // Add support reference if available
  if (supportId) {
    guidance += ` ${LEGAL_STATUS_MESSAGES.CONTACT_SUPPORT} (Reference: ${supportId})`;
  }
  
  return guidance;
}

/**
 * Format chunk information for professional display
 */
export function formatChunkInformation(chunkInfo: ChunkProgressInfo): string {
  if (!chunkInfo.is_chunked) {
    return 'Single evidence file';
  }

  const { total_chunks, completed_chunks, failed_chunks } = chunkInfo;
  const processing_chunks = total_chunks - completed_chunks - failed_chunks;

  // Build professional description
  let description = `Evidence segmented into ${total_chunks} parts`;

  if (completed_chunks > 0) {
    description += ` - ${completed_chunks} completed`;
  }

  if (processing_chunks > 0) {
    description += `, ${processing_chunks} processing`;
  }

  if (failed_chunks > 0) {
    description += `, ${failed_chunks} require attention`;
  }

  return description;
}

/**
 * Generate time estimate message with professional language
 */
export function formatTimeEstimate(
  estimatedTime?: string,
  fileSize?: number,
  isChunked?: boolean
): string {
  if (estimatedTime) {
    return `Estimated completion: ${estimatedTime}`;
  }

  // Fallback estimates based on file characteristics
  if (isChunked) {
    return LEGAL_STATUS_MESSAGES.CHUNKED_FILE_TIME;
  }

  if (fileSize) {
    const sizeInMB = fileSize / (1024 * 1024);
    if (sizeInMB < 100) {
      return LEGAL_STATUS_MESSAGES.SMALL_FILE_TIME;
    } else if (sizeInMB < 500) {
      return LEGAL_STATUS_MESSAGES.MEDIUM_FILE_TIME;
    } else {
      return LEGAL_STATUS_MESSAGES.LARGE_FILE_TIME;
    }
  }

  return 'Processing time will vary based on file size and complexity';
}

/**
 * Get professional action message based on status
 */
export function getActionMessage(status: EvidenceStatusResponse): string | null {
  switch (status.processing_status) {
    case 'ready':
      if (status.ready_for_analysis) {
        return 'Evidence ready for legal analysis and case preparation';
      }
      return 'Processing complete - evidence ready for review';
      
    case 'processing':
      return 'No action required - processing automatically continues';
      
    case 'failed':
      return 'Action required - please retry processing or contact support';
      
    case 'pending':
      return 'Evidence queued - processing will begin automatically';
      
    default:
      return null;
  }
}

/**
 * Format file size for professional display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  const value = parseFloat((bytes / Math.pow(k, i)).toFixed(2));
  return `${value} ${sizes[i]}`;
}

/**
 * Format upload date for professional display
 */
export function formatUploadTime(uploadTime: string): string {
  const date = new Date(uploadTime);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffHours < 1) {
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    return `Uploaded ${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} ago`;
  } else if (diffHours < 24) {
    return `Uploaded ${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  } else if (diffDays < 7) {
    return `Uploaded ${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  } else {
    return `Uploaded on ${date.toLocaleDateString()}`;
  }
}

/**
 * Generate professional progress summary
 */
export function getProgressSummary(
  readyFiles: number,
  totalFiles: number,
  processingFiles: number,
  failedFiles: number
): string {
  if (totalFiles === 0) {
    return 'No evidence files in case';
  }

  if (readyFiles === totalFiles) {
    return `All ${totalFiles} evidence file${totalFiles !== 1 ? 's' : ''} ready for analysis`;
  }

  if (failedFiles > 0) {
    return `${readyFiles} of ${totalFiles} files ready, ${failedFiles} require attention`;
  }

  if (processingFiles > 0) {
    return `${readyFiles} of ${totalFiles} files ready, ${processingFiles} processing`;
  }

  return `${readyFiles} of ${totalFiles} files ready for analysis`;
}

/**
 * Validation function for professional messaging
 */
export function validateStatusMessage(message: string): boolean {
  // Ensure message uses professional terminology
  const unprofessionalTerms = ['error', 'failed', 'broken', 'crashed', 'bug'];
  const lowerMessage = message.toLowerCase();
  
  // Check for unprofessional terms (this is basic validation)
  const hasUnprofessionalTerms = unprofessionalTerms.some(term => 
    lowerMessage.includes(term) && !lowerMessage.includes('processing encountered an error')
  );

  return !hasUnprofessionalTerms && message.length >= 10 && message.length <= 200;
}

/**
 * Default export with all utilities
 */
export default {
  LEGAL_STATUS_MESSAGES,
  formatProcessingStage,
  formatProcessingStatus,
  getCompletionMessage,
  getErrorGuidance,
  formatChunkInformation,
  formatTimeEstimate,
  getActionMessage,
  formatFileSize,
  formatUploadTime,
  getProgressSummary,
  validateStatusMessage
};