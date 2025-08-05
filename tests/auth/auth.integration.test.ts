import request from 'supertest';
import app from '../../src/app';
import { supabaseClient } from '../../src/config/supabase';

// =============================================================================
// AUTHENTICATION INTEGRATION TESTS
// =============================================================================

describe('Authentication Integration Tests', () => {
  let validAccessToken: string;
  let validRefreshToken: string;

  // Test credentials - should exist in development Supabase
  const testCredentials = {
    email: process.env.TEST_USER_EMAIL || 'test.attorney@lawfirm.com',
    password: process.env.TEST_USER_PASSWORD || 'testpassword123'
  };

  beforeAll(async () => {
    // Ensure test environment is configured
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
      throw new Error('Test environment not configured - missing Supabase credentials');
    }
  });

  afterEach(async () => {
    // Clean up any active sessions
    if (validAccessToken) {
      try {
        await request(app)
          .post('/api/auth/logout')
          .set('Authorization', `Bearer ${validAccessToken}`);
      } catch (error) {
        // Ignore cleanup errors
      }
    }
  });

  // =============================================================================
  // AUTHENTICATION FLOW TESTS
  // =============================================================================

  describe('POST /api/auth/login', () => {
    test('should login with valid credentials and return JWT token', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send(testCredentials)
        .expect(200);

      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('session');
      expect(response.body.user).toHaveProperty('id');
      expect(response.body.user).toHaveProperty('email', testCredentials.email);
      expect(response.body.session).toHaveProperty('access_token');
      expect(response.body.session).toHaveProperty('token_type', 'bearer');
      expect(response.body.session).toHaveProperty('expires_in');

      // Store for use in other tests
      validAccessToken = response.body.session.access_token;
      validRefreshToken = response.body.session.refresh_token;
    });

    test('should reject login with invalid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testCredentials.email,
          password: 'wrongpassword'
        })
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('code');
      expect(response.body).toHaveProperty('timestamp');
    });

    test('should reject login with invalid email format', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'invalid-email',
          password: testCredentials.password
        })
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.message).toContain('email');
    });

    test('should reject login with missing credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testCredentials.email
          // missing password
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Invalid request format');
    });

    test('should set proper security headers on login', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send(testCredentials);

      expect(response.headers).toHaveProperty('cache-control');
      expect(response.headers).toHaveProperty('x-content-type-options');
      expect(response.headers).toHaveProperty('x-frame-options');
      expect(response.headers['cache-control']).toContain('no-store');
    });
  });

  describe('JWT Token Validation', () => {
    beforeEach(async () => {
      // Get fresh token for each test
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send(testCredentials);
      
      validAccessToken = loginResponse.body.session.access_token;
    });

    test('should validate JWT token and allow access to protected routes', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${validAccessToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('user');
      expect(response.body.user).toHaveProperty('email', testCredentials.email);
    });

    test('should reject requests with invalid JWT token', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.message).toContain('Session expired');
    });

    test('should reject requests with missing authorization header', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Missing or invalid authorization header');
    });

    test('should reject requests with malformed authorization header', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', 'Invalid header format')
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Missing or invalid authorization header');
    });
  });

  describe('POST /api/auth/logout', () => {
    beforeEach(async () => {
      // Get fresh token for each test
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send(testCredentials);
      
      validAccessToken = loginResponse.body.session.access_token;
    });

    test('should logout successfully and invalidate session', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${validAccessToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);

      // Verify token is invalidated
      const protectedResponse = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${validAccessToken}`)
        .expect(401);

      expect(protectedResponse.body).toHaveProperty('error');
    });

    test('should return success even with invalid token', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', 'Bearer invalid-token')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
    });

    test('should require authentication for logout', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .expect(401);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('GET /api/auth/profile', () => {
    beforeEach(async () => {
      // Get fresh token for each test
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send(testCredentials);
      
      validAccessToken = loginResponse.body.session.access_token;
    });

    test('should return user profile with valid token', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${validAccessToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('user');
      expect(response.body.user).toHaveProperty('id');
      expect(response.body.user).toHaveProperty('email', testCredentials.email);
      expect(response.body.user).toHaveProperty('created_at');
    });

    test('should require authentication for profile access', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.message).toContain('Session required');
    });
  });

  describe('GET /api/auth/validate', () => {
    beforeEach(async () => {
      // Get fresh token for each test
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send(testCredentials);
      
      validAccessToken = loginResponse.body.session.access_token;
    });

    test('should validate valid JWT token', async () => {
      const response = await request(app)
        .get('/api/auth/validate')
        .set('Authorization', `Bearer ${validAccessToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('valid', true);
      expect(response.body).toHaveProperty('user');
      expect(response.body.user).toHaveProperty('email', testCredentials.email);
    });

    test('should reject invalid JWT token', async () => {
      const response = await request(app)
        .get('/api/auth/validate')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('Session Refresh', () => {
    beforeEach(async () => {
      // Get fresh tokens for each test
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send(testCredentials);
      
      validAccessToken = loginResponse.body.session.access_token;
      validRefreshToken = loginResponse.body.session.refresh_token;
    });

    test('should refresh session with valid refresh token', async () => {
      if (!validRefreshToken) {
        throw new Error('No refresh token available for test');
      }

      const response = await request(app)
        .post('/api/auth/refresh')
        .send({ refresh_token: validRefreshToken })
        .expect(200);

      expect(response.body).toHaveProperty('session');
      expect(response.body.session).toHaveProperty('access_token');
      expect(response.body.session).toHaveProperty('user');
      expect(response.body.session.user).toHaveProperty('email', testCredentials.email);
    });

    test('should reject refresh with invalid refresh token', async () => {
      const response = await request(app)
        .post('/api/auth/refresh')
        .send({ refresh_token: 'invalid-refresh-token' })
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.message).toContain('refresh');
    });

    test('should reject refresh with missing refresh token', async () => {
      const response = await request(app)
        .post('/api/auth/refresh')
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Missing refresh token');
    });
  });

  describe('Health Check', () => {
    test('should return authentication system health status', async () => {
      const response = await request(app)
        .get('/api/auth/health')
        .expect(200);

      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('services');
      expect(response.body).toHaveProperty('environment');
      expect(response.body.services).toHaveProperty('authentication');
      expect(response.body.services).toHaveProperty('session_management');
    });
  });

  // =============================================================================
  // SECURITY & SESSION ISOLATION TESTS
  // =============================================================================

  describe('Security Headers', () => {
    test('should set security headers on all authentication responses', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send(testCredentials);

      expect(response.headers).toHaveProperty('x-content-type-options', 'nosniff');
      expect(response.headers).toHaveProperty('x-frame-options', 'DENY');
      expect(response.headers['cache-control']).toContain('no-store');
    });
  });

  describe('Error Handling', () => {
    test('should return professional error messages for legal users', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testCredentials.email,
          password: 'wrongpassword'
        });

      expect(response.body.message).not.toContain('database');
      expect(response.body.message).not.toContain('SQL');
      expect(response.body.message).not.toContain('internal');
      expect(response.body.message).toMatch(/credentials|password|email/i);
    });

    test('should include timestamps in error responses', async () => {
      const response = await request(app)
        .get('/api/auth/profile');

      expect(response.body).toHaveProperty('timestamp');
      expect(new Date(response.body.timestamp)).toBeInstanceOf(Date);
    });
  });

  describe('Route Not Found', () => {
    test('should return 404 for non-existent auth endpoints', async () => {
      const response = await request(app)
        .get('/api/auth/nonexistent')
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body).toHaveProperty('available_endpoints');
      expect(Array.isArray(response.body.available_endpoints)).toBe(true);
    });
  });
});

// =============================================================================
// DATABASE INTEGRATION TESTS
// =============================================================================

describe('Database Integration Tests', () => {
  test('should connect to Supabase development instance', async () => {
    const { data, error } = await supabaseClient
      .from('users')
      .select('*')
      .limit(1);

    // We expect this to work or fail gracefully based on RLS policies
    expect(error === null || error.message.includes('row-level security')).toBe(true);
    
    // If no error, data should be an array (empty due to RLS or with user records)
    if (!error) {
      expect(Array.isArray(data)).toBe(true);
    }
  });

  test('should validate RLS policies are active', async () => {
    // Try to access users table without authentication
    const { data, error } = await supabaseClient
      .from('users')
      .select('*');

    // Should be blocked by RLS policies
    expect(error).not.toBeNull();
    expect(error?.message).toContain('row-level security');
    
    // Data should be empty due to RLS blocking access
    expect(data).toEqual([]);
  });
});