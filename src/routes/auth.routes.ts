import { Router } from 'express';
import {
  login,
  logout,
  getProfile,
  refreshSession,
  validateToken,
  healthCheck,
} from '../auth/auth.controller';
import { authenticateUser, auditLogger } from '../middleware/auth.middleware';

// =============================================================================
// AUTHENTICATION ROUTES - Legal Platform Security
// =============================================================================

const router = Router();

// =============================================================================
// PUBLIC ROUTES (No Authentication Required)
// =============================================================================

/**
 * POST /auth/login
 * User authentication endpoint
 * Accepts email/password, returns JWT token and user data
 */
router.post('/login', login);

/**
 * POST /auth/refresh
 * Session refresh endpoint
 * Accepts refresh token, returns new session data
 */
router.post('/refresh', refreshSession);

/**
 * GET /auth/health
 * Authentication system health check
 * Returns system status and connectivity information
 */
router.get('/health', healthCheck);

// =============================================================================
// PROTECTED ROUTES (Authentication Required)
// =============================================================================

/**
 * POST /auth/logout
 * User logout endpoint
 * Requires valid JWT token, invalidates session
 */
router.post('/logout', authenticateUser, auditLogger, logout);

/**
 * GET /auth/profile
 * User profile endpoint
 * Requires valid JWT token, returns user profile data
 */
router.get('/profile', authenticateUser, auditLogger, getProfile);

/**
 * GET /auth/validate
 * Token validation endpoint
 * Requires valid JWT token, returns validation status
 */
router.get('/validate', authenticateUser, validateToken);

// =============================================================================
// ROUTE ERROR HANDLING
// =============================================================================

/**
 * Handle 404 errors for auth routes
 */
router.use(/.*/, (_req, res) => {
  res.status(404).json({
    error: 'Authentication endpoint not found',
    message: 'The requested authentication endpoint does not exist',
    available_endpoints: [
      'POST /auth/login - User authentication',
      'POST /auth/logout - User logout (requires auth)',
      'POST /auth/refresh - Session refresh',
      'GET /auth/profile - User profile (requires auth)',
      'GET /auth/validate - Token validation (requires auth)',
      'GET /auth/health - System health check',
    ],
    timestamp: new Date().toISOString(),
  });
});

export default router;
