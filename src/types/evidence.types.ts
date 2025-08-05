import { AuthenticatedRequest } from './auth.types';

// =============================================================================
// EVIDENCE PROCESSING TYPES - Legal Evidence Management System
// =============================================================================

/**
 * Evidence file interface - matches database schema from migration 005
 * Comprehensive evidence tracking with chunking support for legal recordings
 */
export interface EvidenceFile {
  id: string;
  user_id: string;
  workspace_id: string;
  
  // Evidence identification
  original_evidence_name: string;
  
  // Chunking support for long legal recordings
  parent_evidence_id?: string | null;
  is_chunk: boolean;
  chunk_index?: number | null;
  chunk_start_seconds?: number | null;
  total_chunks_for_evidence?: number | null;
  
  // Twelve Labs integration
  twelve_labs_video_id?: string | null;
  twelve_labs_task_id?: string | null;
  processing_status: ProcessingStatus;
  
  // Basic metadata
  file_size?: number | null;
  total_duration_seconds?: number | null;
  
  created_at: string;
  updated_at: string;
}

/**
 * Processing status enumeration for evidence files
 * Tracks the lifecycle of evidence processing from upload to AI analysis
 */
export type ProcessingStatus = 'pending' | 'processing' | 'ready' | 'failed' | 'error';

/**
 * Evidence file creation request interface
 * Used for uploading new evidence files to workspace
 */
export interface CreateEvidenceRequest {
  workspace_id: string;
  original_evidence_name: string;
  file_size: number;
  metadata?: {
    description?: string;
    case_reference?: string;
    collection_date?: string;
    evidence_type?: string;
  };
}

/**
 * Evidence file creation response interface
 * Returns evidence record with processing status and estimated timing
 */
export interface CreateEvidenceResponse {
  success: boolean;
  evidence_id: string;
  filename: string;
  file_size: number;
  processing_status: ProcessingStatus;
  estimated_processing_time: string;
}

/**
 * Evidence file update request interface
 * For updating processing status and metadata
 */
export interface UpdateEvidenceRequest {
  processing_status?: ProcessingStatus;
  twelve_labs_video_id?: string;
  twelve_labs_task_id?: string;
  total_duration_seconds?: number;
  error_message?: string;
}

/**
 * Evidence status response interface
 * Provides processing progress and status information
 */
export interface EvidenceStatusResponse {
  evidence_id: string;
  filename: string;                                      // ADDED: Original evidence filename
  processing_status: ProcessingStatus;
  progress_percentage: number;
  estimated_time_remaining: string | null;
  current_stage: 'upload' | 'ffmpeg_processing' | 'ai_processing' | 'ready';  // ADDED: Current processing stage
  chunk_info?: ChunkProgressInfo;                         // ADDED: Chunk information for long files
  error_message: string | null;
  ready_for_analysis: boolean;                            // ADDED: Whether evidence is ready for analysis
}

/**
 * Chunk progress information interface
 * Provides details about chunked evidence processing
 */
export interface ChunkProgressInfo {
  is_chunked: boolean;
  total_chunks: number;
  completed_chunks: number;
  failed_chunks: number;
}

/**
 * Workspace evidence status response interface
 * Provides status overview for all evidence in a workspace
 */
export interface WorkspaceEvidenceStatusResponse {
  workspace_id: string;
  evidence_files: EvidenceStatusSummary[];
  overall_status: {
    total_files: number;
    ready_files: number;
    processing_files: number;
    failed_files: number;
  };
}

/**
 * Evidence status summary interface
 * Lightweight status information for workspace overview
 */
export interface EvidenceStatusSummary {
  evidence_id: string;
  filename: string;
  status: 'ready' | 'processing' | 'pending' | 'failed';
  upload_time: string;
  processing_completed?: string;
}

/**
 * Evidence chunk creation interface
 * For creating child evidence records when chunking long recordings
 */
export interface EvidenceChunk {
  parent_evidence_id: string;
  chunk_index: number;
  chunk_start_seconds: number;
  chunk_duration_seconds?: number;
  chunk_filename: string;
  file_size: number;
}

