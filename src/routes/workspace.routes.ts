/**
 * Workspace Routes - Express Router with Authentication Middleware
 * 
 * Implements TDD_MVP.md workspace endpoints with Epic 1 authentication
 * integration and complete attorney-client privilege protection.
 * Routes: GET /workspaces, POST /workspaces, DELETE /workspaces/:id
 */

import { Router } from 'express';
import { getWorkspaceController } from '../controllers/workspace.controller';
import { getSearchController } from '../controllers/search.controller';
import { authenticateUser, auditLogger } from '../middleware/auth.middleware';
import { validateWorkspaceAccess } from '../middleware/workspaceAuth';

/**
 * Workspace routes configuration
 * All routes protected by Epic 1 authentication middleware
 */
const workspaceRouter = Router();
const workspaceController = getWorkspaceController();
const searchController = getSearchController();

// =============================================================================
// MIDDLEWARE CHAIN - Authentication and Authorization
// =============================================================================

/**
 * Apply authentication middleware to all routes
 * Epic 1 integration: JWT validation and user context
 */
workspaceRouter.use(authenticateUser);

/**
 * Apply audit logging middleware for legal compliance
 * Tracks all workspace operations for attorney-client privilege audit trail
 */
workspaceRouter.use(auditLogger);

// =============================================================================
// WORKSPACE ENDPOINTS - TDD_MVP.md Implementation (lines 625-639)
// =============================================================================

/**
 * GET /workspaces
 * List user workspaces with metadata and filtering
 * 
 * Response: { workspaces: Workspace[], total: number, user_id: string }
 * Security: RLS enforced, returns only user's workspaces
 * Legal Compliance: Complete case isolation per attorney-client privilege
 */
workspaceRouter.get(
  '/',
  async (req, res) => {
    await workspaceController.listWorkspaces(req as any, res);
  }
);

/**
 * POST /workspaces  
 * Create workspace with atomic Twelve Labs index creation
 * 
 * Body: { name: string }
 * Response: { workspace: Workspace, index: TwelveLabsIndex }
 * Security: Atomic operation with rollback on failure
 * Legal Compliance: Creates isolated case environment
 */
workspaceRouter.post(
  '/',
  async (req, res) => {
    await workspaceController.createWorkspace(req as any, res);
  }
);

/**
 * DELETE /workspaces/:id
 * Secure deletion with authorization and cleanup
 * 
 * Params: { id: string }
 * Response: { success: boolean, workspace_id: string, message: string }
 * Security: Ownership validation, cascaded cleanup
 * Legal Compliance: Complete case data removal
 */
workspaceRouter.delete(
  '/:id',
  validateWorkspaceAccess, // Additional workspace ownership validation
  async (req, res) => {
    await workspaceController.deleteWorkspace(req as any, res);
  }
);

// =============================================================================
// HEALTH CHECK ENDPOINTS (Future Extension)
// =============================================================================

/**
 * POST /workspaces/:id/search
 * Cross-evidence search within workspace - JSON interface for CES-002 integration
 * Middleware chain: authenticateUser → auditLogger → validateWorkspaceAccess
 * Request: JSON { query: string, options?: SearchOption[] }
 * Response: Prepared for complete Twelve Labs API structure (CES-002 implementation)
 */
workspaceRouter.post(
  '/:id/search',
  validateWorkspaceAccess, // Existing middleware - ensures case isolation
  async (req, res) => {
    await searchController.handleSearchRequest(req as any, res); // CES-001 implementation - JSON validation & audit
  }
);

/**
 * GET /workspaces/:id/health
 * Check workspace and Twelve Labs index health status
 * 
 * Future extension for monitoring workspace operational status
 * Useful for detecting AI service integration issues
 */
workspaceRouter.get(
  '/:id/health',
  validateWorkspaceAccess,
  async (req, res) => {
    await workspaceController.checkWorkspaceHealth(req as any, res);
  }
);

// =============================================================================
// ERROR HANDLING MIDDLEWARE
// =============================================================================

/**
 * Workspace-specific error handling middleware
 * Catches any unhandled errors and converts to legal-friendly messages
 */
