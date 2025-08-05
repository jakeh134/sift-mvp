import { supabaseClient } from '../config/supabase';
import {
  User,
  Session,
  LoginRequest,
  LoginResponse,
  LogoutResponse,
  UserProfileResponse,
  AuthError,
  AUTH_ERROR_CODES,
} from '../types/auth.types';

// =============================================================================
// AUTHENTICATION SERVICE - Supabase Integration for Legal Platform
// =============================================================================

/**
 * Core authentication service class
 * Handles all authentication operations with Supabase
 * Maintains attorney-client privilege through secure session management
 */
export class AuthService {
  /**
   * Authenticate user with email and password
   * @param credentials - User login credentials
   * @returns Promise<LoginResponse> - User and session data
   * @throws AuthError - On authentication failure
   */
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    try {
      // Validate input credentials
      if (!credentials.email || !credentials.password) {
        throw this.createAuthError(
          'Missing credentials',
          AUTH_ERROR_CODES.INVALID_CREDENTIALS,
          'Invalid login credentials - please check your email and password'
        );
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(credentials.email)) {
        throw this.createAuthError(
          'Invalid email format',
          AUTH_ERROR_CODES.INVALID_CREDENTIALS,
          'Invalid email format - please enter a valid email address'
        );
      }

      // Log authentication attempt for audit trail
      if (process.env.ENABLE_AUDIT_LOGGING === 'true') {
        console.log(`[AUTH] Login attempt for email: ${credentials.email}`);
      }

      // Authenticate with Supabase
      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: credentials.email,
        password: credentials.password,
      });

      if (error) {
        // Log authentication failure
        if (process.env.ENABLE_AUDIT_LOGGING === 'true') {
          console.warn(`[AUTH] Login failed for ${credentials.email}: ${error.message}`);
        }

        // Map Supabase errors to legal-friendly messages
        const friendlyMessage = this.mapSupabaseErrorToLegalMessage(error.message);

        throw this.createAuthError(
          'Authentication failed',
          AUTH_ERROR_CODES.INVALID_CREDENTIALS,
          friendlyMessage
        );
      }

      if (!data.user || !data.session) {
        throw this.createAuthError(
          'Authentication incomplete',
          AUTH_ERROR_CODES.AUTHENTICATION_FAILED,
          'Login failed - please contact support if this continues'
        );
      }

      // Transform Supabase response to our interface
      const user: User = {
        id: data.user.id,
        email: data.user.email!,
        created_at: data.user.created_at,
        updated_at: data.user.updated_at,
      };

      const session: Session = {
        access_token: data.session.access_token,
        token_type: data.session.token_type || 'bearer',
        expires_in: data.session.expires_in || 3600,
        expires_at: data.session.expires_at,
        refresh_token: data.session.refresh_token,
        user: user,
      };

      // Log successful authentication
      if (process.env.ENABLE_AUDIT_LOGGING === 'true') {
        console.log(`[AUTH] Login successful for user: ${user.id}`);
      }

      return { user, session };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        // Re-throw our custom auth errors
        throw error;
      }

      console.error('Authentication service error:', error);
      throw this.createAuthError(
        'Authentication system error',
        AUTH_ERROR_CODES.AUTHENTICATION_FAILED,
        'Unable to process login request - please try again or contact support'
      );
    }
  }

  /**
   * Log out user and invalidate session
   * @param accessToken - JWT access token to invalidate
   * @returns Promise<LogoutResponse> - Logout success status
   */
  async logout(accessToken?: string): Promise<LogoutResponse> {
    try {
      let userId: string | undefined;

      // If access token provided, get user info for audit logging
      if (accessToken && process.env.ENABLE_AUDIT_LOGGING === 'true') {
        const {
          data: { user },
        } = await supabaseClient.auth.getUser(accessToken);
        userId = user?.id;
      }

      // Sign out from Supabase (invalidates all sessions for the user)
      const { error } = await supabaseClient.auth.signOut();

      if (error) {
        console.error('Logout error:', error);
        // Don't throw error on logout failure - user should be logged out on frontend
        // but log the error for debugging
      }

      // Log successful logout
      if (process.env.ENABLE_AUDIT_LOGGING === 'true') {
        console.log(`[AUTH] Logout successful${userId ? ` for user: ${userId}` : ''}`);
      }

      return { success: true };
    } catch (error) {
      console.error('Logout service error:', error);
      // Return success even on error - frontend should clear session
      return { success: true };
    }
  }

  /**
   * Get user profile information
   * @param accessToken - JWT access token
   * @returns Promise<UserProfileResponse> - User profile data
   * @throws AuthError - On token validation failure
   */
  async getUserProfile(accessToken: string): Promise<UserProfileResponse> {
    try {
      if (!accessToken) {
        throw this.createAuthError(
          'Missing access token',
          AUTH_ERROR_CODES.MISSING_TOKEN,
          'Session required - please log in to access your profile'
        );
      }

      // Get user from Supabase
      const {
        data: { user },
        error,
      } = await supabaseClient.auth.getUser(accessToken);

      if (error || !user) {
        throw this.createAuthError(
          'Invalid or expired token',
          error?.message?.includes('expired')
            ? AUTH_ERROR_CODES.TOKEN_EXPIRED
            : AUTH_ERROR_CODES.TOKEN_INVALID,
          'Session expired - please log in again to access your profile'
        );
      }

      // Transform to our User interface
      const userProfile: User = {
        id: user.id,
        email: user.email!,
        created_at: user.created_at,
        updated_at: user.updated_at,
      };

      return { user: userProfile };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }

      console.error('Get user profile error:', error);
      throw this.createAuthError(
        'Profile retrieval failed',
        AUTH_ERROR_CODES.AUTHENTICATION_FAILED,
        'Unable to retrieve profile - please try logging in again'
      );
    }
  }

  /**
   * Validate JWT token and return user information
   * @param accessToken - JWT access token to validate
   * @returns Promise<User | null> - User if valid, null if invalid
   */
  async validateToken(accessToken: string): Promise<User | null> {
    try {
      if (!accessToken) {
        return null;
      }

      const {
        data: { user },
        error,
      } = await supabaseClient.auth.getUser(accessToken);

      if (error || !user || !user.id || !user.email) {
        return null;
      }

      return {
        id: user.id,
        email: user.email,
        created_at: user.created_at,
        updated_at: user.updated_at,
      };
    } catch (error) {
      console.error('Token validation error:', error);
      return null;
    }
  }

  /**
   * Refresh user session with refresh token
   * @param refreshToken - Refresh token
   * @returns Promise<Session> - New session data
   * @throws AuthError - On refresh failure
   */
  async refreshSession(refreshToken: string): Promise<Session> {
    try {
      if (!refreshToken) {
        throw this.createAuthError(
          'Missing refresh token',
          AUTH_ERROR_CODES.MISSING_TOKEN,
          'Session refresh failed - please log in again'
        );
      }

      const { data, error } = await supabaseClient.auth.refreshSession({
        refresh_token: refreshToken,
      });

      if (error || !data.session || !data.user) {
        throw this.createAuthError(
          'Session refresh failed',
          AUTH_ERROR_CODES.TOKEN_EXPIRED,
          'Session expired - please log in again to continue'
        );
      }

      const user: User = {
        id: data.user.id,
        email: data.user.email!,
        created_at: data.user.created_at,
        updated_at: data.user.updated_at,
      };

      return {
        access_token: data.session.access_token,
        token_type: data.session.token_type || 'bearer',
        expires_in: data.session.expires_in || 3600,
        expires_at: data.session.expires_at,
        refresh_token: data.session.refresh_token,
        user: user,
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }

      console.error('Session refresh error:', error);
      throw this.createAuthError(
        'Session refresh system error',
        AUTH_ERROR_CODES.AUTHENTICATION_FAILED,
        'Unable to refresh session - please log in again'
      );
    }
  }

  // =============================================================================
  // PRIVATE UTILITY METHODS
  // =============================================================================

  /**
   * Create standardized authentication error
   */
  private createAuthError(error: string, code: string, message: string): AuthError {
    return {
      error,
      message,
      code,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Map Supabase error messages to legal-friendly messages
   */
  private mapSupabaseErrorToLegalMessage(supabaseError: string): string {
    const errorMappings: Record<string, string> = {
      'Invalid login credentials':
        'Invalid login credentials - please check your email and password',
      'Email not confirmed':
        'Account verification required - please check your email for verification instructions',
      'Too many requests':
        'Too many login attempts - please wait a few minutes before trying again',
      'User not found': 'Invalid login credentials - please check your email and password',
      'Invalid email': 'Invalid email format - please enter a valid email address',
      'Password should be at least 6 characters': 'Password must be at least 6 characters long',
      'Signup not allowed': 'Account creation is restricted - please contact your administrator',
      'User already registered': 'An account with this email already exists',
    };

    // Return mapped message or default professional message
    return (
      errorMappings[supabaseError] ||
      'Authentication failed - please check your credentials and try again'
    );
  }
}

// =============================================================================
// SINGLETON INSTANCE EXPORT
// =============================================================================

export const authService = new AuthService();
