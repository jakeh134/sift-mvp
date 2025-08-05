/**
 * AI Error Handler for Legal Compliance
 * 
 * Translates technical Twelve Labs API errors into professional, 
 * legal-appropriate messages for attorney users while maintaining
 * comprehensive audit trails for developers.
 */

import * as winston from 'winston';
import { LegalErrorContext, AuditLogEntry } from '../types/twelvelabs.types';

// Legal-friendly error messages
const LEGAL_ERROR_MESSAGES: Record<string, string> = {
  // Authentication Errors
  'api_key_invalid': 'Authentication credentials are invalid. Please contact support for assistance.',
  'api_key_expired': 'Your access credentials have expired. Please contact support to renew access.',
  'unauthorized': 'Access denied. Please verify your account permissions.',
  
  // Index Management Errors
  'index_name_already_exists': 'A workspace with this name already exists. Please choose a different name.',
  'index_not_found': 'The requested workspace could not be found. It may have been removed or you may not have access.',
  'index_creation_failed': 'Unable to create workspace at this time. Please try again or contact support.',
  'index_deletion_failed': 'Unable to remove workspace. Please ensure no active processing is occurring.',
  'index_option_cannot_be_changed': 'Workspace configuration cannot be modified once created.',
  
  // Rate Limiting and Service Errors
  'rate_limit_exceeded': 'Service temporarily unavailable due to high demand. Please wait 2-3 minutes and try again.',
  'service_unavailable': 'Video processing service is temporarily unavailable. Please try again in a few minutes.',
  'timeout': 'The request is taking longer than expected. Please try again.',
  'network_error': 'Connection issue detected. Please check your internet connection and try again.',
  
  // Video Processing Errors
  'video_processing_failed': 'Evidence processing failed. Please verify the file format and try again.',
  'video_invalid_format': 'Evidence file format is not supported. Please use MP4, AVI, or MOV format.',
  'video_too_large': 'Evidence file exceeds maximum size limit (20GB). Please compress the file and try again.',
  'video_duration_invalid': 'Evidence duration exceeds processing limits. Files must be between 4 seconds and 2 hours.',
  
  // Search and Analysis Errors
  'search_failed': 'Evidence search temporarily unavailable. Please try again shortly.',
  'analysis_failed': 'Evidence analysis could not be completed. Please try again or contact support.',
  'model_not_supported': 'This workspace does not support the requested analysis type.',
  
  // Generic Fallback
  'unknown_error': 'An unexpected error occurred. Please contact support with error ID: '
};

// Legal audit logger configuration
const createLegalAuditLogger = (): winston.Logger => {
  return winston.createLogger({
    level: 'info',
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.errors({ stack: true }),
      winston.format.json()
    ),
    defaultMeta: { service: 'twelve-labs-integration' },
    transports: [
      new winston.transports.File({ 
        filename: 'logs/legal-ai-audit.log',
        level: 'info'
      }),
      new winston.transports.File({ 
        filename: 'logs/legal-ai-errors.log',
        level: 'error'
      }),
      // Console transport for development
      ...(process.env.NODE_ENV !== 'production' ? [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple()
          )
        })
      ] : [])
    ]
  });
};

const logger = createLegalAuditLogger();

/**
 * Custom error class for Twelve Labs integration with legal compliance
 */
export class TwelveLabsError extends Error {
  public readonly technicalError: any;
  public readonly context: LegalErrorContext;
  public readonly errorId: string;
  
  constructor(legalMessage: string, technicalError: any, context: LegalErrorContext) {
    super(legalMessage);
    this.name = 'TwelveLabsError';
    this.technicalError = technicalError;
    this.context = context;
    this.errorId = generateErrorId();
    
    // Log comprehensive error details for audit trail
    this.logError();
  }
  
  private logError(): void {
    const auditEntry: AuditLogEntry = {
      operation: this.context.operation,
      indexId: this.context.indexId,
      workspaceName: this.context.workspaceName,
      userId: this.context.userId,
      timestamp: this.context.timestamp,
      success: false,
      error: this.message,
      duration: 0 // Will be set by service layer
    };
    
    logger.error('Twelve Labs API Error', {
      errorId: this.errorId,
      legalMessage: this.message,
      technicalError: {
        message: this.technicalError?.message,
        status: this.technicalError?.status || this.technicalError?.code,
        stack: this.technicalError?.stack,
        response: this.technicalError?.response?.data
      },
      context: this.context,
      auditEntry
    });
  }
}

