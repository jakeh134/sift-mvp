import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';

// =============================================================================
// VIDEO ANALYSIS UTILITIES - FFMPEG Duration Analysis for Legal Evidence
// =============================================================================

const execAsync = promisify(exec);

/**
 * Interface for duration analysis results
 */
export interface DurationAnalysisResult {
  duration_seconds: number;
  needs_chunking: boolean;
  estimated_chunks: number;
  processing_time_estimate: string;
  file_format?: string;
  has_audio?: boolean;
}

/**
 * Interface for video metadata extraction
 */
export interface VideoMetadata {
  duration_seconds: number;
  file_size: number;
  format: string;
  has_audio: boolean;
  video_codec?: string;
  audio_codec?: string;
  resolution?: string;
  frame_rate?: number;
}

/**
 * Constants for chunking decisions
 */
export const CHUNKING_CONSTANTS = {
  CHUNK_DURATION_SECONDS: 3600, // 1 hour chunks
  CHUNKING_THRESHOLD_SECONDS: 3600, // Files > 1 hour need chunking
  MAX_FILE_SIZE_FOR_PROCESSING: 20 * 1024 * 1024 * 1024, // 20GB limit
} as const;

// =============================================================================
// CORE DURATION ANALYSIS FUNCTION
// =============================================================================

/**
 * Extract video duration using FFPROBE
 * Primary function for determining if legal evidence needs chunking
 */
export async function getVideoDuration(filePath: string): Promise<number> {
  try {
    // Validate file exists
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }

    // Validate file is readable
    await fs.promises.access(filePath, fs.constants.R_OK);

    // Use ffprobe for accurate duration extraction
    const command = `ffprobe -v quiet -show_entries format=duration -of csv="p=0" "${filePath}"`;
    
    const { stdout, stderr } = await execAsync(command);

    if (stderr && stderr.includes('Invalid data found')) {
      throw new Error(`Invalid video file format: ${path.basename(filePath)}`);
    }

    const duration = parseFloat(stdout.trim());
    
    if (isNaN(duration) || duration <= 0) {
      throw new Error(`Could not extract valid duration from: ${path.basename(filePath)}`);
    }

    return Math.floor(duration);

  } catch (error) {
    console.error(`[VIDEO ANALYSIS] Duration extraction failed for ${path.basename(filePath)}:`, error);
    
    if (error instanceof Error) {
      // Re-throw with more specific error for different failure types
      if (error.message.includes('not found')) {
        throw new Error('Evidence file not found - please verify file path');
      } else if (error.message.includes('Invalid data found')) {
        throw new Error('Evidence file appears to be corrupted or unsupported format');
      } else if (error.message.includes('Permission denied')) {
        throw new Error('Unable to access evidence file - check file permissions');
      }
    }
    
    throw new Error('Failed to analyze evidence file - please contact support');
  }
}

/**
 * Comprehensive duration analysis with chunking decision
 * Main function called by EP-001 upload completion hooks
 */
export async function analyzeDuration(filePath: string): Promise<DurationAnalysisResult> {
  try {
    const duration = await getVideoDuration(filePath);
    const needsChunking = duration > CHUNKING_CONSTANTS.CHUNKING_THRESHOLD_SECONDS;
    const estimatedChunks = needsChunking 
      ? Math.ceil(duration / CHUNKING_CONSTANTS.CHUNK_DURATION_SECONDS)
      : 1;

    // Estimate processing time based on duration and chunking needs
    const processingTimeEstimate = estimateProcessingTime(duration, needsChunking);

    // Basic format detection
    const fileFormat = await detectVideoFormat(filePath);
    const hasAudio = await detectAudioTrack(filePath);

    return {
      duration_seconds: duration,
      needs_chunking: needsChunking,
      estimated_chunks: estimatedChunks,
      processing_time_estimate: processingTimeEstimate,
      file_format: fileFormat,
      has_audio: hasAudio,
    };

  } catch (error) {
    console.error('[VIDEO ANALYSIS] Duration analysis failed:', error);
    throw error;
  }
}

// =============================================================================
// METADATA EXTRACTION FUNCTIONS
// =============================================================================

/**
 * Extract comprehensive video metadata using FFPROBE
 * Used for detailed file information and validation
 */
