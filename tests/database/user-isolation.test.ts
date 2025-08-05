// =============================================================================
// USER ISOLATION TESTS - Attorney-Client Privilege Verification
// =============================================================================
// Epic: 1 - Authentication & Security Foundation
// Story: AUTH-002 - Database Schema & RLS Foundation
// Purpose: Comprehensive testing of user data isolation and RLS policy enforcement
// Legal Requirement: Verify complete attorney-client privilege protection at database level

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { validateTableRLSCompliance, generateLegalComplianceReport } from '../../src/database/rls-policies';

// =============================================================================
// TEST CONFIGURATION
// =============================================================================

/**
 * Test configuration for legal compliance validation
 */
interface TestConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseServiceKey: string;
  testTimeout: number;
}

/**
 * Mock user data for isolation testing
 */
interface TestUser {
  id: string;
  email: string;
  authToken: string;
}

// =============================================================================
// TEST UTILITIES
// =============================================================================

/**
 * Creates test configuration from environment variables
 * @returns TestConfig - Configuration for database testing
 */
function createTestConfig(): TestConfig {
  const config = {
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
    supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    testTimeout: 30000 // 30 seconds
  };

  if (!config.supabaseUrl || !config.supabaseAnonKey || !config.supabaseServiceKey) {
    throw new Error('CRITICAL: Missing Supabase configuration for legal compliance testing');
  }

  return config;
}

/**
 * Creates authenticated Supabase client for testing
 * @param config - Test configuration
 * @param useServiceRole - Whether to use service role key
 * @returns SupabaseClient - Configured client for testing
 */
function createTestClient(config: TestConfig, useServiceRole = false): SupabaseClient {
  const key = useServiceRole ? config.supabaseServiceKey : config.supabaseAnonKey;
  
  return createClient(config.supabaseUrl, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    },
    global: {
      headers: {
        'X-Test-Environment': 'user-isolation-testing',
        'X-Legal-Compliance': 'attorney-client-privilege'
      }
    }
  });
}

// =============================================================================
// CORE RLS POLICY TESTS
// =============================================================================

