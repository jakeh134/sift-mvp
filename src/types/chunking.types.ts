// =============================================================================
// CHUNKING TYPES - TypeScript Interfaces for FFMPEG Processing Pipeline
// =============================================================================

/**
 * Core processing status for evidence files
 */
export type ProcessingStatus = 'pending' | 'processing' | 'ready' | 'failed' | 'error';

/**
 * Duration analysis result interface
 */
export interface DurationAnalysisResult {
  duration_seconds: number;
  needs_chunking: boolean;
  estimated_chunks: number;
  processing_time_estimate: string;
  file_format?: string;
  has_audio?: boolean;
}

/**
 * Video metadata interface
 */
export interface VideoMetadata {
  duration_seconds: number;
  file_size: number;
  format: string;
  has_audio: boolean;
  video_codec?: string;
  audio_codec?: string;
  resolution?: string;
  frame_rate?: number;
}

/**
 * Chunk record interface for database operations
 */
export interface ChunkRecord {
  id?: string; // Database-generated ID
  parent_evidence_id: string;
  chunk_index: number;
  chunk_start_seconds: number;
  chunk_duration_seconds: number;
  file_path: string;
  file_size: number;
  processing_status: ProcessingStatus;
}

/**
 * Chunking operation result
 */
export interface ChunkingResult {
  parent_evidence_id: string;
  chunk_file_paths: string[];
  chunk_records: ChunkRecord[];
  total_processing_time: number;
  status: 'completed' | 'failed' | 'partial';
  error_message?: string;
}

/**
 * Chunking options configuration
 */
export interface ChunkingOptions {
  outputDirectory?: string;
  chunkDuration?: number;
  preserveOriginalTimestamps?: boolean;
  cleanupOnFailure?: boolean;
  maxConcurrentChunks?: number;
}

/**
 * Legal timestamp information
 */
export interface LegalTimestamp {
  original_seconds: number;
  formatted_time: string;
  chunk_index: number;
  chunk_relative_seconds: number;
  legal_reference: string;
}

/**
 * Chunk timestamp boundary
 */
export interface ChunkTimestampBoundary {
  chunk_index: number;
  start_seconds: number;
  end_seconds: number;
  duration_seconds: number;
  legal_start_time: string;
  legal_end_time: string;
  legal_reference: string;
}

/**
 * Timeline reconstruction data
 */
export interface TimelineReconstruction {
  total_duration_seconds: number;
  total_chunks: number;
  chunk_boundaries: ChunkTimestampBoundary[];
  timeline_integrity_verified: boolean;
  gaps_detected: Array<{ after_chunk: number; gap_duration: number }>;
  overlaps_detected: Array<{ between_chunks: [number, number]; overlap_duration: number }>;
}

/**
 * Legal time formatting options
 */
export interface LegalTimeFormatOptions {
  include_milliseconds?: boolean;
  use_24_hour_format?: boolean;
  include_date_reference?: boolean;
  evidence_start_timestamp?: Date;
}

/**
 * Chunk summary for integrity checking
 */
export interface ChunkSummary {
  total_declared: number;
  total_found: number;
  all_ready: boolean;
  has_failures: boolean;
  ready_chunks: number;
  failed_chunks: number;
  pending_chunks: number;
}

/**
 * Evidence processing result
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
 * Processing options
 */
export interface ProcessingOptions {
  skipValidation?: boolean;
  forceReprocessing?: boolean;
  cleanupOnFailure?: boolean;
  generateTimestampReport?: boolean;
}

/**
 * Processing status update
 */
export interface ProcessingStatusUpdate {
  evidence_id: string;
  status: 'analyzing' | 'chunking' | 'creating_records' | 'validating' | 'completed' | 'failed';
  progress_percentage: number;
  current_step: string;
  estimated_time_remaining?: string;
}

/**
 * File cleanup result
 */
export interface CleanupResult {
  success: boolean;
  files_removed: string[];
  files_failed: string[];
  total_size_freed: number;
  errors: string[];
}

/**
 * Cleanup options
 */
export interface CleanupOptions {
  force?: boolean; // Remove files even if they seem to be in use
  dryRun?: boolean; // Only simulate cleanup, don't actually remove files
  maxRetries?: number; // Maximum retry attempts for failed deletions
  retryDelay?: number; // Delay between retries in milliseconds
}

/**
 * File age filter for cleanup operations
 */
export interface FileAgeFilter {
  olderThanMinutes?: number;
  olderThanHours?: number;
  olderThanDays?: number;
}

/**
 * Chunk information for external processing (EP-003 integration)
 */
export interface ChunkInfo {
  chunk_path: string;
  chunk_index: number;
  start_seconds: number;
  duration_seconds: number;
  file_size: number;
}

/**
 * Database evidence record with chunking support
 */
export interface EvidenceRecord {
  id: string;
  user_id: string;
  workspace_id: string;
  original_evidence_name: string;
  parent_evidence_id: string | null;
  is_chunk: boolean;
  chunk_index: number | null;
  chunk_start_seconds: number | null;
  total_chunks_for_evidence: number | null;
  twelve_labs_video_id: string | null;
  twelve_labs_task_id: string | null;
  processing_status: ProcessingStatus;
  file_size: number | null;
  total_duration_seconds: number | null;
  created_at: string;
  updated_at: string;
}

/**
 * Chunk creation data for database
 */
export interface CreateChunkData {
  user_id: string;
  workspace_id: string;
  parent_evidence_id: string;
  chunk_index: number;
  chunk_start_seconds: number;
  chunk_duration_seconds: number;
  file_path: string;
  file_size: number;
  original_evidence_name: string;
}

