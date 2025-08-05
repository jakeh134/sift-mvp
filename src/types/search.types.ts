/**
 * Search Types for Legal Evidence Cross-Case Search
 * 
 * Workspace-scoped search interfaces that extend Twelve Labs types
 * for attorney-client privilege compliant evidence search operations.
 */

import { SearchRequest, SearchResponse, SearchOption, SearchResult } from './twelvelabs.types';

// =============================================================================
// WORKSPACE-SCOPED SEARCH REQUEST TYPES
// =============================================================================

/**
 * Frontend JSON request interface for workspace search
 * CES-001 handles JSON validation, CES-002 converts to FormData for Twelve Labs API
 */
export interface WorkspaceSearchRequest {
  /** Natural language search query for evidence */
  query: string;
  
  /** Search modalities - corrected to match real Twelve Labs API */
  options?: SearchOption[];
  
  /** Confidence threshold for legal admissibility control */
  threshold?: 'low' | 'medium' | 'high';
  
  /** Result grouping for legal analysis */
  groupBy?: 'clip' | 'video';
  
  /** Page limit for result pagination */
  pageLimit?: number;
}

/**
 * Internal validated search request with workspace context
 * Used internally after CES-001 validation before CES-002 processing
 */
export interface ValidatedWorkspaceSearchRequest extends WorkspaceSearchRequest {
  /** Workspace (case) ID for attorney-client privilege isolation */
  workspaceId: string;
  
  /** Authenticated user ID for audit logging */
  userId: string;
  
  /** Twelve Labs index ID for the workspace */
  indexId: string;
  
  /** Request timestamp for audit trail */
  timestamp: string;
  
  /** Validation status */
  validated: true;
}

/**
 * Search request conversion interface for CES-002
 * Prepared structure for Twelve Labs API FormData conversion
 * 
 * IMPORTANT: CES-002 Implementation Notes:
 * - Convert camelCase → snake_case (pageLimit → page_limit)
 * - Convert JSON → FormData for actual API calls
 * - Real API uses: ["visual", "audio"] only (verified)
 */
export interface TwelveLabsSearchPayload {
  /** Extends base SearchRequest with workspace context */
  searchRequest: SearchRequest;
  
  /** Workspace metadata for legal compliance */
  workspaceContext: {
    workspaceId: string;
    userId: string;
    caseName?: string;
    caseNumber?: string;
  };
  
  /** Audit information for legal compliance */
  auditInfo: {
    requestId: string;
    timestamp: string;
    userAgent?: string;
    ipAddress?: string;
  };
}

// =============================================================================
// WORKSPACE-SCOPED SEARCH RESPONSE TYPES  
// =============================================================================

/**
 * Enhanced search response with legal metadata
 * Extends Twelve Labs SearchResponse with workspace context
 */
export interface WorkspaceSearchResponse extends SearchResponse {
  /** Workspace metadata for case identification */
  workspaceContext: {
    workspaceId: string;
    workspaceName: string;
    caseNumber?: string;
    indexId: string;
  };
  
  /** Legal compliance metadata */
  legalMetadata: {
    searchTimestamp: string;
    confidenceLevel: 'low' | 'medium' | 'high';
    totalEvidenceFiles: number;
    searchDuration: number;
    resultCount: number;
  };
  
  /** Enhanced search results with legal context */
  data: LegalSearchResult[];
}

/**
 * Enhanced search result with legal evidence context
 * Extends Twelve Labs SearchResult with evidence metadata
 */
export interface LegalSearchResult extends SearchResult {
  /** Evidence file metadata for legal context */
  evidenceMetadata: {
    evidenceId: string;
    originalFilename: string;
    uploadTimestamp: string;
    fileSize?: number;
    duration?: number;
    chunkIndex?: number; // For chunked evidence files
  };
  
  /** Legal analysis metadata */
  legalContext: {
    evidenceType: 'video' | 'audio' | 'mixed';
    relevanceScore: number;
    timelinePosition?: string; // Human-readable time position
    transcriptionAvailable: boolean;
  };
}

// =============================================================================
// SEARCH ERROR TYPES FOR LEGAL COMPLIANCE
// =============================================================================

/**
 * Legal-specific search error interface
 * Professional error messages for attorney use
 */
export interface LegalSearchError {
  /** Error classification */
  error: string;
  
