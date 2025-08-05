/**
 * Workspace Types and Interfaces for Legal Case Management
 * 
 * Type definitions for workspace (case) management operations
 * Following TDD_MVP.md specifications with legal compliance
 * Attorney-client privilege protection built into type system
 */

import { IndexInfo } from './twelvelabs.types';

// =============================================================================
// CORE WORKSPACE INTERFACES
// =============================================================================

/**
 * Database workspace record interface
 * Maps 1:1 with Twelve Labs index for atomic operations
 */
export interface Workspace {
  id: string; // Maps to Twelve Labs index ID
  user_id: string; // Owner authentication - enforces attorney-client privilege
  name: string; // Legal case name/description
  created_at: string; // ISO timestamp for legal audit trail
  updated_at: string; // ISO timestamp for change tracking
  evidence_count?: number; // Number of evidence files (metadata)
  status?: WorkspaceStatus; // Current workspace state
}

/**
 * Workspace creation request interface
 * Follows TDD_MVP.md POST /workspaces specification
 */
export interface CreateWorkspaceRequest {
  name: string; // Legal case name
}

/**
 * Workspace creation response interface
 * Includes both database record and Twelve Labs index for atomic verification
 */
export interface CreateWorkspaceResponse {
  workspace: Workspace;
  index: IndexInfo;
}

/**
 * Workspace list response interface
 * Returns array of workspaces with metadata for legal professionals
 */
export interface WorkspaceListResponse {
  workspaces: Workspace[];
  total: number;
  user_id: string; // Confirms attorney-client privilege isolation
}

/**
 * Workspace deletion response interface
 * Confirms complete cleanup of case data
 */
export interface WorkspaceDeleteResponse {
  success: boolean;
  workspace_id: string;
  message: string; // Legal-friendly confirmation message
}

// =============================================================================
// WORKSPACE STATUS & METADATA
// =============================================================================

/**
 * Workspace operational status
 * Tracks case lifecycle and processing state
 */
export type WorkspaceStatus = 
  | 'active'      // Case actively being worked
  | 'archived'    // Case completed/closed
  | 'processing'; // Evidence being processed

/**
 * Workspace metadata interface
 * Additional information for legal case management
 */
export interface WorkspaceMetadata {
  evidence_count: number;
  last_activity: string; // ISO timestamp
  total_evidence_size?: number; // In bytes
  processing_status?: 'idle' | 'processing' | 'failed';
  twelve_labs_status?: 'healthy' | 'degraded' | 'unhealthy';
}

/**
 * Enhanced workspace with metadata
 * Used for detailed workspace listings and management
 */
export interface WorkspaceWithMetadata extends Workspace {
  metadata: WorkspaceMetadata;
}

// =============================================================================
// SERVICE LAYER INTERFACES
// =============================================================================

/**
 * Workspace service interface
 * Defines contract for workspace database operations with RLS
 */
export interface IWorkspaceService {
  // Core CRUD operations following TDD specifications
  listUserWorkspaces(userId: string): Promise<Workspace[]>;
  createWorkspace(userId: string, data: CreateWorkspaceRequest): Promise<Workspace>;
  deleteWorkspace(userId: string, workspaceId: string): Promise<void>;
  
  // Workspace validation and metadata
  getWorkspaceById(userId: string, workspaceId: string): Promise<Workspace | null>;
  validateWorkspaceOwnership(userId: string, workspaceId: string): Promise<boolean>;
  getWorkspaceMetadata(userId: string, workspaceId: string): Promise<WorkspaceMetadata>;
  
  // Atomic operations for Twelve Labs integration
  createWorkspaceWithIndex(userId: string, data: CreateWorkspaceRequest, indexId: string): Promise<Workspace>;
  updateWorkspaceMetadata(userId: string, workspaceId: string, metadata: Partial<WorkspaceMetadata>): Promise<void>;
}

/**
 * Workspace controller interface
 * Defines contract for HTTP request handling with legal error management
 */
export interface IWorkspaceController {
  listWorkspaces: (req: AuthenticatedWorkspaceRequest, res: any) => Promise<void>;
  createWorkspace: (req: AuthenticatedWorkspaceRequest, res: any) => Promise<void>;
  deleteWorkspace: (req: AuthenticatedWorkspaceRequest, res: any) => Promise<void>;
}

// =============================================================================
// REQUEST/RESPONSE EXTENSIONS
// =============================================================================

/**
 * Extended Express request interface with authentication and workspace context
 * Ensures user context is available for attorney-client privilege protection
 */
export interface AuthenticatedWorkspaceRequest {
  user: {
    id: string;
    email: string;
  };
  params: {
    id?: string; // Workspace ID for parameterized routes
    workspaceId?: string; // Alternative parameter name
  };
  body: any; // Request body (typed per endpoint)
  headers: any; // Request headers
  ip?: string; // Client IP address
  method: string; // HTTP method
  path: string; // Request path
  get: (name: string) => string | undefined; // Header getter
}

/**
 * Express Response interface (re-exported for convenience)
 * Note: Using 'any' to avoid conflicts with Express Response type
 */
export interface WorkspaceResponse {
  status(code: number): WorkspaceResponse;
  json(data: any): WorkspaceResponse;
  send(data?: any): WorkspaceResponse;
}

// =============================================================================
// ERROR HANDLING TYPES
// =============================================================================

/**
 * Workspace-specific error codes
 * Legal-friendly error identification for professional users
 */
