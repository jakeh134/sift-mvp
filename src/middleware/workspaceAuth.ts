/**
 * Workspace Authorization Middleware
 * 
 * Provides workspace ownership validation and attorney-client privilege
 * protection through database-level authorization checks.
 * Extends Epic 1 authentication with workspace-specific security.
 */

import { Response, NextFunction } from 'express';
import { AuthenticatedWorkspaceRequest, WORKSPACE_ERROR_CODES, WorkspaceError } from '../types/workspace.types';
import { getWorkspaceService } from '../services/workspaceService';

/**
 * Validates workspace ownership and access permissions
 * Ensures attorney-client privilege by verifying user owns the workspace
 * before allowing any operations on workspace-scoped resources
 */
export const validateWorkspaceAccess = async (
  req: any,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Ensure user is authenticated (should be handled by authenticateUser middleware)
    if (!req.user || !req.user.id) {
      const error: WorkspaceError = {
        error: 'Authentication required',
        message: 'Please log in to access case resources',
        code: WORKSPACE_ERROR_CODES.UNAUTHORIZED_ACCESS,
        timestamp: new Date().toISOString()
      };
      res.status(401).json(error);
      return;
    }

    // Extract workspace ID from request parameters
    const workspaceId = req.params.id || req.params.workspaceId;
    
    if (!workspaceId) {
      const error: WorkspaceError = {
        error: 'Missing workspace identifier',
        message: 'Case identifier is required to access case resources',
        code: WORKSPACE_ERROR_CODES.WORKSPACE_NOT_FOUND,
        timestamp: new Date().toISOString(),
        user_id: req.user.id
      };
      res.status(400).json(error);
      return;
    }

    // Validate workspace ownership using service layer with RLS
    const workspaceService = getWorkspaceService();
    const hasAccess = await workspaceService.validateWorkspaceOwnership(
      req.user.id,
      workspaceId
    );

    if (!hasAccess) {
      const error: WorkspaceError = {
        error: 'Workspace access denied',
        message: 'You do not have permission to access this case',
        code: WORKSPACE_ERROR_CODES.UNAUTHORIZED_ACCESS,
        timestamp: new Date().toISOString(),
        workspace_id: workspaceId,
        user_id: req.user.id
      };

      // Log access attempt for security audit trail
      console.warn(`[WORKSPACE AUTH] Access denied - User ${req.user.id} attempted to access workspace ${workspaceId}`);
      
      res.status(403).json(error);
      return;
    }

    // Log successful authorization for audit trail
    if (process.env.ENABLE_AUDIT_LOGGING === 'true') {
      console.log(`[WORKSPACE AUTH] Access granted - User ${req.user.id} authorized for workspace ${workspaceId}`);
    }

    // Authorization successful - continue to route handler
    next();

  } catch (error) {
    console.error('[WORKSPACE AUTH] Authorization middleware error:', error);

    const authError: WorkspaceError = {
      error: 'Authorization failed',
      message: 'Unable to verify case access permissions - please try again',
      code: WORKSPACE_ERROR_CODES.DATABASE_OPERATION_ERROR,
      timestamp: new Date().toISOString(),
      user_id: req.user?.id
    };

    res.status(500).json(authError);
    return;
  }
};

/**
 * Optional workspace access validation
 * Attaches workspace context if user has access, but doesn't block the request
 * Useful for endpoints that work with or without workspace context
 */
export const optionalWorkspaceAccess = async (
  req: any,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Skip if not authenticated
    if (!req.user?.id) {
      next();
      return;
    }

    // Skip if no workspace ID provided
    const workspaceId = req.params.id || req.params.workspaceId;
    if (!workspaceId) {
      next();
      return;
    }

    // Try to validate workspace access
    const workspaceService = getWorkspaceService();
    const hasAccess = await workspaceService.validateWorkspaceOwnership(
      req.user.id,
      workspaceId
    );

    if (hasAccess) {
      // Attach workspace context to request
      const workspace = await workspaceService.getWorkspaceById(req.user.id, workspaceId);
      if (workspace) {
        (req as any).workspace = workspace;
      }
    }

    // Continue regardless of workspace access result
    next();

  } catch (error) {
    console.warn('[WORKSPACE AUTH] Optional workspace access check failed:', error);
    // Continue without workspace context on error
    next();
  }
};

/**
 * Validates workspace existence without ownership check
 * Useful for admin or system-level operations
 */
