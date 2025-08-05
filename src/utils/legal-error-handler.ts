/**
 * Legal Error Handler - Professional error messaging for legal professionals
 * Transforms technical errors into clear, professional guidance
 */

import {
  LegalError,
  ErrorGuidance,
  LegalErrorCode,
  LegalErrorCodes,
  ErrorAction,
} from '../types/legal-errors.types';

export class LegalErrorHandler {
  private static readonly SUPPORT_EMAIL = 'support@siftai.com';

  /**
   * Legal professional error messages - clear, non-technical language
   */
  private static readonly ERROR_MESSAGES: Record<LegalErrorCode, string> = {
    [LegalErrorCodes.INVALID_CREDENTIALS]:
      'Login credentials are incorrect. Please verify your email and password.',
    [LegalErrorCodes.SESSION_EXPIRED]: 'Your session has expired. Please log in again to continue.',
    [LegalErrorCodes.ACCOUNT_NOT_FOUND]:
      'Account not recognized. Please contact your administrator for access.',
    [LegalErrorCodes.ACCOUNT_DISABLED]:
      'Account access has been disabled. Please contact your administrator.',
    [LegalErrorCodes.NETWORK_ERROR]:
      'Connection issue detected. Please check your internet connection and try again.',
    [LegalErrorCodes.CONNECTION_TIMEOUT]:
      'Connection timed out. Please check your internet connection and try again.',
    [LegalErrorCodes.RATE_LIMITED]:
      'Too many login attempts. Please wait 2 minutes before trying again.',
    [LegalErrorCodes.SERVER_ERROR]:
      'System temporarily unavailable. Please try again in a few moments.',
    [LegalErrorCodes.MAINTENANCE_MODE]:
      'Platform maintenance in progress. Please try again shortly.',
    [LegalErrorCodes.SERVICE_UNAVAILABLE]:
      'Service temporarily unavailable. Please try again in a few minutes.',
    [LegalErrorCodes.MISSING_REQUIRED_FIELD]: 'Please fill in all required fields to continue.',
    [LegalErrorCodes.INVALID_EMAIL_FORMAT]: 'Please enter a valid email address.',
    [LegalErrorCodes.PASSWORD_TOO_WEAK]:
      'Password must meet security requirements. Please choose a stronger password.',
    [LegalErrorCodes.TOKEN_INVALID]: 'Authentication error occurred. Please log in again.',
    [LegalErrorCodes.TOKEN_EXPIRED]: 'Your session has expired. Please log in again to continue.',
    [LegalErrorCodes.CONCURRENT_SESSION]:
      'Account is logged in elsewhere. Please log out from other devices or contact support.',
  };