export async function extractVideoMetadata(filePath: string): Promise<VideoMetadata> {
  try {
    // Complex ffprobe command to extract all metadata
    const command = `ffprobe -v quiet -print_format json -show_format -show_streams "${filePath}"`;
    
    const { stdout } = await execAsync(command);
    const probeData = JSON.parse(stdout);

    if (!probeData.format || !probeData.streams) {
      throw new Error('Invalid video file - missing format or stream information');
    }

    const format = probeData.format;
    const videoStream = probeData.streams.find((stream: any) => stream.codec_type === 'video');
    const audioStream = probeData.streams.find((stream: any) => stream.codec_type === 'audio');

    const duration = parseFloat(format.duration) || 0;
    const fileSize = parseInt(format.size) || 0;

    // Build return object conditionally to avoid explicit undefined assignments
    const metadata: VideoMetadata = {
      duration_seconds: Math.floor(duration),
      file_size: fileSize,
      format: format.format_name || 'unknown',
      has_audio: !!audioStream,
    };

    // Add optional properties only if they have values
    if (videoStream?.codec_name) {
      metadata.video_codec = videoStream.codec_name;
    }
    
    if (audioStream?.codec_name) {
      metadata.audio_codec = audioStream.codec_name;
    }
    
    if (videoStream && videoStream.width && videoStream.height) {
      metadata.resolution = `${videoStream.width}x${videoStream.height}`;
    }
    
    if (videoStream && videoStream.r_frame_rate) {
      const frameRate = parseFloat(videoStream.r_frame_rate);
      if (!isNaN(frameRate)) {
        metadata.frame_rate = frameRate;
      }
    }

    return metadata;

  } catch (error) {
    console.error('[VIDEO ANALYSIS] Metadata extraction failed:', error);
    throw new Error('Failed to extract video metadata - file may be corrupted');
  }
}

/**
 * Detect video format using FFPROBE
 */
async function detectVideoFormat(filePath: string): Promise<string> {
  try {
    const command = `ffprobe -v quiet -show_entries format=format_name -of csv="p=0" "${filePath}"`;
    const { stdout } = await execAsync(command);
    return stdout.trim() || 'unknown';
  } catch (error) {
    console.warn('[VIDEO ANALYSIS] Format detection failed:', error);
    return 'unknown';
  }
}

/**
 * Detect if video has audio track
 */
async function detectAudioTrack(filePath: string): Promise<boolean> {
  try {
    const command = `ffprobe -v quiet -select_streams a:0 -show_entries stream=codec_type -of csv="p=0" "${filePath}"`;
    const { stdout } = await execAsync(command);
    return stdout.trim() === 'audio';
  } catch (error) {
    console.warn('[VIDEO ANALYSIS] Audio detection failed:', error);
    return false;
  }
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Estimate processing time based on video duration and chunking requirements
 */
function estimateProcessingTime(durationSeconds: number, needsChunking: boolean): string {
  const durationMinutes = durationSeconds / 60;
  
  if (!needsChunking) {
    // Single file processing
    if (durationMinutes < 30) {
      return "2-3 minutes";
    } else if (durationMinutes < 120) {
      return "5-8 minutes";
    } else {
      return "8-12 minutes";
    }
  } else {
    // Chunked file processing (takes longer due to segmentation)
    const chunks = Math.ceil(durationSeconds / CHUNKING_CONSTANTS.CHUNK_DURATION_SECONDS);
    const baseTimeMinutes = Math.max(5, chunks * 2); // Minimum 5 minutes, 2 minutes per chunk
    
    if (baseTimeMinutes < 10) {
      return "5-10 minutes";
    } else if (baseTimeMinutes < 20) {
      return "10-20 minutes";
    } else if (baseTimeMinutes < 30) {
      return "20-30 minutes";
    } else {
      return "30+ minutes";
    }
  }
}

/**
 * Validate video file before processing
 * Quick checks to ensure file is suitable for FFMPEG processing
 */
export async function validateVideoFile(filePath: string): Promise<{ isValid: boolean; error?: string }> {
  try {
    // Check file exists and is readable
    if (!fs.existsSync(filePath)) {
      return { isValid: false, error: 'Evidence file not found' };
    }

    // Check file size (20GB Railway limit)
    const stats = await fs.promises.stat(filePath);
    if (stats.size > CHUNKING_CONSTANTS.MAX_FILE_SIZE_FOR_PROCESSING) {
      return { isValid: false, error: 'Evidence file exceeds maximum size limit (20GB)' };
    }

    if (stats.size === 0) {
      return { isValid: false, error: 'Evidence file is empty' };
    }

    // Quick format validation using ffprobe
    try {
      await getVideoDuration(filePath);
      return { isValid: true };
    } catch (durationError) {
      return { isValid: false, error: 'Evidence file format not supported or corrupted' };
    }

  } catch (error) {
    console.error('[VIDEO ANALYSIS] Validation error:', error);
    return { isValid: false, error: 'Unable to validate evidence file' };
  }
}

/**
 * Format duration seconds into human-readable time
 */
export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${remainingSeconds}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    return `${remainingSeconds}s`;
  }
}

/**
 * Calculate chunk boundaries for legal evidence timeline preservation
 */
export function calculateChunkBoundaries(totalDurationSeconds: number): Array<{ start: number; end: number; index: number }> {
  const boundaries = [];
  const chunkDuration = CHUNKING_CONSTANTS.CHUNK_DURATION_SECONDS;
  
  let currentStart = 0;
  let chunkIndex = 0;
  
  while (currentStart < totalDurationSeconds) {
    const currentEnd = Math.min(currentStart + chunkDuration, totalDurationSeconds);
    
    boundaries.push({
      start: currentStart,
      end: currentEnd,
      index: chunkIndex,
    });
    
    currentStart = currentEnd;
    chunkIndex++;
  }
  
  return boundaries;
}