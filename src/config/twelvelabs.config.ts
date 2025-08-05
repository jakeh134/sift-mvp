/**
 * Twelve Labs Configuration for Legal Platform
 * 
 * Centralized configuration for Twelve Labs Video Understanding Platform
 * integration with legal compliance and security requirements.
 */

import { TwelveLabsServiceConfig, RetryConfig } from '../types/twelvelabs.types';

/**
 * Legal-optimized model configuration for criminal defense cases
 * Dual model setup ensures comprehensive evidence analysis capabilities
 */
export const LEGAL_MODEL_CONFIGURATION = [
  {
    name: 'marengo2.7' as const,
    options: ['visual', 'audio'] as ('visual' | 'audio')[]
  },
  {
    name: 'pegasus1.2' as const,
    options: ['visual', 'audio'] as ('visual' | 'audio')[]
  }
];

/**
 * Legal add-ons required for evidence processing
 * Thumbnails are essential for legal evidence previews
 */
export const LEGAL_ADDONS = ['thumbnail'];

/**
 * Legal workspace naming convention
 * Ensures consistent identification and organization
 */
export const LEGAL_INDEX_PREFIX = 'legal_workspace_';

/**
 * Main service configuration for legal deployment
 */
export const TWELVE_LABS_CONFIG: TwelveLabsServiceConfig = {
  apiKey: process.env.TWELVE_LABS_API_KEY || '',
  baseURL: process.env.TWELVE_LABS_BASE_URL || 'https://api.twelvelabs.io/v1.3',
  timeout: parseInt(process.env.TWELVE_LABS_TIMEOUT || '30000'), // 30 seconds
  retryAttempts: parseInt(process.env.TWELVE_LABS_RETRY_ATTEMPTS || '3'),
  retryDelay: parseInt(process.env.TWELVE_LABS_RETRY_DELAY || '1000') // 1 second
};

/**
 * Retry configuration for production reliability
 * Exponential backoff with jitter for legal service requirements
 */
export const RETRY_CONFIG: RetryConfig = {
  retries: 3,
  factor: 2, // Exponential backoff factor
  minTimeout: 1000, // 1 second minimum
  maxTimeout: 5000, // 5 second maximum
};

/**
 * Rate limiting configuration for API compliance
 */
export const RATE_LIMIT_CONFIG = {
  maxRequestsPerMinute: 30, // Conservative limit for legal workloads
  requestWindow: 60000, // 1 minute window
  backoffMultiplier: 1.5 // Gradual backoff increase
};

/**
 * Legal compliance configuration
 */
export const LEGAL_COMPLIANCE_CONFIG = {
  auditLogging: true,
  errorContextRequired: true,
  userIdTracking: true,
  operationTimeout: 30000, // 30 seconds for legal operations
  maxIndexNameLength: 100,
  allowedFileFormats: ['mp4', 'avi', 'mov', 'wmv'],
  maxFileSize: 20 * 1024 * 1024 * 1024, // 20GB in bytes
  minVideoDuration: 4, // 4 seconds
  maxVideoDuration: 7200 // 2 hours in seconds
};

/**
 * Health check configuration for service monitoring
 */
export const HEALTH_CHECK_CONFIG = {
  intervalMs: 300000, // 5 minutes
  timeoutMs: 10000, // 10 seconds
  maxConsecutiveFailures: 3,
  degradedThreshold: 2000, // 2 seconds response time
  unhealthyThreshold: 5000 // 5 seconds response time
};

/**
 * Environment-specific configurations
 */
export const ENV_CONFIGS = {
  development: {
    logLevel: 'debug',
    enableConsoleLogging: true,
    strictValidation: false,
    mockResponses: false
  },
  
  test: {
    logLevel: 'error',
    enableConsoleLogging: false,
    strictValidation: true,
    mockResponses: true,
    testApiKey: 'test-api-key-12345'
  },
  
  production: {
    logLevel: 'info',
    enableConsoleLogging: false,
    strictValidation: true,
    mockResponses: false,
    requireHttps: true,
    enableMetrics: true
  }
};

/**
 * Get environment-specific configuration
 */
export function getEnvironmentConfig() {
  const env = process.env.NODE_ENV || 'development';
  return ENV_CONFIGS[env as keyof typeof ENV_CONFIGS] || ENV_CONFIGS.development;
}

/**
 * Validate required environment variables for legal compliance
 */
export function validateEnvironmentConfiguration(): void {
  const requiredVars = [
    'TWELVE_LABS_API_KEY'
  ];
  
  const missing = requiredVars.filter(varName => !process.env[varName]);
  
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables for legal compliance: ${missing.join(', ')}\n` +
      'Please ensure all API keys and configuration values are properly set.'
    );
  }
  
  // Validate API key format (basic check)
  const apiKey = process.env.TWELVE_LABS_API_KEY;
  if (apiKey && apiKey.length < 10) {
    throw new Error('TWELVE_LABS_API_KEY appears to be invalid (too short)');
  }
  
  // Validate base URL format
  const baseURL = process.env.TWELVE_LABS_BASE_URL;
  if (baseURL && !baseURL.startsWith('https://')) {
    console.warn('Warning: TWELVE_LABS_BASE_URL should use HTTPS for legal compliance');
  }
}

/**
 * Configuration validation for production deployment
 */
export function validateProductionConfiguration(): void {
  const env = process.env.NODE_ENV;
  
  if (env === 'production') {
    // Ensure secure configuration in production
    if (!process.env.TWELVE_LABS_API_KEY?.startsWith('tlk_')) {
      console.warn('Warning: Production API key format may be incorrect');
    }
    
    if (TWELVE_LABS_CONFIG.baseURL?.includes('localhost')) {
      throw new Error('Production configuration cannot use localhost URLs');
    }
    
    // Ensure audit logging is enabled
    if (!LEGAL_COMPLIANCE_CONFIG.auditLogging) {
      throw new Error('Audit logging must be enabled in production for legal compliance');
    }
  }
}

/**
 * Generate workspace index name with legal naming convention
 */
export function generateLegalIndexName(workspaceName: string): string {
  // Sanitize workspace name for legal compliance
  const sanitized = workspaceName
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .toLowerCase()
    .substring(0, LEGAL_COMPLIANCE_CONFIG.maxIndexNameLength - LEGAL_INDEX_PREFIX.length - 20);
  
  const timestamp = Date.now();
  return `${LEGAL_INDEX_PREFIX}${sanitized}_${timestamp}`;
}

/**
 * Default export with all configurations
 */
export default {
  SERVICE: TWELVE_LABS_CONFIG,
  RETRY: RETRY_CONFIG,
  RATE_LIMIT: RATE_LIMIT_CONFIG,
  LEGAL: LEGAL_COMPLIANCE_CONFIG,
  HEALTH_CHECK: HEALTH_CHECK_CONFIG,
  MODELS: LEGAL_MODEL_CONFIGURATION,
  ADDONS: LEGAL_ADDONS,
  ENV: getEnvironmentConfig(),
  
  // Utility functions
  validateEnvironment: validateEnvironmentConfiguration,
  validateProduction: validateProductionConfiguration,
  generateIndexName: generateLegalIndexName
};