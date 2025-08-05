/**
 * Search Controller - Cross-Evidence Search Foundation
 * 
 * Handles JSON search requests from frontend with professional validation,
 * authentication, and audit logging. Prepares requests for CES-002 Twelve Labs integration.
 * Maintains attorney-client privilege through workspace isolation.
 */

import { Response } from 'express';
import { 
  ValidatedWorkspaceSearchRequest,
  LegalSearchError,
  LegalSearchErrorCode,
  SearchValidationResult,
  SearchValidationError,
  ProfessionalSearchResponse,
  SearchAuditContext
} from '../types/search.types';
import { AuthenticatedWorkspaceRequest } from '../types/workspace.types';
import { SearchOption } from '../types/twelvelabs.types';
import { getWorkspaceService } from '../services/workspaceService';
import { getTwelveLabsSearchService } from '../services/twelveLabsSearchService';
import { getLegalQueryOptimizer } from '../utils/legal-query-optimizer';
import { legalAuditLogger } from '../utils/aiErrorHandler';

// =============================================================================
// SEARCH CONTROLLER CLASS
// =============================================================================

/**
 * Search Controller for workspace-scoped evidence search
 * Implements CES-001 foundation with JSON validation and professional error handling
 */
export class SearchController {
  private workspaceService = getWorkspaceService();
  private searchService = getTwelveLabsSearchService();
  private queryOptimizer = getLegalQueryOptimizer();

