import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';
import { 
  getVideoDuration, 
  analyzeDuration, 
  CHUNKING_CONSTANTS,
  calculateChunkBoundaries 
} from '../utils/video-analysis';

// =============================================================================
// CHUNKING SERVICE - FFMPEG Video Segmentation for Legal Evidence
// =============================================================================

const execAsync = promisify(exec);

/**
 * Interface for chunking operation results
 */
export interface ChunkingResult {
  parent_evidence_id: string;
  chunk_file_paths: string[];
  chunk_records: ChunkRecord[];
  total_processing_time: number;
  status: 'completed' | 'failed' | 'partial';
  error_message?: string;
}

/**
 * Interface for chunk metadata records
 */
export interface ChunkRecord {
  id?: string; // Will be set by database
  parent_evidence_id: string;
  chunk_index: number;
  chunk_start_seconds: number;
  chunk_duration_seconds: number;
  file_path: string;
  file_size: number;
  processing_status: 'pending' | 'ready' | 'failed';
}

/**
 * Interface for chunking operation options
 */
export interface ChunkingOptions {
  outputDirectory?: string;
  chunkDuration?: number;
  preserveOriginalTimestamps?: boolean;
  cleanupOnFailure?: boolean;
  maxConcurrentChunks?: number;
}

// =============================================================================
// MAIN CHUNKING FUNCTIONS
// =============================================================================

/**
 * Main chunking function - segments video into legal evidence chunks
 * Called by EP-001 upload completion hooks for files requiring chunking
 */
export async function chunkVideo(
  inputPath: string,
  parentEvidenceId: string,
  options: ChunkingOptions = {}
): Promise<ChunkingResult> {
  const startTime = Date.now();
  let createdChunkPaths: string[] = [];
  
  try {
    // Set default options
    const opts = {
      outputDirectory: options.outputDirectory || path.dirname(inputPath),
      chunkDuration: options.chunkDuration || CHUNKING_CONSTANTS.CHUNK_DURATION_SECONDS,
      preserveOriginalTimestamps: options.preserveOriginalTimestamps ?? true,
      cleanupOnFailure: options.cleanupOnFailure ?? true,
      maxConcurrentChunks: options.maxConcurrentChunks || 5,
    };

    console.log(`[CHUNKING SERVICE] Starting chunking process - Evidence: ${parentEvidenceId}, Input: ${path.basename(inputPath)}`);

    // Validate input file
    if (!fs.existsSync(inputPath)) {
      throw new Error(`Input file not found: ${inputPath}`);
    }

    // Analyze video duration and determine chunking requirements
    const analysisResult = await analyzeDuration(inputPath);
    
    if (!analysisResult.needs_chunking) {
      console.log(`[CHUNKING SERVICE] File does not require chunking - Duration: ${analysisResult.duration_seconds}s`);
      
      // Return result indicating no chunking needed
      return {
        parent_evidence_id: parentEvidenceId,
        chunk_file_paths: [], // Empty - original file used as-is
        chunk_records: [],
        total_processing_time: Date.now() - startTime,
        status: 'completed',
      };
    }

    console.log(`[CHUNKING SERVICE] File requires chunking - Duration: ${analysisResult.duration_seconds}s, Estimated chunks: ${analysisResult.estimated_chunks}`);

    // Create output directory if it doesn't exist
    await fs.promises.mkdir(opts.outputDirectory, { recursive: true });

    // Generate unique chunk filename pattern
    const inputBasename = path.parse(inputPath).name;
    const chunkPattern = path.join(
      opts.outputDirectory,
      `${inputBasename}_chunk_%03d.mp4`
    );

    // Execute FFMPEG chunking command
    const chunkPaths = await executeFFMPEGChunking(
      inputPath,
      chunkPattern,
      opts.chunkDuration,
      opts.preserveOriginalTimestamps
    );

    createdChunkPaths = chunkPaths;

    // Validate all chunks were created successfully
    const validatedChunks = await validateChunks(chunkPaths);
    
    if (validatedChunks.length === 0) {
      throw new Error('No valid chunks were created during segmentation');
    }

    if (validatedChunks.length < chunkPaths.length) {
      console.warn(`[CHUNKING SERVICE] Only ${validatedChunks.length}/${chunkPaths.length} chunks were created successfully`);
    }

    // Calculate chunk boundaries for timestamp preservation
    const chunkBoundaries = calculateChunkBoundaries(analysisResult.duration_seconds);

    // Create chunk records with metadata
    const chunkRecords: ChunkRecord[] = [];
    
    for (let i = 0; i < validatedChunks.length; i++) {
      const chunkPath = validatedChunks[i];
      const boundary = chunkBoundaries[i];
      
      // Fix: Add null check for chunkPath
      if (!chunkPath) {
        console.warn(`[CHUNKING SERVICE] Skipping invalid chunk path at index ${i}`);
        continue;
      }
      
      // Get actual file size
      const stats = await fs.promises.stat(chunkPath);
      
      // Calculate actual chunk duration
      const chunkDuration = boundary ? (boundary.end - boundary.start) : opts.chunkDuration;
      
      chunkRecords.push({
        parent_evidence_id: parentEvidenceId,
        chunk_index: i,
        chunk_start_seconds: boundary ? boundary.start : (i * opts.chunkDuration),
        chunk_duration_seconds: chunkDuration,
        file_path: chunkPath,
        file_size: stats.size,
        processing_status: 'ready',
      });
    }

    const totalProcessingTime = Date.now() - startTime;
    
    console.log(`[CHUNKING SERVICE] Chunking completed successfully - Evidence: ${parentEvidenceId}, Chunks: ${chunkRecords.length}, Time: ${totalProcessingTime}ms`);

    return {
      parent_evidence_id: parentEvidenceId,
      chunk_file_paths: validatedChunks,
      chunk_records: chunkRecords,
      total_processing_time: totalProcessingTime,
      status: validatedChunks.length === analysisResult.estimated_chunks ? 'completed' : 'partial',
    };

  } catch (error) {
    console.error(`[CHUNKING SERVICE] Chunking failed for evidence ${parentEvidenceId}:`, error);

    // Cleanup created chunks on failure if requested
    if (options.cleanupOnFailure !== false && createdChunkPaths.length > 0) {
      await cleanupChunks(createdChunkPaths);
    }

    return {
      parent_evidence_id: parentEvidenceId,
      chunk_file_paths: [],
      chunk_records: [],
      total_processing_time: Date.now() - startTime,
      status: 'failed',
      error_message: error instanceof Error ? error.message : 'Unknown chunking error',
    };
  }
}

