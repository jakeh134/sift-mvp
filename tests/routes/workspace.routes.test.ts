/**
 * Workspace Routes Tests - Integration Tests
 * 
 * Tests workspace routes including the new CES-001 search endpoint
 * Focuses on middleware chain, route configuration, and integration
 */

import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';
import request from 'supertest';
import express, { Express } from 'express';
import workspaceRouter, { WORKSPACE_ROUTES } from '../../src/routes/workspace.routes';

// Mock all dependencies
jest.mock('../../src/controllers/workspace.controller');
jest.mock('../../src/controllers/search.controller');
jest.mock('../../src/middleware/auth.middleware');
jest.mock('../../src/middleware/workspaceAuth');
jest.mock('../../src/services/workspaceService');
jest.mock('../../src/utils/aiErrorHandler');

describe('Workspace Routes', () => {
  let app: Express;
  let mockWorkspaceController: any;
  let mockSearchController: any;
  let mockAuthMiddleware: any;
  let mockWorkspaceAuth: any;

  beforeEach(() => {
    // Create Express app with routes
    app = express();
    app.use(express.json());
    app.use('/api/workspaces', workspaceRouter);

    // Mock workspace controller
    mockWorkspaceController = {
      listWorkspaces: jest.fn().mockImplementation(async (req, res) => {
        res.status(200).json({ workspaces: [], total: 0 });
      }),
      createWorkspace: jest.fn().mockImplementation(async (req, res) => {
        res.status(201).json({ workspace: { id: 'new-workspace' } });
      }),
      deleteWorkspace: jest.fn().mockImplementation(async (req, res) => {
        res.status(200).json({ success: true });
      }),
      checkWorkspaceHealth: jest.fn().mockImplementation(async (req, res) => {
        res.status(200).json({ healthy: true });
      })
    };

    // Mock search controller
    mockSearchController = {
      handleSearchRequest: jest.fn().mockImplementation(async (req, res) => {
        res.status(200).json({ 
          success: true,
          searchMetadata: {
            searchId: 'test-search-id',
            query: req.body.query,
            timestamp: new Date().toISOString()
          }
        });
      })
    };

    // Mock auth middleware
    mockAuthMiddleware = {
      authenticateUser: jest.fn().mockImplementation((req, res, next) => {
        req.user = { id: 'test-user-id', email: 'test@example.com' };
        next();
      }),
      auditLogger: jest.fn().mockImplementation((req, res, next) => {
        next();
      })
    };

    // Mock workspace auth middleware
    mockWorkspaceAuth = {
      validateWorkspaceAccess: jest.fn().mockImplementation((req, res, next) => {
        next();
      })
    };

    // Setup mocks
    const workspaceController = require('../../src/controllers/workspace.controller');
    workspaceController.getWorkspaceController.mockReturnValue(mockWorkspaceController);

    const searchController = require('../../src/controllers/search.controller');
    searchController.getSearchController.mockReturnValue(mockSearchController);

    const authMiddleware = require('../../src/middleware/auth.middleware');
    authMiddleware.authenticateUser = mockAuthMiddleware.authenticateUser;
    authMiddleware.auditLogger = mockAuthMiddleware.auditLogger;

    const workspaceAuth = require('../../src/middleware/workspaceAuth');
    workspaceAuth.validateWorkspaceAccess = mockWorkspaceAuth.validateWorkspaceAccess;

    // Mock logger to prevent test output
    const aiErrorHandler = require('../../src/utils/aiErrorHandler');
    aiErrorHandler.legalAuditLogger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn()
    };
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // =============================================================================
  // ROUTE CONFIGURATION TESTS
  // =============================================================================

  describe('Route Configuration', () => {
    test('should export correct route metadata', () => {
      expect(WORKSPACE_ROUTES).toHaveProperty('LIST');
      expect(WORKSPACE_ROUTES).toHaveProperty('CREATE');
      expect(WORKSPACE_ROUTES).toHaveProperty('DELETE');
      expect(WORKSPACE_ROUTES).toHaveProperty('SEARCH'); // CES-001 addition
      expect(WORKSPACE_ROUTES).toHaveProperty('HEALTH');

      // Verify search route configuration
      expect(WORKSPACE_ROUTES.SEARCH).toEqual({
        method: 'POST',
        path: '/workspaces/:id/search',
        middleware: ['authenticateUser', 'auditLogger', 'validateWorkspaceAccess'],
        description: 'Cross-evidence search within workspace with JSON interface'
      });
    });

    test('should have consistent middleware configuration', () => {
      // All workspace-scoped endpoints should have validateWorkspaceAccess
      const workspaceScopedRoutes = ['DELETE', 'SEARCH', 'HEALTH'];
      
      workspaceScopedRoutes.forEach(routeName => {
        expect(WORKSPACE_ROUTES[routeName].middleware).toContain('validateWorkspaceAccess');
        expect(WORKSPACE_ROUTES[routeName].middleware).toContain('authenticateUser');
        expect(WORKSPACE_ROUTES[routeName].middleware).toContain('auditLogger');
      });
    });
  });

  // =============================================================================
  // EXISTING WORKSPACE ENDPOINTS TESTS
  // =============================================================================

  describe('Existing Workspace Endpoints', () => {
    test('GET /api/workspaces should call workspace controller', async () => {
      const response = await request(app)
        .get('/api/workspaces')
        .expect(200);

      expect(mockWorkspaceController.listWorkspaces).toHaveBeenCalled();
      expect(mockAuthMiddleware.authenticateUser).toHaveBeenCalled();
      expect(mockAuthMiddleware.auditLogger).toHaveBeenCalled();
    });

    test('POST /api/workspaces should call workspace controller', async () => {
      const response = await request(app)
        .post('/api/workspaces')
        .send({ name: 'Test Workspace' })
        .expect(201);

      expect(mockWorkspaceController.createWorkspace).toHaveBeenCalled();
      expect(mockAuthMiddleware.authenticateUser).toHaveBeenCalled();
      expect(mockAuthMiddleware.auditLogger).toHaveBeenCalled();
    });

    test('DELETE /api/workspaces/:id should call workspace controller with auth', async () => {
      const response = await request(app)
        .delete('/api/workspaces/test-workspace-id')
        .expect(200);

      expect(mockWorkspaceController.deleteWorkspace).toHaveBeenCalled();
      expect(mockAuthMiddleware.authenticateUser).toHaveBeenCalled();
      expect(mockAuthMiddleware.auditLogger).toHaveBeenCalled();
      expect(mockWorkspaceAuth.validateWorkspaceAccess).toHaveBeenCalled();
    });

    test('GET /api/workspaces/:id/health should call workspace controller with auth', async () => {
      const response = await request(app)
        .get('/api/workspaces/test-workspace-id/health')
        .expect(200);

      expect(mockWorkspaceController.checkWorkspaceHealth).toHaveBeenCalled();
      expect(mockAuthMiddleware.authenticateUser).toHaveBeenCalled();
      expect(mockAuthMiddleware.auditLogger).toHaveBeenCalled();
      expect(mockWorkspaceAuth.validateWorkspaceAccess).toHaveBeenCalled();
    });
  });

  // =============================================================================
  // CES-001 SEARCH ENDPOINT TESTS
  // =============================================================================

  describe('CES-001 Search Endpoint', () => {
    test('POST /api/workspaces/:id/search should exist and be accessible', async () => {
      const searchRequest = {
        query: 'constitutional violation evidence',
        options: ['visual', 'audio'],
        threshold: 'medium'
      };

      const response = await request(app)
        .post('/api/workspaces/test-workspace-id/search')
        .send(searchRequest)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.searchMetadata.query).toBe('constitutional violation evidence');
    });

    test('search endpoint should enforce authentication middleware', async () => {
      await request(app)
        .post('/api/workspaces/test-workspace-id/search')
        .send({ query: 'test search' })
        .expect(200);

      expect(mockAuthMiddleware.authenticateUser).toHaveBeenCalled();
      expect(mockAuthMiddleware.auditLogger).toHaveBeenCalled();
    });

    test('search endpoint should enforce workspace access validation', async () => {
      await request(app)
        .post('/api/workspaces/test-workspace-id/search')
        .send({ query: 'test search' })
        .expect(200);

      expect(mockWorkspaceAuth.validateWorkspaceAccess).toHaveBeenCalled();
    });

    test('search endpoint should call search controller', async () => {
      const searchRequest = {
        query: 'Miranda rights violation',
        options: ['visual', 'text_in_video'],
        threshold: 'high',
        pageLimit: 25
      };

      await request(app)
        .post('/api/workspaces/test-workspace-id/search')
        .send(searchRequest)
        .expect(200);

      expect(mockSearchController.handleSearchRequest).toHaveBeenCalled();
      
      // Verify the request was passed correctly
      const callArgs = mockSearchController.handleSearchRequest.mock.calls[0];
      const req = callArgs[0];
      
      expect(req.params.id).toBe('test-workspace-id');
      expect(req.body).toEqual(searchRequest);
      expect(req.user).toEqual({ id: 'test-user-id', email: 'test@example.com' });
    });

    test('search endpoint should handle JSON content type', async () => {
      const response = await request(app)
        .post('/api/workspaces/test-workspace-id/search')
        .set('Content-Type', 'application/json')
        .send(JSON.stringify({ query: 'test search' }))
        .expect(200);

      expect(mockSearchController.handleSearchRequest).toHaveBeenCalled();
    });

    test('search endpoint should have correct middleware chain order', async () => {
      await request(app)
        .post('/api/workspaces/test-workspace-id/search')
        .send({ query: 'test search' })
        .expect(200);

      // Verify middleware execution order
      const authOrder = mockAuthMiddleware.authenticateUser.mock.invocationCallOrder[0];
      const auditOrder = mockAuthMiddleware.auditLogger.mock.invocationCallOrder[0];
      const workspaceOrder = mockWorkspaceAuth.validateWorkspaceAccess.mock.invocationCallOrder[0];
      const controllerOrder = mockSearchController.handleSearchRequest.mock.invocationCallOrder[0];

      expect(authOrder).toBeLessThan(auditOrder);
      expect(auditOrder).toBeLessThan(workspaceOrder);
      expect(workspaceOrder).toBeLessThan(controllerOrder);
    });
  });

  // =============================================================================
  // MIDDLEWARE INTEGRATION TESTS
  // =============================================================================

  describe('Middleware Integration', () => {
    test('authentication middleware should be applied to all routes', async () => {
      const routes = [
        { method: 'get', path: '/api/workspaces' },
        { method: 'post', path: '/api/workspaces' },
        { method: 'delete', path: '/api/workspaces/test-id' },
        { method: 'post', path: '/api/workspaces/test-id/search' },
        { method: 'get', path: '/api/workspaces/test-id/health' }
      ];

      for (const route of routes) {
        jest.clearAllMocks();
        
        const requestBuilder = request(app)[route.method](route.path);
        if (route.method === 'post') {
          requestBuilder.send({ query: 'test' });
        }
        
        await requestBuilder.expect(res => {
          // Don't check specific status, just that auth was called
          expect(mockAuthMiddleware.authenticateUser).toHaveBeenCalled();
        });
      }
    });

    test('audit logging should be applied to all routes', async () => {
      await request(app)
        .post('/api/workspaces/test-workspace-id/search')
        .send({ query: 'test search' })
        .expect(200);

      expect(mockAuthMiddleware.auditLogger).toHaveBeenCalled();
    });

    test('workspace access validation should only apply to scoped routes', async () => {
      // Test non-scoped route (should not call validateWorkspaceAccess)
      jest.clearAllMocks();
      await request(app)
        .get('/api/workspaces')
        .expect(200);
      
      expect(mockWorkspaceAuth.validateWorkspaceAccess).not.toHaveBeenCalled();

      // Test scoped route (should call validateWorkspaceAccess)
      jest.clearAllMocks();
      await request(app)
        .post('/api/workspaces/test-workspace-id/search')
        .send({ query: 'test search' })
        .expect(200);
      
      expect(mockWorkspaceAuth.validateWorkspaceAccess).toHaveBeenCalled();
    });

    test('middleware should handle errors gracefully', async () => {
      // Mock auth middleware to throw error
      mockAuthMiddleware.authenticateUser.mockImplementation((req, res, next) => {
        const error = new Error('Authentication failed');
        next(error);
      });

      const response = await request(app)
        .post('/api/workspaces/test-workspace-id/search')
        .send({ query: 'test search' })
        .expect(500);

      // Verify error handling middleware caught the error
      expect(response.body).toEqual(
        expect.objectContaining({
          error: 'Workspace operation failed',
          message: 'Unable to complete case management operation - please contact support'
        })
      );
    });
  });

  // =============================================================================
  // ERROR HANDLING TESTS
  // =============================================================================

  describe('Error Handling', () => {
    test('should handle controller errors with legal-friendly messages', async () => {
      // Mock search controller to throw error
      mockSearchController.handleSearchRequest.mockImplementation(async (req, res) => {
        throw new Error('Controller error');
      });

      const response = await request(app)
        .post('/api/workspaces/test-workspace-id/search')
        .send({ query: 'test search' })
        .expect(500);

      expect(response.body).toEqual(
        expect.objectContaining({
          error: 'Workspace operation failed',
          message: 'Unable to complete case management operation - please contact support',
          code: 'WORKSPACE_OPERATION_ERROR',
          timestamp: expect.any(String),
          request_id: expect.any(String)
        })
      );
    });

    test('should include request ID in error responses', async () => {
      mockSearchController.handleSearchRequest.mockImplementation(async (req, res) => {
        throw new Error('Test error');
      });

      const response = await request(app)
        .post('/api/workspaces/test-workspace-id/search')
        .set('x-request-id', 'test-request-123')
        .send({ query: 'test search' })
        .expect(500);

      expect(response.body.request_id).toBe('test-request-123');
    });

    test('should handle missing request ID gracefully', async () => {
      mockSearchController.handleSearchRequest.mockImplementation(async (req, res) => {
        throw new Error('Test error');
      });

      const response = await request(app)
        .post('/api/workspaces/test-workspace-id/search')
        .send({ query: 'test search' })
        .expect(500);

      expect(response.body.request_id).toBe('unknown');
    });
  });

  // =============================================================================
  // LEGAL COMPLIANCE TESTS
  // =============================================================================

  describe('Legal Compliance', () => {
    test('all workspace-scoped endpoints should enforce case isolation', async () => {
      const workspaceScopedPaths = [
        '/api/workspaces/test-workspace-id/search',
        '/api/workspaces/test-workspace-id/health'
      ];

      for (const path of workspaceScopedPaths) {
        jest.clearAllMocks();
        
        if (path.includes('/search')) {
          await request(app).post(path).send({ query: 'test' }).expect(200);
        } else {
          await request(app).get(path).expect(200);
        }

        expect(mockWorkspaceAuth.validateWorkspaceAccess).toHaveBeenCalled();
      }
    });

    test('should maintain audit trail for all operations', async () => {
      await request(app)
        .post('/api/workspaces/test-workspace-id/search')
        .send({ query: 'audit test search' })
        .expect(200);

      expect(mockAuthMiddleware.auditLogger).toHaveBeenCalled();
    });

    test('should preserve user context through middleware chain', async () => {
      await request(app)
        .post('/api/workspaces/test-workspace-id/search')
        .send({ query: 'context test' })
        .expect(200);

      // Verify user context passed to search controller
      const callArgs = mockSearchController.handleSearchRequest.mock.calls[0];
      const req = callArgs[0];
      
      expect(req.user).toEqual({
        id: 'test-user-id',
        email: 'test@example.com'
      });
    });
  });

  // =============================================================================
  // INTEGRATION READINESS TESTS
  // =============================================================================

  describe('CES-002 Integration Readiness', () => {
    test('search endpoint should accept all CES-002 compatible request formats', async () => {
      const ces002CompatibleRequest = {
        query: 'Fourth Amendment search and seizure violation',
        options: ['visual', 'audio', 'text_in_video'],
        threshold: 'high',
        groupBy: 'clip',
        pageLimit: 50
      };

      const response = await request(app)
        .post('/api/workspaces/test-workspace-id/search')
        .send(ces002CompatibleRequest)
        .expect(200);

      expect(response.body.success).toBe(true);
      
      // Verify request passed to controller intact
      const callArgs = mockSearchController.handleSearchRequest.mock.calls[0];
      expect(callArgs[0].body).toEqual(ces002CompatibleRequest);
    });

    test('search endpoint should handle minimal valid requests', async () => {
      const minimalRequest = {
        query: 'evidence search'
      };

      const response = await request(app)
        .post('/api/workspaces/test-workspace-id/search')
        .send(minimalRequest)
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    test('search endpoint response should be CES-002 compatible', async () => {
      const response = await request(app)
        .post('/api/workspaces/test-workspace-id/search')
        .send({ query: 'compatibility test' })
        .expect(200);

      // Verify response structure expected by CES-002
      expect(response.body).toEqual(
        expect.objectContaining({
          success: expect.any(Boolean),
          searchMetadata: expect.objectContaining({
            searchId: expect.any(String),
            query: expect.any(String),
            timestamp: expect.any(String)
          })
        })
      );
    });
  });
});