  /** Professional error message for legal users */
  message: string;
  
  /** Error code for support and debugging */
  code: LegalSearchErrorCode;
  
  /** Timestamp for audit trail */
  timestamp: string;
  
  /** Support reference ID for professional assistance */
  supportReferenceId: string;
  
  /** Workspace context for case identification */
  workspaceId?: string;
  
  /** User context for audit trail */
  userId?: string;
  
  /** Original query for error context */
  searchQuery?: string;
  
  /** Suggested action for legal professionals */
  suggestedAction: string;
  
  /** Whether the operation can be retried */
  retryable: boolean;
}

/**
 * Legal search error codes for professional support
 */
export enum LegalSearchErrorCode {
  // Authentication & Authorization Errors
  AUTHENTICATION_REQUIRED = 'SEARCH_AUTH_REQUIRED',
  WORKSPACE_ACCESS_DENIED = 'SEARCH_WORKSPACE_DENIED',
  CASE_ACCESS_UNAUTHORIZED = 'SEARCH_CASE_UNAUTHORIZED',
  
  // Request Validation Errors
  INVALID_SEARCH_QUERY = 'SEARCH_QUERY_INVALID',
  MISSING_REQUIRED_FIELDS = 'SEARCH_FIELDS_MISSING',
  QUERY_TOO_COMPLEX = 'SEARCH_QUERY_COMPLEX',
  INVALID_SEARCH_OPTIONS = 'SEARCH_OPTIONS_INVALID',
  
  // Workspace & Index Errors
  WORKSPACE_NOT_FOUND = 'SEARCH_WORKSPACE_NOT_FOUND',
  INDEX_NOT_CONFIGURED = 'SEARCH_INDEX_NOT_CONFIGURED',
  NO_EVIDENCE_AVAILABLE = 'SEARCH_NO_EVIDENCE',
  INDEX_PROCESSING_INCOMPLETE = 'SEARCH_INDEX_PROCESSING',
  
  // Search Operation Errors
  SEARCH_SERVICE_UNAVAILABLE = 'SEARCH_SERVICE_UNAVAILABLE',
  SEARCH_TIMEOUT = 'SEARCH_OPERATION_TIMEOUT',
  SEARCH_QUOTA_EXCEEDED = 'SEARCH_QUOTA_EXCEEDED',
  SEARCH_PROCESSING_ERROR = 'SEARCH_PROCESSING_ERROR',
  
  // System Errors
  DATABASE_ERROR = 'SEARCH_DATABASE_ERROR',
  INTERNAL_SERVER_ERROR = 'SEARCH_INTERNAL_ERROR',
  RATE_LIMIT_EXCEEDED = 'SEARCH_RATE_LIMIT_EXCEEDED'
}

// =============================================================================
// SEARCH HISTORY & AUDIT TYPES
// =============================================================================

/**
 * Search history entry for legal audit compliance
 * Prepared for CES-004 chat message storage integration
 */
export interface SearchHistoryEntry {
  /** Unique search operation identifier */
  searchId: string;
  
  /** Workspace context for case isolation */
  workspaceId: string;
  
  /** User performing the search */
  userId: string;
  
  /** Original search query */
  query: string;
  
  /** Search configuration used */
  searchOptions: SearchOption[];
  
  /** Search timestamp */
  timestamp: string;
  
  /** Search results metadata */
  resultMetadata: {
    resultCount: number;
    searchDuration: number;
    confidenceLevel: 'low' | 'medium' | 'high';
    indexId: string;
  };
  
  /** Success/failure status */
  status: 'success' | 'error' | 'timeout';
  
  /** Error information if applicable */
  error?: LegalSearchError;
}

/**
 * Search audit context for legal compliance logging
 */
export interface SearchAuditContext {
  /** Operation being performed */
  operation: 'cross_evidence_search' | 'search_validation' | 'search_error_handling';
  
  /** User context */
  userId: string;
  
  /** Workspace context */
  workspaceId: string;
  
  /** Request metadata */
  requestMetadata: {
    timestamp: string;
    userAgent?: string;
    ipAddress?: string;
    requestId: string;
  };
  
  /** Search details */
  searchDetails: {
    query: string;
    options: SearchOption[];
    threshold?: 'low' | 'medium' | 'high';
  };
  
