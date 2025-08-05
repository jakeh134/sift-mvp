import { createClient, SupabaseClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// =============================================================================
// SUPABASE CLIENT CONFIGURATION - Attorney-Client Privilege Protection
// =============================================================================

// Validate required environment variables
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl) {
  throw new Error('SUPABASE_URL is required in environment variables');
}

if (!supabaseAnonKey) {
  throw new Error('SUPABASE_ANON_KEY is required in environment variables');
}

// =============================================================================
// CLIENT INSTANCES - Different Access Levels for Legal Security
// =============================================================================

/**
 * Anonymous Client - For public operations and initial authentication
 * - Used for login/logout operations
 * - Limited permissions via Row Level Security (RLS)
 * - Safe for client-side usage
 */
export const supabaseClient: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  global: {
    headers: {
      'X-Client-Info': 'sift-legal-platform/1.0.0',
      'X-Legal-Environment': process.env.LEGAL_ENVIRONMENT || 'development',
    },
  },
});

/**
 * Service Role Client - For server-side administrative operations
 * - Used for user management, workspace setup, system operations
 * - Full database access (bypasses RLS)
 * - NEVER expose to client-side code
 * - Used only in secure server environments
 */
export const supabaseAdmin: SupabaseClient | null = supabaseServiceRoleKey
  ? createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        headers: {
          'X-Client-Info': 'sift-legal-platform-admin/1.0.0',
          'X-Legal-Environment': process.env.LEGAL_ENVIRONMENT || 'development',
        },
      },
    })
  : null;

// =============================================================================
// LEGAL COMPLIANCE UTILITIES
// =============================================================================

/**
 * Validates user session for attorney-client privilege protection
 * @param authToken - JWT token from client
 * @returns User session if valid, null if invalid
 */
export async function validateUserSession(authToken: string) {
  try {
    const {
      data: { user },
      error,
    } = await supabaseClient.auth.getUser(authToken);

    if (error || !user) {
      console.warn('Invalid user session detected:', error?.message);
      return null;
    }

    // Log authentication event for legal audit trail
    if (process.env.ENABLE_AUDIT_LOGGING === 'true') {
      console.log(`[AUTH] User session validated: ${user.id}`);
    }

    return user;
  } catch (error) {
    console.error('Session validation error:', error);
    return null;
  }
}

/**
 * Creates a user-scoped client for RLS operations
 * @param authToken - JWT token from authenticated user
 * @returns Supabase client with user context
 */
export function createUserScopedClient(authToken: string): SupabaseClient {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Supabase configuration is incomplete');
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${authToken}`,
        'X-Client-Info': 'sift-legal-platform-user/1.0.0',
        'X-Legal-Environment': process.env.LEGAL_ENVIRONMENT || 'development',
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Tests database connectivity for environment validation
 * @returns Promise<boolean> - True if connected, false otherwise
 */
export async function testDatabaseConnection(): Promise<boolean> {
  try {
    const { error } = await supabaseClient.from('_test_connection').select('*').limit(1);

    // We expect this to fail with a "relation does not exist" error in development
    // This confirms we can connect to the database
    if (error && error.message.includes('relation "_test_connection" does not exist')) {
      return true; // Connection successful, table doesn't exist (expected in setup)
    }

    if (error && error.message.includes('Invalid API key')) {
      console.error('Supabase connection failed: Invalid API key');
      return false;
    }

    return !error; // No error means connection successful
  } catch (error) {
    console.error('Database connection test failed:', error);
    return false;
  }
}

/**
 * Environment configuration validator
 * @returns Object with configuration status
 */
export function validateEnvironmentConfig() {
  return {
    supabase_url: !!supabaseUrl,
    supabase_anon_key: !!supabaseAnonKey,
    supabase_service_role: !!supabaseServiceRoleKey,
    environment: process.env.NODE_ENV || 'development',
    legal_environment: process.env.LEGAL_ENVIRONMENT || 'development',
    audit_logging: process.env.ENABLE_AUDIT_LOGGING === 'true',
    session_timeout: process.env.SESSION_TIMEOUT || '1800000',
    ready_for_authentication: !!supabaseUrl && !!supabaseAnonKey,
  };
}

// =============================================================================
// DATABASE TYPES (To be extended in AUTH-002)
// =============================================================================

// Placeholder types for future database schema implementation
export interface User {
  id: string;
  email: string;
  created_at: string;
  updated_at: string;
  // Additional fields will be defined in AUTH-002
}

export interface Workspace {
  id: string;
  name: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  // Additional fields will be defined in Epic 2
}

// =============================================================================
// INITIALIZATION LOG
// =============================================================================

if (process.env.NODE_ENV !== 'test') {
  console.log('🔐 Supabase Client Configuration:');
  console.log(`   📍 URL: ${supabaseUrl}`);
  console.log(`   🔑 Anonymous Key: ${supabaseAnonKey ? 'configured' : 'missing'}`);
  console.log(`   👤 Service Role: ${supabaseServiceRoleKey ? 'configured' : 'missing'}`);
  console.log(`   ⚖️  Legal Environment: ${process.env.LEGAL_ENVIRONMENT || 'development'}`);
  console.log(
    `   📊 Audit Logging: ${process.env.ENABLE_AUDIT_LOGGING === 'true' ? 'enabled' : 'disabled'}`
  );
  console.log('   ✅ Ready for authentication integration');
}

export default supabaseClient;