  /**
   * Handle search request from frontend
   * POST /api/workspaces/:id/search
   * 
   * @param req - Authenticated workspace request with search payload
   * @param res - Express response
   */
  async handleSearchRequest(req: AuthenticatedWorkspaceRequest, res: Response): Promise<void> {
    const startTime = Date.now();
    const requestId = this.generateRequestId();
    
    try {
      // Extract workspace context from authenticated request
      const workspaceId = req.params.id!; // Guaranteed by route parameter
      const userId = req.user!.id; // Guaranteed by authenticateUser middleware
      
      // Log search request for legal audit trail
      const auditContext: SearchAuditContext = {
        operation: 'cross_evidence_search',
        userId,
        workspaceId,
        requestMetadata: {
          timestamp: new Date().toISOString(),
          userAgent: req.get('User-Agent') || 'Unknown',
          ipAddress: req.ip || 'Unknown',
          requestId
        },
        searchDetails: {
          query: req.body?.query || '',
          options: req.body?.options || []
        },
        outcome: 'success' // Will be updated if errors occur
      };

      legalAuditLogger.info('Cross-evidence search request initiated', auditContext);

      // Step 1: Validate JSON request format and required fields
      const validationResult = await this.validateSearchRequest(req.body, workspaceId, userId);
      
      if (!validationResult.isValid) {
        auditContext.outcome = 'validation_failed';
        auditContext.performanceMetrics = {
          validationTime: Date.now() - startTime,
          totalTime: Date.now() - startTime
        };

        legalAuditLogger.warn('Search request validation failed', {
          ...auditContext,
          validationErrors: validationResult.errors
        });

        const validationError = this.createValidationError(validationResult.errors, requestId);
        res.status(400).json({
          success: false,
          error: validationError,
          searchMetadata: {
            searchId: requestId,
            timestamp: new Date().toISOString(),
            query: req.body?.query || '',
            resultCount: 0,
            searchDuration: Date.now() - startTime,
            workspaceName: 'Unknown'
          },
          summary: {
            description: 'Search request validation failed',
            keyFindings: [],
            suggestedActions: validationError.suggestedAction ? [validationError.suggestedAction] : []
          }
        });
        return;
      }

      // Step 2: Get workspace context for legal metadata
      const workspace = await this.workspaceService.getWorkspaceById(userId, workspaceId);
      
      if (!workspace) {
        auditContext.outcome = 'unauthorized';
        const unauthorizedError = this.createWorkspaceNotFoundError(workspaceId, requestId);
        
        legalAuditLogger.error('Workspace not found during search request', auditContext);
        
        res.status(404).json({
          success: false,
          error: unauthorizedError,
          searchMetadata: {
            searchId: requestId,
            timestamp: new Date().toISOString(),
            query: req.body?.query || '',
            resultCount: 0,
            searchDuration: Date.now() - startTime,
            workspaceName: 'Not Found'
          },
          summary: {
            description: 'Case workspace not accessible',
            keyFindings: [],
            suggestedActions: [unauthorizedError.suggestedAction]
          }
        });
        return;
      }

      // Update audit context with workspace information
      const validatedRequest = validationResult.validatedRequest!;
      auditContext.searchDetails = {
        query: validatedRequest.query,
        options: validatedRequest.options || [],
        ...(validatedRequest.threshold && { threshold: validatedRequest.threshold })
      };

      // Step 3: Optimize query for legal terminology (optional enhancement)
      const validationTime = Date.now() - startTime;
      let optimizedQuery = validatedRequest.query;
      
      try {
        const queryOptimization = this.queryOptimizer.optimizeQuery(validatedRequest.query);
        if (queryOptimization.confidence > 0.6) {
          optimizedQuery = queryOptimization.optimizedQuery;
          legalAuditLogger.info('Query optimized for legal terminology', {
            originalQuery: validatedRequest.query,
            optimizedQuery,
            confidence: queryOptimization.confidence,
            expansions: queryOptimization.expansions.length
          });
        }
      } catch (optimizationError) {
        legalAuditLogger.warn('Query optimization failed, using original query', {
          error: optimizationError instanceof Error ? optimizationError.message : 'Unknown error'
        });
      }

      // Update validated request with optimized query
      const finalValidatedRequest = {
        ...validatedRequest,
        query: optimizedQuery
      };
      
      legalAuditLogger.info('Search request validated successfully', {
        ...auditContext,
        validationTime,
        workspaceName: workspace.name,
        queryOptimized: optimizedQuery !== validatedRequest.query
      });

      // Step 4: Execute Twelve Labs cross-evidence search (CES-002 Integration)
      const searchResponse = await this.searchService.executeWorkspaceSearch(
        workspaceId, 
        finalValidatedRequest
      );

      // Step 5: Build professional search response for legal users
      const responsePayload: ProfessionalSearchResponse = {
        success: true,
        results: searchResponse,
        searchMetadata: {
          searchId: requestId,
          timestamp: new Date().toISOString(),
          query: validatedRequest.query,
          resultCount: searchResponse.data.length,
          searchDuration: Date.now() - startTime,
          workspaceName: workspace.name
        },
        summary: {
          description: `Found ${searchResponse.data.length} relevant evidence clips in case "${workspace.name}"`,
          keyFindings: this.extractKeyFindings(searchResponse),
          suggestedActions: this.generateSuggestedActions(searchResponse)
        }
      };

      // Step 6: Audit successful search completion
      auditContext.performanceMetrics = {
        validationTime,
        searchTime: Date.now() - startTime - validationTime,
        totalTime: Date.now() - startTime
      };

      legalAuditLogger.info('Cross-evidence search completed successfully', {
        ...auditContext,
        resultCount: searchResponse.data.length,
        confidenceLevel: searchResponse.legalMetadata.confidenceLevel,
        totalEvidenceFiles: searchResponse.legalMetadata.totalEvidenceFiles
      });

      res.status(200).json(responsePayload);

    } catch (error) {
      // Handle unexpected errors with professional legal messaging
      const processingTime = Date.now() - startTime;
      
      legalAuditLogger.error('Search request processing error', {
        requestId,
        error: error instanceof Error ? error.message : 'Unknown error',
        processingTime,
        workspaceId: req.params.id,
        userId: req.user?.id,
        stack: error instanceof Error ? error.stack : undefined
      });

      const serverError = this.createServerError(error, requestId);
      
      res.status(500).json({
        success: false,
        error: serverError,
        searchMetadata: {
          searchId: requestId,
          timestamp: new Date().toISOString(),
          query: req.body?.query || '',
          resultCount: 0,
          searchDuration: processingTime,
          workspaceName: 'Error'
        },
        summary: {
          description: 'Search request processing encountered an error',
          keyFindings: [],
          suggestedActions: [serverError.suggestedAction]
        }
      });
    }
  }