/**
 * Translates technical Twelve Labs errors to legal-appropriate messages
 */
export function translateToLegalError(
  technicalError: any, 
  context: LegalErrorContext
): TwelveLabsError {
  const errorCode = extractErrorCode(technicalError);
  const legalMessage = getLegalMessage(errorCode, technicalError);
  
  return new TwelveLabsError(legalMessage, technicalError, context);
}

/**
 * Extracts standardized error code from various error formats
 */
function extractErrorCode(error: any): string {
  // Handle different error response formats
  if (error?.code) return error.code;
  if (error?.response?.data?.code) return error.response.data.code;
  if (error?.status === 401 || error?.code === 401) return 'api_key_invalid';
  if (error?.status === 429 || error?.code === 429) return 'rate_limit_exceeded';
  if (error?.status === 404 || error?.code === 404) return 'index_not_found';
  if (error?.status === 503 || error?.code === 503) return 'service_unavailable';
  if (error?.message?.includes('timeout')) return 'timeout';
  if (error?.message?.includes('network')) return 'network_error';
  if (error?.message?.includes('ECONNREFUSED')) return 'network_error';
  if (error?.message?.includes('ETIMEDOUT')) return 'timeout';
  
  return 'unknown_error';
}

/**
 * Gets legal-appropriate error message with professional language
 */
function getLegalMessage(errorCode: string, technicalError: any): string {
  const baseMessage = LEGAL_ERROR_MESSAGES[errorCode] || LEGAL_ERROR_MESSAGES['unknown_error'] || 'An unexpected error occurred.';
  
  // For unknown errors, append error ID for support reference
  if (errorCode === 'unknown_error') {
    const errorId = generateErrorId();
    return `${baseMessage}${errorId}. Please include this ID when contacting support.`;
  }
  
  // Add context-specific guidance for rate limiting
  if (errorCode === 'rate_limit_exceeded' && technicalError?.headers?.['x-ratelimit-reset']) {
    const resetTime = new Date(technicalError.headers['x-ratelimit-reset'] * 1000);
    const waitMinutes = Math.ceil((resetTime.getTime() - Date.now()) / 60000);
    return `${baseMessage} Estimated wait time: ${waitMinutes} minutes.`;
  }
  
  return baseMessage;
}

/**
 * Generates unique error ID for support tracking
 */
function generateErrorId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 8);
  return `ERR-${timestamp}-${randomPart}`.toUpperCase();
}

/**
 * Logs successful operations for audit trail
 */
export function logSuccessfulOperation(
  operation: string,
  context: Partial<LegalErrorContext>,
  duration: number,
  result?: any
): void {
  const auditEntry: AuditLogEntry = {
    operation,
    indexId: context.indexId,
    workspaceName: context.workspaceName,
    userId: context.userId,
    timestamp: new Date().toISOString(),
    success: true,
    duration
  };
  
  logger.info('Twelve Labs Operation Successful', {
    auditEntry,
    result: result ? { id: result.id, status: result.status } : undefined
  });
}

/**
 * Validates error response format for consistent handling
 */
export function isValidTwelveLabsError(error: any): boolean {
  return error && (
    error.code || 
    error.status || 
    error.message || 
    (error.response && error.response.data)
  );
}

/**
 * Creates legal error context for operations
 */
export function createLegalContext(
  operation: string,
  options: {
    indexId?: string;
    workspaceName?: string;
    userId?: string;
  } = {}
): LegalErrorContext {
  return {
    operation,
    indexId: options.indexId,
    workspaceName: options.workspaceName,
    userId: options.userId,
    timestamp: new Date().toISOString()
  };
}

/**
 * Error recovery suggestions for legal users
 */
export const ERROR_RECOVERY_GUIDANCE = {
  'authentication': 'Please contact your system administrator to verify your account access.',
  'workspace_creation': 'Try using a different workspace name or contact support if the issue persists.',
  'evidence_processing': 'Verify your evidence file meets the requirements (MP4/AVI/MOV, under 20GB, 4 seconds to 2 hours duration).',
  'network_issues': 'Check your internet connection. If the problem continues, evidence processing may resume automatically.',
  'service_unavailable': 'This is typically resolved within 5-10 minutes. Your work is saved and will be available when service resumes.'
};

export { logger as legalAuditLogger };