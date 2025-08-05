/**
 * Legal Error Logger - Privacy-protected error logging for legal compliance
 * Maintains attorney-client privilege while enabling troubleshooting
 */

import {
  ErrorLogEntry,
  ErrorCategory,
  LegalErrorCode,
  LoggingStats,
} from '../types/legal-errors.types';

/* eslint-disable no-undef */
export class LegalErrorLogger {
  private static readonly MAX_LOG_ENTRIES = 50;
  private static readonly LOG_STORAGE_KEY = 'sift_error_logs';
  private static readonly SENSITIVE_FIELDS = [
    'password',
    'token',
    'credentials',
    'authorization',
    'cookie',
    'session',
    'jwt',
    'auth',
    'key',
    'secret',
    'client_id',
  ];

  /**
   * Log authentication error with privacy protection
   */
  static logAuthenticationError(
    errorCode: LegalErrorCode,
    context: Record<string, any> = {},
    userId?: string
  ): void {
    const logEntry: ErrorLogEntry = {
      timestamp: new Date().toISOString(),
      type: 'authentication',
      errorCode,
      context: this.sanitizeContext(context),
      level: this.getLogLevel(errorCode),
      ...(userId && { userId: this.hashUserId(userId) }),
    };

    this.storeLogEntry(logEntry);
    this.consoleLog(logEntry);
  }

  /**
   * Log network error with privacy protection
   */
  static logNetworkError(
    errorCode: LegalErrorCode,
    context: Record<string, any> = {},
    userId?: string
  ): void {
    const logEntry: ErrorLogEntry = {
      timestamp: new Date().toISOString(),
      type: 'network',
      errorCode,
      context: this.sanitizeContext(context),
      level: 'warn',
      ...(userId && { userId: this.hashUserId(userId) }),
    };

    this.storeLogEntry(logEntry);
    this.consoleLog(logEntry);
  }

  /**
   * Log system error with privacy protection
   */
  static logSystemError(
    errorCode: LegalErrorCode,
    context: Record<string, any> = {},
    userId?: string
  ): void {
    const logEntry: ErrorLogEntry = {
      timestamp: new Date().toISOString(),
      type: 'system',
      errorCode,
      context: this.sanitizeContext(context),
      level: 'error',
      ...(userId && { userId: this.hashUserId(userId) }),
    };

    this.storeLogEntry(logEntry);
    this.consoleLog(logEntry);
  }

  /**
   * Log session error with privacy protection
   */
  static logSessionError(
    errorCode: LegalErrorCode,
    context: Record<string, any> = {},
    userId?: string
  ): void {
    const logEntry: ErrorLogEntry = {
      timestamp: new Date().toISOString(),
      type: 'session',
      errorCode,
      context: this.sanitizeContext(context),
      level: 'warn',
      ...(userId && { userId: this.hashUserId(userId) }),
    };

    this.storeLogEntry(logEntry);
    this.consoleLog(logEntry);
  }

  /**
   * Generic error logging method
   */
  static logError(
    category: ErrorCategory,
    errorCode: LegalErrorCode,
    context: Record<string, any> = {},
    userId?: string
  ): void {
    const logEntry: ErrorLogEntry = {
      timestamp: new Date().toISOString(),
      type: category,
      errorCode,
      context: this.sanitizeContext(context),
      level: this.getLogLevel(errorCode),
      ...(userId && { userId: this.hashUserId(userId) }),
    };

    this.storeLogEntry(logEntry);
    this.consoleLog(logEntry);
  }

  /**
   * Get all error logs (for support/debugging)
   */
  static getErrorLogs(): ErrorLogEntry[] {
    try {
      const logs = localStorage.getItem(this.LOG_STORAGE_KEY);
      return logs ? JSON.parse(logs) : [];
    } catch (error) {
      console.error('[Legal Error Logger] Failed to retrieve error logs:', error);
      return [];
    }
  }

  /**
   * Clear error logs
   */
  static clearErrorLogs(): void {
    try {
      localStorage.removeItem(this.LOG_STORAGE_KEY);
      console.info('[Legal Error Logger] Error logs cleared');
    } catch (error) {
      console.error('[Legal Error Logger] Failed to clear error logs:', error);
    }
  }

  /**
   * Get error logs for support (sanitized summary)
   */
  static getErrorSummaryForSupport(): string {
    const logs = this.getErrorLogs();
    const summary = {
      totalErrors: logs.length,
      errorTypes: this.summarizeErrorTypes(logs),
      recentErrors: logs.slice(-5).map(log => ({
        timestamp: log.timestamp,
        type: log.type,
        errorCode: log.errorCode,
        level: log.level,
      })),
      systemInfo: {
        userAgent:
          typeof globalThis !== 'undefined' && (globalThis as any).navigator
            ? (globalThis as any).navigator.userAgent
            : 'Unknown',
        timestamp: new Date().toISOString(),
        url:
          typeof globalThis !== 'undefined' && (globalThis as any).window
            ? (globalThis as any).window.location.href
            : 'Unknown',
      },
    };

    return JSON.stringify(summary, null, 2);
  }

