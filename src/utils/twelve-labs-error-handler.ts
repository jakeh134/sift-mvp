/**
 * Twelve Labs Error Handler for Legal Platform
 * 
 * Specialized error handling for Twelve Labs API integration with
 * legal-friendly error messages, rate limiting, and comprehensive
 * error recovery strategies for evidence processing workflows.
 */

import { legalAuditLogger } from './aiErrorHandler';

/**
 * Twelve Labs specific error types
 */
export interface TwelveLabsError {
  code: string;
  message: string;
  status?: number;
  docsUrl?: string;
  retryable: boolean;
  legalMessage: string;
  suggestedAction: string;
}

/**
 * Rate limiting configuration
 */
export interface RateLimitConfig {
  maxRetries: number;
  baseDelay: number; // milliseconds
  maxDelay: number; // milliseconds
  backoffFactor: number;
  jitter: boolean;
}

/**
 * Error recovery context
 */
export interface ErrorRecoveryContext {
  operation: string;
  evidenceId?: string;
  taskId?: string;
  attemptNumber: number;
  totalAttempts: number;
  lastError?: TwelveLabsError;
}

/**
 * Default rate limiting configuration for legal evidence processing
 */
export const DEFAULT_RATE_LIMIT_CONFIG: RateLimitConfig = {
  maxRetries: 5,
  baseDelay: 1000, // 1 second
  maxDelay: 60000, // 1 minute
  backoffFactor: 2,
  jitter: true
};

/**
 * Twelve Labs error code mappings to legal-friendly messages
 */
export const ERROR_CODE_MAPPINGS: Record<string, Partial<TwelveLabsError>> = {
  // Authentication errors
  'api_key_invalid': {
    retryable: false,
    legalMessage: 'API authentication failed - please contact support for assistance',
    suggestedAction: 'Contact support with reference ID for immediate assistance'
  },
  'api_key_expired': {
    retryable: false,
    legalMessage: 'API credentials have expired - system maintenance required',
    suggestedAction: 'Contact technical support for credential renewal'
  },

  // Rate limiting errors
  'rate_limit_exceeded': {
    retryable: true,
    legalMessage: 'Processing capacity temporarily exceeded - evidence will be processed shortly',
    suggestedAction: 'System will automatically retry - no action required'
  },

  // Video processing errors
  'video_invalid_format': {
    retryable: false,
    legalMessage: 'Evidence file format not supported - please upload MP4, AVI, or MOV files',
    suggestedAction: 'Convert evidence file to supported format and re-upload'
  },
  'video_too_large': {
    retryable: false,
    legalMessage: 'Evidence file exceeds maximum size limit of 20GB',
    suggestedAction: 'Split large evidence files or contact support for assistance'
  },
  'video_processing_failed': {
    retryable: true,
    legalMessage: 'Evidence processing encountered an error - attempting automatic recovery',
    suggestedAction: 'System will retry automatically - contact support if issue persists'
  },

  // Index errors
  'index_not_found': {
    retryable: false,
    legalMessage: 'Case workspace not properly configured - technical support required',
    suggestedAction: 'Contact support immediately for workspace configuration'
  },
  'index_option_not_supported': {
    retryable: false,
    legalMessage: 'Case configuration incompatible with requested operation',
    suggestedAction: 'Contact support for case configuration review'
  },

  // Task errors
  'task_not_found': {
    retryable: false,
    legalMessage: 'Evidence processing task not found - may have been cancelled',
    suggestedAction: 'Re-upload evidence file or contact support for assistance'
  },

  // Search errors
  'search_options_invalid': {
    retryable: false,
    legalMessage: 'Search configuration error - technical support required',
    suggestedAction: 'Contact support for search functionality assistance'
  },
  'query_too_long': {
    retryable: false,
    legalMessage: 'Search query too complex - please simplify search terms',
    suggestedAction: 'Use shorter, more specific search terms'
  },

  // Network and server errors
  'network_timeout': {
    retryable: true,
    legalMessage: 'Network connection timeout - retrying automatically',
    suggestedAction: 'System will retry automatically - check network connection if issue persists'
  },
  'server_error': {
    retryable: true,
    legalMessage: 'Temporary service interruption - processing will resume automatically',
    suggestedAction: 'System will retry automatically - contact support if issue persists'
  },
  'service_unavailable': {
    retryable: true,
    legalMessage: 'Evidence processing service temporarily unavailable - estimated wait time: 5 minutes',
    suggestedAction: 'System will retry automatically - no action required'
  }
};