/**
 * Execute FFMPEG segmentation command
 * Core function that performs the actual video chunking
 */
async function executeFFMPEGChunking(
  inputPath: string,
  outputPattern: string,
  chunkDuration: number,
  preserveTimestamps: boolean
): Promise<string[]> {
  try {
    // Build FFMPEG command based on Epic 3 specifications
    let command = `ffmpeg -i "${inputPath}" -c copy -segment_time ${chunkDuration} -f segment`;
    
    // Add timestamp reset for legal evidence integrity
    if (preserveTimestamps) {
      command += ' -reset_timestamps 1';
    }
    
    // Add output pattern
    command += ` "${outputPattern}"`;
    
    console.log(`[CHUNKING SERVICE] Executing FFMPEG command: ${command}`);

    // Execute FFMPEG with timeout (30 minutes max for large files)
    // Fix: Remove unused stdout variable
    const { stderr } = await execAsync(command, {
      timeout: 30 * 60 * 1000, // 30 minutes
      maxBuffer: 1024 * 1024 * 10, // 10MB buffer for output
    });

    if (stderr && stderr.includes('Error')) {
      console.warn(`[CHUNKING SERVICE] FFMPEG warnings:`, stderr);
    }

    // Determine created chunk files
    const outputDir = path.dirname(outputPattern);
    const basePattern = path.basename(outputPattern).replace('%03d', '');
    
    // Find all chunk files that match the pattern
    const files = await fs.promises.readdir(outputDir);
    const chunkFiles = files
      .filter(file => file.includes(basePattern.replace('.mp4', '')) && file.endsWith('.mp4'))
      .sort() // Ensure proper order
      .map(file => path.join(outputDir, file));

    console.log(`[CHUNKING SERVICE] FFMPEG created ${chunkFiles.length} chunk files`);

    return chunkFiles;

  } catch (error) {
    console.error('[CHUNKING SERVICE] FFMPEG execution failed:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('timeout')) {
        throw new Error('Video segmentation timed out - file may be too large or complex');
      } else if (error.message.includes('ENOENT')) {
        throw new Error('FFMPEG not found - video processing unavailable');
      } else if (error.message.includes('Invalid argument')) {
        throw new Error('Video file format not supported for segmentation');
      }
    }
    
    throw new Error('Video segmentation failed - please contact support');
  }
}

// =============================================================================
// VALIDATION AND UTILITY FUNCTIONS
// =============================================================================

/**
 * Validate created chunks to ensure they're complete and playable
 */
