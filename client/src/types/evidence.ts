/**
 * Evidence Upload Types - Frontend TypeScript Definitions
 * 
 * Type definitions for evidence upload functionality,
 * matching backend EP-001 API contracts
 */

// Evidence file interface matching backend database schema
export interface EvidenceFile {
  id: string;
  workspace_id: string;
  filename: string;
  file_size: number;
  mime_type: string;
  upload_status: 'pending' | 'uploading' | 'processing' | 'ready' | 'failed';
  created_at: string;
  updated_at: string;
  original_evidence_name: string;
  processing_status?: string;
  error_message?: string;
}

// Upload progress tracking
export interface UploadProgress {
  fileId: string;
  filename: string;
  progress: number; // 0-100
  status: 'uploading' | 'processing' | 'ready' | 'failed';
  estimatedTimeRemaining?: string;
  errorMessage?: string;
  uploadSpeed?: string;
  fileSize?: number;
}

// Error handling with legal-friendly messages
export interface UploadError {
  type: 'validation' | 'network' | 'server' | 'authentication' | 'authorization';
  message: string; // Legal-friendly error message
  supportId?: string; // For professional support requests
  retryable: boolean;
  code?: string; // Backend error code for debugging
}

// Component props interfaces
export interface EvidenceUploadProps {
  workspaceId: string;
  onUploadComplete?: (evidenceIds: string[]) => void;
  onUploadError?: (error: UploadError) => void;
  onUploadProgress?: (progress: UploadProgress[]) => void;
  maxFiles?: number;
  disabled?: boolean;
}

export interface DropZoneProps {
  onFilesSelected: (files: File[]) => void;
  onError: (error: UploadError) => void;
  maxFiles?: number;
  disabled?: boolean;
  acceptedFileTypes?: string[];
}

export interface UploadProgressProps {
  uploads: UploadProgress[];
  onCancel?: (fileId: string) => void;
  onRetry?: (fileId: string) => void;
}

export interface UploadErrorProps {
  error: UploadError;
  onRetry?: () => void;
  onDismiss?: () => void;
}

// API response interfaces matching backend EP-001 specification
export interface UploadResponse {
  success: true;
  evidence_id: string;
  filename: string;
  file_size: number;
  processing_status: 'pending';
  estimated_processing_time: string;
}

export interface UploadErrorResponse {
  error: string;
  code?: string;
  support_id?: string;
}

export interface EvidenceStatusResponse {
  evidence_id: string;
  filename: string;
  processing_status: 'pending' | 'processing' | 'ready' | 'failed';
  progress_percentage: number;
  estimated_time_remaining?: string;
  current_stage: 'upload' | 'ffmpeg_processing' | 'ai_processing' | 'ready';
  chunk_info?: ChunkProgressInfo;
  error_message?: string;
  ready_for_analysis: boolean;
}

export interface ChunkProgressInfo {
  is_chunked: boolean;
  total_chunks: number;
  completed_chunks: number;
  failed_chunks: number;
}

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

export interface EvidenceStatusSummary {
  evidence_id: string;
  filename: string;
  status: 'ready' | 'processing' | 'pending' | 'failed';
  upload_time: string;
  processing_completed?: string;
}

// Upload configuration from backend
export interface UploadConfig {
  maxFileSize: number; // 20GB in bytes
  acceptedFormats: string[]; // ['video/mp4', 'video/avi', etc.]
  maxFilesPerUpload: number;
  supportedExtensions: string[]; // ['.mp4', '.avi', etc.]
}

// File validation result
export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings?: string[];
  fileInfo?: {
    size: number;
    type: string;
    extension: string;
  };
}

// Hook return interfaces
export interface UseEvidenceUploadReturn {
  // Upload actions
  uploadFiles: (files: File[], workspaceId: string) => Promise<void>;
  retryUpload: (fileId: string) => Promise<void>;
  cancelUpload: (fileId: string) => void;
  
  // State
  uploadProgress: UploadProgress[];
  isUploading: boolean;
  error: UploadError | null;
  completedUploads: string[]; // Evidence IDs
  
  // Actions
  clearError: () => void;
  clearCompleted: () => void;
  
  // Configuration
  uploadConfig: UploadConfig | null;
  
  // Computed properties
  hasActiveUploads: boolean;
  hasErrors: boolean;
  totalProgress: number; // Overall progress percentage
  
  // Additional utilities
  getEvidenceStatus: (evidenceId: string) => Promise<EvidenceStatusResponse | null>;
}

// Status monitoring hook interfaces
export interface UseEvidenceStatusReturn {
  status: EvidenceStatusResponse | null;
  isLoading: boolean;
  error: StatusError | null;
  refetch: () => Promise<void>;
  stopPolling: () => void;
  startPolling: () => void;
}

export interface UseWorkspaceStatusReturn {
  workspaceStatus: WorkspaceEvidenceStatusResponse | null;
  isLoading: boolean;
  error: StatusError | null;
  refetch: () => Promise<void>;
  stopPolling: () => void;
  startPolling: () => void;
}

export interface StatusError {
  type: 'network' | 'authentication' | 'server';
  message: string;
  retryable: boolean;
}

// Constants for file validation
export const EVIDENCE_FILE_TYPES = {
  VIDEO: ['video/mp4', 'video/avi', 'video/mov', 'video/quicktime'],
  AUDIO: ['audio/mp3', 'audio/wav', 'audio/mpeg'],
} as const;

export const EVIDENCE_EXTENSIONS = {
  VIDEO: ['.mp4', '.avi', '.mov'],
  AUDIO: ['.mp3', '.wav'],
} as const;

export const MAX_FILE_SIZE = 20 * 1024 * 1024 * 1024; // 20GB in bytes
export const MAX_FILES_PER_UPLOAD = 10;

// Legal-friendly error messages
export const UPLOAD_ERROR_MESSAGES = {
  FILE_TOO_LARGE: 'File size exceeds the 20GB limit for evidence uploads. Please contact support if you need to upload larger files.',
  INVALID_FILE_TYPE: 'File type not supported for legal evidence. Supported formats: MP4, AVI, MOV (video) and MP3, WAV (audio).',
  NETWORK_ERROR: 'Network connection error - please check your internet connection and try again.',
  AUTHENTICATION_ERROR: 'Your session has expired - please log in again to continue uploading evidence.',
  WORKSPACE_ACCESS_ERROR: 'You do not have permission to upload evidence to this case. Please contact your administrator.',
  SERVER_ERROR: 'Server temporarily unavailable - please try again in a few minutes or contact support.',
  VALIDATION_ERROR: 'File validation failed - please ensure your evidence file is not corrupted.',
  STORAGE_ERROR: 'Insufficient storage space available - please contact support to increase your storage capacity.',
};

// Type guards for runtime validation
export const isUploadError = (obj: any): obj is UploadError => {
  return obj &&
    typeof obj === 'object' &&
    typeof obj.type === 'string' &&
    typeof obj.message === 'string' &&
    typeof obj.retryable === 'boolean';
};

export const isValidEvidenceFile = (file: File): boolean => {
  const allTypes = [...EVIDENCE_FILE_TYPES.VIDEO, ...EVIDENCE_FILE_TYPES.AUDIO];
  return allTypes.includes(file.type as any) && file.size <= MAX_FILE_SIZE;
};