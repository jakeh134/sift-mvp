/**
 * CES-002 Final Verification Test
 * 
 * Simple test to verify the core CES-002 implementation works
 */

import { describe, it, expect, beforeAll } from '@jest/globals';

// Mock environment
process.env.TWELVE_LABS_API_KEY = 'tlk_test_key_12345';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_ANON_KEY = 'test-anon-key';

describe('CES-002 Final Verification', () => {
  beforeAll(() => {
    // Mock console to avoid noise
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('should successfully import all CES-002 services', async () => {
    // Test that all services can be imported without compilation errors
    const searchService = await import('../src/services/twelveLabsSearchService');
    const attributionService = await import('../src/utils/evidence-attribution');
    const queryOptimizer = await import('../src/utils/legal-query-optimizer');

    expect(searchService).toBeDefined();
    expect(attributionService).toBeDefined();
    expect(queryOptimizer).toBeDefined();
  });

  it('should create service instances successfully', async () => {
    const { createTwelveLabsSearchService } = await import('../src/services/twelveLabsSearchService');
    const { createEvidenceAttributionService } = await import('../src/utils/evidence-attribution');
    const { createLegalQueryOptimizer } = await import('../src/utils/legal-query-optimizer');

    expect(() => createTwelveLabsSearchService()).not.toThrow();
    expect(() => createEvidenceAttributionService()).not.toThrow();
    expect(() => createLegalQueryOptimizer()).not.toThrow();
  });

  it('should optimize legal queries', async () => {
    const { createLegalQueryOptimizer } = await import('../src/utils/legal-query-optimizer');
    const optimizer = createLegalQueryOptimizer();

    const result = optimizer.optimizeQuery('miranda rights');
    
    expect(result.originalQuery).toBe('miranda rights');
    expect(result.optimizedQuery).toContain('miranda');
    expect(result.expansions.length).toBeGreaterThan(0);
  });

  it('should provide utility functions', async () => {
    const { calculateOriginalTimestamp, formatEvidenceSourceName } = await import('../src/utils/evidence-attribution');
    const { containsLegalTerminology } = await import('../src/utils/legal-query-optimizer');

    // Test utility functions
    expect(containsLegalTerminology('miranda rights')).toBe(true);
    expect(containsLegalTerminology('random text')).toBe(false);

    // Test timestamp calculation
    const attribution = {
      evidenceId: 'test',
      originalFilename: 'test.mp4',
      evidenceType: 'video' as const,
      videoId: 'vid-123',
      indexId: 'idx-123',
      workspaceId: 'ws-123',
      isChunk: false,
      uploadedBy: 'user',
      processedAt: '2025-01-05T10:00:00Z',
      chainOfCustody: 'E-001',
      originalStartTime: 0,
      originalEndTime: 1800
    };

    expect(calculateOriginalTimestamp(120, attribution)).toBe(120);
    expect(formatEvidenceSourceName(attribution)).toBe('test.mp4');
  });
});