/**
 * Map raw error to structured Twelve Labs error
 * @param error - Raw error from API or SDK
 * @param context - Additional context for error handling
 * @returns TwelveLabsError - Structured error with legal messaging
 */
export function mapToTwelveLabsError(
  error: any,
  context: Partial<ErrorRecoveryContext> = {}
): TwelveLabsError {
  let errorCode = 'unknown_error';
  let httpStatus: number | undefined;
  let originalMessage = 'Unknown error occurred';
  let docsUrl: string | undefined;

  // Extract error information from different error formats
  if (error?.code) {
    errorCode = error.code;
  } else if (error?.response?.data?.code) {
    errorCode = error.response.data.code;
  } else if (error?.status === 429) {
    errorCode = 'rate_limit_exceeded';
  } else if (error?.status === 401) {
    errorCode = 'api_key_invalid';
  } else if (error?.status === 404) {
    errorCode = 'task_not_found';
  } else if (error?.status >= 500) {
    errorCode = 'server_error';
  }

  if (error?.message) {
    originalMessage = error.message;
  } else if (error?.response?.data?.message) {
    originalMessage = error.response.data.message;
  }

  if (error?.status) {
    httpStatus = error.status;
  } else if (error?.response?.status) {
    httpStatus = error.response.status;
  }

  if (error?.docs_url || error?.response?.data?.docs_url) {
    docsUrl = error.docs_url || error.response.data.docs_url;
  }

  // Get error mapping or use default
  const errorMapping = ERROR_CODE_MAPPINGS[errorCode] || {
    retryable: errorCode.includes('timeout') || errorCode.includes('network'),
    legalMessage: 'An unexpected error occurred during evidence processing',
    suggestedAction: 'Please try again or contact support for assistance'
  };

  const twelveLabsError: TwelveLabsError = {
    code: errorCode,
    message: originalMessage,
    status: httpStatus,
    docsUrl,
    retryable: errorMapping.retryable || false,
    legalMessage: errorMapping.legalMessage || 'Evidence processing error occurred',
    suggestedAction: errorMapping.suggestedAction || 'Please contact support for assistance'
  };

  // Log error for audit trail
  legalAuditLogger.error('Twelve Labs error mapped', {
    originalError: {
      code: errorCode,
      message: originalMessage,
      status: httpStatus
    },
    mappedError: twelveLabsError,
    context
  });

  return twelveLabsError;
}

/**
 * Rate limiting utility with exponential backoff
 */
export class RateLimitHandler {
  private config: RateLimitConfig;
  private logger = legalAuditLogger;

  constructor(config: RateLimitConfig = DEFAULT_RATE_LIMIT_CONFIG) {
    this.config = config;
  }

  /**
   * Execute operation with rate limiting and retry logic
   * @param operation - Async operation to execute
   * @param context - Error recovery context
   * @returns Promise<T> - Operation result
   */
  async executeWithRetry<T>(
    operation: () => Promise<T>,
    context: ErrorRecoveryContext
  ): Promise<T> {
    let lastError: TwelveLabsError | null = null;
    
    for (let attempt = 1; attempt <= this.config.maxRetries; attempt++) {
      try {
        context.attemptNumber = attempt;
        context.totalAttempts = this.config.maxRetries;
        context.lastError = lastError || undefined;

        this.logger.info('Executing operation with rate limiting', {
          operation: context.operation,
          attempt,
          maxRetries: this.config.maxRetries,
          evidenceId: context.evidenceId,
          taskId: context.taskId
        });

        const result = await operation();
        
        if (attempt > 1) {
          this.logger.info('Operation succeeded after retry', {
            operation: context.operation,
            successfulAttempt: attempt,
            evidenceId: context.evidenceId,
            taskId: context.taskId
          });
        }

        return result;

      } catch (error) {
        lastError = mapToTwelveLabsError(error, context);

        this.logger.warn('Operation failed, evaluating retry', {
          operation: context.operation,
          attempt,
          maxRetries: this.config.maxRetries,
          errorCode: lastError.code,
          retryable: lastError.retryable,
          evidenceId: context.evidenceId,
          taskId: context.taskId
        });

        // Check if error is retryable and we have attempts left
        if (!lastError.retryable || attempt >= this.config.maxRetries) {
          this.logger.error('Operation failed permanently', {
            operation: context.operation,
            finalAttempt: attempt,
            errorCode: lastError.code,
            legalMessage: lastError.legalMessage,
            evidenceId: context.evidenceId,
            taskId: context.taskId
          });
          throw lastError;
        }

        // Calculate delay with exponential backoff
        const delay = this.calculateDelay(attempt);
        
        this.logger.info('Retrying operation after delay', {
          operation: context.operation,
          attempt,
          delay,
          nextAttempt: attempt + 1,
          evidenceId: context.evidenceId
        });

        await this.sleep(delay);
      }
    }

    // This should never be reached, but included for type safety
    throw lastError || new Error('Maximum retries exceeded');
  }

