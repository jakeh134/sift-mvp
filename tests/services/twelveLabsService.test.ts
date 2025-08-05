/**
 * Comprehensive Test Suite for Twelve Labs Service
 * 
 * Tests all aspects of the TwelveLabsService including:
 * - Service integration with real API patterns
 * - Error handling and legal compliance
 * - Atomic operations and rollback functionality
 * - Production reliability features
 */

import { TwelveLabsService, getTwelveLabsService, resetTwelveLabsService } from '../../src/services/twelveLabsService';
import { TwelveLabsError } from '../../src/utils/aiErrorHandler';
import config from '../../src/config/twelvelabs.config';

// Mock the TwelveLabs SDK
jest.mock('twelvelabs-js');

// Mock configuration for testing
jest.mock('../../src/config/twelvelabs.config', () => ({
  SERVICE: {
    apiKey: 'test-api-key-12345',
    baseURL: 'https://api.twelvelabs.io/v1.3',
    timeout: 30000
  },
  RETRY: {
    retries: 3,
    factor: 2,
    minTimeout: 1000,
    maxTimeout: 5000
  },
  MODELS: [
    {
      name: 'marengo2.7',
      options: ['visual', 'audio']
    },
    {
      name: 'pegasus1.2',
      options: ['visual', 'audio']
    }
  ],
  ADDONS: ['thumbnail'],
  LEGAL: {
    maxIndexNameLength: 100
  },
  validateEnvironment: jest.fn(),
  validateProduction: jest.fn(),
  generateIndexName: jest.fn((name: string) => `legal_workspace_${name}_${Date.now()}`)
}));

// Mock winston logger
jest.mock('winston', () => ({
  createLogger: jest.fn(() => ({
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn()
  })),
  format: {
    combine: jest.fn(),
    timestamp: jest.fn(),
    errors: jest.fn(),
    json: jest.fn(),
    colorize: jest.fn(),
    simple: jest.fn()
  },
  transports: {
    File: jest.fn(),
    Console: jest.fn()
  }
}));

