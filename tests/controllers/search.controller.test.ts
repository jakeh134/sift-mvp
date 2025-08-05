/**
 * Search Controller Tests - Comprehensive Test Suite
 * 
 * Tests for CES-001 Backend Search Service Foundation
 * Covers authentication, validation, error handling, and audit logging
 */

import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { Response } from 'express';
import { SearchController, createSearchController } from '../../src/controllers/search.controller';
import { 
  WorkspaceSearchRequest, 
  LegalSearchErrorCode
} from '../../src/types/search.types';
import { AuthenticatedWorkspaceRequest } from '../../src/types/workspace.types';

// Mock dependencies
jest.mock('../../src/services/workspaceService');
jest.mock('../../src/utils/aiErrorHandler');

describe('SearchController', () => {
  let searchController: SearchController;
  let mockRequest: Partial<AuthenticatedWorkspaceRequest>;
  let mockResponse: Partial<Response>;
  let mockWorkspaceService: any;

  beforeEach(() => {
    // Mock workspace service BEFORE creating controller
    mockWorkspaceService = {
      getWorkspaceById: jest.fn()
    };

    // Mock the service import BEFORE controller creation
    const workspaceService = require('../../src/services/workspaceService');
    workspaceService.getWorkspaceService.mockReturnValue(mockWorkspaceService);

    // Mock the logger to prevent actual log output during tests
    const aiErrorHandler = require('../../src/utils/aiErrorHandler');
    aiErrorHandler.legalAuditLogger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn()
    };

    // NOW create controller instance with mocked dependencies
    searchController = createSearchController();

    // Mock authenticated request
    mockRequest = {
      params: { id: 'test-workspace-id' },
      body: {},
      user: { id: 'test-user-id', email: 'test@example.com' },
      ip: '127.0.0.1',
      get: jest.fn((_name: string) => 'Test User Agent') as any,
      method: 'POST',
      path: '/workspaces/test-workspace-id/search'
    };

    // Mock response
    mockResponse = {
      status: jest.fn().mockReturnThis() as any,
      json: jest.fn().mockReturnThis() as any
    };
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // =============================================================================
  // AUTHENTICATION AND AUTHORIZATION TESTS
  // =============================================================================

  describe('Authentication and Authorization', () => {
    test('should handle missing user authentication', async () => {
      // Remove user from request to simulate unauthenticated request
      delete mockRequest.user;

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: LegalSearchErrorCode.INTERNAL_SERVER_ERROR,
            retryable: true
          })
        })
      );
    });

    test('should validate workspace access through service layer', async () => {
      const validRequest: WorkspaceSearchRequest = {
        query: 'test evidence search'
      };
      mockRequest.body = validRequest;

      // Mock workspace not found
      mockWorkspaceService.getWorkspaceById.mockResolvedValue(null);

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      expect(mockWorkspaceService.getWorkspaceById).toHaveBeenCalledWith(
        'test-user-id',
        'test-workspace-id'
      );
      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: LegalSearchErrorCode.WORKSPACE_NOT_FOUND,
            message: 'The requested case is not available or you do not have access'
          })
        })
      );
    });

    test('should proceed with valid workspace access', async () => {
      const validRequest: WorkspaceSearchRequest = {
        query: 'constitutional violation evidence'
      };
      mockRequest.body = validRequest;

      // Mock successful workspace access
      mockWorkspaceService.getWorkspaceById.mockResolvedValue({
        id: 'test-workspace-id',
        name: 'Test Case',
        case_number: 'CASE-2024-001',
        twelve_labs_index_id: 'test-index-id'
      });

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          searchMetadata: expect.objectContaining({
            query: 'constitutional violation evidence',
            workspaceName: 'Test Case',
            searchId: expect.any(String),
            timestamp: expect.any(String)
          })
        })
      );
    });
  });

  // =============================================================================
  // REQUEST VALIDATION TESTS
  // =============================================================================

  describe('Request Validation', () => {
    beforeEach(() => {
      // Mock successful workspace access for validation tests
      mockWorkspaceService.getWorkspaceById.mockResolvedValue({
        id: 'test-workspace-id',
        name: 'Test Case',
        twelve_labs_index_id: 'test-index-id'
      });
    });

    test('should validate required query field', async () => {
      mockRequest.body = {}; // Missing query

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: LegalSearchErrorCode.INVALID_SEARCH_QUERY,
            message: expect.stringContaining('Please enter a search query')
          })
        })
      );
    });

    test('should validate query string type', async () => {
      mockRequest.body = { query: 123 }; // Non-string query

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: LegalSearchErrorCode.INVALID_SEARCH_QUERY
          })
        })
      );
    });

    test('should validate empty query string', async () => {
      mockRequest.body = { query: '   ' }; // Empty/whitespace query

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            message: expect.stringContaining('Please enter search terms')
          })
        })
      );
    });

    test('should validate query length limit', async () => {
      const longQuery = 'a'.repeat(501); // Exceeds 500 character limit
      mockRequest.body = { query: longQuery };

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            message: expect.stringContaining('too complex')
          })
        })
      );
    });

    test('should validate search options against Twelve Labs API', async () => {
      mockRequest.body = {
        query: 'test search',
        options: ['visual', 'invalid_option', 'audio'] // Invalid option included
      };

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            message: expect.stringContaining('unsupported options')
          })
        })
      );
    });

    test('should accept valid search options', async () => {
      mockRequest.body = {
        query: 'constitutional violation',
        options: ['visual', 'audio'], // Updated to match real API
        threshold: 'medium',
        pageLimit: 25
      };

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          searchMetadata: expect.objectContaining({
            query: 'constitutional violation'
          })
        })
      );
    });

    test('should validate threshold parameter', async () => {
      mockRequest.body = {
        query: 'evidence search',
        threshold: 'invalid_threshold'
      };

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            message: expect.stringContaining('confidence level is invalid')
          })
        })
      );
    });

    test('should validate page limit parameter', async () => {
      mockRequest.body = {
        query: 'evidence search',
        pageLimit: 150 // Exceeds maximum of 100
      };

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            message: expect.stringContaining('limit is invalid')
          })
        })
      );
    });

    test('should sanitize potentially unsafe query content', async () => {
      mockRequest.body = {
        query: 'evidence <script>alert("xss")</script> search'
      };

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            message: expect.stringContaining('invalid characters')
          })
        })
      );
    });
  });

  // =============================================================================
  // SUCCESSFUL REQUEST PROCESSING TESTS
  // =============================================================================

  describe('Successful Request Processing', () => {
    beforeEach(() => {
      mockWorkspaceService.getWorkspaceById.mockResolvedValue({
        id: 'test-workspace-id',
        name: 'Criminal Defense Case',
        case_number: 'CR-2024-12345',
        twelve_labs_index_id: 'index-abc123'
      });
    });

    test('should process valid search request with defaults', async () => {
      mockRequest.body = {
        query: 'Miranda rights violation'
      };

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          searchMetadata: expect.objectContaining({
            query: 'Miranda rights violation',
            workspaceName: 'Criminal Defense Case',
            searchId: expect.any(String),
            timestamp: expect.any(String)
          }),
          summary: expect.objectContaining({
            description: expect.stringContaining('Criminal Defense Case'),
            keyFindings: expect.arrayContaining([
              'Search request successfully validated and authenticated'
            ]),
            suggestedActions: expect.arrayContaining([
              'Ready for evidence search processing (CES-002 integration)'
            ])
          })
        })
      );
    });

    test('should generate unique request IDs for audit trail', async () => {
      mockRequest.body = { query: 'test search 1' };
      
      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      const firstCall = (mockResponse.json as jest.Mock)?.mock?.calls?.[0]?.[0] as any;
      const firstRequestId = firstCall.searchMetadata.searchId;

      // Clear mocks and make second request
      jest.clearAllMocks();
      mockResponse.json = jest.fn().mockReturnThis() as any;
      mockRequest.body = { query: 'test search 2' };

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      const secondCall = (mockResponse.json as jest.Mock)?.mock?.calls?.[0]?.[0] as any;
      const secondRequestId = secondCall.searchMetadata.searchId;

      expect(firstRequestId).not.toBe(secondRequestId);
      expect(firstRequestId).toMatch(/^search-/);
      expect(secondRequestId).toMatch(/^search-/);
    });

    test('should apply default search configuration for legal use', async () => {
      mockRequest.body = {
        query: 'Fourth Amendment search'
        // No options specified - should use defaults
      };

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(200);
      // Note: Defaults are applied during validation but not exposed in CES-001 response
      // This will be verified in CES-002 when actual search processing occurs
    });
  });

  // =============================================================================
  // ERROR HANDLING TESTS
  // =============================================================================

  describe('Error Handling', () => {
    test('should handle workspace service errors gracefully', async () => {
      mockRequest.body = { query: 'test search' };
      
      // Mock workspace service to throw error
      mockWorkspaceService.getWorkspaceById.mockRejectedValue(
        new Error('Database connection failed')
      );

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: LegalSearchErrorCode.INTERNAL_SERVER_ERROR,
            message: 'An unexpected error occurred while processing your search request',
            retryable: true,
            supportReferenceId: expect.any(String)
          })
        })
      );
    });

    test('should provide professional error messages for legal users', async () => {
      mockRequest.body = {}; // Invalid request

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      const response = (mockResponse.json as jest.Mock)?.mock?.calls?.[0]?.[0] as any;
      
      // Verify professional messaging
      expect(response.error.message).not.toContain('undefined');
      expect(response.error.message).not.toContain('null');
      expect(response.error.message).not.toContain('TypeError');
      expect(response.error.suggestedAction).toBeTruthy();
      expect(response.error.supportReferenceId).toBeTruthy();
    });

    test('should include support reference IDs in all error responses', async () => {
      mockRequest.body = { query: 'test' };
      mockWorkspaceService.getWorkspaceById.mockRejectedValue(new Error('Test error'));

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      const response = (mockResponse.json as jest.Mock)?.mock?.calls?.[0]?.[0] as any;
      expect(response.error.supportReferenceId).toMatch(/^search-/);
    });

    test('should maintain error context for audit trails', async () => {
      mockRequest.body = { query: 'test search' };
      mockWorkspaceService.getWorkspaceById.mockRejectedValue(new Error('Service error'));

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      // Verify audit logging was called with error context
      const aiErrorHandler = require('../../src/utils/aiErrorHandler');
      expect(aiErrorHandler.legalAuditLogger.error).toHaveBeenCalledWith(
        'Search request processing error',
        expect.objectContaining({
          requestId: expect.any(String),
          error: 'Service error',
          workspaceId: 'test-workspace-id',
          userId: 'test-user-id'
        })
      );
    });
  });

  // =============================================================================
  // AUDIT LOGGING TESTS
  // =============================================================================

  describe('Audit Logging', () => {
    beforeEach(() => {
      mockWorkspaceService.getWorkspaceById.mockResolvedValue({
        id: 'test-workspace-id',
        name: 'Test Case',
        twelve_labs_index_id: 'test-index-id'
      });
    });

    test('should log search request initiation', async () => {
      mockRequest.body = { query: 'constitutional violation evidence' };

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      const aiErrorHandler = require('../../src/utils/aiErrorHandler');
      expect(aiErrorHandler.legalAuditLogger.info).toHaveBeenCalledWith(
        'Cross-evidence search request initiated',
        expect.objectContaining({
          operation: 'cross_evidence_search',
          userId: 'test-user-id',
          workspaceId: 'test-workspace-id',
          requestMetadata: expect.objectContaining({
            timestamp: expect.any(String),
            userAgent: 'Test User Agent',
            ipAddress: '127.0.0.1',
            requestId: expect.any(String)
          }),
          searchDetails: expect.objectContaining({
            query: 'constitutional violation evidence',
            options: []
          })
        })
      );
    });

    test('should log validation failures with context', async () => {
      mockRequest.body = {}; // Invalid request

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      const aiErrorHandler = require('../../src/utils/aiErrorHandler');
      expect(aiErrorHandler.legalAuditLogger.warn).toHaveBeenCalledWith(
        'Search request validation failed',
        expect.objectContaining({
          outcome: 'validation_failed',
          validationErrors: expect.any(Array),
          performanceMetrics: expect.objectContaining({
            validationTime: expect.any(Number),
            totalTime: expect.any(Number)
          })
        })
      );
    });

    test('should log successful request preparation', async () => {
      mockRequest.body = { query: 'evidence search' };

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      const aiErrorHandler = require('../../src/utils/aiErrorHandler');
      expect(aiErrorHandler.legalAuditLogger.info).toHaveBeenCalledWith(
        'Search request prepared for CES-002 integration',
        expect.objectContaining({
          preparedPayload: expect.objectContaining({
            workspaceId: 'test-workspace-id',
            indexId: 'test-index-id',
            query: 'evidence search'
          }),
          performanceMetrics: expect.objectContaining({
            validationTime: expect.any(Number),
            totalTime: expect.any(Number)
          })
        })
      );
    });

    test('should capture performance metrics in audit logs', async () => {
      mockRequest.body = { query: 'performance test' };

      // Mock Date.now() to return predictable values for timing
      const mockStartTime = 1000;
      const mockEndTime = 1050; // 50ms difference
      let callCount = 0;
      
      jest.spyOn(Date, 'now').mockImplementation(() => {
        callCount++;
        return callCount === 1 ? mockStartTime : mockEndTime;
      });

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      const aiErrorHandler = require('../../src/utils/aiErrorHandler');
      const logCall = aiErrorHandler.legalAuditLogger.info.mock.calls.find(
        (call: any) => call[0] === 'Search request prepared for CES-002 integration'
      );

      expect(logCall[1].performanceMetrics.totalTime).toBeGreaterThan(0);
      expect(logCall[1].performanceMetrics.totalTime).toBeLessThan(100); // Should be around 50ms
      
      // Restore Date.now()
      (Date.now as jest.Mock).mockRestore();
    });
  });

  // =============================================================================
  // SECURITY COMPLIANCE TESTS
  // =============================================================================

  describe('Security Compliance', () => {
    test('should maintain case isolation through workspace validation', async () => {
      mockRequest.body = { query: 'test search' };
      
      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      // Verify workspace service called with user-specific parameters
      expect(mockWorkspaceService.getWorkspaceById).toHaveBeenCalledWith(
        'test-user-id', // User must match authenticated user
        'test-workspace-id' // Workspace from URL parameter
      );
    });

    test('should not expose sensitive error details to users', async () => {
      mockRequest.body = { query: 'test search' };
      mockWorkspaceService.getWorkspaceById.mockRejectedValue(
        new Error('Database password incorrect for user admin123')
      );

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      const response = (mockResponse.json as jest.Mock)?.mock?.calls?.[0]?.[0] as any;
      
      // Verify sensitive information is not exposed
      expect(response.error.message).not.toContain('password');
      expect(response.error.message).not.toContain('admin123');
      expect(response.error.message).not.toContain('Database');
      
      // But professional message is provided
      expect(response.error.message).toBe(
        'An unexpected error occurred while processing your search request'
      );
    });

    test('should generate safe support reference IDs', async () => {
      mockRequest.body = { query: 'test search' };

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      const response = (mockResponse.json as jest.Mock)?.mock?.calls?.[0]?.[0] as any;
      const supportId = response.searchMetadata.searchId;

      // Verify support ID format is safe and doesn't expose sensitive info
      expect(supportId).toMatch(/^search-[a-z0-9]+-[a-z0-9]+$/);
      expect(supportId).not.toContain('test-user-id');
      expect(supportId).not.toContain('test-workspace-id');
    });
  });

  // =============================================================================
  // INTEGRATION READINESS TESTS
  // =============================================================================

  describe('CES-002 Integration Readiness', () => {
    beforeEach(() => {
      mockWorkspaceService.getWorkspaceById.mockResolvedValue({
        id: 'test-workspace-id',
        name: 'Integration Test Case',
        case_number: 'INT-2024-001',
        twelve_labs_index_id: 'integration-index-123'
      });
    });

    test('should prepare validated request structure for CES-002', async () => {
      mockRequest.body = {
        query: 'Fourth Amendment violation evidence',
        options: ['visual', 'audio'],
        threshold: 'high',
        pageLimit: 50
      };

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      // Verify response structure is ready for CES-002 consumption
      const response = (mockResponse.json as jest.Mock)?.mock?.calls?.[0]?.[0] as any;
      
      expect(response).toEqual(
        expect.objectContaining({
          success: true,
          searchMetadata: expect.objectContaining({
            searchId: expect.any(String),
            timestamp: expect.any(String),
            query: 'Fourth Amendment violation evidence',
            workspaceName: 'Integration Test Case',
            caseNumber: 'INT-2024-001'
          }),
          summary: expect.objectContaining({
            description: expect.any(String),
            keyFindings: expect.any(Array),
            suggestedActions: expect.any(Array)
          })
        })
      );
    });

    test('should log complete context for CES-002 integration', async () => {
      mockRequest.body = {
        query: 'Miranda rights evidence',
        options: ['visual', 'audio'], // Updated to match real API
        threshold: 'medium'
      };

      await searchController.handleSearchRequest(
        mockRequest as AuthenticatedWorkspaceRequest,
        mockResponse as Response
      );

      const aiErrorHandler = require('../../src/utils/aiErrorHandler');
      const integrationLog = aiErrorHandler.legalAuditLogger.info.mock.calls.find(
        (call: any) => call[0] === 'Search request prepared for CES-002 integration'
      );

      expect(integrationLog[1]).toEqual(
        expect.objectContaining({
          preparedPayload: expect.objectContaining({
            workspaceId: 'test-workspace-id',
            indexId: 'integration-index-123',
            query: 'Miranda rights evidence',
            options: ['visual', 'audio']
          })
        })
      );
    });
  });
});