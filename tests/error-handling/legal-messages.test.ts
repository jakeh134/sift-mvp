/**
 * Legal Error Message Testing Suite
 * Comprehensive testing for professional error messaging in legal environment
 */

import { LegalErrorHandler } from '../../src/utils/legal-error-handler';
import { LegalErrorLogger } from '../../src/utils/error-logger';
import { LegalErrorCodes, LegalErrorCode } from '../../src/types/legal-errors.types';

describe('Legal Error Handling System', () => {
  beforeEach(() => {
    // Clear local storage before each test
    localStorage.clear();
    
    // Clear console spies
    jest.clearAllMocks();
  });

  describe('Legal Error Messages', () => {
    test('Invalid credentials show professional error message', () => {
      const error = LegalErrorHandler.createLegalError(LegalErrorCodes.INVALID_CREDENTIALS);
      
      expect(error.message).toBe('Login credentials are incorrect. Please verify your email and password.');
      expect(error.message).not.toContain('401');
      expect(error.message).not.toContain('unauthorized');
      expect(error.message).not.toContain('authentication failed');
      expect(error.guidance).toContain('Double-check your email address and password');
      expect(error.supportContact).toBe('support@siftai.com');
    });

    test('Network errors show user-friendly guidance', () => {
      const error = LegalErrorHandler.createLegalError(LegalErrorCodes.NETWORK_ERROR);
      
      expect(error.message).toContain('Connection issue detected');
      expect(error.message).not.toContain('fetch');
      expect(error.message).not.toContain('XMLHttpRequest');
      expect(error.guidance).toContain('Check your internet connection');
      expect(error.supportContact).toBeDefined();
      expect(error.action).toBe('retry_request');
    });

    test('Session expiration shows professional renewal message', () => {
      const error = LegalErrorHandler.createLegalError(LegalErrorCodes.SESSION_EXPIRED);
      
      expect(error.message).toBe('Your session has expired. Please log in again to continue.');
      expect(error.action).toBe('redirect_to_login');
      expect(error.guidance).toContain('automatically expires after 8 hours');
    });

    test('Server errors use professional language', () => {
      const error = LegalErrorHandler.createLegalError(LegalErrorCodes.SERVER_ERROR);
      
      expect(error.message).toBe('System temporarily unavailable. Please try again in a few moments.');
      expect(error.message).not.toContain('500');
      expect(error.message).not.toContain('internal server error');
      expect(error.guidance).toContain('technical team has been notified');
    });

    test('Account not found provides appropriate guidance', () => {
      const error = LegalErrorHandler.createLegalError(LegalErrorCodes.ACCOUNT_NOT_FOUND);
      
      expect(error.message).toContain('Account not recognized');
      expect(error.message).toContain('administrator');
      expect(error.action).toBe('contact_support');
      expect(error.guidance).toContain('different email');
    });

    test('Rate limiting shows professional waiting message', () => {
      const error = LegalErrorHandler.createLegalError(LegalErrorCodes.RATE_LIMITED);
      
      expect(error.message).toContain('Too many login attempts');
      expect(error.message).toContain('2 minutes');
      expect(error.guidance).toContain('Security measure activated');
      expect(error.action).toBe('wait_and_retry');
    });
  });

  describe('HTTP Error Mapping', () => {
    test('401 errors map to invalid credentials', () => {
      const error = LegalErrorHandler.mapHttpError(401);
      
      expect(error.code).toBe(LegalErrorCodes.INVALID_CREDENTIALS);
      expect(error.message).not.toContain('401');
    });

    test('403 errors map to account disabled', () => {
      const error = LegalErrorHandler.mapHttpError(403);
      
      expect(error.code).toBe(LegalErrorCodes.ACCOUNT_DISABLED);
      expect(error.message).toContain('disabled');
    });

    test('404 errors map to account not found', () => {
      const error = LegalErrorHandler.mapHttpError(404);
      
      expect(error.code).toBe(LegalErrorCodes.ACCOUNT_NOT_FOUND);
    });

    test('429 errors map to rate limited', () => {
      const error = LegalErrorHandler.mapHttpError(429);
      
      expect(error.code).toBe(LegalErrorCodes.RATE_LIMITED);
    });

    test('500 errors map to server error', () => {
      const error = LegalErrorHandler.mapHttpError(500);
      
      expect(error.code).toBe(LegalErrorCodes.SERVER_ERROR);
    });

    test('503 errors map to service unavailable', () => {
      const error = LegalErrorHandler.mapHttpError(503);
      
      expect(error.code).toBe(LegalErrorCodes.SERVICE_UNAVAILABLE);
    });
  });

  describe('Network Error Mapping', () => {
    test('timeout errors map correctly', () => {
      const networkError = new Error('Request timeout');
      const error = LegalErrorHandler.mapNetworkError(networkError);
      
      expect(error.code).toBe(LegalErrorCodes.CONNECTION_TIMEOUT);
      expect(error.message).toContain('timed out');
    });

    test('network errors map correctly', () => {
      const networkError = new Error('Network request failed');
      const error = LegalErrorHandler.mapNetworkError(networkError);
      
      expect(error.code).toBe(LegalErrorCodes.NETWORK_ERROR);
    });

    test('fetch errors map correctly', () => {
      const networkError = new Error('fetch failed');
      const error = LegalErrorHandler.mapNetworkError(networkError);
      
      expect(error.code).toBe(LegalErrorCodes.NETWORK_ERROR);
    });
  });

  describe('Authentication Error Mapping', () => {
    test('invalid credentials error maps correctly', () => {
      const error = LegalErrorHandler.mapAuthError('invalid_credentials');
      
      expect(error.code).toBe(LegalErrorCodes.INVALID_CREDENTIALS);
    });

    test('session expired error maps correctly', () => {
      const error = LegalErrorHandler.mapAuthError('session_expired');
      
      expect(error.code).toBe(LegalErrorCodes.SESSION_EXPIRED);
    });

    test('user not found error maps correctly', () => {
      const error = LegalErrorHandler.mapAuthError('user_not_found');
      
      expect(error.code).toBe(LegalErrorCodes.ACCOUNT_NOT_FOUND);
    });

    test('account disabled error maps correctly', () => {
      const error = LegalErrorHandler.mapAuthError('account_disabled');
      
      expect(error.code).toBe(LegalErrorCodes.ACCOUNT_DISABLED);
    });
  });

  describe('Context Sanitization', () => {
    test('sensitive data is removed from context', () => {
      const context = {
        email: 'user@example.com',
        password: 'secret123',
        token: 'jwt-token',
        userId: '123',
        timestamp: new Date().toISOString()
      };

      const error = LegalErrorHandler.createLegalError(
        LegalErrorCodes.INVALID_CREDENTIALS,
        context
      );

      expect(error.context).toHaveProperty('email');
      expect(error.context).toHaveProperty('userId');
      expect(error.context).toHaveProperty('timestamp');
      expect(error.context).not.toHaveProperty('password');
      expect(error.context).not.toHaveProperty('token');
    });
  });

  describe('Action Button Text', () => {
    test('retry login action has correct text', () => {
      const text = LegalErrorHandler.getActionButtonText('retry_login');
      expect(text).toBe('Try Again');
    });

    test('contact support action has correct text', () => {
      const text = LegalErrorHandler.getActionButtonText('contact_support');
      expect(text).toBe('Contact Support');
    });

    test('redirect to login action has correct text', () => {
      const text = LegalErrorHandler.getActionButtonText('redirect_to_login');
      expect(text).toBe('Log In');
    });
  });
});

