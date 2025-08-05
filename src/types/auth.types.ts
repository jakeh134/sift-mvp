import { Request } from 'express';

// =============================================================================
// AUTHENTICATION TYPES - Following TDD Interface Specifications
// =============================================================================

/**
 * User interface for authentication system
 * Follows TDD specifications and legal platform requirements
 */
export interface User {
  id: string;
  email: string;
  created_at?: string | undefined;
  updated_at?: string | undefined;
}

/**
 * Session interface for JWT token management
 * Extends Supabase auth session format
 */
export interface Session {
  access_token: string;
  token_type: string;
  expires_in: number;
  expires_at?: number | undefined;
  refresh_token?: string | undefined;
  user: User;
}

/**
 * Authentication Endpoints Interface (TDD lines 610-620)
 * Exact implementation following TDD specifications
 */
export interface AuthEndpoints {
  'POST /auth/login': {
    body: { email: string; password: string };
    response: { user: User; session: Session };
  };

  'POST /auth/logout': {
    response: { success: boolean };
  };
}

/**
 * Extended Request interface for authenticated routes
 * Used by authentication middleware to attach user context
 */
export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
  };
}

/**
 * Login request body interface
 */
export interface LoginRequest {
  email: string;
  password: string;
}

/**
 * Login response interface
 */
export interface LoginResponse {
  user: User;
  session: Session;
}

/**
 * Logout response interface
 */
export interface LogoutResponse {
  success: boolean;
}

/**
 * User profile response interface
 */
export interface UserProfileResponse {
  user: User;
}

/**
 * Authentication error interface for legal-friendly error handling
 */
export interface AuthError {
  error: string;
  message: string;
  code?: string;
  timestamp: string;
}

/**
 * JWT Token payload interface
 */
export interface JWTPayload {
  sub: string; // User ID
  email: string;
  iat: number; // Issued at
  exp: number; // Expires at
  role?: string;
}

/**
 * Authentication service configuration
 */
export interface AuthConfig {
  jwtSecret?: string;
  sessionTimeout: number;
  enableAuditLogging: boolean;
  legalEnvironment: string;
}

/**
 * Authentication middleware options
 */
export interface AuthMiddlewareOptions {
  required?: boolean;
  skipPaths?: string[];
  enableLogging?: boolean;
}

// =============================================================================
// TYPE GUARDS FOR RUNTIME VALIDATION
// =============================================================================

/**
 * Type guard to check if request has authenticated user
 */
export function isAuthenticatedRequest(req: Request): req is AuthenticatedRequest {
  return 'user' in req && req.user !== undefined;
}

/**
 * Type guard to validate login request body
 */
export function isValidLoginRequest(body: any): body is LoginRequest {
  return (
    typeof body === 'object' &&
    typeof body.email === 'string' &&
    typeof body.password === 'string' &&
    body.email.length > 0 &&
    body.password.length > 0
  );
}

/**
 * Type guard to validate user object
 */
export function isValidUser(user: any): user is User {
  return (
    typeof user === 'object' &&
    typeof user.id === 'string' &&
    typeof user.email === 'string' &&
    user.id.length > 0 &&
    user.email.length > 0
  );
}

/**
 * Type guard to check if error is an AuthError
 */
export function isAuthError(error: any): error is AuthError {
  return (
    typeof error === 'object' &&
    typeof error.error === 'string' &&
    typeof error.message === 'string' &&
    typeof error.code === 'string' &&
    typeof error.timestamp === 'string'
  );
}

// =============================================================================
// CONSTANTS FOR AUTHENTICATION SYSTEM
// =============================================================================

export const AUTH_CONSTANTS = {
  HEADER_NAME: 'Authorization',
  TOKEN_PREFIX: 'Bearer ',
  SESSION_TIMEOUT: 30 * 60 * 1000, // 30 minutes in milliseconds
  REFRESH_THRESHOLD: 5 * 60 * 1000, // 5 minutes before expiry
  MAX_LOGIN_ATTEMPTS: 5,
  LOCKOUT_DURATION: 15 * 60 * 1000, // 15 minutes
} as const;

/**
 * Authentication error codes for legal-friendly error handling
 */
export const AUTH_ERROR_CODES = {
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  TOKEN_INVALID: 'TOKEN_INVALID',
  MISSING_TOKEN: 'MISSING_TOKEN',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  AUTHENTICATION_FAILED: 'AUTHENTICATION_FAILED',
} as const;

export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[keyof typeof AUTH_ERROR_CODES];