/**
 * Evidence validation result interface
 * Returns validation status and any error messages
 */
export interface EvidenceValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  fileInfo?: {
    mimetype: string;
    size: number;
    duration?: number;
  };
}

/**
 * Evidence upload configuration interface
 * Configures upload middleware behavior
 */
export interface EvidenceUploadConfig {
  maxFileSize: number; // 2GB default
  allowedMimeTypes: string[];
  allowedExtensions: string[];
  uploadDirectory: string;
  enableChunking: boolean;
  chunkThresholdSeconds: number; // 3600 seconds (1 hour) default
}

/**
 * Evidence error interface for legal-friendly error handling
 * Standardizes error responses for evidence processing operations
 */
export interface EvidenceError {
  error: string;
  message: string;
  code: string;
  timestamp: string;
  evidence_id?: string | undefined;
  workspace_id?: string | undefined;
  user_id?: string | undefined;
  support_id?: string | undefined;
}

/**
 * Extended authenticated request interface for evidence operations
 * Includes workspace context for evidence processing
 */
export interface AuthenticatedEvidenceRequest extends AuthenticatedRequest {
  workspace?: {
    id: string;
    name: string;
    user_id: string;
  };
  evidence?: EvidenceFile;
}

/**
 * Evidence file processing context interface
 * Provides comprehensive context for evidence processing operations
 */
export interface EvidenceProcessingContext {
  user_id: string;
  workspace_id: string;
  evidence_id: string;
  file_path: string;
  processing_options: {
    enable_chunking: boolean;
    chunk_duration_seconds?: number;
    enable_ai_processing: boolean;
    priority_level: 'low' | 'normal' | 'high';
  };
}

// =============================================================================
// TYPE GUARDS FOR RUNTIME VALIDATION
// =============================================================================

/**
 * Type guard to check if processing status is valid
 */
export function isValidProcessingStatus(status: any): status is ProcessingStatus {
  return ['pending', 'processing', 'ready', 'failed', 'error'].includes(status);
}

/**
 * Type guard to validate evidence file object
 */
export function isValidEvidenceFile(evidence: any): evidence is EvidenceFile {
  return (
    typeof evidence === 'object' &&
    typeof evidence.id === 'string' &&
    typeof evidence.user_id === 'string' &&
    typeof evidence.workspace_id === 'string' &&
    typeof evidence.original_evidence_name === 'string' &&
    typeof evidence.is_chunk === 'boolean' &&
    isValidProcessingStatus(evidence.processing_status)
  );
}

/**
 * Type guard to validate evidence creation request
 */
export function isValidCreateEvidenceRequest(body: any): body is CreateEvidenceRequest {
  return (
    typeof body === 'object' &&
    typeof body.workspace_id === 'string' &&
    typeof body.original_evidence_name === 'string' &&
    typeof body.file_size === 'number' &&
    body.workspace_id.length > 0 &&
    body.original_evidence_name.length > 0 &&
    body.file_size > 0
  );
}

/**
 * Type guard to check if error is an EvidenceError
 */
export function isEvidenceError(error: any): error is EvidenceError {
  return (
    typeof error === 'object' &&
    typeof error.error === 'string' &&
    typeof error.message === 'string' &&
    typeof error.code === 'string' &&
    typeof error.timestamp === 'string'
  );
}

// =============================================================================
// CONSTANTS FOR EVIDENCE PROCESSING SYSTEM
// =============================================================================

export const EVIDENCE_CONSTANTS = {
  MAX_FILE_SIZE: 20 * 1024 * 1024 * 1024, // 20GB - Support full-day legal evidence recordings
  CHUNK_THRESHOLD_SECONDS: 3600, // 1 hour
  UPLOAD_TIMEOUT: 120 * 60 * 1000, // 2 hours - Extended for large files
  PROCESSING_TIMEOUT: 240 * 60 * 1000, // 4 hours - Extended for FFMPEG chunking of large files
  MAX_CHUNKS_PER_EVIDENCE: 24, // Support up to 24-hour recordings (24 x 1-hour chunks)
} as const;