describe('Legal Error Logger', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(console, 'info').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Privacy Protection', () => {
    test('sensitive data is excluded from logs', () => {
      const context = {
        email: 'user@example.com',
        password: 'secret123',
        token: 'jwt-token',
        credentials: { user: 'test' },
        timestamp: new Date().toISOString()
      };

      LegalErrorLogger.logAuthenticationError(
        LegalErrorCodes.INVALID_CREDENTIALS,
        context,
        'user123'
      );

      const logs = LegalErrorLogger.getErrorLogs();
      expect(logs).toHaveLength(1);
      
      const logEntry = logs[0];
      expect(logEntry).toBeDefined();
      expect(logEntry?.context).toHaveProperty('email');
      expect(logEntry?.context).toHaveProperty('timestamp');
      expect(logEntry?.context).not.toHaveProperty('password');
      expect(logEntry?.context).not.toHaveProperty('token');
      expect(logEntry?.context).not.toHaveProperty('credentials');
    });

    test('user ID is hashed for privacy', () => {
      LegalErrorLogger.logAuthenticationError(
        LegalErrorCodes.INVALID_CREDENTIALS,
        {},
        'user123'
      );

      const logs = LegalErrorLogger.getErrorLogs();
      expect(logs[0]).toBeDefined();
      expect(logs[0]?.userId).toMatch(/^user_[a-f0-9]+$/);
      expect(logs[0]?.userId).not.toBe('user123');
    });

    test('console logs do not contain sensitive data', () => {
      const context = {
        password: 'secret123',
        token: 'jwt-token'
      };

      LegalErrorLogger.logAuthenticationError(
        LegalErrorCodes.INVALID_CREDENTIALS,
        context
      );

      expect(console.warn).toHaveBeenCalled();
      const logCall = (console.warn as jest.Mock).mock.calls[0];
      const logString = JSON.stringify(logCall);
      
      expect(logString).not.toContain('secret123');
      expect(logString).not.toContain('jwt-token');
    });
  });

  describe('Log Management', () => {
    test('logs are stored and retrieved correctly', () => {
      LegalErrorLogger.logAuthenticationError(LegalErrorCodes.INVALID_CREDENTIALS);
      LegalErrorLogger.logNetworkError(LegalErrorCodes.NETWORK_ERROR);

      const logs = LegalErrorLogger.getErrorLogs();
      expect(logs).toHaveLength(2);
      expect(logs[0]).toBeDefined();
      expect(logs[1]).toBeDefined();
      expect(logs[0]?.errorCode).toBe(LegalErrorCodes.INVALID_CREDENTIALS);
      expect(logs[1]?.errorCode).toBe(LegalErrorCodes.NETWORK_ERROR);
    });

    test('log rotation works correctly', () => {
      // Add more than the maximum number of logs
      for (let i = 0; i < 55; i++) {
        LegalErrorLogger.logAuthenticationError(LegalErrorCodes.INVALID_CREDENTIALS);
      }

      const logs = LegalErrorLogger.getErrorLogs();
      expect(logs.length).toBeLessThanOrEqual(50);
    });

    test('logs can be cleared', () => {
      LegalErrorLogger.logAuthenticationError(LegalErrorCodes.INVALID_CREDENTIALS);
      expect(LegalErrorLogger.getErrorLogs()).toHaveLength(1);

      LegalErrorLogger.clearErrorLogs();
      expect(LegalErrorLogger.getErrorLogs()).toHaveLength(0);
    });
  });

  describe('Log Levels', () => {
    test('authentication errors have appropriate log levels', () => {
      LegalErrorLogger.logAuthenticationError(LegalErrorCodes.INVALID_CREDENTIALS);
      LegalErrorLogger.logAuthenticationError(LegalErrorCodes.SESSION_EXPIRED);
      LegalErrorLogger.logAuthenticationError(LegalErrorCodes.ACCOUNT_DISABLED);

      const logs = LegalErrorLogger.getErrorLogs();
      
      expect(logs.find(log => log.errorCode === LegalErrorCodes.INVALID_CREDENTIALS)?.level).toBe('warn');
      expect(logs.find(log => log.errorCode === LegalErrorCodes.SESSION_EXPIRED)?.level).toBe('info');
      expect(logs.find(log => log.errorCode === LegalErrorCodes.ACCOUNT_DISABLED)?.level).toBe('error');
    });
  });

  describe('Support Summary', () => {
    test('support summary is generated correctly', () => {
      LegalErrorLogger.logAuthenticationError(LegalErrorCodes.INVALID_CREDENTIALS);
      LegalErrorLogger.logNetworkError(LegalErrorCodes.NETWORK_ERROR);
      LegalErrorLogger.logSystemError(LegalErrorCodes.SERVER_ERROR);

      const summary = LegalErrorLogger.getErrorSummaryForSupport();
      const parsed = JSON.parse(summary);

      expect(parsed.totalErrors).toBe(3);
      expect(parsed.errorTypes).toHaveProperty('authentication_INVALID_CREDENTIALS');
      expect(parsed.errorTypes).toHaveProperty('network_NETWORK_ERROR');
      expect(parsed.errorTypes).toHaveProperty('system_SERVER_ERROR');
      expect(parsed.recentErrors).toHaveLength(3);
      expect(parsed.systemInfo).toHaveProperty('userAgent');
      expect(parsed.systemInfo).toHaveProperty('timestamp');
    });
  });

  describe('Logging Availability', () => {
    test('logging availability is detected correctly', () => {
      expect(LegalErrorLogger.isLoggingAvailable()).toBe(true);
    });

    test('logging stats are calculated correctly', () => {
      LegalErrorLogger.logAuthenticationError(LegalErrorCodes.INVALID_CREDENTIALS);
      LegalErrorLogger.logNetworkError(LegalErrorCodes.NETWORK_ERROR);

      const stats = LegalErrorLogger.getLoggingStats();
      
      expect(stats.totalLogs).toBe(2);
      expect(stats.oldestLog).toBeDefined();
      expect(stats.newestLog).toBeDefined();
      expect(stats.storageUsed).toBeGreaterThan(0);
    });
  });
});

