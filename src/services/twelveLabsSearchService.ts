/**
 * Twelve Labs Search Service - CES-002 Implementation
 * 
 * Direct API integration for cross-evidence search using fetch with multipart/form-data.
 * Implements legal-grade search functionality with evidence attribution and confidence scoring.
 * Maintains attorney-client privilege through workspace isolation.
 */

import { 
  ValidatedWorkspaceSearchRequest,
  WorkspaceSearchResponse,
  LegalSearchResult 
} from '../types/search.types';
import { SearchResponse, SearchResult } from '../types/twelvelabs.types';
import { mapToTwelveLabsError, createLegalRateLimitHandler } from '../utils/twelve-labs-error-handler';
import { translateToLegalError, legalAuditLogger } from '../utils/aiErrorHandler';
import { supabaseClient as supabase } from '../config/supabase';

// =============================================================================
// TWELVE LABS SEARCH API INTEGRATION
// =============================================================================

/**
 * Core Twelve Labs Search Service
 * Implements direct API integration using fetch with FormData conversion
 */
export class TwelveLabsSearchService {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly rateLimitHandler;
  private readonly logger = legalAuditLogger;

  constructor() {
    this.apiKey = process.env.TWELVE_LABS_API_KEY!;
    this.baseUrl = 'https://api.twelvelabs.io/v1.3';
    this.rateLimitHandler = createLegalRateLimitHandler();

    if (!this.apiKey) {
      throw new Error('TWELVE_LABS_API_KEY environment variable is required');
    }
  }

  /**
   * Execute cross-evidence search for a workspace
   * @param workspaceId - Case workspace identifier
   * @param searchRequest - Validated search request from CES-001
   * @returns Promise<WorkspaceSearchResponse> - Enhanced search results with legal metadata
   */
  async executeWorkspaceSearch(
    workspaceId: string, 
    searchRequest: ValidatedWorkspaceSearchRequest
  ): Promise<WorkspaceSearchResponse> {
    const startTime = Date.now();
    const requestId = this.generateRequestId();

    try {
      this.logger.info('Starting Twelve Labs cross-evidence search', {
        workspaceId,
        query: searchRequest.query,
        options: searchRequest.options,
        requestId
      });

      // Step 1: Resolve workspace to Twelve Labs index ID
      const indexId = await this.getWorkspaceIndexId(workspaceId);

      // Step 2: Convert CES-001 JSON to Twelve Labs FormData
      const formData = this.convertToTwelveLabsRequest(searchRequest, indexId);

      // Step 3: Execute search API call with rate limiting
      const rawResponse = await this.rateLimitHandler.executeWithRetry(
        async () => await this.callTwelveLabsSearchAPI(formData),
        {
          operation: 'cross_evidence_search',
          evidenceId: workspaceId,
          attemptNumber: 1,
          totalAttempts: 3
        }
      );

      // Step 4: Enhance results with evidence attribution
      const enhancedResponse = await this.enhanceSearchResults(rawResponse, workspaceId);

      // Step 5: Process complete response for legal professionals
      const legalResponse = await this.processLegalSearchResponse(
        enhancedResponse, 
        workspaceId, 
        searchRequest
      );

      const duration = Date.now() - startTime;

      this.logger.info('Cross-evidence search completed successfully', {
        workspaceId,
        requestId,
        resultCount: legalResponse.data.length,
        searchDuration: duration,
        totalEvidenceFiles: legalResponse.legalMetadata.totalEvidenceFiles
      });

      return legalResponse;

    } catch (error) {
      const duration = Date.now() - startTime;
      
      this.logger.error('Cross-evidence search failed', {
        workspaceId,
        requestId,
        query: searchRequest.query,
        error: error instanceof Error ? error.message : 'Unknown error',
        duration
      });

      // Convert to legal-friendly error
      const twelveLabsError = mapToTwelveLabsError(error, { operation: 'cross_evidence_search' });

      throw translateToLegalError(twelveLabsError, {
        operation: 'cross_evidence_search',
        workspaceName: workspaceId,
        timestamp: new Date().toISOString()
      });
    }
  }

  // =============================================================================
  // TWELVE LABS API INTEGRATION (DIRECT FETCH)
  // =============================================================================

  /**
   * Convert CES-001 JSON request to Twelve Labs API FormData
   * CRITICAL: Field mapping must be exact - query → query_text, options → search_options
   */
  private convertToTwelveLabsRequest(
    cesOneRequest: ValidatedWorkspaceSearchRequest, 
    indexId: string
  ): FormData {
    const formData = new FormData();
    
    // Required fields with exact API mapping
    formData.append('index_id', indexId);
    formData.append('query_text', cesOneRequest.query);
    
    // Handle search_options array properly - each option as separate append
    const searchOptions = cesOneRequest.options || ['visual', 'audio'];
    searchOptions.forEach(option => {
      formData.append('search_options', option);
    });
    
    // Optional legal parameters for admissibility control
    formData.append('threshold', cesOneRequest.threshold || 'medium');
    formData.append('group_by', cesOneRequest.groupBy || 'clip');
    formData.append('page_limit', String(cesOneRequest.pageLimit || 20));
    formData.append('internal_debug', 'false');

    return formData;
  }