  // =============================================================================
  // REQUEST VALIDATION METHODS
  // =============================================================================

  /**
   * Validate search request format and sanitize input
   * @param requestBody - Raw request body from frontend
   * @param workspaceId - Workspace identifier for context
   * @param userId - User identifier for audit
   * @returns Validation result with errors or validated request
   */
  private async validateSearchRequest(
    requestBody: any,
    workspaceId: string,
    userId: string
  ): Promise<SearchValidationResult> {
    const startTime = Date.now();
    const errors: SearchValidationError[] = [];
    const rulesApplied: string[] = [];

    // Rule 1: Check basic request structure
    rulesApplied.push('basic_structure_validation');
    
    // Manual validation instead of type guard to avoid import issues
    const isValidStructure = (
      typeof requestBody === 'object' &&
      requestBody !== null &&
      typeof requestBody.query === 'string' &&
      requestBody.query.length > 0 &&
      (requestBody.options === undefined || Array.isArray(requestBody.options)) &&
      (requestBody.threshold === undefined || ['low', 'medium', 'high'].includes(requestBody.threshold))
    );
    
    if (!isValidStructure) {
      if (!requestBody || typeof requestBody !== 'object') {
        errors.push({
          field: 'request',
          code: 'INVALID_REQUEST_FORMAT',
          message: 'Request must be a valid JSON object',
          legalMessage: 'Search request format is invalid - please use the search interface',
          suggestion: 'Ensure request is properly formatted JSON'
        });
      }

      if (!requestBody.query || typeof requestBody.query !== 'string') {
        errors.push({
          field: 'query',
          code: 'MISSING_SEARCH_QUERY',
          message: 'Search query is required and must be a string',
          legalMessage: 'Please enter a search query to find relevant evidence',
          suggestion: 'Enter descriptive terms about what you are looking for'
        });
      }
    }

    // Rule 2: Validate query content
    rulesApplied.push('query_content_validation');
    if (requestBody.query) {
      const query = requestBody.query.trim();
      
      if (query.length === 0) {
        errors.push({
          field: 'query',
          code: 'EMPTY_SEARCH_QUERY',
          message: 'Search query cannot be empty',
          legalMessage: 'Please enter search terms to find evidence',
          suggestion: 'Enter keywords related to the evidence you need'
        });
      }

      if (query.length > 500) {
        errors.push({
          field: 'query',
          code: 'QUERY_TOO_LONG',
          message: 'Search query exceeds maximum length of 500 characters',
          legalMessage: 'Search query is too complex - please use simpler terms',
          suggestion: 'Break down complex searches into multiple simpler queries'
        });
      }

      // Sanitize query for safety
      if (query.includes('<script>') || query.includes('javascript:')) {
        errors.push({
          field: 'query',
          code: 'UNSAFE_QUERY_CONTENT',
          message: 'Search query contains unsafe content',
          legalMessage: 'Search query contains invalid characters',
          suggestion: 'Use only descriptive text for searching evidence'
        });
      }
    }

    // Rule 3: Validate search options against corrected Twelve Labs API
    rulesApplied.push('search_options_validation');
    if (requestBody.options) {
      if (!Array.isArray(requestBody.options)) {
        errors.push({
          field: 'options',
          code: 'INVALID_OPTIONS_FORMAT',
          message: 'Search options must be an array',
          legalMessage: 'Search configuration is invalid',
          suggestion: 'Contact support for search configuration assistance'
        });
      } else {
        const validOptions: SearchOption[] = ['visual', 'audio'];
        const invalidOptions = requestBody.options.filter((opt: any) => !validOptions.includes(opt));
        
        if (invalidOptions.length > 0) {
          errors.push({
            field: 'options',
            code: 'INVALID_SEARCH_OPTIONS',
            message: `Invalid search options: ${invalidOptions.join(', ')}. Valid options: ${validOptions.join(', ')}`,
            legalMessage: 'Search configuration contains unsupported options',
            suggestion: `Use only supported search types: ${validOptions.join(', ')}`
          });
        }
      }
    }

    // Rule 4: Validate threshold parameter
    rulesApplied.push('threshold_validation');
    if (requestBody.threshold && !['low', 'medium', 'high'].includes(requestBody.threshold)) {
      errors.push({
        field: 'threshold',
        code: 'INVALID_THRESHOLD',
        message: 'Threshold must be "low", "medium", or "high"',
        legalMessage: 'Search confidence level is invalid',
        suggestion: 'Choose low, medium, or high confidence level'
      });
    }

    // Rule 5: Validate pagination parameters
    rulesApplied.push('pagination_validation');
    if (requestBody.pageLimit !== undefined) {
      if (!Number.isInteger(requestBody.pageLimit) || requestBody.pageLimit < 1 || requestBody.pageLimit > 100) {
        errors.push({
          field: 'pageLimit',
          code: 'INVALID_PAGE_LIMIT',
          message: 'Page limit must be an integer between 1 and 100',
          legalMessage: 'Result limit is invalid',
          suggestion: 'Use a number between 1 and 100 for result limit'
        });
      }
    }

    // Create validation result
    const isValid = errors.length === 0;
    const validationDuration = Date.now() - startTime;

    let validatedRequest: ValidatedWorkspaceSearchRequest | undefined;
    
    if (isValid) {
      // Create validated request with workspace context
      validatedRequest = {
        query: requestBody.query.trim(),
        options: requestBody.options || ['visual', 'audio'], // Default to all available search types
        threshold: requestBody.threshold || 'medium', // Default to medium confidence
        groupBy: requestBody.groupBy || 'clip', // Default to clip-level results
        pageLimit: requestBody.pageLimit || 20, // Default to 20 results
        workspaceId,
        userId,
        indexId: '', // Will be populated from workspace data
        timestamp: new Date().toISOString(),
        validated: true
      };
    }

    return {
      isValid,
      errors,
      validatedRequest: isValid ? validatedRequest : undefined,
      validationMetadata: {
        timestamp: new Date().toISOString(),
        validationDuration,
        rulesApplied
      }
    };
  }

