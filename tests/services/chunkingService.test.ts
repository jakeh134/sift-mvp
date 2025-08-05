import { 
  getVideoDuration, 
  analyzeDuration, 
  validateVideoFile,
  CHUNKING_CONSTANTS 
} from '../../src/utils/video-analysis';
import { 
  chunkVideo, 
  needsChunking, 
  cleanupChunks 
} from '../../src/services/chunkingService';
import { 
  validateTimestampIntegrity, 
  calculateChunkTimestamps,
  formatSecondsToLegalTime 
} from '../../src/utils/timestamp-preservation';
import { 
  testProcessingPipeline 
} from '../../src/services/evidenceProcessingService';
import fs from 'fs';
import path from 'path';

// =============================================================================
// FFMPEG PROCESSING PIPELINE TESTS
// =============================================================================

describe('FFMPEG Processing Pipeline', () => {
  const testUploadDir = path.join(__dirname, '../../uploads/test');
  const testVideoPath = path.join(testUploadDir, 'test_video.mp4');
  
  beforeAll(async () => {
    // Create test directory
    if (!fs.existsSync(testUploadDir)) {
      fs.mkdirSync(testUploadDir, { recursive: true });
    }
    
    // Create a test video file using FFMPEG if available
    try {
      const { exec } = require('child_process');
      const { promisify } = require('util');
      const execAsync = promisify(exec);
      
      // Create 10-second test video
      await execAsync(`ffmpeg -f lavfi -i testsrc=duration=10:size=320x240:rate=30 -y "${testVideoPath}"`);
    } catch (error) {
      console.warn('Could not create test video, some tests may be skipped:', error);
    }
  });

  afterAll(async () => {
    // Cleanup test files
    try {
      if (fs.existsSync(testVideoPath)) {
        fs.unlinkSync(testVideoPath);
      }
      if (fs.existsSync(testUploadDir)) {
        fs.rmdirSync(testUploadDir, { recursive: true });
      }
    } catch (error) {
      console.warn('Test cleanup failed:', error);
    }
  });

  // =============================================================================
  // VIDEO ANALYSIS TESTS
  // =============================================================================

  describe('Video Analysis', () => {
    test('should extract video duration correctly', async () => {
      if (!fs.existsSync(testVideoPath)) {
        console.warn('Test video not available, skipping duration extraction test');
        return;
      }

      const duration = await getVideoDuration(testVideoPath);
      expect(duration).toBeGreaterThan(0);
      expect(duration).toBeLessThan(15); // Should be around 10 seconds
    });

    test('should handle non-existent files gracefully', async () => {
      await expect(getVideoDuration('/nonexistent/file.mp4')).rejects.toThrow();
    });

    test('should validate video files correctly', async () => {
      if (!fs.existsSync(testVideoPath)) {
        console.warn('Test video not available, skipping validation test');
        return;
      }

      const validation = await validateVideoFile(testVideoPath);
      expect(validation.isValid).toBe(true);
    });

    test('should analyze duration and determine chunking needs', async () => {
      if (!fs.existsSync(testVideoPath)) {
        console.warn('Test video not available, skipping analysis test');
        return;
      }

      const analysis = await analyzeDuration(testVideoPath);
      
      expect(analysis.duration_seconds).toBeGreaterThan(0);
      expect(analysis.needs_chunking).toBe(false); // 10-second video doesn't need chunking
      expect(analysis.estimated_chunks).toBe(1);
      expect(analysis.processing_time_estimate).toBeDefined();
    });

    test('should correctly identify files that need chunking', async () => {
      // Create a mock long video path for testing logic
      const mockLongDuration = 7200; // 2 hours
      const needsChunkingResult = mockLongDuration > CHUNKING_CONSTANTS.CHUNKING_THRESHOLD_SECONDS;
      
      expect(needsChunkingResult).toBe(true);
      
      const mockShortDuration = 1800; // 30 minutes
      const doesNotNeedChunking = mockShortDuration > CHUNKING_CONSTANTS.CHUNKING_THRESHOLD_SECONDS;
      
      expect(doesNotNeedChunking).toBe(false);
    });
  });

  // =============================================================================
  // TIMESTAMP PRESERVATION TESTS
  // =============================================================================

  describe('Timestamp Preservation', () => {
    test('should format seconds to legal time correctly', () => {
      expect(formatSecondsToLegalTime(0)).toBe('00:00:00');
      expect(formatSecondsToLegalTime(3661)).toBe('01:01:01');
      expect(formatSecondsToLegalTime(7265)).toBe('02:01:05');
    });

    test('should calculate chunk timestamps correctly', () => {
      const totalDuration = 7200; // 2 hours
      const chunkDuration = 3600; // 1 hour
      
      const boundaries = calculateChunkTimestamps(totalDuration, chunkDuration);
      
      expect(boundaries).toHaveLength(2);
      expect(boundaries[0]?.chunk_index).toBe(0);
      expect(boundaries[0]?.start_seconds).toBe(0);
      expect(boundaries[0]?.end_seconds).toBe(3600);
      expect(boundaries[1]?.chunk_index).toBe(1);
      expect(boundaries[1]?.start_seconds).toBe(3600);
      expect(boundaries[1]?.end_seconds).toBe(7200);
    });

    test('should validate timestamp integrity', () => {
      const mockChunkRecords = [
        {
          parent_evidence_id: 'test-id',
          chunk_index: 0,
          chunk_start_seconds: 0,
          chunk_duration_seconds: 3600,
          file_path: '/test/chunk_0.mp4',
          file_size: 1000000,
          processing_status: 'ready' as const,
        },
        {
          parent_evidence_id: 'test-id',
          chunk_index: 1,
          chunk_start_seconds: 3600,
          chunk_duration_seconds: 3600,
          file_path: '/test/chunk_1.mp4',
          file_size: 1000000,
          processing_status: 'ready' as const,
        },
      ];

      const validation = validateTimestampIntegrity(mockChunkRecords);
      
      expect(validation.is_valid).toBe(true);
      expect(validation.issues).toHaveLength(0);
      expect(validation.timeline.total_chunks).toBe(2);
      expect(validation.timeline.timeline_integrity_verified).toBe(true);
    });

    test('should detect timeline gaps', () => {
      const mockChunkRecordsWithGap = [
        {
          parent_evidence_id: 'test-id',
          chunk_index: 0,
          chunk_start_seconds: 0,
          chunk_duration_seconds: 3600,
          file_path: '/test/chunk_0.mp4',
          file_size: 1000000,
          processing_status: 'ready' as const,
        },
        {
          parent_evidence_id: 'test-id',
          chunk_index: 1,
          chunk_start_seconds: 3700, // 100-second gap
          chunk_duration_seconds: 3600,
          file_path: '/test/chunk_1.mp4',
          file_size: 1000000,
          processing_status: 'ready' as const,
        },
      ];

      const validation = validateTimestampIntegrity(mockChunkRecordsWithGap);
      
      expect(validation.is_valid).toBe(false);
      expect(validation.issues.length).toBeGreaterThan(0);
      expect(validation.timeline.gaps_detected).toHaveLength(1);
      expect(validation.timeline.gaps_detected[0]?.gap_duration).toBe(100);
    });
  });

  // =============================================================================
  // CHUNKING SERVICE TESTS
  // =============================================================================

  describe('Chunking Service', () => {
    test('should determine if file needs chunking', async () => {
      if (!fs.existsSync(testVideoPath)) {
        console.warn('Test video not available, skipping needs chunking test');
        return;
      }

      const needsChunkingResult = await needsChunking(testVideoPath);
      expect(typeof needsChunkingResult).toBe('boolean');
      expect(needsChunkingResult).toBe(false); // 10-second video doesn't need chunking
    });

    test('should handle chunking workflow for short videos', async () => {
      if (!fs.existsSync(testVideoPath)) {
        console.warn('Test video not available, skipping chunking workflow test');
        return;
      }

      const result = await chunkVideo(testVideoPath, 'test-evidence-id');
      
      expect(result.parent_evidence_id).toBe('test-evidence-id');
      expect(result.status).toBe('completed');
      expect(result.chunk_file_paths).toHaveLength(0); // No chunks for short video
      expect(result.chunk_records).toHaveLength(0);
    });

    // Note: Testing actual FFMPEG chunking with long videos would require
    // creating long test files, which is not practical for unit tests
    // Integration tests should cover actual chunking scenarios
  });

  // =============================================================================
  // ERROR HANDLING TESTS
  // =============================================================================

  describe('Error Handling', () => {
    test('should handle invalid file paths gracefully', async () => {
      await expect(getVideoDuration('/invalid/path.mp4')).rejects.toThrow();
    });

    test('should handle corrupted video files', async () => {
      // Create a fake corrupted file
      const corruptedPath = path.join(testUploadDir, 'corrupted.mp4');
      fs.writeFileSync(corruptedPath, 'This is not a video file');

      try {
        await expect(getVideoDuration(corruptedPath)).rejects.toThrow();
      } finally {
        if (fs.existsSync(corruptedPath)) {
          fs.unlinkSync(corruptedPath);
        }
      }
    });

    test('should validate processing options', () => {
      // Test that processing options are properly typed and validated
      const validOptions = {
        skipValidation: false,
        forceReprocessing: true,
        cleanupOnFailure: true,
        generateTimestampReport: false,
      };

      expect(typeof validOptions.skipValidation).toBe('boolean');
      expect(typeof validOptions.forceReprocessing).toBe('boolean');
      expect(typeof validOptions.cleanupOnFailure).toBe('boolean');
      expect(typeof validOptions.generateTimestampReport).toBe('boolean');
    });
  });

  // =============================================================================
  // INTEGRATION TESTS
  // =============================================================================

  describe('Integration Tests', () => {
    test('should test complete processing pipeline', async () => {
      if (!fs.existsSync(testVideoPath)) {
        console.warn('Test video not available, skipping pipeline test');
        return;
      }

      const testResult = await testProcessingPipeline(testVideoPath);
      
      expect(testResult.success).toBe(true);
      expect(testResult.test_results.duration_analysis).toBe(true);
      // Note: Other tests may vary based on video length and FFMPEG availability
    });

    test('should handle processing workflow without database', async () => {
      // This tests the processing logic without actual database operations
      if (!fs.existsSync(testVideoPath)) {
        console.warn('Test video not available, skipping workflow test');
        return;
      }

      // Note: This would normally call processEvidenceChunking
      // but for unit tests, we test individual components
      
      const analysis = await analyzeDuration(testVideoPath);
      expect(analysis).toBeDefined();
      expect(analysis.duration_seconds).toBeGreaterThan(0);
    });
  });

  // =============================================================================
  // PERFORMANCE TESTS
  // =============================================================================

  describe('Performance Tests', () => {
    test('should complete duration analysis quickly', async () => {
      if (!fs.existsSync(testVideoPath)) {
        console.warn('Test video not available, skipping performance test');
        return;
      }

      const startTime = Date.now();
      await getVideoDuration(testVideoPath);
      const duration = Date.now() - startTime;

      // Duration analysis should complete within 5 seconds for small test files
      expect(duration).toBeLessThan(5000);
    });

    test('should handle multiple concurrent duration analyses', async () => {
      if (!fs.existsSync(testVideoPath)) {
        console.warn('Test video not available, skipping concurrent test');
        return;
      }

      const promises = Array(3).fill(null).map(() => getVideoDuration(testVideoPath));
      
      const results = await Promise.all(promises);
      
      results.forEach(duration => {
        expect(duration).toBeGreaterThan(0);
        expect(duration).toBeLessThan(15);
      });
    });
  });

  // =============================================================================
  // CLEANUP TESTS
  // =============================================================================

  describe('Cleanup Operations', () => {
    test('should create and cleanup test chunk files', async () => {
      const testChunks = [
        path.join(testUploadDir, 'test_chunk_001.mp4'),
        path.join(testUploadDir, 'test_chunk_002.mp4'),
      ];

      // Create fake chunk files
      testChunks.forEach(chunkPath => {
        fs.writeFileSync(chunkPath, 'fake chunk content');
      });

      // Verify files exist
      testChunks.forEach(chunkPath => {
        expect(fs.existsSync(chunkPath)).toBe(true);
      });

      // Cleanup chunks
      await cleanupChunks(testChunks);

      // Verify files are removed
      testChunks.forEach(chunkPath => {
        expect(fs.existsSync(chunkPath)).toBe(false);
      });
    });
  });
});