  /**
   * Professional guidance for error resolution
   */
  private static readonly ERROR_GUIDANCE: Record<LegalErrorCode, ErrorGuidance> = {
    [LegalErrorCodes.INVALID_CREDENTIALS]: {
      guidance: 'Double-check your email address and password. Ensure caps lock is off.',
      action: 'retry_login',
      supportContact: this.SUPPORT_EMAIL,
      estimatedResolution: 'Immediate',
    },
    [LegalErrorCodes.SESSION_EXPIRED]: {
      guidance: 'Your session automatically expires after 8 hours for security.',
      action: 'redirect_to_login',
      supportContact: this.SUPPORT_EMAIL,
      estimatedResolution: 'Immediate',
    },
    [LegalErrorCodes.ACCOUNT_NOT_FOUND]: {
      guidance: 'Your account may not have been created yet or may be under a different email.',
      action: 'contact_support',
      supportContact: this.SUPPORT_EMAIL,
      estimatedResolution: '1 business day',
    },
    [LegalErrorCodes.ACCOUNT_DISABLED]: {
      guidance: 'Account access has been temporarily disabled for security reasons.',
      action: 'contact_support',
      supportContact: this.SUPPORT_EMAIL,
      estimatedResolution: '1 business day',
    },
    [LegalErrorCodes.NETWORK_ERROR]: {
      guidance: 'Check your internet connection. Try refreshing the page.',
      action: 'retry_request',
      supportContact: this.SUPPORT_EMAIL,
      estimatedResolution: 'Immediate',
    },
    [LegalErrorCodes.CONNECTION_TIMEOUT]: {
      guidance: 'Your connection may be slow. Try again with a stable internet connection.',
      action: 'retry_request',
      supportContact: this.SUPPORT_EMAIL,
      estimatedResolution: 'Immediate',
    },
    [LegalErrorCodes.RATE_LIMITED]: {
      guidance: 'Security measure activated due to multiple login attempts.',
      action: 'wait_and_retry',
      supportContact: this.SUPPORT_EMAIL,
      estimatedResolution: '2 minutes',
    },
    [LegalErrorCodes.SERVER_ERROR]: {
      guidance: 'Our technical team has been notified of this issue.',
      action: 'wait_and_retry',
      supportContact: this.SUPPORT_EMAIL,
      estimatedResolution: '5 minutes',
    },
    [LegalErrorCodes.MAINTENANCE_MODE]: {
      guidance: 'Routine maintenance is in progress to improve platform performance.',
      action: 'wait_and_retry',
      supportContact: this.SUPPORT_EMAIL,
      estimatedResolution: '15 minutes',
    },
    [LegalErrorCodes.SERVICE_UNAVAILABLE]: {
      guidance: 'Service is temporarily down for maintenance or updates.',
      action: 'wait_and_retry',
      supportContact: this.SUPPORT_EMAIL,
      estimatedResolution: '10 minutes',
    },
    [LegalErrorCodes.MISSING_REQUIRED_FIELD]: {
      guidance: 'All fields marked with * are required for account security.',
      action: 'retry_login',
      supportContact: this.SUPPORT_EMAIL,
      estimatedResolution: 'Immediate',
    },
    [LegalErrorCodes.INVALID_EMAIL_FORMAT]: {
      guidance: 'Email should be in format: name@lawfirm.com',
      action: 'retry_login',
      supportContact: this.SUPPORT_EMAIL,
      estimatedResolution: 'Immediate',
    },
    [LegalErrorCodes.PASSWORD_TOO_WEAK]: {
      guidance: 'Password must be at least 8 characters with uppercase, lowercase, and numbers.',
      action: 'retry_login',
      supportContact: this.SUPPORT_EMAIL,
      estimatedResolution: 'Immediate',
    },
    [LegalErrorCodes.TOKEN_INVALID]: {
      guidance: 'Authentication token is invalid. This happens when session data is corrupted.',
      action: 'redirect_to_login',
      supportContact: this.SUPPORT_EMAIL,
      estimatedResolution: 'Immediate',
    },
    [LegalErrorCodes.TOKEN_EXPIRED]: {
      guidance: 'Authentication has expired for security. Please log in again.',
      action: 'redirect_to_login',
      supportContact: this.SUPPORT_EMAIL,
      estimatedResolution: 'Immediate',
    },
    [LegalErrorCodes.CONCURRENT_SESSION]: {
      guidance: 'Only one active session allowed per account for security.',
      action: 'contact_support',
      supportContact: this.SUPPORT_EMAIL,
      estimatedResolution: 'Immediate',
    },
  };

  /**
   * Create a legal-friendly error object
   */
  static createLegalError(errorCode: LegalErrorCode, context?: Record<string, any>): LegalError {
    const message =
      this.ERROR_MESSAGES[errorCode] || 'An unexpected issue occurred. Please contact support.';
    const guidance = this.ERROR_GUIDANCE[errorCode];

    return {
      code: errorCode,
      message,
      guidance: guidance?.guidance,
      action: guidance?.action,
      supportContact: guidance?.supportContact,
      timestamp: new Date().toISOString(),
      context: this.sanitizeContext(context),
    };
  }