  /**
   * Calculate delay with exponential backoff and optional jitter
   * @param attempt - Current attempt number
   * @returns Delay in milliseconds
   */
  private calculateDelay(attempt: number): number {
    const exponentialDelay = this.config.baseDelay * Math.pow(this.config.backoffFactor, attempt - 1);
    const cappedDelay = Math.min(exponentialDelay, this.config.maxDelay);

    if (this.config.jitter) {
      // Add random jitter (±25% of delay)
      const jitterRange = cappedDelay * 0.25;
      const jitter = (Math.random() - 0.5) * 2 * jitterRange;
      return Math.max(cappedDelay + jitter, this.config.baseDelay);
    }

    return cappedDelay;
  }

  /**
   * Sleep for specified duration
   * @param ms - Milliseconds to sleep
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Update rate limiting configuration
   * @param config - Partial configuration update
   */
  updateConfig(config: Partial<RateLimitConfig>): void {
    this.config = { ...this.config, ...config };
  }
}

/**
 * Create rate limit handler with legal evidence processing defaults
 * @returns RateLimitHandler instance
 */
export function createLegalRateLimitHandler(): RateLimitHandler {
  return new RateLimitHandler(DEFAULT_RATE_LIMIT_CONFIG);
}

/**
 * Create rate limit handler with extended configuration for large files
 * @returns RateLimitHandler instance
 */
export function createLargeFileRateLimitHandler(): RateLimitHandler {
  const largeFileConfig: RateLimitConfig = {
    ...DEFAULT_RATE_LIMIT_CONFIG,
    maxRetries: 8,
    baseDelay: 2000, // 2 seconds
    maxDelay: 5 * 60 * 1000, // 5 minutes
  };

  return new RateLimitHandler(largeFileConfig);
}

/**
 * Batch error handling for multiple operations
 * @param operations - Array of operations with their contexts
 * @param rateLimitHandler - Rate limit handler to use
 * @returns Promise with results and errors
 */
export async function executeBatchWithErrorHandling<T>(
  operations: Array<{
    operation: () => Promise<T>;
    context: ErrorRecoveryContext;
  }>,
  rateLimitHandler: RateLimitHandler = createLegalRateLimitHandler()
): Promise<{
  successes: T[];
  failures: Array<{ context: ErrorRecoveryContext; error: TwelveLabsError }>;
}> {
  const results = {
    successes: [] as T[],
    failures: [] as Array<{ context: ErrorRecoveryContext; error: TwelveLabsError }>
  };

  // Execute operations in parallel with individual error handling
  const promises = operations.map(async ({ operation, context }) => {
    try {
      const result = await rateLimitHandler.executeWithRetry(operation, context);
      results.successes.push(result);
    } catch (error) {
      const twelveLabsError = error instanceof Object && 'code' in error 
        ? error as TwelveLabsError
        : mapToTwelveLabsError(error, context);
      
      results.failures.push({ context, error: twelveLabsError });
    }
  });

  await Promise.all(promises);

  legalAuditLogger.info('Batch operation completed', {
    totalOperations: operations.length,
    successes: results.successes.length,
    failures: results.failures.length,
    failureRate: results.failures.length / operations.length
  });

  return results;
}

/**
 * Legal error message formatter for user-facing display
 * @param error - Twelve Labs error
 * @param context - Additional context
 * @returns Formatted error message for legal professionals
 */
export function formatLegalErrorMessage(
  error: TwelveLabsError,
  context: Partial<ErrorRecoveryContext> = {}
): string {
  const timestamp = new Date().toLocaleString();
  const supportId = `TL-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;

  let message = `${error.legalMessage}\n\n`;
  message += `Action Required: ${error.suggestedAction}\n\n`;
  message += `Time: ${timestamp}\n`;
  message += `Support Reference: ${supportId}\n`;

  if (context.evidenceId) {
    message += `Evidence ID: ${context.evidenceId}\n`;
  }

  if (error.retryable) {
    message += `\nNote: The system will automatically retry this operation.`;
  }

  return message;
}