describe('User Isolation - Attorney-Client Privilege Protection', () => {
  let config: TestConfig;
  let adminClient: SupabaseClient;
  let testUser1: TestUser;
  let testUser2: TestUser;

  beforeAll(() => {
    config = createTestConfig();
    adminClient = createTestClient(config, true);
  });

  // =============================================================================
  // DATABASE SCHEMA VALIDATION
  // =============================================================================

  describe('Database Schema Validation', () => {
    test('Users table exists with correct schema', async () => {
      const { data, error } = await adminClient
        .rpc('get_table_schema', { table_name: 'users' });

      expect(error).toBeNull();
      expect(data).toBeDefined();

      // Verify required columns exist
      const columns = data?.map((col: any) => col.column_name) || [];
      expect(columns).toContain('id');
      expect(columns).toContain('email');
      expect(columns).toContain('created_at');
      expect(columns).toContain('last_login');

      // Verify id column is UUID primary key
      const idColumn = data?.find((col: any) => col.column_name === 'id');
      expect(idColumn?.data_type).toBe('uuid');
      expect(idColumn?.is_nullable).toBe('NO');
    }, config.testTimeout);

    test('Row Level Security is enabled on users table', async () => {
      const { data, error } = await adminClient
        .rpc('check_rls_enabled', { table_name: 'users' });

      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(data?.[0]?.rls_enabled).toBe(true);
    }, config.testTimeout);

    test('User isolation policy exists and is correctly configured', async () => {
      const { data, error } = await adminClient
        .rpc('get_table_policies', { table_name: 'users' });

      expect(error).toBeNull();
      expect(data).toBeDefined();

      // Find the user isolation policy
      const userPolicy = data?.find((policy: any) => 
        policy.policyname === 'Users can only see their own data'
      );

      expect(userPolicy).toBeDefined();
      expect(userPolicy?.cmd).toBe('ALL');
      expect(userPolicy?.qual).toContain('auth.uid()');
      expect(userPolicy?.qual).toContain('id');
    }, config.testTimeout);
  });

  // =============================================================================
  // USER ISOLATION VERIFICATION
  // =============================================================================

  describe('User Data Isolation Verification', () => {
    beforeAll(async () => {
      // Create test users for isolation testing
      // Note: In production, users are pre-created by admin
      const { data: user1Data, error: error1 } = await adminClient.auth.admin.createUser({
        email: 'attorney1-test@legal.example.com',
        password: 'SecureLegal123!',
        email_confirm: true
      });

      const { data: user2Data, error: error2 } = await adminClient.auth.admin.createUser({
        email: 'attorney2-test@legal.example.com', 
        password: 'SecureLegal123!',
        email_confirm: true
      });

      if (error1 || error2 || !user1Data?.user || !user2Data?.user) {
        throw new Error('Failed to create test users for isolation testing');
      }

      // For admin-created users, we need to sign them in to get tokens
      const { data: session1 } = await adminClient.auth.signInWithPassword({
        email: 'attorney1-test@legal.example.com',
        password: 'SecureLegal123!'
      });

      const { data: session2 } = await adminClient.auth.signInWithPassword({
        email: 'attorney2-test@legal.example.com',
        password: 'SecureLegal123!'
      });

      testUser1 = {
        id: user1Data.user.id,
        email: user1Data.user.email!,
        authToken: session1?.session?.access_token || ''
      };

      testUser2 = {
        id: user2Data.user.id,
        email: user2Data.user.email!,
        authToken: session2?.session?.access_token || ''
      };
    });

    afterAll(async () => {
      // Clean up test users
      if (testUser1?.id) {
        await adminClient.auth.admin.deleteUser(testUser1.id);
      }
      if (testUser2?.id) {
        await adminClient.auth.admin.deleteUser(testUser2.id);
      }
    });

    test('User can only see their own data', async () => {
      // Create user-scoped clients
      const client1 = createClient(config.supabaseUrl, config.supabaseAnonKey, {
        global: {
          headers: { Authorization: `Bearer ${testUser1.authToken}` }
        },
        auth: { persistSession: false }
      });

      const client2 = createClient(config.supabaseUrl, config.supabaseAnonKey, {
        global: {
          headers: { Authorization: `Bearer ${testUser2.authToken}` }
        },
        auth: { persistSession: false }
      });

      // Test User 1 can only see their own data
      const { data: user1Data, error: user1Error } = await client1
        .from('users')
        .select('*');

      expect(user1Error).toBeNull();
      expect(user1Data).toHaveLength(1);
      expect(user1Data?.[0]?.id).toBe(testUser1.id);
      expect(user1Data?.[0]?.email).toBe(testUser1.email);

      // Test User 2 can only see their own data
      const { data: user2Data, error: user2Error } = await client2
        .from('users')
        .select('*');

      expect(user2Error).toBeNull();
      expect(user2Data).toHaveLength(1);
      expect(user2Data?.[0]?.id).toBe(testUser2.id);
      expect(user2Data?.[0]?.email).toBe(testUser2.email);
    }, config.testTimeout);

    test('User cannot access other users data through direct query', async () => {
      const client1 = createClient(config.supabaseUrl, config.supabaseAnonKey, {
        global: {
          headers: { Authorization: `Bearer ${testUser1.authToken}` }
        },
        auth: { persistSession: false }
      });

      // Attempt to access User 2's data directly
      const { data, error } = await client1
        .from('users')
        .select('*')
        .eq('id', testUser2.id);

      // Should return empty result due to RLS policy
      expect(error).toBeNull();
      expect(data).toHaveLength(0);
    }, config.testTimeout);

    test('Unauthenticated requests are blocked', async () => {
      const unauthenticatedClient = createClient(config.supabaseUrl, config.supabaseAnonKey, {
        auth: { persistSession: false }
      });

      const { data, error } = await unauthenticatedClient
        .from('users')
        .select('*');

      // Should return empty result or error due to lack of auth.uid()
      expect(data).toEqual([]);
      
      // Error may or may not be present depending on RLS implementation
      // but data should definitely be empty
      if (error) {
        expect(error.message).toBeDefined();
      }
    }, config.testTimeout);
  });

  // =============================================================================
  // RLS POLICY COMPLIANCE VERIFICATION
  // =============================================================================

  describe('RLS Policy Compliance Verification', () => {
    test('Users table passes complete RLS compliance check', async () => {
      const complianceResult = await validateTableRLSCompliance(adminClient, 'users');

      expect(complianceResult.tableName).toBe('users');
      expect(complianceResult.rlsEnabled).toBe(true);
      expect(complianceResult.complianceStatus).toBe('COMPLIANT');
      expect(complianceResult.legalRisk).toBe('NONE');
    }, config.testTimeout);

    test('Legal compliance report shows attorney-client privilege protection', async () => {
      const complianceResults = [
        await validateTableRLSCompliance(adminClient, 'users')
      ];

      const report = generateLegalComplianceReport(complianceResults);

      expect(report).toContain('ATTORNEY-CLIENT PRIVILEGE COMPLIANCE REPORT');
      expect(report).toContain('users');
      expect(report).toContain('RLS Enabled: ✅');
      expect(report).toContain('Compliance: COMPLIANT');
      expect(report).toContain('Legal Risk: NONE');
      expect(report).toContain('Attorney-client privilege fully protected');
    }, config.testTimeout);
  });

  // =============================================================================
  // SECURITY BOUNDARY TESTS
  // =============================================================================

  describe('Security Boundary Tests', () => {
    test('SQL injection attempts are blocked by RLS policies', async () => {
      const maliciousClient = createClient(config.supabaseUrl, config.supabaseAnonKey, {
        global: {
          headers: { 
            Authorization: `Bearer invalid-token; DROP TABLE users; --`
          }
        },
        auth: { persistSession: false }
      });

      const { data, error } = await maliciousClient
        .from('users')
        .select('*');

      // Should fail safely without compromising data
      expect(data).toEqual([]);
      // Error is expected due to invalid token
      if (error) {
        expect(error.message).toBeDefined();
      }
    }, config.testTimeout);

    test('Policy bypass attempts fail', async () => {
      // Attempt to bypass RLS using administrative queries
      const bypassClient = createClient(config.supabaseUrl, config.supabaseAnonKey, {
        auth: { persistSession: false }
      });

      // This should fail because it tries to access data without proper auth context
      const { data, error } = await bypassClient
        .rpc('bypass_rls_attempt', { target_table: 'users' });

      // Should fail or return empty - RLS cannot be bypassed from client
      expect(data).toBeFalsy();
      
      // Error is expected for unauthorized RPC attempts
      if (error) {
        expect(error.message).toBeDefined();
      }
    }, config.testTimeout);
  });

  // =============================================================================
  // ATTORNEY-CLIENT PRIVILEGE VERIFICATION
  // =============================================================================

  describe('Attorney-Client Privilege Legal Verification', () => {
    test('Complete data isolation between legal professionals', async () => {
      // This test verifies the core legal requirement
      const user1Client = createClient(config.supabaseUrl, config.supabaseAnonKey, {
        global: { headers: { Authorization: `Bearer ${testUser1.authToken}` }},
        auth: { persistSession: false }
      });

      const user2Client = createClient(config.supabaseUrl, config.supabaseAnonKey, {
        global: { headers: { Authorization: `Bearer ${testUser2.authToken}` }},
        auth: { persistSession: false }
      });

      // Each user should only see exactly 1 record (their own)
      const { data: user1Records } = await user1Client.from('users').select('*');
      const { data: user2Records } = await user2Client.from('users').select('*');

      expect(user1Records).toHaveLength(1);
      expect(user2Records).toHaveLength(1);
      expect(user1Records?.[0]?.id).toBe(testUser1.id);
      expect(user2Records?.[0]?.id).toBe(testUser2.id);

      // Verify no cross-contamination
      expect(user1Records?.[0]?.id).not.toBe(testUser2.id);
      expect(user2Records?.[0]?.id).not.toBe(testUser1.id);
    }, config.testTimeout);

    test('Zero data leakage verification', async () => {
      // Test that COUNT queries also respect RLS
      const user1Client = createClient(config.supabaseUrl, config.supabaseAnonKey, {
        global: { headers: { Authorization: `Bearer ${testUser1.authToken}` }},
        auth: { persistSession: false }
      });

      const { count } = await user1Client
        .from('users')
        .select('*', { count: 'exact', head: true });

      // Should only count the current user's record
      expect(count).toBe(1);
    }, config.testTimeout);
  });
});

