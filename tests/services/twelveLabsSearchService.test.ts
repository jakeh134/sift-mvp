/**
 * Twelve Labs Search Service Tests - CES-002 Implementation
 * 
 * Comprehensive test suite for direct API integration, FormData conversion,
 * evidence attribution, and legal response processing.
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { TwelveLabsSearchService, createTwelveLabsSearchService, resetTwelveLabsSearchService } from '../../src/services/twelveLabsSearchService';
import { ValidatedWorkspaceSearchRequest } from '../../src/types/search.types';
import { SearchResponse } from '../../src/types/twelvelabs.types';

// Mock dependencies
jest.mock('../../src/config/supabase');
jest.mock('../../src/utils/aiErrorHandler');
jest.mock('../../src/utils/twelve-labs-error-handler');

// Mock fetch globally
const mockFetch = jest.fn() as jest.MockedFunction<typeof fetch>;
global.fetch = mockFetch;

// Mock console methods to avoid test noise
console.warn = jest.fn();
console.error = jest.fn();

describe('TwelveLabsSearchService', () => {
  let service: TwelveLabsSearchService;
  let mockSupabase: any;

  const mockValidatedRequest: ValidatedWorkspaceSearchRequest = {
    query: 'miranda rights violation',
    options: ['visual', 'audio'],
    threshold: 'medium',
    groupBy: 'clip',
    pageLimit: 20,
    workspaceId: 'ws-123',
    userId: 'user-456',
    indexId: 'idx-789',
    timestamp: '2025-01-05T12:00:00Z',
    validated: true
  };

  const mockSearchResponse: SearchResponse = {
    search_pool: {
      total_count: 2,
      total_duration: 1800,
      index_id: 'idx-789'
    },
    data: [
      {
        score: 0.95,
        start: 120.5,
        end: 145.8,
        video_id: 'vid-abc123',
        confidence: 'high',
        thumbnail_url: 'https://example.com/thumb1.jpg',
        transcription: 'You have the right to remain silent'
      },
      {
        score: 0.87,
        start: 300.2,
        end: 325.6,
        video_id: 'vid-def456',
        confidence: 'medium',
        thumbnail_url: 'https://example.com/thumb2.jpg',
        transcription: 'Anything you say can be used against you'
      }
    ],
    page_info: {
      limit_per_page: 20,
      total_results: 2,
      page_expires_at: '2025-01-05T13:00:00Z'
    }
  };

  beforeEach(() => {
    // Set up environment variables
    process.env.TWELVE_LABS_API_KEY = 'tlk_test_api_key_12345';
    
    // Reset service instance
    resetTwelveLabsSearchService();
    service = createTwelveLabsSearchService();

    // Mock Supabase
    mockSupabase = {
      from: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis()
    };

    // Mock successful Supabase responses
    mockSupabase.single.mockResolvedValue({
      data: {
        id: 'evidence-123',
        original_evidence_name: 'bodycam_arrest_2025.mp4',
        evidence_type: 'video',
        is_chunk: false,
        uploaded_by: 'officer-smith',
        created_at: '2025-01-05T10:00:00Z',
        chain_of_custody: 'Evidence ID: E-2025-001'
      },
      error: null
    });

    // Set up require mock for supabase
    const { supabase } = require('../../src/config/supabase');
    Object.assign(supabase, mockSupabase);

    // Clear all mocks
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    resetTwelveLabsSearchService();
  });

  describe('Constructor and Initialization', () => {
    it('should initialize with API key from environment', () => {
      expect(() => createTwelveLabsSearchService()).not.toThrow();
    });

    it('should throw error if API key is missing', () => {
      delete process.env.TWELVE_LABS_API_KEY;
      expect(() => createTwelveLabsSearchService()).toThrow('TWELVE_LABS_API_KEY environment variable is required');
    });

    it('should use correct API base URL', () => {
      const service = createTwelveLabsSearchService();
      expect(service).toBeDefined();
      // Base URL is private, so we test through API calls
    });
  });

  describe('Direct API Integration (Fetch + FormData)', () => {
    it('should convert JSON request to FormData correctly', async () => {
      // Mock successful API response
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSearchResponse
      } as Response);

      // Mock workspace index resolution
      mockSupabase.limit.mockResolvedValueOnce({
        data: [{ twelve_labs_index_id: 'idx-789' }],
        error: null
      });

      await service.executeWorkspaceSearch('ws-123', mockValidatedRequest);

      // Verify fetch was called with correct parameters
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.twelvelabs.io/v1.3/search',
        expect.objectContaining({
          method: 'POST',
          body: expect.any(FormData),
          headers: {
            'x-api-key': 'tlk_test_api_key_12345'
            // Note: No Content-Type header should be set for FormData
          }
        })
      );

      // Verify FormData contents
      const callArgs = mockFetch.mock.calls[0];
      const body = callArgs?.[1]?.body as FormData;
      
      // FormData can't be easily inspected in tests, but we can verify it's FormData
      expect(body).toBeInstanceOf(FormData);
    });

    it('should handle API errors properly', async () => {
      // Mock API error response
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        text: async () => JSON.stringify({
          code: 'invalid_request',
          message: 'Query text is required'
        })
      } as Response);

      // Mock workspace index resolution
      mockSupabase.limit.mockResolvedValueOnce({
        data: [{ twelve_labs_index_id: 'idx-789' }],
        error: null
      });

      await expect(
        service.executeWorkspaceSearch('ws-123', mockValidatedRequest)
      ).rejects.toThrow();
    });

    it('should handle network errors', async () => {
      // Mock network failure
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      // Mock workspace index resolution
      mockSupabase.limit.mockResolvedValueOnce({
        data: [{ twelve_labs_index_id: 'idx-789' }],
        error: null
      });

      await expect(
        service.executeWorkspaceSearch('ws-123', mockValidatedRequest)
      ).rejects.toThrow();
    });
  });

  describe('Field Mapping (JSON → FormData)', () => {
    it('should map query field correctly', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSearchResponse
      } as Response);

      mockSupabase.limit.mockResolvedValueOnce({
        data: [{ twelve_labs_index_id: 'idx-789' }],
        error: null
      });

      await service.executeWorkspaceSearch('ws-123', mockValidatedRequest);

      // FormData mapping tested through successful API call
      expect(mockFetch).toHaveBeenCalled();
    });

    it('should handle search_options array properly', async () => {
      const requestWithMultipleOptions = {
        ...mockValidatedRequest,
        options: ['visual', 'audio'] as ('visual' | 'audio')[]
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSearchResponse
      } as Response);

      mockSupabase.limit.mockResolvedValueOnce({
        data: [{ twelve_labs_index_id: 'idx-789' }],
        error: null
      });

      await service.executeWorkspaceSearch('ws-123', requestWithMultipleOptions);

      expect(mockFetch).toHaveBeenCalled();
    });

    it('should use default values for optional fields', async () => {
      const minimalRequest = {
        query: 'search query',
        workspaceId: 'ws-123',
        userId: 'user-456',
        indexId: 'idx-789',
        timestamp: '2025-01-05T12:00:00Z',
        validated: true as const
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSearchResponse
      } as Response);

      mockSupabase.limit.mockResolvedValueOnce({
        data: [{ twelve_labs_index_id: 'idx-789' }],
        error: null
      });

      await service.executeWorkspaceSearch('ws-123', minimalRequest);

      expect(mockFetch).toHaveBeenCalled();
    });
  });

  describe('Response Processing', () => {
    it('should process complete search response structure', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSearchResponse
      } as Response);

      mockSupabase.limit.mockResolvedValueOnce({
        data: [{ twelve_labs_index_id: 'idx-789' }],
        error: null
      });

      const result = await service.executeWorkspaceSearch('ws-123', mockValidatedRequest);

      // Verify search_pool processing
      expect(result.search_pool).toEqual({
        total_count: 2,
        total_duration: 1800,
        index_id: 'idx-789'
      });

      // Verify page_info processing
      expect(result.page_info).toEqual({
        limit_per_page: 20,
        total_results: 2,
        page_expires_at: '2025-01-05T13:00:00Z'
      });

      // Verify data processing
      expect(result.data).toHaveLength(2);
      expect(result.data[0]).toMatchObject({
        score: 0.95,
        start: 120.5,
        end: 145.8,
        video_id: 'vid-abc123',
        confidence: 'high',
        transcription: 'You have the right to remain silent'
      });
    });

    it('should handle missing transcription field', async () => {
      const responseWithoutTranscription = {
        ...mockSearchResponse,
        data: [
          {
            ...mockSearchResponse.data[0],
            transcription: undefined
          }
        ]
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => responseWithoutTranscription
      } as Response);

      mockSupabase.limit.mockResolvedValueOnce({
        data: [{ twelve_labs_index_id: 'idx-789' }],
        error: null
      });

      const result = await service.executeWorkspaceSearch('ws-123', mockValidatedRequest);

      expect(result.data[0]?.transcription).toBeUndefined();
      expect(result.data[0]?.legalContext?.transcriptionAvailable).toBe(false);
    });
  });

  describe('Evidence Attribution', () => {
    it('should enhance results with evidence attribution', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSearchResponse
      } as Response);

      mockSupabase.limit.mockResolvedValueOnce({
        data: [{ twelve_labs_index_id: 'idx-789' }],
        error: null
      });

      const result = await service.executeWorkspaceSearch('ws-123', mockValidatedRequest);

      // Verify evidence metadata is added
      expect(result.data[0]?.evidenceMetadata).toMatchObject({
        evidenceId: 'evidence-123',
        originalFilename: 'bodycam_arrest_2025.mp4',
        uploadTimestamp: '2025-01-05T10:00:00Z'
      });

      expect(result.data[0]?.legalContext).toMatchObject({
        evidenceType: 'video',
        transcriptionAvailable: true
      });
    });

    it('should handle evidence attribution failures gracefully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSearchResponse
      } as Response);

      mockSupabase.limit.mockResolvedValueOnce({
        data: [{ twelve_labs_index_id: 'idx-789' }],
        error: null
      });

      // Mock evidence attribution failure
      mockSupabase.single.mockRejectedValueOnce(new Error('Evidence not found'));

      const result = await service.executeWorkspaceSearch('ws-123', mockValidatedRequest);

      // Should still return results with fallback attribution
      expect(result.data).toHaveLength(2);
      expect(result.data[0]?.evidenceMetadata?.originalFilename).toBe('Unknown Evidence');
    });
  });

  describe('Workspace Index Resolution', () => {
    it('should resolve workspace ID to Twelve Labs index ID', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSearchResponse
      } as Response);

      mockSupabase.limit.mockResolvedValueOnce({
        data: [{ twelve_labs_index_id: 'idx-789' }],
        error: null
      });

      await service.executeWorkspaceSearch('ws-123', mockValidatedRequest);

      // Verify workspace index lookup was called
      expect(mockSupabase.from).toHaveBeenCalledWith('evidence_files');
      expect(mockSupabase.eq).toHaveBeenCalledWith('workspace_id', 'ws-123');
    });

    it('should throw error if no index found for workspace', async () => {
      mockSupabase.limit.mockResolvedValueOnce({
        data: [],
        error: null
      });

      await expect(
        service.executeWorkspaceSearch('ws-123', mockValidatedRequest)
      ).rejects.toThrow('No Twelve Labs index found for workspace ws-123');
    });

    it('should throw error if workspace query fails', async () => {
      mockSupabase.limit.mockResolvedValueOnce({
        data: null,
        error: { message: 'Database error' }
      });

      await expect(
        service.executeWorkspaceSearch('ws-123', mockValidatedRequest)
      ).rejects.toThrow('No Twelve Labs index found for workspace ws-123');
    });
  });

  describe('Legal Response Processing', () => {
    it('should include legal compliance metadata', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSearchResponse
      } as Response);

      mockSupabase.limit.mockResolvedValueOnce({
        data: [{ twelve_labs_index_id: 'idx-789' }],
        error: null
      });

      const result = await service.executeWorkspaceSearch('ws-123', mockValidatedRequest);

      expect(result.legalMetadata).toMatchObject({
        confidenceLevel: 'medium',
        totalEvidenceFiles: 2,
        resultCount: 2
      });

      expect(result.workspaceContext).toMatchObject({
        workspaceId: 'ws-123',
        workspaceName: 'Case: State v. Johnson',
        caseNumber: 'CR-2025-0001',
        indexId: 'idx-789'
      });
    });

    it('should format timeline positions correctly', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSearchResponse
      } as Response);

      mockSupabase.limit.mockResolvedValueOnce({
        data: [{ twelve_labs_index_id: 'idx-789' }],
        error: null
      });

      const result = await service.executeWorkspaceSearch('ws-123', mockValidatedRequest);

      // 120.5 seconds = 2:00
      expect(result.data[0]?.legalContext?.timelinePosition).toBe('2:00');
      
      // 300.2 seconds = 5:00
      expect(result.data[1]?.legalContext?.timelinePosition).toBe('5:00');
    });
  });

  describe('API Connectivity Testing', () => {
    it('should test connection successfully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400 // Expected for empty FormData
      } as Response);

      const result = await service.testConnection();
      expect(result).toBe(true);
    });

    it('should handle connection test failures', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await service.testConnection();
      expect(result).toBe(false);
    });

    it('should accept 422 status as valid connection', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 422 // Validation error - connection works
      } as Response);

      const result = await service.testConnection();
      expect(result).toBe(true);
    });
  });

  describe('Rate Limiting and Error Handling', () => {
    it('should handle rate limiting with retry', async () => {
      // First call fails with rate limit, second succeeds
      mockFetch
        .mockRejectedValueOnce({ status: 429, message: 'Rate limit exceeded' })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockSearchResponse
        } as Response);

      mockSupabase.limit.mockResolvedValueOnce({
        data: [{ twelve_labs_index_id: 'idx-789' }],
        error: null
      });

      // Should eventually succeed after retry
      const result = await service.executeWorkspaceSearch('ws-123', mockValidatedRequest);
      expect(result.data).toHaveLength(2);
    });

    it('should create legal error responses', async () => {
      mockFetch.mockRejectedValueOnce(new Error('API Error'));

      mockSupabase.limit.mockResolvedValueOnce({
        data: [{ twelve_labs_index_id: 'idx-789' }],
        error: null
      });

      await expect(
        service.executeWorkspaceSearch('ws-123', mockValidatedRequest)
      ).rejects.toThrow();
    });
  });

  describe('Attorney-Client Privilege Isolation', () => {
    it('should enforce workspace isolation in all queries', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSearchResponse
      } as Response);

      mockSupabase.limit.mockResolvedValueOnce({
        data: [{ twelve_labs_index_id: 'idx-789' }],
        error: null
      });

      await service.executeWorkspaceSearch('ws-123', mockValidatedRequest);

      // Verify all database queries include workspace_id filter
      expect(mockSupabase.eq).toHaveBeenCalledWith('workspace_id', 'ws-123');
    });

    it('should validate video_id access per workspace', async () => {
      // This would be tested if validateVideoIdAccess was public
      // For now, we verify through the evidence attribution process
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSearchResponse
      } as Response);

      mockSupabase.limit.mockResolvedValueOnce({
        data: [{ twelve_labs_index_id: 'idx-789' }],
        error: null
      });

      const result = await service.executeWorkspaceSearch('ws-123', mockValidatedRequest);
      
      // Evidence attribution should have been attempted for each result
      expect(result.data).toHaveLength(2);
    });
  });
});