  /**
   * Map technical HTTP errors to legal-friendly errors
   */
  static mapHttpError(status: number): LegalError {
    switch (status) {
      case 401:
        return this.createLegalError(LegalErrorCodes.INVALID_CREDENTIALS);
      case 403:
        return this.createLegalError(LegalErrorCodes.ACCOUNT_DISABLED);
      case 404:
        return this.createLegalError(LegalErrorCodes.ACCOUNT_NOT_FOUND);
      case 429:
        return this.createLegalError(LegalErrorCodes.RATE_LIMITED);
      case 500:
        return this.createLegalError(LegalErrorCodes.SERVER_ERROR);
      case 502:
      case 503:
        return this.createLegalError(LegalErrorCodes.SERVICE_UNAVAILABLE);
      case 504:
        return this.createLegalError(LegalErrorCodes.CONNECTION_TIMEOUT);
      default:
        return this.createLegalError(LegalErrorCodes.SERVER_ERROR);
    }
  }

  /**
   * Map network errors to legal-friendly errors
   */
  static mapNetworkError(error: Error): LegalError {
    const message = error.message.toLowerCase();

    if (message.includes('timeout')) {
      return this.createLegalError(LegalErrorCodes.CONNECTION_TIMEOUT);
    }

    if (message.includes('network') || message.includes('fetch')) {
      return this.createLegalError(LegalErrorCodes.NETWORK_ERROR);
    }

    return this.createLegalError(LegalErrorCodes.SERVER_ERROR);
  }

  /**
   * Map authentication errors to legal-friendly errors
   */
  static mapAuthError(errorType: string): LegalError {
    switch (errorType) {
      case 'invalid_credentials':
      case 'email_not_confirmed':
        return this.createLegalError(LegalErrorCodes.INVALID_CREDENTIALS);
      case 'session_expired':
      case 'token_expired':
        return this.createLegalError(LegalErrorCodes.SESSION_EXPIRED);
      case 'user_not_found':
        return this.createLegalError(LegalErrorCodes.ACCOUNT_NOT_FOUND);
      case 'account_disabled':
        return this.createLegalError(LegalErrorCodes.ACCOUNT_DISABLED);
      case 'too_many_requests':
        return this.createLegalError(LegalErrorCodes.RATE_LIMITED);
      default:
        return this.createLegalError(LegalErrorCodes.SERVER_ERROR);
    }
  }

  /**
   * Success messages for legal professionals
   */
  static readonly SUCCESS_MESSAGES = {
    LOGIN_SUCCESS: 'Welcome to Sift AI Legal Platform. Your session is secure.',
    LOGOUT_SUCCESS: 'You have been securely logged out. Have a great day.',
    PASSWORD_RESET_SENT: 'Password reset instructions have been sent to your email.',
    PASSWORD_UPDATED: 'Your password has been updated successfully.',
    PROFILE_UPDATED: 'Your profile has been updated successfully.',
  };

  /**
   * Remove sensitive data from context before logging
   */
  private static sanitizeContext(context?: Record<string, any>): Record<string, any> {
    if (!context) return {};

    const sensitiveFields = ['password', 'token', 'credentials', 'authorization', 'cookie'];
    const sanitized = { ...context };

    sensitiveFields.forEach(field => {
      delete sanitized[field];
    });

    return sanitized;
  }

  /**
   * Get action button text for error actions
   */
  static getActionButtonText(action: ErrorAction): string {
    switch (action) {
      case 'retry_login':
        return 'Try Again';
      case 'retry_request':
        return 'Retry';
      case 'redirect_to_login':
        return 'Log In';
      case 'contact_support':
        return 'Contact Support';
      case 'check_connection':
        return 'Check Connection';
      case 'wait_and_retry':
        return 'Please Wait';
      default:
        return 'Continue';
    }
  }
}