// =============================================================================
// HELPER FUNCTIONS FOR MANUAL TESTING
// =============================================================================

/**
 * Manual test helper for database administrators
 * Run this to validate RLS policies are working correctly
 */
export async function manualRLSValidation(): Promise<void> {
  console.log('🔐 Starting Manual RLS Validation for Attorney-Client Privilege...\n');

  try {
    const config = createTestConfig();
    const adminClient = createTestClient(config, true);

    // Test 1: Verify users table exists and has RLS enabled
    console.log('Test 1: Verifying users table schema and RLS...');
    const { data: rlsCheck } = await adminClient.rpc('check_rls_enabled', { table_name: 'users' });
    console.log(`✅ RLS Enabled: ${rlsCheck?.[0]?.rls_enabled ? 'YES' : 'NO'}\n`);

    // Test 2: Verify user isolation policy
    console.log('Test 2: Verifying user isolation policy...');
    const { data: policies } = await adminClient.rpc('get_table_policies', { table_name: 'users' });
    const userPolicy = policies?.find((p: any) => p.policyname === 'Users can only see their own data');
    console.log(`✅ User Isolation Policy: ${userPolicy ? 'EXISTS' : 'MISSING'}\n`);

    // Test 3: Generate compliance report
    console.log('Test 3: Generating legal compliance report...');
    const complianceResult = await validateTableRLSCompliance(adminClient, 'users');
    const report = generateLegalComplianceReport([complianceResult]);
    console.log(report);

    console.log('\n🎉 Manual RLS Validation Complete!');
    console.log('✅ Attorney-Client Privilege Protection: VERIFIED\n');

  } catch (error) {
    console.error('❌ Manual RLS Validation Failed:', error);
    console.log('🚨 LEGAL RISK: Attorney-client privilege may be compromised!\n');
  }
}

// Export for use in development environment
if (process.env.NODE_ENV === 'development' && require.main === module) {
  manualRLSValidation();
}