import { Request, Response } from 'express';
import { authService } from './auth.service';
import {
  AuthenticatedRequest,
  LoginRequest,
  LoginResponse,
  LogoutResponse,
  UserProfileResponse,
  AuthError,
  AUTH_ERROR_CODES,
  isValidLoginRequest,
  isAuthError,
} from '../types/auth.types';

// =============================================================================
// AUTHENTICATION CONTROLLER - Login/Logout Endpoints
// =============================================================================

/**
 * POST /auth/login
 * Authenticate user with email and password
 * Returns JWT token and user information for legal professionals
 */
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    // Validate request body
    if (!isValidLoginRequest(req.body)) {
      const error: AuthError = {
        error: 'Invalid request format',
        message: 'Login request must include valid email and password',
        code: AUTH_ERROR_CODES.INVALID_CREDENTIALS,
        timestamp: new Date().toISOString(),
      };
      res.status(400).json(error);
      return;
    }

    const credentials: LoginRequest = {
      email: req.body.email.trim().toLowerCase(),
      password: req.body.password,
    };

    // Log login attempt (without sensitive data)
    if (process.env.ENABLE_AUDIT_LOGGING === 'true') {
      console.log(
        `[AUTH_CONTROLLER] Login attempt from IP: ${req.ip} for email: ${credentials.email}`
      );
    }

    // Authenticate with auth service
    const result: LoginResponse = await authService.login(credentials);

    // Set security headers for legal compliance
    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate, private',
      Pragma: 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block',
    });

    // Return successful authentication response
    res.status(200).json(result);
  } catch (error) {
    console.error('Login controller error:', error);

    // Handle custom auth errors
    if (isAuthError(error)) {
      const statusCode = error.code === AUTH_ERROR_CODES.INVALID_CREDENTIALS ? 401 : 500;
      res.status(statusCode).json(error);
      return;
    }

    // Handle unexpected errors
    const authError: AuthError = {
      error: 'Authentication system error',
      message: 'Unable to process login request - please try again or contact support',
      code: AUTH_ERROR_CODES.AUTHENTICATION_FAILED,
      timestamp: new Date().toISOString(),
    };

    res.status(500).json(authError);
  }
};

/**
 * POST /auth/logout
 * Log out user and invalidate session
 * Provides secure session termination for legal professionals
 */
export const logout = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    // Extract access token from authorization header
    const authHeader = req.headers.authorization;
    const accessToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : undefined;

    // Log logout attempt
    if (process.env.ENABLE_AUDIT_LOGGING === 'true') {
      const userId = req.user?.id || 'unknown';
      console.log(`[AUTH_CONTROLLER] Logout attempt from IP: ${req.ip} for user: ${userId}`);
    }

    // Logout with auth service
    const result: LogoutResponse = await authService.logout(accessToken);

    // Set security headers
    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate, private',
      Pragma: 'no-cache',
    });

    // Return logout success response
    res.status(200).json(result);
  } catch (error) {
    console.error('Logout controller error:', error);

    // Even on error, return success for security reasons
    // Frontend should clear session regardless
    const response: LogoutResponse = { success: true };
    res.status(200).json(response);
  }
};

/**
 * GET /auth/profile
 * Get authenticated user's profile information
 * Provides user account details for legal professionals
 */
export const getProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    // User should be attached by authentication middleware
    if (!req.user) {
      const error: AuthError = {
        error: 'User not authenticated',
        message: 'Session required - please log in to access your profile',
        code: AUTH_ERROR_CODES.UNAUTHORIZED,
        timestamp: new Date().toISOString(),
      };
      res.status(401).json(error);
      return;
    }

    // Extract access token
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      const error: AuthError = {
        error: 'Missing access token',
        message: 'Session required - please log in to access your profile',
        code: AUTH_ERROR_CODES.MISSING_TOKEN,
        timestamp: new Date().toISOString(),
      };
      res.status(401).json(error);
      return;
    }

    const accessToken = authHeader.substring(7);

    // Get user profile from auth service
    const result: UserProfileResponse = await authService.getUserProfile(accessToken);

    // Set security headers
    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate, private',
      Pragma: 'no-cache',
    });

    res.status(200).json(result);
  } catch (error) {
    console.error('Get profile controller error:', error);

    // Handle custom auth errors
    if (isAuthError(error)) {
      const statusCode =
        error.code === AUTH_ERROR_CODES.TOKEN_EXPIRED ||
        error.code === AUTH_ERROR_CODES.TOKEN_INVALID
          ? 401
          : 500;
      res.status(statusCode).json(error);
      return;
    }

    // Handle unexpected errors
    const authError: AuthError = {
      error: 'Profile retrieval failed',
      message: 'Unable to retrieve profile information - please try again',
      code: AUTH_ERROR_CODES.AUTHENTICATION_FAILED,
      timestamp: new Date().toISOString(),
    };

    res.status(500).json(authError);
  }
};