/**
 * Supported evidence file formats for legal processing
 */
export const SUPPORTED_EVIDENCE_FORMATS = {
  VIDEO: {
    mimeTypes: ['video/mp4', 'video/avi', 'video/mov', 'video/quicktime'],
    extensions: ['.mp4', '.avi', '.mov', '.qt'],
  },
  AUDIO: {
    mimeTypes: ['audio/mpeg', 'audio/wav', 'audio/mp3'],
    extensions: ['.mp3', '.wav', '.m4a'],
  },
} as const;

/**
 * Evidence error codes for legal-friendly error handling
 */
export const EVIDENCE_ERROR_CODES = {
  // Upload errors
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  INVALID_FILE_TYPE: 'INVALID_FILE_TYPE',
  UPLOAD_FAILED: 'UPLOAD_FAILED',
  DISK_SPACE_ERROR: 'DISK_SPACE_ERROR',
  
  // Processing errors
  PROCESSING_FAILED: 'PROCESSING_FAILED',
  FFMPEG_ERROR: 'FFMPEG_ERROR',
  TWELVE_LABS_ERROR: 'TWELVE_LABS_ERROR',
  
  // Database errors
  EVIDENCE_NOT_FOUND: 'EVIDENCE_NOT_FOUND',
  DATABASE_ERROR: 'DATABASE_ERROR',
  WORKSPACE_ACCESS_DENIED: 'WORKSPACE_ACCESS_DENIED',
  
  // Validation errors
  INVALID_METADATA: 'INVALID_METADATA',
  MISSING_REQUIRED_FIELDS: 'MISSING_REQUIRED_FIELDS',
  EVIDENCE_ALREADY_EXISTS: 'EVIDENCE_ALREADY_EXISTS',
  
  // Security errors
  UNAUTHORIZED_ACCESS: 'UNAUTHORIZED_ACCESS',
  MALICIOUS_FILE_DETECTED: 'MALICIOUS_FILE_DETECTED',
  
  // System errors
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  TIMEOUT_ERROR: 'TIMEOUT_ERROR',
} as const;

export type EvidenceErrorCode = (typeof EVIDENCE_ERROR_CODES)[keyof typeof EVIDENCE_ERROR_CODES];

/**
 * Legal-friendly error messages for evidence processing
 */
export const LEGAL_ERROR_MESSAGES: Record<EvidenceErrorCode, string> = {
  // Upload errors
  FILE_TOO_LARGE: 'Evidence file is too large - maximum size is 20GB',
  INVALID_FILE_TYPE: 'File type not supported - please upload MP4, AVI, MOV, MP3, or WAV files',
  UPLOAD_FAILED: 'Evidence upload failed - please try again or contact support',
  DISK_SPACE_ERROR: 'Server storage full - please contact support immediately',
  
  // Processing errors
  PROCESSING_FAILED: 'Evidence processing failed - please contact support with reference ID',
  FFMPEG_ERROR: 'Video analysis failed - file may be corrupted or unsupported format',
  TWELVE_LABS_ERROR: 'AI analysis service unavailable - estimated wait time: 5 minutes',
  
  // Database errors
  EVIDENCE_NOT_FOUND: 'Evidence file not found - it may have been moved or deleted',
  DATABASE_ERROR: 'Database error occurred - please contact support',
  WORKSPACE_ACCESS_DENIED: 'Access denied - you do not have permission to access this case',
  
  // Validation errors
  INVALID_METADATA: 'Evidence metadata is invalid - please check required fields',
  MISSING_REQUIRED_FIELDS: 'Required information missing - please complete all fields',
  EVIDENCE_ALREADY_EXISTS: 'Evidence file with this name already exists in case',
  
  // Security errors
  UNAUTHORIZED_ACCESS: 'Session expired - please log in again to upload evidence',
  MALICIOUS_FILE_DETECTED: 'Security scan failed - file cannot be processed',
  
  // System errors
  SERVICE_UNAVAILABLE: 'Evidence processing temporarily unavailable - please try again in 5 minutes',
  TIMEOUT_ERROR: 'Operation timed out - please try again with a smaller file',
};