async function validateChunks(chunkPaths: string[]): Promise<string[]> {
  const validChunks: string[] = [];
  
  for (const chunkPath of chunkPaths) {
    try {
      // Check file exists and has content
      if (!fs.existsSync(chunkPath)) {
        console.warn(`[CHUNKING SERVICE] Chunk file missing: ${path.basename(chunkPath)}`);
        continue;
      }

      const stats = await fs.promises.stat(chunkPath);
      if (stats.size === 0) {
        console.warn(`[CHUNKING SERVICE] Chunk file empty: ${path.basename(chunkPath)}`);
        continue;
      }

      // Quick validation - attempt to get duration
      try {
        const duration = await getVideoDuration(chunkPath);
        if (duration > 0) {
          validChunks.push(chunkPath);
        } else {
          console.warn(`[CHUNKING SERVICE] Chunk has zero duration: ${path.basename(chunkPath)}`);
        }
      } catch (durationError) {
        console.warn(`[CHUNKING SERVICE] Chunk validation failed: ${path.basename(chunkPath)}`, durationError);
      }

    } catch (error) {
      console.warn(`[CHUNKING SERVICE] Error validating chunk ${path.basename(chunkPath)}:`, error);
    }
  }

  return validChunks;
}

/**
 * Cleanup chunk files (used on error or when chunks are no longer needed)
 */
export async function cleanupChunks(chunkPaths: string[]): Promise<void> {
  const cleanupPromises = chunkPaths.map(async (chunkPath) => {
    try {
      if (fs.existsSync(chunkPath)) {
        await fs.promises.unlink(chunkPath);
        console.log(`[CHUNKING SERVICE] Cleaned up chunk: ${path.basename(chunkPath)}`);
      }
    } catch (error) {
      console.warn(`[CHUNKING SERVICE] Failed to cleanup chunk ${path.basename(chunkPath)}:`, error);
    }
  });

  await Promise.all(cleanupPromises);
}

/**
 * Estimate chunk file sizes based on original file and duration
 */
export function estimateChunkSizes(
  originalFileSize: number,
  totalDuration: number,
  chunkDuration: number
): number[] {
  const avgBytesPerSecond = originalFileSize / totalDuration;
  const estimatedChunks = Math.ceil(totalDuration / chunkDuration);
  const sizes: number[] = [];

  for (let i = 0; i < estimatedChunks; i++) {
    const currentChunkDuration = Math.min(
      chunkDuration,
      totalDuration - (i * chunkDuration)
    );
    
    const estimatedSize = Math.floor(avgBytesPerSecond * currentChunkDuration);
    sizes.push(estimatedSize);
  }

  return sizes;
}

/**
 * Get chunking progress (for future status tracking integration)
 */
export interface ChunkingProgress {
  status: 'pending' | 'analyzing' | 'chunking' | 'validating' | 'completed' | 'failed';
  current_chunk: number;
  total_chunks: number;
  estimated_time_remaining: string;
  error_message?: string;
}

/**
 * Placeholder for chunking progress tracking (EP-005 integration)
 */
export async function getChunkingProgress(evidenceId: string): Promise<ChunkingProgress | null> {
  // TODO: Implement in EP-005 Status Tracking
  console.log(`[CHUNKING SERVICE] Progress tracking not yet implemented for evidence: ${evidenceId}`);
  return null;
}

// =============================================================================
// INTEGRATION HELPER FUNCTIONS
// =============================================================================

/**
 * Check if file needs chunking without full analysis
 * Quick check for EP-001 upload decision making
 */
export async function needsChunking(filePath: string): Promise<boolean> {
  try {
    const duration = await getVideoDuration(filePath);
    return duration > CHUNKING_CONSTANTS.CHUNKING_THRESHOLD_SECONDS;
  } catch (error) {
    console.warn(`[CHUNKING SERVICE] Could not determine chunking needs for ${path.basename(filePath)}:`, error);
    return false; // Default to no chunking if we can't analyze
  }
}

/**
 * Get chunk information for a parent evidence file
 * Used by EP-003 for Twelve Labs preparation
 */
export interface ChunkInfo {
  chunk_path: string;
  chunk_index: number;
  start_seconds: number;
  duration_seconds: number;
  file_size: number;
}

/**
 * Prepare chunk information for external processing (EP-003 integration)
 */
export async function prepareChunksForProcessing(
  chunkRecords: ChunkRecord[]
): Promise<ChunkInfo[]> {
  const chunkInfos: ChunkInfo[] = [];

  for (const record of chunkRecords) {
    // Verify chunk file still exists
    if (fs.existsSync(record.file_path)) {
      chunkInfos.push({
        chunk_path: record.file_path,
        chunk_index: record.chunk_index,
        start_seconds: record.chunk_start_seconds,
        duration_seconds: record.chunk_duration_seconds,
        file_size: record.file_size,
      });
    } else {
      console.warn(`[CHUNKING SERVICE] Chunk file missing for processing: ${record.file_path}`);
    }
  }

  return chunkInfos.sort((a, b) => a.chunk_index - b.chunk_index);
}