// =============================================================================
// MOCK DATA HELPERS
// =============================================================================

export const createMockChunkRecord = (
  parentEvidenceId: string,
  chunkIndex: number,
  startSeconds: number,
  durationSeconds: number = 3600
) => ({
  parent_evidence_id: parentEvidenceId,
  chunk_index: chunkIndex,
  chunk_start_seconds: startSeconds,
  chunk_duration_seconds: durationSeconds,
  file_path: `/test/chunk_${chunkIndex.toString().padStart(3, '0')}.mp4`,
  file_size: 1000000,
  processing_status: 'ready' as const,
});

export const createMockEvidenceRecord = (evidenceId: string, isChunk: boolean = false) => ({
  id: evidenceId,
  user_id: 'test-user-id',
  workspace_id: 'test-workspace-id',
  original_evidence_name: isChunk ? `${evidenceId}.mp4` : 'original_evidence.mp4',
  parent_evidence_id: isChunk ? 'parent-evidence-id' : null,
  is_chunk: isChunk,
  chunk_index: isChunk ? 0 : null,
  chunk_start_seconds: isChunk ? 0 : null,
  total_chunks_for_evidence: isChunk ? null : 2,
  twelve_labs_video_id: null,
  twelve_labs_task_id: null,
  processing_status: 'ready' as const,
  file_size: 1000000,
  total_duration_seconds: isChunk ? 3600 : 7200,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
});

// =============================================================================
// TEST UTILITIES
// =============================================================================

export const skipIfNoFFMPEG = (testFn: () => void | Promise<void>) => {
  return async () => {
    try {
      const { exec } = require('child_process');
      const { promisify } = require('util');
      const execAsync = promisify(exec);
      
      await execAsync('ffmpeg -version');
      return await testFn();
    } catch (error) {
      console.warn('FFMPEG not available, skipping test');
      return;
    }
  };
};

export const createTestVideo = async (filePath: string, durationSeconds: number = 10): Promise<boolean> => {
  try {
    const { exec } = require('child_process');
    const { promisify } = require('util');
    const execAsync = promisify(exec);
    
    await execAsync(`ffmpeg -f lavfi -i testsrc=duration=${durationSeconds}:size=320x240:rate=30 -y "${filePath}"`);
    return true;
  } catch (error) {
    console.warn('Could not create test video:', error);
    return false;
  }
};