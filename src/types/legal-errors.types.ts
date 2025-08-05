/**
 * Legal Error Types for Sift AI Legal Platform
 * Professional error messaging system for legal professionals
 */

export interface LegalError {
  code: string;
  message: string;
  guidance?: string;
  action?: ErrorAction;
  supportContact?: string;
  timestamp?: string;
  context?: Record<string, any>;
}

export interface ErrorGuidance {
  guidance: string;
  action: ErrorAction;
  supportContact: string;
  estimatedResolution?: string;
}

export type ErrorAction =
  | 'retry_login'
  | 'retry_request'
  | 'redirect_to_login'
  | 'contact_support'
  | 'check_connection'
  | 'wait_and_retry';

export type ErrorCategory =
  | 'authentication'
  | 'authorization'
  | 'network'
  | 'system'
  | 'validation'
  | 'session';

export interface ErrorLogEntry {
  timestamp: string;
  type: ErrorCategory;
  errorCode: string;
  context: Record<string, any>;
  level: 'info' | 'warn' | 'error';
  userId?: string;
}

export interface LoggingStats {
  totalLogs: number;
  oldestLog?: string;
  newestLog?: string;
  storageUsed: number;
}

export interface ErrorDisplayOptions {
  showIcon?: boolean;
  showGuidance?: boolean;
  showSupport?: boolean;
  autoHide?: boolean;
  autoHideDelay?: number;
}

export const LegalErrorCodes = {
  // Authentication Errors
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  ACCOUNT_NOT_FOUND: 'ACCOUNT_NOT_FOUND',
  ACCOUNT_DISABLED: 'ACCOUNT_DISABLED',

  // Network Errors
  NETWORK_ERROR: 'NETWORK_ERROR',
  CONNECTION_TIMEOUT: 'CONNECTION_TIMEOUT',
  RATE_LIMITED: 'RATE_LIMITED',

  // System Errors
  SERVER_ERROR: 'SERVER_ERROR',
  MAINTENANCE_MODE: 'MAINTENANCE_MODE',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',

  // Validation Errors
  MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',
  INVALID_EMAIL_FORMAT: 'INVALID_EMAIL_FORMAT',
  PASSWORD_TOO_WEAK: 'PASSWORD_TOO_WEAK',

  // Session Errors
  TOKEN_INVALID: 'TOKEN_INVALID',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  CONCURRENT_SESSION: 'CONCURRENT_SESSION',
} as const;

export type LegalErrorCode = (typeof LegalErrorCodes)[keyof typeof LegalErrorCodes];
