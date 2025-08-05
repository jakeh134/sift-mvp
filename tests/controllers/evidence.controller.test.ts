import request from 'supertest';
import fs from 'fs';
import path from 'path';
import app from '../../src/app';
import { supabaseClient } from '../../src/config/supabase';

// =============================================================================
// EVIDENCE CONTROLLER TESTS - Legal Evidence Upload System
// =============================================================================

describe('Evidence Controller', () => {
  let authToken: string;
  let testUserId: string;
  let testWorkspaceId: string;
  let testEvidenceId: string;
  let testFilePath: string;

  // Test user credentials (should exist in test database)
  const testUser = {
    email: 'legal.test@example.com',
    password: 'TestPassword123!'
  };

  beforeAll(async () => {
    // Clean up any existing test files
    const uploadsDir = path.join(process.cwd(), 'uploads');
    if (fs.existsSync(uploadsDir)) {
      const files = fs.readdirSync(uploadsDir);
      files.forEach(file => {
        if (file.includes('test')) {
          fs.unlinkSync(path.join(uploadsDir, file));
        }
      });
    }

    // Create test video file for upload testing
    testFilePath = path.join(process.cwd(), 'test-evidence.mp4');
    createTestVideoFile(testFilePath);
  });

  afterAll(async () => {
    // Clean up test files
    if (fs.existsSync(testFilePath)) {
      fs.unlinkSync(testFilePath);
    }

    // Clean up uploaded files
    const uploadsDir = path.join(process.cwd(), 'uploads');
    if (fs.existsSync(uploadsDir)) {
      const files = fs.readdirSync(uploadsDir);
      files.forEach(file => {
        if (file.includes('test')) {
          fs.unlinkSync(path.join(uploadsDir, file));
        }
      });
    }

    // Clean up test database records
    if (testEvidenceId && testUserId) {
      await supabaseClient
        .from('evidence_files')
        .delete()
        .eq('id', testEvidenceId)
        .eq('user_id', testUserId);
    }

    if (testWorkspaceId && testUserId) {
      await supabaseClient
        .from('workspaces')
        .delete()
        .eq('id', testWorkspaceId)
        .eq('user_id', testUserId);
    }
  });

  beforeEach(async () => {
    // Authenticate test user
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send(testUser);

    if (loginResponse.status !== 200) {
      console.error('Login failed:', loginResponse.body);
      throw new Error('Test user authentication failed. Ensure test user exists in database.');
    }

    authToken = loginResponse.body.session.access_token;
    testUserId = loginResponse.body.user.id;

    // Create test workspace
    const workspaceResponse = await request(app)
      .post('/api/workspaces')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        name: 'Test Evidence Case',
        description: 'Test workspace for evidence upload testing'
      });

    if (workspaceResponse.status !== 201) {
      console.error('Workspace creation failed:', workspaceResponse.body);
      throw new Error('Test workspace creation failed');
    }

    testWorkspaceId = workspaceResponse.body.workspace.id;
  });

  afterEach(async () => {
    // Clean up test evidence
    if (testEvidenceId && testUserId) {
      await supabaseClient
        .from('evidence_files')
        .delete()
        .eq('id', testEvidenceId)
        .eq('user_id', testUserId);
      testEvidenceId = '';
    }

    // Clean up test workspace
    if (testWorkspaceId && testUserId) {
      await supabaseClient
        .from('workspaces')
        .delete()
        .eq('id', testWorkspaceId)
        .eq('user_id', testUserId);
      testWorkspaceId = '';
    }
  });

  // =============================================================================
  // UPLOAD EVIDENCE TESTS
  // =============================================================================

  describe('POST /api/workspaces/:workspaceId/evidence/upload', () => {
    it('should successfully upload valid evidence file', async () => {
      const response = await request(app)
        .post(`/api/workspaces/${testWorkspaceId}/evidence/upload`)
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', testFilePath);

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        success: true,
        evidence_id: expect.any(String),
        filename: expect.any(String),
        file_size: expect.any(Number),
        processing_status: 'pending',
        estimated_processing_time: expect.any(String),
      });

      testEvidenceId = response.body.evidence_id;

      // Verify database record was created
      const { data: evidence, error } = await supabaseClient
        .from('evidence_files')
        .select('*')
        .eq('id', testEvidenceId)
        .eq('user_id', testUserId)
        .single();

      expect(error).toBeNull();
      expect(evidence).toBeTruthy();
      expect(evidence.workspace_id).toBe(testWorkspaceId);
      expect(evidence.processing_status).toBe('pending');
    });

    it('should reject upload without authentication', async () => {
      const response = await request(app)
        .post(`/api/workspaces/${testWorkspaceId}/evidence/upload`)
        .attach('file', testFilePath);

      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({
        error: expect.any(String),
        message: expect.stringContaining('log in'),
        code: expect.any(String),
        timestamp: expect.any(String),
      });
    });

    it('should reject upload to non-existent workspace', async () => {
      const fakeWorkspaceId = '12345678-1234-1234-1234-123456789012';
      
      const response = await request(app)
        .post(`/api/workspaces/${fakeWorkspaceId}/evidence/upload`)
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', testFilePath);

      expect(response.status).toBe(403);
      expect(response.body).toMatchObject({
        error: expect.any(String),
        message: expect.stringContaining('permission'),
        code: 'WORKSPACE_ACCESS_DENIED',
      });
    });

    it('should reject upload without file', async () => {
      const response = await request(app)
        .post(`/api/workspaces/${testWorkspaceId}/evidence/upload`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        error: expect.any(String),
        message: expect.stringContaining('select an evidence file'),
        code: 'MISSING_REQUIRED_FIELDS',
      });
    });

    it('should reject invalid file type', async () => {
      // Create a text file to test invalid type
      const invalidFilePath = path.join(process.cwd(), 'test-invalid.txt');
      fs.writeFileSync(invalidFilePath, 'This is not a valid evidence file');

      const response = await request(app)
        .post(`/api/workspaces/${testWorkspaceId}/evidence/upload`)
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', invalidFilePath);

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        error: expect.any(String),
        message: expect.stringContaining('not supported'),
        code: 'INVALID_FILE_TYPE',
      });

      // Clean up
      fs.unlinkSync(invalidFilePath);
    });

    it('should reject duplicate evidence names', async () => {
      // First upload
      const firstResponse = await request(app)
        .post(`/api/workspaces/${testWorkspaceId}/evidence/upload`)
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', testFilePath);

      expect(firstResponse.status).toBe(201);
      testEvidenceId = firstResponse.body.evidence_id;

      // Second upload with same filename should fail
      const secondResponse = await request(app)
        .post(`/api/workspaces/${testWorkspaceId}/evidence/upload`)
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', testFilePath);

      expect(secondResponse.status).toBe(409);
      expect(secondResponse.body).toMatchObject({
        error: expect.any(String),
        message: expect.stringContaining('already exists'),
        code: 'EVIDENCE_ALREADY_EXISTS',
      });
    });

    it('should handle large file upload (mock 100MB)', async () => {
      // Create a larger test file (100MB simulation)
      const largeFilePath = path.join(process.cwd(), 'test-large.mp4');
      createLargeTestFile(largeFilePath, 100 * 1024 * 1024); // 100MB

      const response = await request(app)
        .post(`/api/workspaces/${testWorkspaceId}/evidence/upload`)
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', largeFilePath);

      expect(response.status).toBe(201);
      expect(response.body.file_size).toBeGreaterThan(90 * 1024 * 1024); // Allow some variance
      
      testEvidenceId = response.body.evidence_id;

      // Clean up large file
      fs.unlinkSync(largeFilePath);
    }, 60000); // 60 second timeout for large file test
  });

  // =============================================================================
  // EVIDENCE STATUS TESTS
  // =============================================================================

  describe('GET /api/evidence/:evidenceId/status', () => {
    beforeEach(async () => {
      // Create test evidence
      const uploadResponse = await request(app)
        .post(`/api/workspaces/${testWorkspaceId}/evidence/upload`)
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', testFilePath);

      testEvidenceId = uploadResponse.body.evidence_id;
    });

    it('should return evidence status for valid evidence ID', async () => {
      const response = await request(app)
        .get(`/api/evidence/${testEvidenceId}/status`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        evidence_id: testEvidenceId,
        processing_status: expect.stringMatching(/^(pending|processing|ready|failed|error)$/),
        progress_percentage: expect.any(Number),
        estimated_time_remaining: expect.any(String),
        error_message: null,
      });
    });

    it('should reject status request without authentication', async () => {
      const response = await request(app)
        .get(`/api/evidence/${testEvidenceId}/status`);

      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({
        error: expect.any(String),
        message: expect.stringContaining('log in'),
        code: 'UNAUTHORIZED_ACCESS',
      });
    });

    it('should return 404 for non-existent evidence', async () => {
      const fakeEvidenceId = '12345678-1234-1234-1234-123456789012';
      
      const response = await request(app)
        .get(`/api/evidence/${fakeEvidenceId}/status`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({
        error: expect.any(String),
        message: expect.stringContaining('not found'),
        code: 'EVIDENCE_NOT_FOUND',
      });
    });

    it('should return 400 for invalid evidence ID format', async () => {
      const invalidEvidenceId = 'invalid-id';
      
      const response = await request(app)
        .get(`/api/evidence/${invalidEvidenceId}/status`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        error: expect.any(String),
        message: expect.stringContaining('valid UUID'),
        code: 'INVALID_EVIDENCE_ID',
      });
    });
  });

  // =============================================================================
  // WORKSPACE EVIDENCE LIST TESTS
  // =============================================================================

  describe('GET /api/workspaces/:workspaceId/evidence', () => {
    beforeEach(async () => {
      // Create multiple test evidence files
      const evidenceFiles = [
        { name: 'test-evidence-1.mp4', path: testFilePath },
        { name: 'test-evidence-2.mp4', path: testFilePath },
      ];

      for (const file of evidenceFiles) {
        const response = await request(app)
          .post(`/api/workspaces/${testWorkspaceId}/evidence/upload`)
          .set('Authorization', `Bearer ${authToken}`)
          .attach('file', file.path);
        
        if (!testEvidenceId) {
          testEvidenceId = response.body.evidence_id;
        }
      }
    });

    it('should return paginated evidence list for workspace', async () => {
      const response = await request(app)
        .get(`/api/workspaces/${testWorkspaceId}/evidence`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        evidence: expect.arrayContaining([
          expect.objectContaining({
            id: expect.any(String),
            original_evidence_name: expect.any(String),
            file_size: expect.any(Number),
            processing_status: expect.any(String),
            created_at: expect.any(String),
          })
        ]),
        pagination: expect.objectContaining({
          page: expect.any(Number),
          limit: expect.any(Number),
          total: expect.any(Number),
          pages: expect.any(Number),
        }),
      });

      expect(response.body.evidence.length).toBeGreaterThan(0);
    });

    it('should support pagination parameters', async () => {
      const response = await request(app)
        .get(`/api/workspaces/${testWorkspaceId}/evidence?page=1&limit=1`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.limit).toBe(1);
      expect(response.body.evidence.length).toBeLessThanOrEqual(1);
    });

    it('should reject request without authentication', async () => {
      const response = await request(app)
        .get(`/api/workspaces/${testWorkspaceId}/evidence`);

      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({
        error: expect.any(String),
        message: expect.stringContaining('log in'),
        code: 'UNAUTHORIZED_ACCESS',
      });
    });

    it('should reject request for non-accessible workspace', async () => {
      const fakeWorkspaceId = '12345678-1234-1234-1234-123456789012';
      
      const response = await request(app)
        .get(`/api/workspaces/${fakeWorkspaceId}/evidence`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(403);
      expect(response.body).toMatchObject({
        error: expect.any(String),
        message: expect.stringContaining('permission'),
        code: 'WORKSPACE_ACCESS_DENIED',
      });
    });
  });

  // =============================================================================
  // UPLOAD CONFIGURATION TESTS
  // =============================================================================

  describe('GET /api/evidence/upload-config', () => {
    it('should return upload configuration without authentication', async () => {
      const response = await request(app)
        .get('/api/evidence/upload-config');

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        maxFileSize: expect.any(Number),
        maxFileSizeMB: expect.any(Number),
        supportedFormats: expect.objectContaining({
          video: expect.arrayContaining(['.mp4', '.avi', '.mov']),
          audio: expect.arrayContaining(['.mp3', '.wav']),
        }),
        uploadTimeout: expect.any(Number),
      });

      expect(response.body.maxFileSize).toBe(2 * 1024 * 1024 * 1024); // 2GB
    });
  });

  // =============================================================================
  // ERROR HANDLING TESTS
  // =============================================================================

  describe('Error Handling', () => {
    it('should provide legal-friendly error messages', async () => {
      const response = await request(app)
        .post(`/api/workspaces/${testWorkspaceId}/evidence/upload`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(400);
      expect(response.body.message).not.toContain('multer');
      expect(response.body.message).not.toContain('technical');
      expect(response.body.message).not.toContain('stack');
      expect(response.body).toHaveProperty('support_id');
    });

    it('should include proper audit trail information', async () => {
      const response = await request(app)
        .post(`/api/workspaces/${testWorkspaceId}/evidence/upload`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('code');
      expect(response.body.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });
  });

  // =============================================================================
  // SECURITY TESTS
  // =============================================================================

  describe('Security', () => {
    it('should enforce workspace ownership', async () => {
      // Create a second user and workspace
      const secondUser = {
        email: 'legal.test2@example.com',
        password: 'TestPassword123!'
      };

      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send(secondUser);

      if (loginResponse.status !== 200) {
        // Skip this test if second user doesn't exist
        return;
      }

      const secondAuthToken = loginResponse.body.session.access_token;

      // Try to upload to first user's workspace with second user's token
      const response = await request(app)
        .post(`/api/workspaces/${testWorkspaceId}/evidence/upload`)
        .set('Authorization', `Bearer ${secondAuthToken}`)
        .attach('file', testFilePath);

      expect(response.status).toBe(403);
      expect(response.body.code).toBe('WORKSPACE_ACCESS_DENIED');
    });

    it('should sanitize filenames for security', async () => {
      // Create a file with potentially dangerous filename
      const dangerousFilePath = path.join(process.cwd(), '../../../test-dangerous.mp4');
      fs.writeFileSync(dangerousFilePath, Buffer.alloc(1000, 0)); // Minimal MP4-like file

      const response = await request(app)
        .post(`/api/workspaces/${testWorkspaceId}/evidence/upload`)
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', dangerousFilePath);

      expect(response.status).toBe(201);
      expect(response.body.filename).not.toContain('..');
      expect(response.body.filename).not.toContain('/');
      expect(response.body.filename).not.toContain('\\');

      testEvidenceId = response.body.evidence_id;

      // Clean up
      fs.unlinkSync(dangerousFilePath);
    });
  });
});

// =============================================================================
// TEST UTILITY FUNCTIONS
// =============================================================================

/**
 * Create a minimal test video file for upload testing
 */
function createTestVideoFile(filePath: string): void {
  // Create a minimal MP4-like file with proper headers
  const mp4Header = Buffer.from([
    0x00, 0x00, 0x00, 0x20, // Box size
    0x66, 0x74, 0x79, 0x70, // 'ftyp'
    0x69, 0x73, 0x6F, 0x6D, // 'isom'
    0x00, 0x00, 0x00, 0x00, // Minor version
    0x69, 0x73, 0x6F, 0x6D, // Compatible brands
    0x69, 0x73, 0x6F, 0x32,
    0x61, 0x76, 0x63, 0x31,
    0x6D, 0x70, 0x34, 0x31,
  ]);

  // Add some padding to make it a reasonable size
  const padding = Buffer.alloc(1000, 0);
  const fileContent = Buffer.concat([mp4Header, padding]);

  fs.writeFileSync(filePath, fileContent);
}

/**
 * Create a large test file for size testing
 */
function createLargeTestFile(filePath: string, sizeBytes: number): void {
  const mp4Header = Buffer.from([
    0x00, 0x00, 0x00, 0x20,
    0x66, 0x74, 0x79, 0x70,
    0x69, 0x73, 0x6F, 0x6D,
    0x00, 0x00, 0x00, 0x00,
    0x69, 0x73, 0x6F, 0x6D,
    0x69, 0x73, 0x6F, 0x32,
    0x61, 0x76, 0x63, 0x31,
    0x6D, 0x70, 0x34, 0x31,
  ]);

  const padding = Buffer.alloc(sizeBytes - mp4Header.length, 0);
  const fileContent = Buffer.concat([mp4Header, padding]);

  fs.writeFileSync(filePath, fileContent);
}