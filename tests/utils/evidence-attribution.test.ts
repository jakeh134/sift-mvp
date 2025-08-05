/**
 * Evidence Attribution Utility Tests - CES-002 Implementation
 * 
 * Tests for video_id to evidence file mapping with legal chain of custody
 * and attorney-client privilege isolation.
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import {
  EvidenceAttributionService,
  createEvidenceAttributionService,
  resetEvidenceAttributionService,
  calculateOriginalTimestamp,
  formatEvidenceSourceName,
  groupAttributionsByOriginalFile,
  EvidenceAttributionResult
} from '../../src/utils/evidence-attribution';

// Mock dependencies
jest.mock('../../src/config/supabase');
jest.mock('../../src/utils/aiErrorHandler');

describe('EvidenceAttributionService', () => {
  let service: EvidenceAttributionService;
  let mockSupabase: any;

  const mockEvidenceFile = {
    id: 'evidence-123',
    original_evidence_name: 'bodycam_arrest_2025.mp4',
    evidence_type: 'video',
    twelve_labs_video_id: 'vid-abc123',
    twelve_labs_index_id: 'idx-789',
    workspace_id: 'ws-123',
    is_chunk: false,
    chunk_index: null,
    chunk_start_seconds: null,
    chunk_end_seconds: null,
    parent_evidence_id: null,
    uploaded_by: 'officer-smith',
    created_at: '2025-01-05T10:00:00Z',
    updated_at: '2025-01-05T11:00:00Z',
    file_size: 1024000,
    duration_seconds: 1800,
    processing_status: 'ready',
    chain_of_custody: 'Evidence ID: E-2025-001'
  };

  const mockChunkedEvidenceFile = {
    ...mockEvidenceFile,
    id: 'evidence-chunk-456',
    original_evidence_name: 'long_interview_2025.mp4',
    twelve_labs_video_id: 'vid-chunk-def456',
    is_chunk: true,
    chunk_index: 2,
    chunk_start_seconds: 3600,
    chunk_end_seconds: 5400,
    parent_evidence_id: 'evidence-parent-789'
  };

  beforeEach(() => {
    resetEvidenceAttributionService();
    service = createEvidenceAttributionService();

    // Mock Supabase
    mockSupabase = {
      from: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis()
    };

    // Mock successful responses by default
    mockSupabase.single.mockResolvedValue({
      data: mockEvidenceFile,
      error: null
    });

    jest.clearAllMocks();
  });

  afterEach(() => {
    resetEvidenceAttributionService();
  });

  describe('Single Evidence Attribution', () => {
    it('should get evidence attribution for original file', async () => {
      const result = await service.getEvidenceAttribution('vid-abc123', 'ws-123');

      expect(result).toMatchObject({
        evidenceId: 'evidence-123',
        originalFilename: 'bodycam_arrest_2025.mp4',
        evidenceType: 'video',
        videoId: 'vid-abc123',
        workspaceId: 'ws-123',
        isChunk: false,
        uploadedBy: 'officer-smith',
        chainOfCustody: 'Evidence ID: E-2025-001'
      });

      // Verify database query with workspace isolation
      expect(mockSupabase.from).toHaveBeenCalledWith('evidence_files');
      expect(mockSupabase.eq).toHaveBeenCalledWith('twelve_labs_video_id', 'vid-abc123');
      expect(mockSupabase.eq).toHaveBeenCalledWith('workspace_id', 'ws-123');
    });

    it('should get evidence attribution for chunked file', async () => {
      mockSupabase.single.mockResolvedValue({
        data: mockChunkedEvidenceFile,
        error: null
      });

      const result = await service.getEvidenceAttribution('vid-chunk-def456', 'ws-123');

      expect(result).toMatchObject({
        evidenceId: 'evidence-chunk-456',
        originalFilename: 'long_interview_2025.mp4',
        isChunk: true,
        chunkIndex: 2,
        chunkStartSeconds: 3600,
        chunkEndSeconds: 5400,
        parentEvidenceId: 'evidence-parent-789',
        originalStartTime: 3600,
        originalEndTime: 5400
      });
    });

    it('should throw error when evidence not found', async () => {
      mockSupabase.single.mockResolvedValue({
        data: null,
        error: { message: 'No rows returned' }
      });

      await expect(
        service.getEvidenceAttribution('vid-nonexistent', 'ws-123')
      ).rejects.toThrow('Evidence file not found for video_id vid-nonexistent in workspace ws-123');
    });

    it('should throw error for cross-workspace access attempt', async () => {
      mockSupabase.single.mockResolvedValue({
        data: null,
        error: { message: 'No rows returned' }
      });

      await expect(
        service.getEvidenceAttribution('vid-abc123', 'ws-different')
      ).rejects.toThrow('Evidence file not found for video_id vid-abc123 in workspace ws-different');
    });

    it('should handle database errors', async () => {
      mockSupabase.single.mockResolvedValue({
        data: null,
        error: { message: 'Database connection failed' }
      });

      await expect(
        service.getEvidenceAttribution('vid-abc123', 'ws-123')
      ).rejects.toThrow();
    });
  });

  describe('Batch Evidence Attribution', () => {
    const videoIds = ['vid-abc123', 'vid-chunk-def456', 'vid-nonexistent'];

    it('should process batch attribution successfully', async () => {
      // Mock responses for different video IDs
      mockSupabase.single
        .mockResolvedValueOnce({ data: mockEvidenceFile, error: null })
        .mockResolvedValueOnce({ data: mockChunkedEvidenceFile, error: null })
        .mockResolvedValueOnce({ data: null, error: { message: 'Not found' } });

      const result = await service.getBatchEvidenceAttribution(videoIds, 'ws-123');

      expect(result.summary).toMatchObject({
        totalRequested: 3,
        successfulCount: 2,
        failedCount: 1,
        chunkCount: 1,
        originalFileCount: 1
      });

      expect(result.successful).toHaveLength(2);
      expect(result.failed).toHaveLength(1);
      expect(result.failed[0]).toMatchObject({
        videoId: 'vid-nonexistent',
        error: expect.stringContaining('Evidence file not found')
      });
    });

    it('should handle all failures gracefully', async () => {
      mockSupabase.single.mockResolvedValue({
        data: null,
        error: { message: 'Not found' }
      });

      const result = await service.getBatchEvidenceAttribution(videoIds, 'ws-123');

      expect(result.summary).toMatchObject({
        totalRequested: 3,
        successfulCount: 0,
        failedCount: 3
      });

      expect(result.successful).toHaveLength(0);
      expect(result.failed).toHaveLength(3);
    });

    it('should process empty array correctly', async () => {
      const result = await service.getBatchEvidenceAttribution([], 'ws-123');

      expect(result.summary).toMatchObject({
        totalRequested: 0,
        successfulCount: 0,
        failedCount: 0
      });
    });
  });

  describe('Workspace Evidence Files', () => {
    const mockWorkspaceFiles = [
      mockEvidenceFile,
      { ...mockEvidenceFile, id: 'evidence-456', twelve_labs_video_id: 'vid-456' },
      mockChunkedEvidenceFile
    ];

    it('should get all evidence files for workspace', async () => {
      mockSupabase.order.mockResolvedValue({
        data: mockWorkspaceFiles,
        error: null
      });

      const result = await service.getWorkspaceEvidenceFiles('ws-123');

      expect(result).toHaveLength(3);
      expect(result[0]).toMatchObject({
        id: 'evidence-123',
        workspace_id: 'ws-123',
        processing_status: 'ready'
      });

      // Verify query filters
      expect(mockSupabase.eq).toHaveBeenCalledWith('workspace_id', 'ws-123');
      expect(mockSupabase.eq).toHaveBeenCalledWith('processing_status', 'ready');
      expect(mockSupabase.order).toHaveBeenCalledWith('created_at', { ascending: true });
    });

    it('should handle empty workspace', async () => {
      mockSupabase.order.mockResolvedValue({
        data: [],
        error: null
      });

      const result = await service.getWorkspaceEvidenceFiles('ws-123');

      expect(result).toEqual([]);
    });

    it('should handle database errors for workspace query', async () => {
      mockSupabase.order.mockResolvedValue({
        data: null,
        error: { message: 'Database error' }
      });

      await expect(
        service.getWorkspaceEvidenceFiles('ws-123')
      ).rejects.toThrow('Failed to get workspace evidence files');
    });
  });

  describe('Video ID Access Validation', () => {
    it('should validate video_id access for workspace', async () => {
      mockSupabase.single.mockResolvedValue({
        data: { id: 'evidence-123' },
        error: null
      });

      const result = await service.validateVideoIdAccess('vid-abc123', 'ws-123');

      expect(result).toBe(true);
      expect(mockSupabase.eq).toHaveBeenCalledWith('twelve_labs_video_id', 'vid-abc123');
      expect(mockSupabase.eq).toHaveBeenCalledWith('workspace_id', 'ws-123');
    });

    it('should reject invalid video_id for workspace', async () => {
      mockSupabase.single.mockResolvedValue({
        data: null,
        error: { message: 'Not found' }
      });

      const result = await service.validateVideoIdAccess('vid-invalid', 'ws-123');

      expect(result).toBe(false);
    });

    it('should reject cross-workspace access', async () => {
      mockSupabase.single.mockResolvedValue({
        data: null,
        error: null
      });

      const result = await service.validateVideoIdAccess('vid-abc123', 'ws-different');

      expect(result).toBe(false);
    });

    it('should handle validation errors gracefully', async () => {
      mockSupabase.single.mockRejectedValue(new Error('Database error'));

      const result = await service.validateVideoIdAccess('vid-abc123', 'ws-123');

      expect(result).toBe(false);
    });
  });

  describe('Timeline Calculations', () => {
    it('should calculate original timestamps for non-chunked evidence', () => {
      const attribution: EvidenceAttributionResult = {
        evidenceId: 'evidence-123',
        originalFilename: 'video.mp4',
        evidenceType: 'video',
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

      const originalTimestamp = calculateOriginalTimestamp(120.5, attribution);
      expect(originalTimestamp).toBe(120.5);
    });

    it('should calculate original timestamps for chunked evidence', () => {
      const attribution: EvidenceAttributionResult = {
        evidenceId: 'evidence-chunk-456',
        originalFilename: 'long_video.mp4',
        evidenceType: 'video',
        videoId: 'vid-chunk-456',
        indexId: 'idx-123',
        workspaceId: 'ws-123',
        isChunk: true,
        chunkStartSeconds: 3600,
        uploadedBy: 'user',
        processedAt: '2025-01-05T10:00:00Z',
        chainOfCustody: 'E-002',
        originalStartTime: 3600,
        originalEndTime: 5400
      };

      const originalTimestamp = calculateOriginalTimestamp(120.5, attribution);
      expect(originalTimestamp).toBe(3720.5); // 3600 + 120.5
    });
  });

  describe('Evidence Source Name Formatting', () => {
    it('should format original file names', () => {
      const attribution: EvidenceAttributionResult = {
        evidenceId: 'evidence-123',
        originalFilename: 'bodycam_arrest.mp4',
        evidenceType: 'video',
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

      const formatted = formatEvidenceSourceName(attribution);
      expect(formatted).toBe('bodycam_arrest.mp4');
    });

    it('should format chunked file names', () => {
      const attribution: EvidenceAttributionResult = {
        evidenceId: 'evidence-chunk-456',
        originalFilename: 'long_interview.mp4',
        evidenceType: 'video',
        videoId: 'vid-chunk-456',
        indexId: 'idx-123',
        workspaceId: 'ws-123',
        isChunk: true,
        chunkIndex: 2,
        uploadedBy: 'user',
        processedAt: '2025-01-05T10:00:00Z',
        chainOfCustody: 'E-002',
        originalStartTime: 3600,
        originalEndTime: 5400
      };

      const formatted = formatEvidenceSourceName(attribution);
      expect(formatted).toBe('long_interview.mp4 (Part 3)'); // chunkIndex 2 = Part 3
    });

    it('should handle missing chunk index', () => {
      const attribution: EvidenceAttributionResult = {
        evidenceId: 'evidence-chunk-456',
        originalFilename: 'video.mp4',
        evidenceType: 'video',
        videoId: 'vid-chunk-456',
        indexId: 'idx-123',
        workspaceId: 'ws-123',
        isChunk: true,
        uploadedBy: 'user',
        processedAt: '2025-01-05T10:00:00Z',
        chainOfCustody: 'E-002',
        originalStartTime: 0,
        originalEndTime: 1800
      };

      const formatted = formatEvidenceSourceName(attribution);
      expect(formatted).toBe('video.mp4 (Part 1)'); // Default to Part 1
    });
  });

  describe('Grouping by Original File', () => {
    it('should group attributions by original filename', () => {
      const attributions: EvidenceAttributionResult[] = [
        {
          evidenceId: 'evidence-1',
          originalFilename: 'video1.mp4',
          evidenceType: 'video',
          videoId: 'vid-1',
          indexId: 'idx-123',
          workspaceId: 'ws-123',
          isChunk: false,
          uploadedBy: 'user',
          processedAt: '2025-01-05T10:00:00Z',
          chainOfCustody: 'E-001',
          originalStartTime: 0,
          originalEndTime: 1800
        },
        {
          evidenceId: 'evidence-2',
          originalFilename: 'video1.mp4',
          evidenceType: 'video',
          videoId: 'vid-2',
          indexId: 'idx-123',
          workspaceId: 'ws-123',
          isChunk: true,
          chunkIndex: 1,
          uploadedBy: 'user',
          processedAt: '2025-01-05T10:00:00Z',
          chainOfCustody: 'E-001',
          originalStartTime: 1800,
          originalEndTime: 3600
        },
        {
          evidenceId: 'evidence-3',
          originalFilename: 'video2.mp4',
          evidenceType: 'video',
          videoId: 'vid-3',
          indexId: 'idx-123',
          workspaceId: 'ws-123',
          isChunk: false,
          uploadedBy: 'user',
          processedAt: '2025-01-05T10:00:00Z',
          chainOfCustody: 'E-002',
          originalStartTime: 0,
          originalEndTime: 900
        }
      ];

      const grouped = groupAttributionsByOriginalFile(attributions);

      expect(grouped.size).toBe(2);
      expect(grouped.get('video1.mp4')).toHaveLength(2);
      expect(grouped.get('video2.mp4')).toHaveLength(1);
    });

    it('should handle empty attribution array', () => {
      const grouped = groupAttributionsByOriginalFile([]);
      expect(grouped.size).toBe(0);
    });
  });

  describe('Attorney-Client Privilege Enforcement', () => {
    it('should always include workspace_id in database queries', async () => {
      await service.getEvidenceAttribution('vid-abc123', 'ws-123');

      // Verify workspace isolation is enforced
      expect(mockSupabase.eq).toHaveBeenCalledWith('workspace_id', 'ws-123');
    });

    it('should prevent cross-workspace evidence access', async () => {
      // Mock evidence exists but in different workspace
      mockSupabase.single.mockResolvedValue({
        data: null,
        error: { message: 'No rows returned' }
      });

      await expect(
        service.getEvidenceAttribution('vid-abc123', 'ws-different')
      ).rejects.toThrow();

      expect(mockSupabase.eq).toHaveBeenCalledWith('workspace_id', 'ws-different');
    });

    it('should enforce workspace isolation in batch operations', async () => {
      const videoIds = ['vid-1', 'vid-2'];
      
      mockSupabase.single.mockResolvedValue({
        data: null,
        error: { message: 'Not found' }
      });

      await service.getBatchEvidenceAttribution(videoIds, 'ws-123');

      // Each video ID lookup should include workspace filter
      expect(mockSupabase.eq).toHaveBeenCalledWith('workspace_id', 'ws-123');
      expect(mockSupabase.eq).toHaveBeenCalledTimes(4); // 2 for video_id, 2 for workspace_id
    });
  });
});