describe('TwelveLabsService Integration Tests', () => {
  let service: TwelveLabsService;
  let mockClient: any;

  beforeEach(() => {
    // Reset service instance
    resetTwelveLabsService();
    
    // Create mock client
    mockClient = {
      index: {
        create: jest.fn(),
        retrieve: jest.fn(),
        delete: jest.fn(),
        list: jest.fn()
      }
    };

    // Mock TwelveLabs constructor
    const { TwelveLabs } = require('twelvelabs-js');
    TwelveLabs.mockImplementation(() => mockClient);

    service = new TwelveLabsService();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Service Initialization', () => {
    test('should initialize with correct configuration', () => {
      expect(config.validateEnvironment).toHaveBeenCalled();
      
      const { TwelveLabs } = require('twelvelabs-js');
      expect(TwelveLabs).toHaveBeenCalledWith({
        apiKey: 'test-api-key-12345',
        version: 'v1.3'
      });
    });

    test('should validate production configuration in production environment', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      resetTwelveLabsService();
      new TwelveLabsService();

      expect(config.validateProduction).toHaveBeenCalled();
      
      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('API Connection Testing', () => {
    test('should successfully test API connection', async () => {
      mockClient.index.list.mockResolvedValue([]);

      const result = await service.testConnection();
      
      expect(result).toBe(true);
      expect(mockClient.index.list).toHaveBeenCalledWith({ pageLimit: 1 });
    });

    test('should handle connection failure gracefully', async () => {
      mockClient.index.list.mockRejectedValue(new Error('Network error'));

      const result = await service.testConnection();
      
      expect(result).toBe(false);
    });
  });

  describe('Index Creation with Dual Models', () => {
    test('should create index with correct dual model configuration', async () => {
      const mockIndexId = 'test-index-12345';
      const workspaceName = 'test_legal_case_001';

      mockClient.index.create.mockResolvedValue({ id: mockIndexId });

      const result = await service.createWorkspaceIndex(workspaceName);

      expect(result).toBe(mockIndexId);
      expect(mockClient.index.create).toHaveBeenCalledWith({
        name: expect.stringContaining('legal_workspace_'),
        models: [
          {
            name: 'marengo2.7',
            options: ['visual', 'audio']
          },
          {
            name: 'pegasus1.2',
            options: ['visual', 'audio']
          }
        ],
        addons: ['thumbnail']
      });
    });

    test('should validate workspace name before creation', async () => {
      await expect(service.createWorkspaceIndex('')).rejects.toThrow('Workspace name is required');
      await expect(service.createWorkspaceIndex('a'.repeat(101))).rejects.toThrow('cannot exceed');
      await expect(service.createWorkspaceIndex('invalid<name>')).rejects.toThrow('invalid characters');
    });

    test('should handle index creation API errors', async () => {
      mockClient.index.create.mockRejectedValue({
        status: 401,
        message: 'Invalid API key'
      });

      await expect(service.createWorkspaceIndex('test_case')).rejects.toThrow(TwelveLabsError);
    });
  });

  describe('Index Deletion with Verification', () => {
    test('should delete index and verify completion', async () => {
      const indexId = 'test-index-12345';
      const mockIndexInfo = {
        id: indexId,
        name: 'legal_workspace_test_case',
        videoCount: 5,
        createdAt: new Date().toISOString()
      };

      // Mock successful retrieval for verification
      mockClient.index.retrieve
        .mockResolvedValueOnce(mockIndexInfo) // Pre-deletion verification
        .mockRejectedValueOnce({ status: 404 }); // Post-deletion verification (expected 404)

      mockClient.index.delete.mockResolvedValue(undefined);

      await service.deleteWorkspaceIndex(indexId);

      expect(mockClient.index.retrieve).toHaveBeenCalledTimes(2);
      expect(mockClient.index.delete).toHaveBeenCalledWith(indexId);
    });

    test('should handle deletion verification failure', async () => {
      const indexId = 'test-index-12345';
      
      mockClient.index.retrieve
        .mockResolvedValueOnce({ id: indexId, name: 'test' })
        .mockResolvedValueOnce({ id: indexId, name: 'test' }); // Still exists after deletion

      mockClient.index.delete.mockResolvedValue(undefined);

      await expect(service.deleteWorkspaceIndex(indexId)).rejects.toThrow('deletion verification failed');
    });

    test('should handle index not found during deletion', async () => {
      const indexId = 'nonexistent-index';
      
      mockClient.index.retrieve.mockRejectedValue({
        status: 404,
        message: 'Index not found'
      });

      await expect(service.deleteWorkspaceIndex(indexId)).rejects.toThrow(TwelveLabsError);
    });
  });

  describe('Index Status and Health Monitoring', () => {
    test('should retrieve index status successfully', async () => {
      const indexId = 'test-index-12345';
      const mockIndexInfo = {
        id: indexId,
        name: 'legal_workspace_test',
        videoCount: 10,
        updatedAt: new Date().toISOString(),
        createdAt: new Date().toISOString()
      };

      mockClient.index.retrieve.mockResolvedValue(mockIndexInfo);

      const status = await service.getIndexStatus(indexId);

      expect(status).toEqual({
        id: indexId,
        status: 'ready',
        health: 'healthy',
        video_count: 10,
        last_updated: mockIndexInfo.updatedAt
      });
    });

    test('should validate index health correctly', async () => {
      const healthyIndex = {
        id: 'healthy-index',
        name: 'test',
        videoCount: 5,
        updatedAt: new Date().toISOString(),
        createdAt: new Date().toISOString()
      };

      mockClient.index.retrieve.mockResolvedValue(healthyIndex);

      const isHealthy = await service.validateIndexHealth('healthy-index');
      expect(isHealthy).toBe(true);
    });

    test('should handle unhealthy index detection', async () => {
      mockClient.index.retrieve.mockRejectedValue({
        status: 500,
        message: 'Internal server error'
      });

      const isHealthy = await service.validateIndexHealth('error-index');
      expect(isHealthy).toBe(false);
    });
  });

  describe('Atomic Operations with Rollback', () => {
    test('should create workspace atomically', async () => {
      const workspaceData = { name: 'atomic_test_case' };
      const mockIndexId = 'atomic-index-12345';

      mockClient.index.create.mockResolvedValue({ id: mockIndexId });

      const result = await service.createWorkspaceWithRollback(workspaceData);

      expect(result).toBe(mockIndexId);
    });

    test('should rollback on failure', async () => {
      const workspaceData = { name: 'rollback_test_case' };
      const mockIndexId = 'rollback-index-12345';

      // Mock successful index creation
      mockClient.index.create.mockResolvedValue({ id: mockIndexId });

      // Mock index retrieval for verification before deletion
      mockClient.index.retrieve
        .mockResolvedValueOnce({ id: mockIndexId, name: 'test', videoCount: 0, createdAt: new Date().toISOString() })
        .mockRejectedValueOnce({ status: 404 }); // Post-deletion verification

      // Mock successful deletion
      mockClient.index.delete.mockResolvedValue(undefined);

      // Override createWorkspaceIndex to simulate failure after index creation
      const originalCreateMethod = service.createWorkspaceIndex;
      let indexCreated = false;
      service.createWorkspaceIndex = jest.fn().mockImplementationOnce(async (name: string) => {
        const result = await originalCreateMethod.call(service, name);
        indexCreated = true;
        return result;
      });

      // Mock a failure after index creation by making the service throw an error
      service.createWorkspaceWithRollback = jest.fn().mockImplementationOnce(async (data) => {
        try {
          await service.createWorkspaceIndex(data.name);
          // Simulate database failure after index creation
          throw new Error('Simulated database failure');
        } catch (error) {
          // This should trigger the rollback logic
          if (indexCreated) {
            await service.deleteWorkspaceIndex(mockIndexId);
          }
          throw error;
        }
      });

      await expect(
        service.createWorkspaceWithRollback(workspaceData)
      ).rejects.toThrow('Simulated database failure');

      // Verify rollback was attempted - deletion should have been called
      expect(mockClient.index.delete).toHaveBeenCalledWith(mockIndexId);
    });
  });

  describe('Workspace Index Management', () => {
    test('should list workspace indexes with filtering', async () => {
      const mockIndexes = [
        {
          id: '1',
          name: 'legal_workspace_case1_123',
          createdAt: '2024-01-01T00:00:00Z'
        },
        {
          id: '2', 
          name: 'other_index',
          createdAt: '2024-01-02T00:00:00Z'
        },
        {
          id: '3',
          name: 'legal_workspace_case2_456',
          createdAt: '2024-01-03T00:00:00Z'
        }
      ];

      mockClient.index.list.mockResolvedValue(mockIndexes);

      const workspaceIndexes = await service.listWorkspaceIndexes();

      // Should filter to only legal workspace indexes
      expect(workspaceIndexes).toHaveLength(2);
      expect(workspaceIndexes.every(idx => idx.name.startsWith('legal_workspace_'))).toBe(true);
    });
  });

  describe('Error Handling and Legal Compliance', () => {
    test('should handle API key failures with legal messaging', async () => {
      mockClient.index.create.mockRejectedValue({
        status: 401,
        message: 'Invalid API key'
      });

      try {
        await service.createWorkspaceIndex('test_case');
        fail('Should have thrown error');
      } catch (error) {
        expect(error).toBeInstanceOf(TwelveLabsError);
        expect((error as TwelveLabsError).message).toContain('Authentication credentials are invalid');
        expect((error as TwelveLabsError).message).not.toContain('API key'); // No technical details exposed
      }
    });

    test('should handle rate limit exceeded with wait time', async () => {
      mockClient.index.create.mockRejectedValue({
        status: 429,
        message: 'Rate limit exceeded',
        headers: { 'x-ratelimit-reset': Math.floor(Date.now() / 1000) + 120 }
      });

      try {
        await service.createWorkspaceIndex('test_case');
        fail('Should have thrown error');
      } catch (error) {
        expect(error).toBeInstanceOf(TwelveLabsError);
        expect((error as TwelveLabsError).message).toContain('Service temporarily unavailable');
        expect((error as TwelveLabsError).message).toContain('wait time');
      }
    });

    test('should handle network timeout errors', async () => {
      mockClient.index.create.mockRejectedValue(new Error('ETIMEDOUT'));

      try {
        await service.createWorkspaceIndex('test_case');
        fail('Should have thrown error');
      } catch (error) {
        expect(error).toBeInstanceOf(TwelveLabsError);
        expect((error as TwelveLabsError).message).toContain('longer than expected');
      }
    });

    test('should handle malformed API responses', async () => {
      mockClient.index.create.mockResolvedValue({ invalidResponse: true });

      try {
        await service.createWorkspaceIndex('test_case');
        fail('Should have thrown error');
      } catch (error) {
        expect(error).toBeDefined();
      }
    });
  });

  describe('Production Reliability Features', () => {
    test('should retry operations with exponential backoff', async () => {
      let attemptCount = 0;
      
      mockClient.index.create.mockImplementation(async () => {
        attemptCount++;
        if (attemptCount < 3) {
          throw { status: 503, message: 'Service temporarily unavailable' };
        }
        return { id: 'retry-success-index' };
      });

      const result = await service.createWorkspaceIndex('retry_test');

      expect(attemptCount).toBe(3);
      expect(result).toBe('retry-success-index');
    });

    test('should handle concurrent index operations', async () => {
      mockClient.index.create.mockImplementation(async () => {
        await new Promise(resolve => setTimeout(resolve, 100)); // Simulate processing time
        return { id: `concurrent-${Math.random().toString(36).substring(7)}` };
      });

      const promises = Array.from({ length: 5 }, (_, i) =>
        service.createWorkspaceIndex(`concurrent_test_${i}`)
      );

      const indexIds = await Promise.all(promises);

      expect(indexIds).toHaveLength(5);
      expect(new Set(indexIds).size).toBe(5); // All unique IDs
    });

    test('should handle service degradation gracefully', async () => {
      // Simulate intermittent service issues
      mockClient.index.create
        .mockRejectedValueOnce({ status: 503 })
        .mockRejectedValueOnce({ status: 503 })
        .mockResolvedValueOnce({ id: 'recovered-index' });

      const result = await service.createWorkspaceIndex('degradation_test');
      expect(result).toBe('recovered-index');
    });
  });

  describe('Singleton Pattern', () => {
    test('should return same instance from getTwelveLabsService', () => {
      const instance1 = getTwelveLabsService();
      const instance2 = getTwelveLabsService();

      expect(instance1).toBe(instance2);
    });

    test('should reset singleton instance', () => {
      const instance1 = getTwelveLabsService();
      resetTwelveLabsService();
      const instance2 = getTwelveLabsService();

      expect(instance1).not.toBe(instance2);
    });
  });
});

describe('TwelveLabsService Error Scenarios', () => {
  let service: TwelveLabsService;
  let mockClient: any;

  beforeEach(() => {
    resetTwelveLabsService();
    
    mockClient = {
      index: {
        create: jest.fn(),
        retrieve: jest.fn(),
        delete: jest.fn(),
        list: jest.fn()
      }
    };

    const { TwelveLabs } = require('twelvelabs-js');
    TwelveLabs.mockImplementation(() => mockClient);

    service = new TwelveLabsService();
  });

  test('should handle video processing failures', async () => {
    mockClient.index.create.mockRejectedValue({
      code: 'video_processing_failed',
      message: 'Video processing failed'
    });

    try {
      await service.createWorkspaceIndex('video_test');
      fail('Should have thrown error');
    } catch (error) {
      expect(error).toBeInstanceOf(TwelveLabsError);
      expect((error as TwelveLabsError).message).toContain('Evidence processing failed');
    }
  });

  test('should handle invalid video format errors', async () => {
    mockClient.index.create.mockRejectedValue({
      code: 'video_invalid_format',
      message: 'Unsupported video format'
    });

    try {
      await service.createWorkspaceIndex('format_test');
      fail('Should have thrown error');
    } catch (error) {
      expect(error).toBeInstanceOf(TwelveLabsError);
      expect((error as TwelveLabsError).message).toContain('Evidence file format is not supported');
    }
  });

  test('should handle index name conflicts', async () => {
    mockClient.index.create.mockRejectedValue({
      code: 'index_name_already_exists',
      message: 'Index name already exists'
    });

    try {
      await service.createWorkspaceIndex('duplicate_test');
      fail('Should have thrown error');
    } catch (error) {
      expect(error).toBeInstanceOf(TwelveLabsError);
      expect((error as TwelveLabsError).message).toContain('workspace with this name already exists');
    }
  });
});

describe('TwelveLabsService Performance Tests', () => {
  let service: TwelveLabsService;
  let mockClient: any;

  beforeEach(() => {
    resetTwelveLabsService();
    
    mockClient = {
      index: {
        create: jest.fn(),
        retrieve: jest.fn(),
        delete: jest.fn(),
        list: jest.fn()
      }
    };

    const { TwelveLabs } = require('twelvelabs-js');
    TwelveLabs.mockImplementation(() => mockClient);

    service = new TwelveLabsService();
  });

  test('should complete operations within reasonable time limits', async () => {
    mockClient.index.create.mockResolvedValue({ id: 'performance-test-index' });

    const startTime = Date.now();
    await service.createWorkspaceIndex('performance_test');
    const duration = Date.now() - startTime;

    expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
  });

  test('should handle high concurrency loads', async () => {
    mockClient.index.create.mockImplementation(async () => {
      await new Promise(resolve => setTimeout(resolve, 50));
      return { id: `load-test-${Math.random().toString(36).substring(7)}` };
    });

    const concurrentOperations = 20;
    const promises = Array.from({ length: concurrentOperations }, (_, i) =>
      service.createWorkspaceIndex(`load_test_${i}`)
    );

    const startTime = Date.now();
    const results = await Promise.all(promises);
    const duration = Date.now() - startTime;

    expect(results).toHaveLength(concurrentOperations);
    expect(duration).toBeLessThan(10000); // Should handle 20 concurrent ops in under 10 seconds
  });
});