  /**
   * Remove sensitive data from context
   */
  private static sanitizeContext(context: Record<string, any>): Record<string, any> {
    const sanitized = { ...context };

    // Remove sensitive fields
    this.SENSITIVE_FIELDS.forEach(field => {
      delete sanitized[field];

      // Also check for nested sensitive fields
      Object.keys(sanitized).forEach(key => {
        if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
          delete sanitized[key][field];
        }
      });
    });

    // Remove any field containing sensitive patterns
    Object.keys(sanitized).forEach(key => {
      const lowerKey = key.toLowerCase();
      const isSensitive = this.SENSITIVE_FIELDS.some(sensitive =>
        lowerKey.includes(sensitive.toLowerCase())
      );

      if (isSensitive) {
        delete sanitized[key];
      }
    });

    return sanitized;
  }

  /**
   * Hash user ID for privacy while maintaining tracking capability
   */
  private static hashUserId(userId: string): string {
    // Simple hash for user ID privacy (not cryptographically secure)
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
      const char = userId.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return `user_${Math.abs(hash).toString(16)}`;
  }

  /**
   * Determine log level based on error code
   */
  private static getLogLevel(errorCode: LegalErrorCode): 'info' | 'warn' | 'error' {
    const errorLevels: Record<string, 'info' | 'warn' | 'error'> = {
      INVALID_CREDENTIALS: 'warn',
      SESSION_EXPIRED: 'info',
      ACCOUNT_NOT_FOUND: 'warn',
      ACCOUNT_DISABLED: 'error',
      NETWORK_ERROR: 'warn',
      CONNECTION_TIMEOUT: 'warn',
      RATE_LIMITED: 'warn',
      SERVER_ERROR: 'error',
      MAINTENANCE_MODE: 'info',
      SERVICE_UNAVAILABLE: 'error',
      MISSING_REQUIRED_FIELD: 'info',
      INVALID_EMAIL_FORMAT: 'info',
      PASSWORD_TOO_WEAK: 'info',
      TOKEN_INVALID: 'warn',
      TOKEN_EXPIRED: 'info',
      CONCURRENT_SESSION: 'warn',
    };

    return errorLevels[errorCode] || 'error';
  }

  /**
   * Store log entry with rotation
   */
  private static storeLogEntry(logEntry: ErrorLogEntry): void {
    try {
      const existingLogs = this.getErrorLogs();
      existingLogs.push(logEntry);

      // Keep only the most recent entries
      if (existingLogs.length > this.MAX_LOG_ENTRIES) {
        existingLogs.splice(0, existingLogs.length - this.MAX_LOG_ENTRIES);
      }

      localStorage.setItem(this.LOG_STORAGE_KEY, JSON.stringify(existingLogs));
    } catch (error) {
      console.error('[Legal Error Logger] Failed to store log entry:', error);
    }
  }

  /**
   * Console logging with professional formatting
   */
  private static consoleLog(logEntry: ErrorLogEntry): void {
    const logMessage = `[Sift Legal Platform] ${logEntry.type.toUpperCase()} ERROR: ${logEntry.errorCode}`;
    const logDetails = {
      timestamp: logEntry.timestamp,
      context: logEntry.context,
      level: logEntry.level,
    };

    switch (logEntry.level) {
      case 'error':
        console.error(logMessage, logDetails);
        break;
      case 'warn':
        console.warn(logMessage, logDetails);
        break;
      default:
        console.info(logMessage, logDetails);
        break;
    }
  }

  /**
   * Summarize error types for support
   */
  private static summarizeErrorTypes(logs: ErrorLogEntry[]): Record<string, number> {
    const summary: Record<string, number> = {};

    logs.forEach(log => {
      const key = `${log.type}_${log.errorCode}`;
      summary[key] = (summary[key] || 0) + 1;
    });

    return summary;
  }

  /**
   * Check if error logging is available
   */
  static isLoggingAvailable(): boolean {
    try {
      const testKey = 'test_storage';
      localStorage.setItem(testKey, 'test');
      localStorage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get logging statistics
   */
  static getLoggingStats(): LoggingStats {
    const logs = this.getErrorLogs();
    const storageData = localStorage.getItem(this.LOG_STORAGE_KEY) || '[]';

    const stats: LoggingStats = {
      totalLogs: logs.length,
      storageUsed: new Blob([storageData]).size,
    };

    if (logs.length > 0 && logs[0]?.timestamp) {
      stats.oldestLog = logs[0].timestamp;
    }
    const lastLog = logs[logs.length - 1];
    if (logs.length > 0 && lastLog?.timestamp) {
      stats.newestLog = lastLog.timestamp;
    }

    return stats;
  }
}
