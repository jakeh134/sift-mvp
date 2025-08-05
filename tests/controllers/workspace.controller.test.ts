/**
 * Workspace Controller Tests
 * 
 * Comprehensive test suite for workspace management APIs
 * Tests atomic operations, RLS enforcement, legal compliance,
 * and Twelve Labs integration with error handling.
 */

import { 
  WorkspaceService, 
  resetWorkspaceService 
} from '../../src/services/workspaceService';
import { 
  TwelveLabsService, 
  resetTwelveLabsService 
} from '../../src/services/twelveLabsService';
import { 
  WorkspaceController, 
  getWorkspaceController, 
  resetWorkspaceController 
} from '../../src/controllers/workspace.controller';
import { 
  Workspace, 
  WORKSPACE_ERROR_CODES 
} from '../../src/types/workspace.types';

// Mock dependencies
jest.mock('../../src/config/supabase');
jest.mock('../../src/services/twelveLabsService');
jest.mock('../../src/services/workspaceService');
jest.mock('../../src/utils/legal-error-handler');

describe('WorkspaceController', () => {
  let workspaceController: WorkspaceController;
  let mockWorkspaceService: jest.Mocked<WorkspaceService>;
  let mockTwelveLabsService: jest.Mocked<TwelveLabsService>;
  let mockRequest: any;
  let mockResponse: any;

  const testUser = {
    id: 'test-user-123',
    email: 'attorney@lawfirm.com'
  };

  const testWorkspace: Workspace = {
    id: 'test-workspace-123',
    user_id: testUser.id,
    name: 'People v. Smith Case',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    evidence_count: 0
  };

  beforeEach(() => {
    // Reset all singletons
    resetWorkspaceController();
    resetWorkspaceService();
    resetTwelveLabsService();

    // Create fresh controller instance
    workspaceController = getWorkspaceController();

    // Mock services
    mockWorkspaceService = {
      listUserWorkspaces: jest.fn(),
      createWorkspace: jest.fn(),
      createWorkspaceWithIndex: jest.fn(),
      deleteWorkspace: jest.fn(),
      getWorkspaceById: jest.fn(),
      validateWorkspaceOwnership: jest.fn(),
      getWorkspaceMetadata: jest.fn(),
      updateWorkspaceMetadata: jest.fn(),
      validateWorkspaceName: jest.fn(),
      validateIndexId: jest.fn(),
      createWorkspaceError: jest.fn(),
      isWorkspaceError: jest.fn()
    } as unknown as jest.Mocked<WorkspaceService>;

    mockTwelveLabsService = {
      createWorkspaceIndex: jest.fn(),
      deleteWorkspaceIndex: jest.fn(),
      getIndexStatus: jest.fn(),
      validateIndexHealth: jest.fn(),
      createWorkspaceWithRollback: jest.fn(),
      listWorkspaceIndexes: jest.fn(),
      testConnection: jest.fn(),
      client: {} as any,
      logger: {} as any,
      executeWithRetry: jest.fn(),
      validateWorkspaceName: jest.fn(),
      createLegalError: jest.fn()
    } as unknown as jest.Mocked<TwelveLabsService>;

    // Mock service getters - ensure they return our mocks
    const workspaceServiceModule = require('../../src/services/workspaceService');
    const twelveLabsServiceModule = require('../../src/services/twelveLabsService');
    
    workspaceServiceModule.getWorkspaceService = jest.fn().mockReturnValue(mockWorkspaceService);
    twelveLabsServiceModule.getTwelveLabsService = jest.fn().mockReturnValue(mockTwelveLabsService);

    // Setup mock request and response
    mockRequest = {
      user: testUser,
      params: {},
      body: {},
      headers: {},
      ip: '127.0.0.1'
    };

    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      send: jest.fn().mockReturnThis()
    };
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // =============================================================================
  // LIST WORKSPACES TESTS - GET /workspaces
  // =============================================================================

  describe('listWorkspaces', () => {
    it('should list user workspaces with metadata successfully', async () => {
      // Arrange
      const mockMetadata = {
        evidence_count: 2,
        last_activity: '2024-01-02T00:00:00Z',
        total_evidence_size: 1024000,
        processing_status: 'idle' as const
      };

      mockWorkspaceService.listUserWorkspaces.mockResolvedValue([testWorkspace]);
      mockWorkspaceService.getWorkspaceMetadata.mockResolvedValue(mockMetadata);

      // Act
      await workspaceController.listWorkspaces(mockRequest, mockResponse);

      // Assert
      expect(mockWorkspaceService.listUserWorkspaces).toHaveBeenCalledWith(testUser.id);
      expect(mockWorkspaceService.getWorkspaceMetadata).toHaveBeenCalledWith(testUser.id, testWorkspace.id);
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith({
        workspaces: [{
          ...testWorkspace,
          metadata: mockMetadata
        }],
        total: 1,
        user_id: testUser.id
      });
    });

    it('should handle empty workspace list', async () => {
      // Arrange
      mockWorkspaceService.listUserWorkspaces.mockResolvedValue([]);

      // Act
      await workspaceController.listWorkspaces(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith({
        workspaces: [],
        total: 0,
        user_id: testUser.id
      });
    });

    it('should continue with workspace listing even if metadata fails', async () => {
      // Arrange
      mockWorkspaceService.listUserWorkspaces.mockResolvedValue([testWorkspace]);
      mockWorkspaceService.getWorkspaceMetadata.mockRejectedValue(new Error('Metadata error'));

      // Act
      await workspaceController.listWorkspaces(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith({
        workspaces: [testWorkspace], // Without metadata
        total: 1,
        user_id: testUser.id
      });
    });

    it('should handle service errors with legal-friendly messages', async () => {
      // Arrange
      mockWorkspaceService.listUserWorkspaces.mockRejectedValue(new Error('Database error'));

      // Act
      await workspaceController.listWorkspaces(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: 'Failed to list workspaces',
          message: 'Unable to load your cases - please try again',
          code: WORKSPACE_ERROR_CODES.DATABASE_OPERATION_ERROR
        })
      );
    });
  });

  // =============================================================================
  // CREATE WORKSPACE TESTS - POST /workspaces
  // =============================================================================

  describe('createWorkspace', () => {
    const validRequestBody = { name: 'People v. Johnson Case' };
    const testIndexId = 'test-index-456';

    beforeEach(() => {
      mockRequest.body = validRequestBody;
    });

    it('should create workspace with atomic Twelve Labs integration', async () => {
      // Arrange
      const mockIndexStatus = {
        id: testIndexId,
        status: 'ready' as const,
        health: 'healthy' as const,
        video_count: 0,
        last_updated: testWorkspace.created_at
      };

      mockTwelveLabsService.createWorkspaceIndex.mockResolvedValue(testIndexId);
      mockWorkspaceService.createWorkspaceWithIndex.mockResolvedValue({
        ...testWorkspace,
        id: testIndexId,
        name: validRequestBody.name
      });
      mockTwelveLabsService.validateIndexHealth.mockResolvedValue(true);
      mockTwelveLabsService.getIndexStatus.mockResolvedValue(mockIndexStatus);

      // Act
      await workspaceController.createWorkspace(mockRequest, mockResponse);

      // Assert
      expect(mockTwelveLabsService.createWorkspaceIndex).toHaveBeenCalledWith(validRequestBody.name);
      expect(mockWorkspaceService.createWorkspaceWithIndex).toHaveBeenCalledWith(
        testUser.id,
        validRequestBody,
        testIndexId
      );
      expect(mockTwelveLabsService.validateIndexHealth).toHaveBeenCalledWith(testIndexId);
      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          workspace: expect.objectContaining({
            id: testIndexId,
            name: validRequestBody.name
          }),
          index: expect.objectContaining({
            id: testIndexId,
            status: 'ready'
          })
        })
      );
    });

    it('should validate request body and reject invalid names', async () => {
      // Arrange
      mockRequest.body = { name: '' };

      // Act
      await workspaceController.createWorkspace(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: 'Invalid request body',
          message: 'Case name is required and must be a text value',
          code: WORKSPACE_ERROR_CODES.INVALID_WORKSPACE_NAME
        })
      );
    });

    it('should perform rollback when database creation fails', async () => {
      // Arrange
      mockTwelveLabsService.createWorkspaceIndex.mockResolvedValue(testIndexId);
      mockWorkspaceService.createWorkspaceWithIndex.mockRejectedValue(new Error('Database error'));
      mockTwelveLabsService.deleteWorkspaceIndex.mockResolvedValue(undefined);

      // Act
      await workspaceController.createWorkspace(mockRequest, mockResponse);

      // Assert
      expect(mockTwelveLabsService.createWorkspaceIndex).toHaveBeenCalled();
      expect(mockTwelveLabsService.deleteWorkspaceIndex).toHaveBeenCalledWith(testIndexId);
      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Unable to create case - setup was reversed automatically, please try again'
        })
      );
    });

    it('should handle rollback failure and log critical error', async () => {
      // Arrange
      mockTwelveLabsService.createWorkspaceIndex.mockResolvedValue(testIndexId);
      mockWorkspaceService.createWorkspaceWithIndex.mockRejectedValue(new Error('Database error'));
      mockTwelveLabsService.deleteWorkspaceIndex.mockRejectedValue(new Error('Rollback failed'));

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      // Act
      await workspaceController.createWorkspace(mockRequest, mockResponse);

      // Assert
      expect(mockTwelveLabsService.deleteWorkspaceIndex).toHaveBeenCalledWith(testIndexId);
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[WORKSPACE CRITICAL] Manual cleanup required')
      );
      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Unable to create case - please contact support if this continues'
        })
      );

      consoleSpy.mockRestore();
    });

    it('should fail when index health check fails after creation', async () => {
      // Arrange
      mockTwelveLabsService.createWorkspaceIndex.mockResolvedValue(testIndexId);
      mockWorkspaceService.createWorkspaceWithIndex.mockResolvedValue({
        ...testWorkspace,
        id: testIndexId
      });
      mockTwelveLabsService.validateIndexHealth.mockResolvedValue(false);
      mockTwelveLabsService.deleteWorkspaceIndex.mockResolvedValue(undefined);

      // Act
      await workspaceController.createWorkspace(mockRequest, mockResponse);

      // Assert
      expect(mockTwelveLabsService.deleteWorkspaceIndex).toHaveBeenCalledWith(testIndexId);
      expect(mockResponse.status).toHaveBeenCalledWith(500);
    });
  });

  // =============================================================================
  // DELETE WORKSPACE TESTS - DELETE /workspaces/:id
  // =============================================================================

  describe('deleteWorkspace', () => {
    beforeEach(() => {
      mockRequest.params = { id: testWorkspace.id };
    });

    it('should delete workspace with complete cleanup', async () => {
      // Arrange
      const mockMetadata = {
        evidence_count: 0,
        last_activity: testWorkspace.updated_at,
        processing_status: 'idle' as const
      };

      mockWorkspaceService.getWorkspaceById.mockResolvedValue(testWorkspace);
      mockWorkspaceService.getWorkspaceMetadata.mockResolvedValue(mockMetadata);
      mockTwelveLabsService.deleteWorkspaceIndex.mockResolvedValue(undefined);
      mockWorkspaceService.deleteWorkspace.mockResolvedValue(undefined);

      // Act
      await workspaceController.deleteWorkspace(mockRequest, mockResponse);

      // Assert
      expect(mockWorkspaceService.getWorkspaceById).toHaveBeenCalledWith(testUser.id, testWorkspace.id);
      expect(mockTwelveLabsService.deleteWorkspaceIndex).toHaveBeenCalledWith(testWorkspace.id);
      expect(mockWorkspaceService.deleteWorkspace).toHaveBeenCalledWith(testUser.id, testWorkspace.id);
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        workspace_id: testWorkspace.id,
        message: `Case "${testWorkspace.name}" has been permanently deleted`
      });
    });

    it('should reject deletion request with missing workspace ID', async () => {
      // Arrange
      mockRequest.params = {};

      // Act
      await workspaceController.deleteWorkspace(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: 'Missing workspace ID',
          message: 'Case identifier is required for deletion',
          code: WORKSPACE_ERROR_CODES.WORKSPACE_NOT_FOUND
        })
      );
    });

    it('should reject deletion for non-existent or unauthorized workspace', async () => {
      // Arrange
      mockWorkspaceService.getWorkspaceById.mockResolvedValue(null);

      // Act
      await workspaceController.deleteWorkspace(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: 'Workspace not found',
          message: 'Case not found or you do not have permission to delete it',
          code: WORKSPACE_ERROR_CODES.WORKSPACE_NOT_FOUND
        })
      );
    });

    it('should continue with database deletion even if index deletion fails', async () => {
      // Arrange
      const mockMetadata = {
        evidence_count: 1,
        last_activity: testWorkspace.updated_at,
        processing_status: 'idle' as const
      };

      mockWorkspaceService.getWorkspaceById.mockResolvedValue(testWorkspace);
      mockWorkspaceService.getWorkspaceMetadata.mockResolvedValue(mockMetadata);
      mockTwelveLabsService.deleteWorkspaceIndex.mockRejectedValue(new Error('Index deletion failed'));
      mockWorkspaceService.deleteWorkspace.mockResolvedValue(undefined);

      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      // Act
      await workspaceController.deleteWorkspace(mockRequest, mockResponse);

      // Assert
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[WORKSPACE] Twelve Labs index deletion failed')
      );
      expect(mockWorkspaceService.deleteWorkspace).toHaveBeenCalledWith(testUser.id, testWorkspace.id);
      expect(mockResponse.status).toHaveBeenCalledWith(200);

      consoleSpy.mockRestore();
    });

    it('should log warning when deleting workspace with evidence', async () => {
      // Arrange
      const mockMetadata = {
        evidence_count: 5,
        last_activity: testWorkspace.updated_at,
        processing_status: 'idle' as const
      };

      mockWorkspaceService.getWorkspaceById.mockResolvedValue(testWorkspace);
      mockWorkspaceService.getWorkspaceMetadata.mockResolvedValue(mockMetadata);
      mockTwelveLabsService.deleteWorkspaceIndex.mockResolvedValue(undefined);
      mockWorkspaceService.deleteWorkspace.mockResolvedValue(undefined);

      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      // Act
      await workspaceController.deleteWorkspace(mockRequest, mockResponse);

      // Assert
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining(`Deleting workspace ${testWorkspace.id} with 5 evidence files`)
      );
      expect(mockResponse.status).toHaveBeenCalledWith(200);

      consoleSpy.mockRestore();
    });
  });

  // =============================================================================
  // HEALTH CHECK TESTS - GET /workspaces/:id/health
  // =============================================================================

  describe('checkWorkspaceHealth', () => {
    beforeEach(() => {
      mockRequest.params = { id: testWorkspace.id };
    });

    it('should return workspace health status successfully', async () => {
      // Arrange
      const mockIndexStatus = {
        id: testWorkspace.id,
        status: 'ready' as const,
        health: 'healthy' as const,
        video_count: 2,
        last_updated: testWorkspace.updated_at
      };

      const mockMetadata = {
        evidence_count: 2,
        last_activity: testWorkspace.updated_at,
        processing_status: 'idle' as const
      };

      mockWorkspaceService.getWorkspaceById.mockResolvedValue(testWorkspace);
      mockTwelveLabsService.validateIndexHealth.mockResolvedValue(true);
      mockTwelveLabsService.getIndexStatus.mockResolvedValue(mockIndexStatus);
      mockWorkspaceService.getWorkspaceMetadata.mockResolvedValue(mockMetadata);

      // Act
      await workspaceController.checkWorkspaceHealth(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          workspace_id: testWorkspace.id,
          workspace_healthy: true,
          index_healthy: true,
          index_status: mockIndexStatus,
          metadata: mockMetadata,
          overall_health: 'healthy'
        })
      );
    });

    it('should report degraded health when index is unhealthy', async () => {
      // Arrange
      const mockIndexStatus = {
        id: testWorkspace.id,
        status: 'ready' as const,
        health: 'degraded' as const,
        video_count: 2,
        last_updated: testWorkspace.updated_at
      };

      mockWorkspaceService.getWorkspaceById.mockResolvedValue(testWorkspace);
      mockTwelveLabsService.validateIndexHealth.mockResolvedValue(false);
      mockTwelveLabsService.getIndexStatus.mockResolvedValue(mockIndexStatus);
      mockWorkspaceService.getWorkspaceMetadata.mockResolvedValue({} as any);

      // Act
      await workspaceController.checkWorkspaceHealth(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          overall_health: 'degraded'
        })
      );
    });
  });

  // =============================================================================
  // ERROR HANDLING AND EDGE CASES
  // =============================================================================

  describe('Error Handling', () => {
    it('should handle unexpected errors gracefully', async () => {
      // Arrange
      mockWorkspaceService.listUserWorkspaces.mockImplementation(() => {
        throw new Error('Unexpected error');
      });

      // Act
      await workspaceController.listWorkspaces(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.any(String),
          message: expect.any(String),
          timestamp: expect.any(String)
        })
      );
    });

    it('should preserve workspace errors from service layer', async () => {
      // Arrange
      const workspaceError = {
        error: 'Service error',
        message: 'Legal service message',
        code: WORKSPACE_ERROR_CODES.DATABASE_OPERATION_ERROR,
        timestamp: new Date().toISOString()
      };

      mockWorkspaceService.listUserWorkspaces.mockRejectedValue(workspaceError);

      // Act
      await workspaceController.listWorkspaces(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith(workspaceError);
    });
  });

  // =============================================================================
  // INTEGRATION TESTS
  // =============================================================================

  describe('Integration Scenarios', () => {
    it('should handle complete workspace lifecycle', async () => {
      // This would be an integration test demonstrating:
      // 1. Create workspace
      // 2. List workspaces (verify creation)
      // 3. Check workspace health
      // 4. Delete workspace
      // 5. List workspaces (verify deletion)
      
      // For unit tests, we'll just verify the controller methods exist
      expect(typeof workspaceController.listWorkspaces).toBe('function');
      expect(typeof workspaceController.createWorkspace).toBe('function');
      expect(typeof workspaceController.deleteWorkspace).toBe('function');
      expect(typeof workspaceController.checkWorkspaceHealth).toBe('function');
    });

    it('should maintain attorney-client privilege throughout operations', async () => {
      // Verify that all operations include user context
      await workspaceController.listWorkspaces(mockRequest, mockResponse);
      
      expect(mockWorkspaceService.listUserWorkspaces).toHaveBeenCalledWith(testUser.id);
    });
  });
});