  // =============================================================================
  // ERROR CREATION METHODS
  // =============================================================================

  /**
   * Create validation error from validation results
   */
  private createValidationError(errors: SearchValidationError[], requestId: string): LegalSearchError {
    const primaryError = errors[0]; // Use first error as primary
    const errorCount = errors.length;
    
    if (!primaryError) {
      return {
        error: 'Search request validation failed',
        message: 'Invalid search request format',
        code: LegalSearchErrorCode.INVALID_SEARCH_QUERY,
        timestamp: new Date().toISOString(),
        supportReferenceId: requestId,
        suggestedAction: 'Please review your search parameters and try again',
        retryable: true
      };
    }
    
    return {
      error: 'Search request validation failed',
      message: errorCount === 1 
        ? primaryError.legalMessage
        : `${errorCount} validation errors found: ${primaryError.legalMessage}`,
      code: LegalSearchErrorCode.INVALID_SEARCH_QUERY,
      timestamp: new Date().toISOString(),
      supportReferenceId: requestId,
      suggestedAction: primaryError.suggestion || 'Please review your search parameters and try again',
      retryable: true
    };
  }

  /**
   * Create workspace not found error
   */
  private createWorkspaceNotFoundError(workspaceId: string, requestId: string): LegalSearchError {
    return {
      error: 'Case workspace not found',
      message: 'The requested case is not available or you do not have access',
      code: LegalSearchErrorCode.WORKSPACE_NOT_FOUND,
      timestamp: new Date().toISOString(),
      supportReferenceId: requestId,
      workspaceId,
      suggestedAction: 'Verify the case identifier and your access permissions',
      retryable: false
    };
  }