/**
 * POST /auth/refresh
 * Refresh user session with refresh token
 * Provides seamless session renewal for legal professionals
 */
export const refreshSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const { refresh_token } = req.body;

    if (!refresh_token || typeof refresh_token !== 'string') {
      const error: AuthError = {
        error: 'Missing refresh token',
        message: 'Session refresh failed - please log in again',
        code: AUTH_ERROR_CODES.MISSING_TOKEN,
        timestamp: new Date().toISOString(),
      };
      res.status(400).json(error);
      return;
    }

    // Log refresh attempt
    if (process.env.ENABLE_AUDIT_LOGGING === 'true') {
      console.log(`[AUTH_CONTROLLER] Session refresh attempt from IP: ${req.ip}`);
    }

    // Refresh session with auth service
    const session = await authService.refreshSession(refresh_token);

    // Set security headers
    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate, private',
      Pragma: 'no-cache',
    });

    res.status(200).json({ session });
  } catch (error) {
    console.error('Refresh session controller error:', error);

    // Handle custom auth errors
    if (isAuthError(error)) {
      const statusCode = error.code === AUTH_ERROR_CODES.TOKEN_EXPIRED ? 401 : 500;
      res.status(statusCode).json(error);
      return;
    }

    // Handle unexpected errors
    const authError: AuthError = {
      error: 'Session refresh failed',
      message: 'Unable to refresh session - please log in again',
      code: AUTH_ERROR_CODES.AUTHENTICATION_FAILED,
      timestamp: new Date().toISOString(),
    };

    res.status(500).json(authError);
  }
};

/**
 * GET /auth/validate
 * Validate current JWT token
 * Provides token validation for client applications
 */
export const validateToken = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    // If middleware attached user, token is valid
    if (req.user) {
      res.status(200).json({
        valid: true,
        user: req.user,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    // If no user attached, token is invalid
    const error: AuthError = {
      error: 'Invalid token',
      message: 'Session invalid - please log in again',
      code: AUTH_ERROR_CODES.TOKEN_INVALID,
      timestamp: new Date().toISOString(),
    };

    res.status(401).json(error);
  } catch (error) {
    console.error('Validate token controller error:', error);

    const authError: AuthError = {
      error: 'Token validation failed',
      message: 'Unable to validate session - please try logging in again',
      code: AUTH_ERROR_CODES.AUTHENTICATION_FAILED,
      timestamp: new Date().toISOString(),
    };

    res.status(500).json(authError);
  }
};

// =============================================================================
// HEALTH CHECK FOR AUTHENTICATION SYSTEM
// =============================================================================

/**
 * GET /auth/health
 * Health check for authentication system
 * Verifies Supabase connectivity and system status
 */
export const healthCheck = async (_req: Request, res: Response): Promise<void> => {
  try {
    // Test basic Supabase connectivity
    const validationResult = await authService.validateToken('test-token');
    const supabaseConnected = validationResult === null; // We expect this to fail gracefully (return null)

    const healthStatus = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        supabase: supabaseConnected ? 'connected' : 'connection_test_failed',
        authentication: 'operational',
        session_management: 'operational',
      },
      environment: {
        node_env: process.env.NODE_ENV || 'development',
        legal_environment: process.env.LEGAL_ENVIRONMENT || 'development',
        audit_logging: process.env.ENABLE_AUDIT_LOGGING === 'true',
      },
    };

    res.status(200).json(healthStatus);
  } catch (error) {
    console.error('Auth health check error:', error);

    const healthStatus = {
      status: 'degraded',
      timestamp: new Date().toISOString(),
      error: 'Authentication system health check failed',
      services: {
        supabase: 'connection_failed',
        authentication: 'error',
        session_management: 'unknown',
      },
    };

    res.status(503).json(healthStatus);
  }
};