  /**
   * Direct Twelve Labs API call using fetch with multipart/form-data
   * CRITICAL: Do NOT set Content-Type header - browser handles multipart boundary
   */
  private async callTwelveLabsSearchAPI(formData: FormData): Promise<SearchResponse> {
    const response = await fetch(`${this.baseUrl}/search`, {
      method: 'POST',
      body: formData,
      headers: {
        'x-api-key': this.apiKey
        // Note: Do NOT set Content-Type - browser handles multipart boundary automatically
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorData;
      
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { message: errorText };
      }

      throw {
        status: response.status,
        statusText: response.statusText,
        code: errorData.code || `http_${response.status}`,
        message: errorData.message || errorText,
        response: { status: response.status, data: errorData }
      };
    }

    const searchResponse = await response.json() as SearchResponse;
    
    // Validate response structure
    if (!searchResponse.search_pool || !Array.isArray(searchResponse.data)) {
      throw new Error('Invalid response structure from Twelve Labs API');
    }

    return searchResponse;
  }

  // =============================================================================
  // EVIDENCE ATTRIBUTION AND ENHANCEMENT
  // =============================================================================

  /**
   * Enhance search results with evidence source attribution
   * Maps video_id to original evidence files with legal chain of custody
   */
  private async enhanceSearchResults(
    searchResponse: SearchResponse, 
    workspaceId: string
  ): Promise<SearchResponse> {
    const enhancedResults = await Promise.all(
      searchResponse.data.map(async (result: SearchResult) => {
        try {
          const evidenceInfo = await this.getEvidenceByVideoId(result.video_id, workspaceId);
          
          return {
            ...result,
            // Evidence attribution metadata for legal context
            evidenceSource: evidenceInfo.original_evidence_name,
            evidenceType: evidenceInfo.evidence_type || 'video',
            isChunk: evidenceInfo.is_chunk || false,
            chunkIndex: evidenceInfo.chunk_index,
            originalTimestamp: evidenceInfo.is_chunk 
              ? result.start + (evidenceInfo.chunk_start_seconds || 0)
              : result.start,
            legalMetadata: {
              chainOfCustody: evidenceInfo.chain_of_custody || 'Unknown',
              uploadedBy: evidenceInfo.uploaded_by,
              processedAt: evidenceInfo.created_at,
              evidenceId: evidenceInfo.id
            }
          };
        } catch (error) {
          this.logger.warn('Failed to enhance result with evidence attribution', {
            videoId: result.video_id,
            workspaceId,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
          
          // Return result without enhancement rather than failing entire search
          return {
            ...result,
            evidenceSource: 'Unknown Evidence',
            evidenceType: 'video',
            isChunk: false,
            originalTimestamp: result.start,
            legalMetadata: {
              chainOfCustody: 'Attribution failed',
              uploadedBy: 'Unknown',
              processedAt: new Date().toISOString(),
              evidenceId: 'unknown'
            }
          };
        }
      })
    );

    return {
      ...searchResponse,
      data: enhancedResults
    };
  }

  /**
   * Get evidence information by video_id with workspace isolation
   */
  private async getEvidenceByVideoId(videoId: string, workspaceId: string): Promise<any> {
    const { data: evidenceFiles, error } = await supabase
      .from('evidence_files')
      .select(`
        id,
        original_evidence_name,
        evidence_type,
        is_chunk,
        chunk_index,
        chunk_start_seconds,
        uploaded_by,
        created_at,
        chain_of_custody
      `)
      .eq('twelve_labs_video_id', videoId)
      .eq('workspace_id', workspaceId) // Attorney-client privilege isolation
      .single();

    if (error || !evidenceFiles) {
      throw new Error(`Evidence file not found for video_id ${videoId} in workspace ${workspaceId}`);
    }

    return evidenceFiles;
  }

  /**
   * Resolve workspace ID to Twelve Labs index ID
   * CRITICAL: Required for CES-001 integration compatibility
   */
  private async getWorkspaceIndexId(workspaceId: string): Promise<string> {
    const { data: evidenceFiles, error } = await supabase
      .from('evidence_files')
      .select('twelve_labs_index_id')
      .eq('workspace_id', workspaceId)
      .limit(1);
      
    if (error || !evidenceFiles?.length) {
      throw new Error(`No Twelve Labs index found for workspace ${workspaceId}`);
    }
    
    const indexId = evidenceFiles[0]?.twelve_labs_index_id;
    if (!indexId) {
      throw new Error(`Workspace ${workspaceId} has no associated Twelve Labs index`);
    }
    
    return indexId;
  }

  // =============================================================================
  // LEGAL RESPONSE PROCESSING
  // =============================================================================

  /**
   * Process complete search response for legal professional consumption
   */
  private async processLegalSearchResponse(
    enhancedResponse: SearchResponse,
    workspaceId: string,
    searchRequest: ValidatedWorkspaceSearchRequest
  ): Promise<WorkspaceSearchResponse> {
    // Get workspace information for legal context
    const { data: workspaceData, error: workspaceError } = await supabase
      .from('workspaces')
      .select('name, case_number')
      .eq('id', workspaceId)
      .single();

    if (workspaceError) {
      this.logger.warn('Failed to get workspace information for legal context', {
        workspaceId,
        error: workspaceError
      });
    }

    // Process search results with legal context
    const legalResults: LegalSearchResult[] = enhancedResponse.data.map(result => ({
      // Core Twelve Labs search result fields
      score: result.score,
      start: result.start,
      end: result.end,
      video_id: result.video_id,
      confidence: result.confidence,
      thumbnail_url: result.thumbnail_url,
      transcription: result.transcription,

      // Enhanced evidence metadata from attribution
      evidenceMetadata: {
        evidenceId: (result as any).legalMetadata?.evidenceId || 'unknown',
        originalFilename: (result as any).evidenceSource || 'Unknown Evidence',
        uploadTimestamp: (result as any).legalMetadata?.processedAt || new Date().toISOString(),
        // fileSize will be undefined but that's okay for optional field
        duration: result.end - result.start,
        chunkIndex: (result as any).chunkIndex
      },

      // Legal analysis context
      legalContext: {
        evidenceType: (result as any).evidenceType || 'video',
        relevanceScore: result.score,
        timelinePosition: this.formatTimelinePosition(
          (result as any).originalTimestamp || result.start
        ),
        transcriptionAvailable: Boolean(result.transcription)
      }
    }));

    // Create complete legal search response
    const legalResponse: WorkspaceSearchResponse = {
      // Core search response structure
      search_pool: enhancedResponse.search_pool,
      data: legalResults,
      page_info: enhancedResponse.page_info,

      // Workspace context for case identification
      workspaceContext: {
        workspaceId,
        workspaceName: workspaceData?.name || 'Unknown Case',
        caseNumber: workspaceData?.case_number,
        indexId: enhancedResponse.search_pool.index_id
      },

      // Legal compliance metadata
      legalMetadata: {
        searchTimestamp: new Date().toISOString(),
        confidenceLevel: searchRequest.threshold || 'medium',
        totalEvidenceFiles: enhancedResponse.search_pool.total_count,
        searchDuration: 0, // Will be set by caller
        resultCount: legalResults.length
      }
    };

    return legalResponse;
  }

  /**
   * Format timestamp for legal timeline display
   */
  private formatTimelinePosition(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    } else {
      return `${minutes}:${secs.toString().padStart(2, '0')}`;
    }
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
    return `ces-002-${timestamp}-${randomPart}`;
  }

  /**
   * Test Twelve Labs API connectivity
   */
  async testConnection(): Promise<boolean> {
    try {
      // Simple connectivity test using a minimal API call
      const response = await fetch(`${this.baseUrl}/search`, {
        method: 'POST',
        body: new FormData(), // Empty FormData for connection test
        headers: {
          'x-api-key': this.apiKey
        }
      });

      // We expect this to fail with validation error, but connection should work
      return response.status === 400 || response.status === 422 || response.ok;
    } catch (error) {
      this.logger.error('Twelve Labs API connectivity test failed', { error });
      return false;
    }
  }
}

// =============================================================================
// SERVICE FACTORY AND EXPORT
// =============================================================================

/**
 * Singleton instance for application use
 */
let searchServiceInstance: TwelveLabsSearchService | null = null;

/**
 * Get Twelve Labs search service instance (singleton pattern)
 */
export function getTwelveLabsSearchService(): TwelveLabsSearchService {
  if (!searchServiceInstance) {
    searchServiceInstance = new TwelveLabsSearchService();
  }
  return searchServiceInstance;
}

/**
 * Create new search service instance (for testing)
 */
export function createTwelveLabsSearchService(): TwelveLabsSearchService {
  return new TwelveLabsSearchService();
}

/**
 * Reset singleton instance (for testing)
 */
export function resetTwelveLabsSearchService(): void {
  searchServiceInstance = null;
}

export default TwelveLabsSearchService;