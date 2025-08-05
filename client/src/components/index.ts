// Component exports for easy importing
export { default as LoginForm } from './LoginForm';
export { default as Dashboard } from './Dashboard';
export { default as ProtectedRoute } from './ProtectedRoute';

// Workspace components
export { default as WorkspaceDashboard } from './workspace/WorkspaceDashboard';
export { default as WorkspaceCard } from './workspace/WorkspaceCard';
export { default as CreateWorkspaceForm } from './workspace/CreateWorkspaceForm';
export { default as DeleteWorkspaceModal } from './workspace/DeleteWorkspaceModal';

// Evidence components
export { 
  EvidenceUpload, 
  DropZone, 
  UploadProgress, 
  UploadError 
} from './evidence';

// Re-export types from contexts
export type { User, AuthState, AuthContextType } from '../contexts/AuthContext';

// Re-export evidence types
export type {
  EvidenceFile,
  UploadProgressType,
  UploadErrorType,
  EvidenceUploadProps,
  DropZoneProps,
  UploadProgressProps,
  UploadErrorProps
} from './evidence';