workspaceRouter.use((error: any, req: any, res: any, _next: any) => {
  console.error('[WORKSPACE ROUTES] Unhandled error:', error);

  // Legal-friendly error response
  const workspaceError = {
    error: 'Workspace operation failed',
    message: 'Unable to complete case management operation - please contact support',
    code: 'WORKSPACE_OPERATION_ERROR',
    timestamp: new Date().toISOString(),
    request_id: req.headers['x-request-id'] || 'unknown'
  };

  res.status(500).json(workspaceError);
});

// =============================================================================
// ROUTE CONFIGURATION VALIDATION
// =============================================================================

/**
 * Validates that all required middleware is properly configured
 * Ensures Epic 1 authentication integration is working
 */
function validateRouteConfiguration(): void {
  console.log('[WORKSPACE ROUTES] Validating route configuration...');
  
  // Check that middleware functions are available
  if (typeof authenticateUser !== 'function') {
    throw new Error('Epic 1 authentication middleware not available - check auth.middleware.ts');
  }

  if (typeof auditLogger !== 'function') {
    throw new Error('Audit logging middleware not available - check auth.middleware.ts');
  }

  if (typeof validateWorkspaceAccess !== 'function') {
    throw new Error('Workspace authorization middleware not available - check workspaceAuth.ts');
  }

  console.log('[WORKSPACE ROUTES] Route configuration validated successfully');
}

// Validate configuration on module load
try {
  validateRouteConfiguration();
} catch (error) {
  console.error('[WORKSPACE ROUTES] Configuration validation failed:', error);
  throw error;
}

// =============================================================================
// ROUTE INFORMATION FOR DEBUGGING
// =============================================================================

/**
 * Logs configured routes for debugging and documentation
 */
function logRouteConfiguration(): void {
  const routes = [
    { method: 'GET', path: '/workspaces', description: 'List user workspaces with metadata' },
    { method: 'POST', path: '/workspaces', description: 'Create workspace with Twelve Labs index' },
    { method: 'DELETE', path: '/workspaces/:id', description: 'Delete workspace with cleanup' },
    { method: 'POST', path: '/workspaces/:id/search', description: 'Cross-evidence search within workspace' },
    { method: 'GET', path: '/workspaces/:id/health', description: 'Check workspace health status' }
  ];

  console.log('[WORKSPACE ROUTES] Configured endpoints:');
  routes.forEach(route => {
    console.log(`  ${route.method} ${route.path} - ${route.description}`);
  });
}

// Log route configuration in development
if (process.env.NODE_ENV === 'development') {
  logRouteConfiguration();
}

// =============================================================================
// EXPORT ROUTER
// =============================================================================

export default workspaceRouter;

/**
 * Named export for explicit imports
 */
export { workspaceRouter };

/**
 * Route configuration metadata for testing and documentation
 */
export const WORKSPACE_ROUTES = {
  LIST: {
    method: 'GET' as const,
    path: '/workspaces',
    middleware: ['authenticateUser', 'auditLogger'],
    description: 'List user workspaces with metadata and filtering'
  },
  CREATE: {
    method: 'POST' as const,
    path: '/workspaces',
    middleware: ['authenticateUser', 'auditLogger'],
    description: 'Create workspace with atomic Twelve Labs index creation'
  },
  DELETE: {
    method: 'DELETE' as const,
    path: '/workspaces/:id',
    middleware: ['authenticateUser', 'auditLogger', 'validateWorkspaceAccess'],
    description: 'Secure deletion with authorization and cleanup'
  },
  SEARCH: {
    method: 'POST' as const,
    path: '/workspaces/:id/search',
    middleware: ['authenticateUser', 'auditLogger', 'validateWorkspaceAccess'],
    description: 'Cross-evidence search within workspace with JSON interface'
  },
  HEALTH: {
    method: 'GET' as const,
    path: '/workspaces/:id/health',
    middleware: ['authenticateUser', 'auditLogger', 'validateWorkspaceAccess'], 
    description: 'Check workspace and Twelve Labs index health status'
  }
} as const;

/**
 * Middleware configuration for each route
 * Used by tests to verify proper middleware chain
 */
export const MIDDLEWARE_CONFIG = {
  authentication: 'authenticateUser', // Epic 1 JWT validation
  audit: 'auditLogger', // Legal compliance logging
  authorization: 'validateWorkspaceAccess' // Workspace ownership validation
} as const;