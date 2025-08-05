import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, AuthError, AUTH_ERROR_CODES } from '../types/auth.types';
import { supabaseClient } from '../config/supabase';

// =============================================================================
// AUTHENTICATION MIDDLEWARE - TDD Implementation (lines 988-1072)
// =============================================================================

/**
 * Authentication middleware for JWT token validation
 * Exact implementation following TDD specifications with Supabase integration
 * Provides attorney-client privilege protection through session isolation
 */
export const authenticateUser = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Extract authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      const error: AuthError = {
        error: 'Missing or invalid authorization header',
        message: 'Session expired - please log in again to access your cases',
        code: AUTH_ERROR_CODES.MISSING_TOKEN,
        timestamp: new Date().toISOString(),
      };
      res.status(401).json(error);
      return;
    }

    // Extract JWT token
    const token = authHeader.substring(7);

    if (!token) {
      const error: AuthError = {
        error: 'Missing authentication token',
        message: 'Session expired - please log in again to access your cases',
        code: AUTH_ERROR_CODES.MISSING_TOKEN,
        timestamp: new Date().toISOString(),
      };
      res.status(401).json(error);
      return;
    }

    // Verify JWT token with Supabase
    const {
      data: { user },
      error: authError,
    } = await supabaseClient.auth.getUser(token);

    if (authError || !user) {
      // Legal-friendly error message for token validation failure
      const error: AuthError = {
        error: 'Invalid or expired token',
        message: 'Session expired - please log in again to access your cases',
        code: authError?.message?.includes('expired')
          ? AUTH_ERROR_CODES.TOKEN_EXPIRED
          : AUTH_ERROR_CODES.TOKEN_INVALID,
        timestamp: new Date().toISOString(),
      };

      // Log authentication failure for audit trail
      if (process.env.ENABLE_AUDIT_LOGGING === 'true') {
        console.warn(`[AUTH] Token validation failed: ${authError?.message} - ${req.ip}`);
      }

      res.status(401).json(error);
      return;
    }

    // Validate user data integrity
    if (!user.id || !user.email) {
      const error: AuthError = {
        error: 'Invalid user data',
        message: 'Authentication failed - please contact support',
        code: AUTH_ERROR_CODES.AUTHENTICATION_FAILED,
        timestamp: new Date().toISOString(),
      };

      console.error('[AUTH] Invalid user data from Supabase:', user);
      res.status(401).json(error);
      return;
    }

    // Attach user context to request for route handlers
    req.user = {
      id: user.id,
      email: user.email,
    };

    // Log successful authentication for audit trail
    if (process.env.ENABLE_AUDIT_LOGGING === 'true') {
      console.log(`[AUTH] User authenticated: ${user.id} - ${req.method} ${req.path}`);
    }

    // Continue to next middleware/route handler
    next();
  } catch (error) {
    console.error('Authentication middleware error:', error);

    const authError: AuthError = {
      error: 'Authentication failed',
      message: 'Unable to verify your session - please try logging in again',
      code: AUTH_ERROR_CODES.AUTHENTICATION_FAILED,
      timestamp: new Date().toISOString(),
    };

    res.status(500).json(authError);
    return;
  }
};

/**
 * Optional authentication middleware
 * Attaches user context if valid token is provided, but doesn't require authentication
 */
export const optionalAuthentication = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    // If no auth header, continue without user context
    if (!authHeader?.startsWith('Bearer ')) {
      next();
      return;
    }

    const token = authHeader.substring(7);
    const {
      data: { user },
      error,
    } = await supabaseClient.auth.getUser(token);

    // If token is valid, attach user context
    if (!error && user && user.id && user.email) {
      req.user = {
        id: user.id,
        email: user.email,
      };
    }

    // Continue regardless of authentication result
    next();
  } catch (error) {
    console.error('Optional authentication middleware error:', error);
    // Continue without user context on error
    next();
  }
};

/**
 * Legal audit logging middleware for authenticated requests
 * Tracks user actions for attorney-client privilege compliance
 */
export const auditLogger = (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void => {
  if (process.env.ENABLE_AUDIT_LOGGING === 'true' && req.user) {
    const timestamp = new Date().toISOString();
    const userId = req.user.id;
    const method = req.method;
    const path = req.path;
    const userAgent = req.get('User-Agent') || 'Unknown';
    const ip = req.ip || 'Unknown';

    console.log(
      `[AUDIT] ${timestamp} - User: ${userId} - ${method} ${path} - IP: ${ip} - UA: ${userAgent}`
    );
  }

  next();
};

/**
 * Middleware to check if user has access to specific workspace
 * Will be used in Epic 2 for workspace access validation
 */
export const validateWorkspaceAccess = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  // Placeholder for workspace access validation
  // Will be implemented in Epic 2 - Workspace Management
  if (!req.user) {
    const error: AuthError = {
      error: 'Authentication required',
      message: 'Please log in to access workspace resources',
      code: AUTH_ERROR_CODES.UNAUTHORIZED,
      timestamp: new Date().toISOString(),
    };
    res.status(401).json(error);
    return;
  }

  next();
};

// =============================================================================
// UTILITY FUNCTIONS FOR AUTHENTICATION
// =============================================================================

/**
 * Extract user ID from authenticated request
 */
export function getUserId(req: AuthenticatedRequest): string | null {
  return req.user?.id || null;
}

/**
 * Extract user email from authenticated request
 */
export function getUserEmail(req: AuthenticatedRequest): string | null {
  return req.user?.email || null;
}

/**
 * Check if request is from authenticated user
 */
export function isAuthenticated(req: AuthenticatedRequest): boolean {
  return !!req.user?.id;
}

/**
 * Create legal-friendly authentication error
 */
export function createAuthError(
  error: string,
  code: string,
  statusCode: number = 401
): { statusCode: number; error: AuthError } {
  const legalMessages: Record<string, string> = {
    [AUTH_ERROR_CODES.INVALID_CREDENTIALS]:
      'Invalid login credentials - please check your email and password',
    [AUTH_ERROR_CODES.TOKEN_EXPIRED]: 'Session expired - please log in again to access your cases',
    [AUTH_ERROR_CODES.TOKEN_INVALID]: 'Invalid session - please log in again to access your cases',
    [AUTH_ERROR_CODES.MISSING_TOKEN]: 'Session required - please log in to access your cases',
    [AUTH_ERROR_CODES.UNAUTHORIZED]:
      'Access denied - please ensure you have permission to access this resource',
    [AUTH_ERROR_CODES.AUTHENTICATION_FAILED]:
      'Authentication failed - please contact support if this continues',
  };

  return {
    statusCode,
    error: {
      error,
      message: legalMessages[code] || 'Authentication error occurred',
      code,
      timestamp: new Date().toISOString(),
    },
  };
}