export enum WORKSPACE_ERROR_CODES {
  WORKSPACE_NOT_FOUND = 'WORKSPACE_NOT_FOUND',
  UNAUTHORIZED_ACCESS = 'UNAUTHORIZED_ACCESS',
  WORKSPACE_CREATION_FAILED = 'WORKSPACE_CREATION_FAILED',
  WORKSPACE_DELETION_FAILED = 'WORKSPACE_DELETION_FAILED',
  INVALID_WORKSPACE_NAME = 'INVALID_WORKSPACE_NAME',
  TWELVE_LABS_INTEGRATION_ERROR = 'TWELVE_LABS_INTEGRATION_ERROR',
  DATABASE_OPERATION_ERROR = 'DATABASE_OPERATION_ERROR',
  ATTORNEY_CLIENT_PRIVILEGE_VIOLATION = 'ATTORNEY_CLIENT_PRIVILEGE_VIOLATION'
}

/**
 * Workspace error interface
 * Structured error handling for legal applications
 */
export interface WorkspaceError {
  error: string; // Technical error description
  message: string; // Legal-friendly user message
  code: WORKSPACE_ERROR_CODES; // Structured error code
  timestamp: string; // ISO timestamp for audit trail
  workspace_id?: string | undefined; // Associated workspace ID if applicable
  user_id?: string | undefined; // User context for debugging (no PII)
}

// =============================================================================
// VALIDATION & UTILITY TYPES
// =============================================================================

/**
 * Workspace name validation rules
 * Legal case naming standards and character limits
 */
export interface WorkspaceValidationRules {
  minLength: number; // Minimum case name length
  maxLength: number; // Maximum case name length  
  allowedCharacters: RegExp; // Valid character pattern
  forbiddenWords: string[]; // Reserved/problematic terms
}

/**
 * Workspace operation context
 * Audit trail and compliance tracking
 */
export interface WorkspaceOperationContext {
  user_id: string;
  operation: 'create' | 'read' | 'update' | 'delete' | 'list';
  workspace_id?: string;
  timestamp: string;
  request_id?: string; // For request tracing
  ip_address?: string; // For audit logging
}

/**
 * Atomic workspace operation result
 * Tracks success/failure of combined database + Twelve Labs operations
 */
export interface AtomicWorkspaceResult {
  success: boolean;
  workspace?: Workspace;
  index_id?: string | undefined;
  error?: WorkspaceError;
  rollback_performed?: boolean;
  operation_duration_ms: number;
}

// =============================================================================
// DATABASE QUERY TYPES
// =============================================================================

/**
 * Workspace database query filters
 * Support for legal case management queries
 */
export interface WorkspaceQueryFilters {
  user_id: string; // Always required for RLS
  status?: WorkspaceStatus;
  created_after?: string; // ISO timestamp
  created_before?: string; // ISO timestamp
  name_contains?: string; // Case name search
  has_evidence?: boolean; // Filter by evidence presence
  limit?: number; // Result pagination
  offset?: number; // Result pagination
}

/**
 * Workspace query result
 * Database query response with metadata
 */
export interface WorkspaceQueryResult {
  workspaces: Workspace[];
  total_count: number;
  filtered_count: number;
  query_duration_ms: number;
}

// =============================================================================
// INTEGRATION TYPES
// =============================================================================

/**
 * Twelve Labs workspace integration data
 * Bridge between database workspace and AI service index
 */
export interface WorkspaceTwelveLabsData {
  workspace_id: string; // Database primary key
  index_id: string; // Twelve Labs index ID (same as workspace_id)
  index_name: string; // Generated legal-compliant name
  models: string[]; // Configured AI models
  status: 'creating' | 'ready' | 'deleting' | 'failed';
  video_count: number; // Number of evidence files processed
  last_sync: string; // ISO timestamp of last synchronization
}

/**
 * Workspace audit log entry
 * Legal compliance audit trail
 */
export interface WorkspaceAuditEntry {
  id: string;
  workspace_id: string;
  user_id: string;
  operation: string;
  details: Record<string, any>;
  timestamp: string;
  ip_address?: string;
  user_agent?: string;
  success: boolean;
  error_details?: string;
}

// =============================================================================
// TYPE GUARDS AND UTILITIES
// =============================================================================

/**
 * Type guard to check if object is a valid Workspace
 */
export function isWorkspace(obj: any): obj is Workspace {
  return (
    obj &&
    typeof obj.id === 'string' &&
    typeof obj.user_id === 'string' &&
    typeof obj.name === 'string' &&
    typeof obj.created_at === 'string' &&
    typeof obj.updated_at === 'string'
  );
}

/**
 * Type guard to check if request has valid authentication
 */
export function isAuthenticatedRequest(req: any): req is AuthenticatedWorkspaceRequest {
  return (
    req &&
    req.user &&
    typeof req.user.id === 'string' &&
    typeof req.user.email === 'string'
  );
}

/**
 * Type guard to check if error is a WorkspaceError
 */
export function isWorkspaceError(error: any): error is WorkspaceError {
  return (
    error &&
    typeof error.error === 'string' &&
    typeof error.message === 'string' &&
    typeof error.code === 'string' &&
    typeof error.timestamp === 'string'
  );
}

// =============================================================================
// EXPORT ALL TYPES
// =============================================================================

export type {
  // Re-export core interfaces for convenience
  Workspace as WorkspaceRecord,
  CreateWorkspaceRequest as CreateRequest,
  CreateWorkspaceResponse as CreateResponse,
  WorkspaceListResponse as ListResponse,
  WorkspaceDeleteResponse as DeleteResponse,
  
  // Re-export service interfaces
  IWorkspaceService as WorkspaceService,
  IWorkspaceController as WorkspaceController,
  
  // Re-export metadata types
  WorkspaceMetadata as Metadata,
  WorkspaceWithMetadata as EnhancedWorkspace,
  
  // Re-export utility types
  WorkspaceOperationContext as OperationContext,
  AtomicWorkspaceResult as AtomicResult,
  WorkspaceQueryFilters as QueryFilters,
  WorkspaceQueryResult as QueryResult,
};