  /**
   * Create server error for unexpected failures
   */
  private createServerError(_error: any, requestId: string): LegalSearchError {
    return {
      error: 'Search service error',
      message: 'An unexpected error occurred while processing your search request',
      code: LegalSearchErrorCode.INTERNAL_SERVER_ERROR,
      timestamp: new Date().toISOString(),
      supportReferenceId: requestId,
      suggestedAction: 'Please try again or contact support with reference ID: ' + requestId,
      retryable: true
    };
  }

  // =============================================================================
  // UTILITY METHODS
  // =============================================================================

  /**
   * Generate unique request ID for audit trail
   */
  private generateRequestId(): string {
    const timestamp = Date.now().toString(36);
    const randomPart = Math.random().toString(36).substr(2, 8);
    return `search-${timestamp}-${randomPart}`;
  }

  /**
   * Extract key findings from search response for legal summary
   * @param searchResponse - Workspace search response
   * @returns string[] - Key findings for legal professionals
   */
  private extractKeyFindings(searchResponse: any): string[] {
    const findings: string[] = [];

    if (searchResponse.data.length > 0) {
      const highConfidenceResults = searchResponse.data.filter((result: any) => 
        result.confidence === 'high'
      ).length;
      
      if (highConfidenceResults > 0) {
        findings.push(`${highConfidenceResults} high-confidence matches found`);
      }

      const transcriptionResults = searchResponse.data.filter((result: any) => 
        result.transcription
      ).length;
      
      if (transcriptionResults > 0) {
        findings.push(`${transcriptionResults} results include spoken evidence transcription`);
      }

      // Evidence type analysis
      const evidenceTypes = new Set(searchResponse.data.map((result: any) => 
        result.legalContext?.evidenceType || 'unknown'
      ));
      
      if (evidenceTypes.size > 1) {
        findings.push(`Evidence found across ${evidenceTypes.size} different media types`);
      }
    } else {
      findings.push('No matching evidence found for search criteria');
    }

    return findings;
  }

  /**
   * Generate suggested actions based on search response
   * @param searchResponse - Workspace search response
   * @returns string[] - Suggested actions for legal professionals
   */
  private generateSuggestedActions(searchResponse: any): string[] {
    const actions: string[] = [];

    if (searchResponse.data.length === 0) {
      actions.push('Try broader search terms or different legal terminology');
      actions.push('Review evidence file processing status');
      actions.push('Consider using different search options (visual/audio)');
    } else {
      actions.push('Review evidence clips for relevance to case');
      
      const hasTranscription = searchResponse.data.some((result: any) => result.transcription);
      if (hasTranscription) {
        actions.push('Analyze transcribed spoken evidence for legal significance');
      }

      if (searchResponse.data.length > 10) {
        actions.push('Consider refining search terms to narrow results');
      }

      actions.push('Document findings in case preparation materials');
    }

    return actions;
  }
}

// =============================================================================
// CONTROLLER FACTORY AND EXPORT
// =============================================================================

/**
 * Search controller singleton instance
 */
let searchControllerInstance: SearchController | null = null;

/**
 * Get search controller instance (singleton pattern)
 * @returns SearchController instance
 */
export function getSearchController(): SearchController {
  if (!searchControllerInstance) {
    searchControllerInstance = new SearchController();
  }
  return searchControllerInstance;
}

/**
 * Create new search controller instance (for testing)
 * @returns New SearchController instance
 */
export function createSearchController(): SearchController {
  return new SearchController();
}

/**
 * Default export for convenience
 */
export default getSearchController;