/**
 * Parent evidence update data
 */
export interface UpdateParentEvidenceData {
  total_chunks_for_evidence: number;
  processing_status: ProcessingStatus;
  total_duration_seconds?: number;
}

/**
 * Validation result interface
 */
export interface ValidationResult {
  is_valid: boolean;
  issues: string[];
  warnings: string[];
  timeline?: TimelineReconstruction;
}

/**
 * Progress tracking interface (for EP-005 integration)
 */
export interface ChunkingProgress {
  status: 'pending' | 'analyzing' | 'chunking' | 'validating' | 'completed' | 'failed';
  current_chunk: number;
  total_chunks: number;
  estimated_time_remaining: string;
  error_message?: string;
}

/**
 * Legal timestamp report interface
 */
export interface LegalTimestampReport {
  evidence_name: string;
  total_duration: string;
  chunk_count: number;
  timeline_integrity: boolean;
  chunk_breakdown: Array<{
    chunk_number: number;
    start_time: string;
    end_time: string;
    duration: string;
    legal_reference: string;
  }>;
  integrity_issues: string[];
  generated_at: string;
}

/**
 * Time difference calculation result
 */
export interface TimeDifference {
  difference_seconds: number;
  formatted_difference: string;
  is_negative: boolean;
}

/**
 * Chunking constants configuration
 */
export interface ChunkingConstants {
  readonly CHUNK_DURATION_SECONDS: number;
  readonly CHUNKING_THRESHOLD_SECONDS: number;
  readonly MAX_FILE_SIZE_FOR_PROCESSING: number;
}

/**
 * Test pipeline result interface
 */
export interface TestPipelineResult {
  success: boolean;
  test_results: {
    duration_analysis: boolean;
    chunking: boolean;
    timestamp_validation: boolean;
    cleanup: boolean;
  };
  error?: string;
}

/**
 * Disk space information
 */
export interface DiskSpaceInfo {
  available_bytes: number;
  available_formatted: string;
  warning_threshold_reached: boolean;
}

// =============================================================================
// ERROR TYPES
// =============================================================================

/**
 * Base chunking error interface
 */
export interface ChunkingError {
  code: string;
  message: string;
  evidence_id?: string;
  chunk_index?: number;
  timestamp?: string;
  details?: Record<string, any>;
}

/**
 * FFMPEG error codes
 */
export enum FFMPEGErrorCodes {
  COMMAND_FAILED = 'FFMPEG_COMMAND_FAILED',
  TIMEOUT = 'FFMPEG_TIMEOUT',
  INVALID_INPUT = 'FFMPEG_INVALID_INPUT',
  INSUFFICIENT_SPACE = 'FFMPEG_INSUFFICIENT_SPACE',
  PERMISSION_DENIED = 'FFMPEG_PERMISSION_DENIED',
  UNSUPPORTED_FORMAT = 'FFMPEG_UNSUPPORTED_FORMAT',
}

/**
 * Processing error codes
 */
export enum ProcessingErrorCodes {
  VALIDATION_FAILED = 'PROCESSING_VALIDATION_FAILED',
  DURATION_ANALYSIS_FAILED = 'PROCESSING_DURATION_ANALYSIS_FAILED',
  CHUNKING_FAILED = 'PROCESSING_CHUNKING_FAILED',
  DATABASE_ERROR = 'PROCESSING_DATABASE_ERROR',
  CLEANUP_FAILED = 'PROCESSING_CLEANUP_FAILED',
  INTEGRITY_VALIDATION_FAILED = 'PROCESSING_INTEGRITY_VALIDATION_FAILED',
}

// =============================================================================
// UTILITY TYPES
// =============================================================================

/**
 * Time precision options
 */
export type TimePrecision = 'second' | 'tenth';

/**
 * Chunk sorting options
 */
export type ChunkSortOrder = 'index' | 'timestamp' | 'size' | 'creation_date';

/**
 * Processing phase identifiers
 */
export type ProcessingPhase = 
  | 'validation'
  | 'duration_analysis'
  | 'chunking'
  | 'database_creation'
  | 'integrity_validation'
  | 'cleanup'
  | 'completion';

/**
 * Cleanup operation types
 */
export type CleanupOperation = 
  | 'failed_chunks'
  | 'successful_temp_files'
  | 'old_temp_files'
  | 'emergency_cleanup';

// =============================================================================
// CONSTANTS
// =============================================================================

/**
 * Default chunking constants
 */
export const DEFAULT_CHUNKING_CONSTANTS: ChunkingConstants = {
  CHUNK_DURATION_SECONDS: 3600, // 1 hour
  CHUNKING_THRESHOLD_SECONDS: 3600, // Files > 1 hour need chunking
  MAX_FILE_SIZE_FOR_PROCESSING: 20 * 1024 * 1024 * 1024, // 20GB Railway limit
} as const;

/**
 * Legal time format patterns
 */
export const LEGAL_TIME_FORMATS = {
  STANDARD: 'HH:MM:SS',
  WITH_MILLISECONDS: 'HH:MM:SS.mmm',
  COURT_REFERENCE: 'HH:MM:SS (Chunk XX)',
} as const;

/**
 * Processing status messages for legal context
 */
export const LEGAL_STATUS_MESSAGES = {
  pending: 'Evidence upload completed - processing will begin shortly',
  processing: 'Evidence is being analyzed and prepared for legal review',
  ready: 'Evidence is ready for analysis and search operations',
  failed: 'Evidence processing failed - please contact support for assistance',
  error: 'An error occurred during evidence processing - please try again',
} as const;