describe('Error Message Professional Standards', () => {
  const allErrorCodes = Object.values(LegalErrorCodes) as LegalErrorCode[];

  test('all error messages use professional language', () => {
    allErrorCodes.forEach(errorCode => {
      const error = LegalErrorHandler.createLegalError(errorCode);
      
      // Should not contain technical jargon
      expect(error.message).not.toMatch(/\b(500|401|403|404|xhr|http|api|json|sql)\b/i);
      
      // Should be professional and complete sentences
      expect(error.message).toMatch(/^[A-Z].*\.$/); // Starts with capital, ends with period
      
      // Should not be too technical
      expect(error.message).not.toContain('stack trace');
      expect(error.message).not.toContain('exception');
      expect(error.message).not.toContain('null pointer');
    });
  });

  test('all error messages provide clear guidance', () => {
    allErrorCodes.forEach(errorCode => {
      const error = LegalErrorHandler.createLegalError(errorCode);
      
      // Should have guidance for user
      expect(error.guidance).toBeDefined();
      expect(error.guidance!.length).toBeGreaterThan(10);
      
      // Should have support contact
      expect(error.supportContact).toBe('support@siftai.com');
      
      // Should have appropriate action
      expect(error.action).toBeDefined();
    });
  });

  test('error messages are appropriate for legal professionals', () => {
    allErrorCodes.forEach(errorCode => {
      const error = LegalErrorHandler.createLegalError(errorCode);
      
      // Should use formal, professional tone
      expect(error.message).not.toMatch(/\b(oops|whoops|uh oh|dang)\b/i);
      
      // Should provide clear next steps or explanatory guidance
      expect(error.guidance).toBeDefined();
      expect(error.guidance!.length).toBeGreaterThan(10); // Must be meaningful guidance
      
      // Should be respectful of user's time
      expect(error.message.length).toBeLessThan(200); // Concise
    });
  });
});