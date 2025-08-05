/**
 * Evidence Components Index - Component Exports
 * 
 * Centralized exports for evidence upload and status tracking components
 * Following existing component export patterns
 */

// Main evidence upload component
export { default as EvidenceUpload } from './EvidenceUpload';

// Upload sub-components
export { default as DropZone } from './DropZone';
export { default as UploadProgress } from './UploadProgress';
export { default as UploadError } from './UploadError';

// Status tracking components (EP-005)
export { default as EvidenceStatus } from './EvidenceStatus';
export { default as StatusDashboard } from './StatusDashboard';
export { default as EvidenceUploadWithStatus } from './EvidenceUploadWithStatus';

// Re-export types for convenience
export type {
  EvidenceFile,
  UploadProgress as UploadProgressType,
  UploadError as UploadErrorType,
  EvidenceUploadProps,
  DropZoneProps,
  UploadProgressProps,
  UploadErrorProps,
  UploadResponse,
  UploadErrorResponse,
  EvidenceStatusResponse,
  UploadConfig,
  UseEvidenceUploadReturn,
  ValidationResult
} from '../../types/evidence';

// Export component prop types (EP-005)
export type { EvidenceStatusProps } from './EvidenceStatus';
export type { StatusDashboardProps } from './StatusDashboard'; 
export type { EvidenceUploadWithStatusProps } from './EvidenceUploadWithStatus';