export const validateWorkspaceExists = async (
  req: any,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const workspaceId = req.params.id || req.params.workspaceId;
    
    if (!workspaceId) {
      const error: WorkspaceError = {
        error: 'Missing workspace identifier',
        message: 'Case identifier is required',
        code: WORKSPACE_ERROR_CODES.WORKSPACE_NOT_FOUND,
        timestamp: new Date().toISOString()
      };
      res.status(400).json(error);
      return;
    }

    // Check if workspace exists (this is a system-level check, not user-scoped)
    // Note: In production, this would need admin privileges or system context
    const workspaceService = getWorkspaceService();
    
    // For now, we'll use the authenticated user's context
    // In a full system, this might use an admin service or different validation
    if (!req.user?.id) {
      const error: WorkspaceError = {
        error: 'Authentication required',
        message: 'Authentication required to check case existence',
        code: WORKSPACE_ERROR_CODES.UNAUTHORIZED_ACCESS,
        timestamp: new Date().toISOString()
      };
      res.status(401).json(error);
      return;
    }

    // This check is limited by RLS - it only works for user's own workspaces
    const workspace = await workspaceService.getWorkspaceById(req.user.id, workspaceId);
    
    if (!workspace) {
      const error: WorkspaceError = {
        error: 'Workspace not found',
        message: 'Case not found or you do not have access',
        code: WORKSPACE_ERROR_CODES.WORKSPACE_NOT_FOUND,
        timestamp: new Date().toISOString(),
        workspace_id: workspaceId,
        user_id: req.user.id
      };
      res.status(404).json(error);
      return;
    }

    // Attach workspace to request for downstream use
    (req as any).workspace = workspace;

    next();

  } catch (error) {
    console.error('[WORKSPACE AUTH] Workspace existence validation error:', error);

    const authError: WorkspaceError = {
      error: 'Validation failed',
      message: 'Unable to verify case existence - please try again',
      code: WORKSPACE_ERROR_CODES.DATABASE_OPERATION_ERROR,
      timestamp: new Date().toISOString()
    };

    res.status(500).json(authError);
    return;
  }
};

/**
 * Creates workspace-specific authorization error
 * Standardizes error responses for workspace authorization failures
 */
export function createWorkspaceAuthError(
  error: string,
  message: string,
  code: WORKSPACE_ERROR_CODES,
  statusCode: number = 403,
  workspaceId?: string,
  userId?: string
): { statusCode: number; error: WorkspaceError } {
  return {
    statusCode,
    error: {
      error,
      message,
      code,
      timestamp: new Date().toISOString(),
      workspace_id: workspaceId,
      user_id: userId
    }
  };
}

/**
 * Extracts workspace ID from request parameters
 * Handles various parameter naming conventions
 */
export function getWorkspaceIdFromRequest(req: AuthenticatedWorkspaceRequest): string | null {
  return req.params.id || req.params.workspaceId || null;
}

/**
 * Checks if request has workspace context attached by middleware
 */
export function hasWorkspaceContext(req: AuthenticatedWorkspaceRequest): boolean {
  return !!(req as any).workspace;
}

/**
 * Gets workspace context from request (if attached by middleware)
 */
export function getWorkspaceContext(req: AuthenticatedWorkspaceRequest): any {
  return (req as any).workspace || null;
}

/**
 * Middleware factory for creating workspace access validators with custom logic
 * Allows for different authorization requirements based on operation type
 */
export function createWorkspaceAccessValidator(
  options: {
    requireOwnership?: boolean;
    allowReadOnly?: boolean;
    requireActive?: boolean;
    customValidator?: (req: AuthenticatedWorkspaceRequest, workspace: any) => Promise<boolean>;
  } = {}
) {
  return async (
    req: AuthenticatedWorkspaceRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      // Default to requiring ownership
      const requireOwnership = options.requireOwnership !== false;
      
      if (requireOwnership) {
        // Use standard ownership validation
        await validateWorkspaceAccess(req, res, next);
      } else {
        // Use existence validation only
        await validateWorkspaceExists(req, res, next);
      }

    } catch (error) {
      console.error('[WORKSPACE AUTH] Custom validator error:', error);

      const authError: WorkspaceError = {
        error: 'Custom authorization failed',
        message: 'Unable to verify case access - please contact support',
        code: WORKSPACE_ERROR_CODES.DATABASE_OPERATION_ERROR,
        timestamp: new Date().toISOString()
      };

      res.status(500).json(authError);
      return;
    }
  };
}

// =============================================================================
// UTILITY FUNCTIONS FOR AUTHORIZATION CONTEXT
// =============================================================================

/**
 * Gets user ID from authenticated request
 */
export function getAuthorizedUserId(req: AuthenticatedWorkspaceRequest): string | null {
  return req.user?.id || null;
}

/**
 * Gets workspace ID that user is authorized to access
 */
export function getAuthorizedWorkspaceId(req: AuthenticatedWorkspaceRequest): string | null {
  return getWorkspaceIdFromRequest(req);
}

/**
 * Creates authorization context for logging and audit trails
 */
export function createAuthorizationContext(req: AuthenticatedWorkspaceRequest) {
  return {
    user_id: req.user?.id,
    workspace_id: getWorkspaceIdFromRequest(req),
    timestamp: new Date().toISOString(),
    ip_address: req.ip,
    user_agent: req.get('User-Agent'),
    method: req.method,
    path: req.path
  };
}