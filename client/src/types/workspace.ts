/**
 * Frontend Workspace Types for Legal Case Management
 * 
 * TypeScript interfaces for workspace (case) management operations
 * Matches WS-003 backend API contract exactly
 */

// =============================================================================
// CORE WORKSPACE INTERFACES - Matching Backend API
// =============================================================================

/**
 * Workspace interface matching backend response
 * Used for displaying case information to legal professionals
 */
export interface Workspace {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  updated_at: string;
  evidence_count: number;
}

// =============================================================================
// API REQUEST/RESPONSE INTERFACES - Matching WS-003 Contract
// =============================================================================

/**
 * Create workspace request - POST /api/workspaces
 */
export interface CreateWorkspaceRequest {
  name: string;
}

/**
 * Create workspace response - POST /api/workspaces
 */
export interface CreateWorkspaceResponse {
  workspace: Workspace;
  index: {
    id: string;
    name: string;
    engines: Array<{name: string, options: string[]}>;
    created_at: string;
    updated_at: string;
    video_count: number;
    total_duration: number;
  };
}

/**
 * List workspaces response - GET /api/workspaces
 */
export interface WorkspaceListResponse {
  workspaces: Workspace[];
  total: number;
  user_id: string;
}

/**
 * Delete workspace response - DELETE /api/workspaces/:id
 */
export interface WorkspaceDeleteResponse {
  success: boolean;
  workspace_id: string;
  message: string;
}

// =============================================================================
// ERROR HANDLING INTERFACES - Matching Backend Error Format
// =============================================================================

/**
 * Workspace error interface - matches backend error format
 */
export interface WorkspaceError {
  error: string;
  message: string;
  code: string;
  timestamp: string;
  workspace_id?: string;
  user_id?: string;
}

// =============================================================================
// FRONTEND STATE MANAGEMENT INTERFACES
// =============================================================================

/**
 * Workspace hook state interface
 * Manages frontend state for workspace operations
 */
export interface WorkspaceState {
  workspaces: Workspace[];
  loading: boolean;
  error: string | null;
  creating: boolean;
  deleting: string | null; // workspace ID being deleted
}

/**
 * Workspace form data interface
 * Used for case creation form validation
 */
export interface WorkspaceFormData {
  name: string;
}

/**
 * Workspace form validation interface
 * Legal case naming validation results
 */
export interface WorkspaceFormValidation {
  isValid: boolean;
  errors: {
    name?: string;
  };
}