  /** Operation outcome */
  outcome: 'success' | 'error' | 'validation_failed' | 'unauthorized';
  
  /** Performance metrics */
  performanceMetrics?: {
    validationTime: number;
    searchTime?: number;
    totalTime: number;
  };
}

// =============================================================================
// SEARCH CONFIGURATION TYPES
// =============================================================================

/**
 * Legal search configuration for workspace
 * Prepared for future search customization per case
 */
export interface LegalSearchConfiguration {
  /** Workspace identifier */
  workspaceId: string;
  
  /** Default search options for this case */
  defaultSearchOptions: SearchOption[];
  
  /** Default confidence threshold */
  defaultThreshold: 'low' | 'medium' | 'high';
  
  /** Result pagination preferences */
  defaultPageLimit: number;
  
  /** Legal-specific settings */
  legalSettings: {
    /** Require transcription for spoken evidence */
    requireTranscription: boolean;
    
    /** Enable timeline correlation */
    enableTimelineAnalysis: boolean;
    
    /** Evidence admissibility filtering */
    admissibilityFiltering: boolean;
  };
  
  /** Audit settings */
  auditSettings: {
    /** Log all search queries */
    logAllQueries: boolean;
    
    /** Retain search history */
    retainSearchHistory: boolean;
    
    /** History retention days */
    historyRetentionDays: number;
  };
}

// =============================================================================
// REQUEST VALIDATION TYPES
// =============================================================================

/**
 * Search request validation result
 */
export interface SearchValidationResult {
  /** Whether validation passed */
  isValid: boolean;
  
  /** Validation errors if any */
  errors: SearchValidationError[];
  
  /** Validated and sanitized request */
  validatedRequest?: ValidatedWorkspaceSearchRequest | undefined;
  
  /** Validation metadata */
  validationMetadata: {
    timestamp: string;
    validationDuration: number;
    rulesApplied: string[];
  };
}

/**
 * Individual validation error
 */
export interface SearchValidationError {
  /** Field that failed validation */
  field: string;
  
  /** Validation error code */
  code: string;
  
  /** Human-readable error message */
  message: string;
  
  /** Professional message for legal users */
  legalMessage: string;
  
  /** Suggested correction */
  suggestion?: string;
}

// =============================================================================
// RESPONSE FORMATTING TYPES
// =============================================================================

/**
 * Professional search response format for legal users
 */
export interface ProfessionalSearchResponse {
  /** Search operation success status */
  success: boolean;
  
  /** Search results with legal context */
  results?: WorkspaceSearchResponse;
  
  /** Error information if applicable */
  error?: LegalSearchError;
  
  /** Search metadata for legal documentation */
  searchMetadata: {
    searchId: string;
    timestamp: string;
    query: string;
    resultCount: number;
    searchDuration: number;
    workspaceName: string;
  };
  
  /** Professional summary for legal documentation */
  summary: {
    /** Human-readable search summary */
    description: string;
    
    /** Key findings highlight */
    keyFindings: string[];
    
    /** Next steps suggestion */
    suggestedActions: string[];
  };
}

// =============================================================================
// TYPE GUARDS AND UTILITIES
// =============================================================================

/**
 * Type guard for WorkspaceSearchRequest
 */
export function isWorkspaceSearchRequest(obj: any): obj is WorkspaceSearchRequest {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    typeof obj.query === 'string' &&
    obj.query.length > 0 &&
    (obj.options === undefined || Array.isArray(obj.options)) &&
    (obj.threshold === undefined || ['low', 'medium', 'high'].includes(obj.threshold))
  );
}

/**
 * Type guard for ValidatedWorkspaceSearchRequest
 */
export function isValidatedWorkspaceSearchRequest(obj: any): obj is ValidatedWorkspaceSearchRequest {
  return (
    isWorkspaceSearchRequest(obj) &&
    typeof (obj as any).workspaceId === 'string' &&
    typeof (obj as any).userId === 'string' &&
    typeof (obj as any).indexId === 'string' &&
    (obj as any).validated === true
  );
}

/**
 * Type guard for LegalSearchError
 */
export function isLegalSearchError(obj: any): obj is LegalSearchError {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    typeof obj.error === 'string' &&
    typeof obj.message === 'string' &&
    Object.values(LegalSearchErrorCode).includes(obj.code) &&
    typeof obj.retryable === 'boolean'
  );
}