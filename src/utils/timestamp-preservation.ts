import { CHUNKING_CONSTANTS } from './video-analysis';
import { ChunkRecord } from '../services/chunkingService';

// =============================================================================
// TIMESTAMP PRESERVATION UTILITIES - Legal Evidence Timeline Integrity
// =============================================================================

/**
 * Interface for legal timestamp information
 */
export interface LegalTimestamp {
  original_seconds: number;
  formatted_time: string;
  chunk_index: number;
  chunk_relative_seconds: number;
  legal_reference: string;
}

/**
 * Interface for chunk timestamp boundaries
 */
export interface ChunkTimestampBoundary {
  chunk_index: number;
  start_seconds: number;
  end_seconds: number;
  duration_seconds: number;
  legal_start_time: string;
  legal_end_time: string;
  legal_reference: string;
}

/**
 * Interface for timeline reconstruction data
 */
export interface TimelineReconstruction {
  total_duration_seconds: number;
  total_chunks: number;
  chunk_boundaries: ChunkTimestampBoundary[];
  timeline_integrity_verified: boolean;
  gaps_detected: Array<{ after_chunk: number; gap_duration: number }>;
  overlaps_detected: Array<{ between_chunks: [number, number]; overlap_duration: number }>;
}

/**
 * Interface for legal time formatting options
 */
export interface LegalTimeFormatOptions {
  include_milliseconds?: boolean;
  use_24_hour_format?: boolean;
  include_date_reference?: boolean;
  evidence_start_timestamp?: Date;
}

// =============================================================================
// CORE TIMESTAMP CALCULATION FUNCTIONS
// =============================================================================

/**
 * Calculate original timestamps for each chunk in legal evidence
 * Maintains timeline integrity for court documentation
 */
export function calculateChunkTimestamps(
  totalDurationSeconds: number,
  chunkDurationSeconds: number = CHUNKING_CONSTANTS.CHUNK_DURATION_SECONDS
): ChunkTimestampBoundary[] {
  const boundaries: ChunkTimestampBoundary[] = [];
  let currentStart = 0;
  let chunkIndex = 0;

  while (currentStart < totalDurationSeconds) {
    const currentEnd = Math.min(currentStart + chunkDurationSeconds, totalDurationSeconds);
    const actualDuration = currentEnd - currentStart;

    boundaries.push({
      chunk_index: chunkIndex,
      start_seconds: currentStart,
      end_seconds: currentEnd,
      duration_seconds: actualDuration,
      legal_start_time: formatSecondsToLegalTime(currentStart),
      legal_end_time: formatSecondsToLegalTime(currentEnd),
      legal_reference: generateChunkLegalReference(chunkIndex, currentStart, currentEnd),
    });

    currentStart = currentEnd;
    chunkIndex++;
  }

  return boundaries;
}

/**
 * Convert seconds to legal time format for court documentation
 * Format: HH:MM:SS or HH:MM:SS.mmm depending on options
 */
export function formatSecondsToLegalTime(
  seconds: number,
  options: LegalTimeFormatOptions = {}
): string {
  const totalSeconds = Math.floor(seconds);
  const milliseconds = Math.floor((seconds - totalSeconds) * 1000);

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;

  let timeString = `${hours.toString().padStart(2, '0')}:${minutes
    .toString()
    .padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;

  if (options.include_milliseconds && milliseconds > 0) {
    timeString += `.${milliseconds.toString().padStart(3, '0')}`;
  }

  return timeString;
}

/**
 * Generate legal reference string for chunk timestamps
 * Used in court documentation and evidence citations
 */
export function generateChunkLegalReference(
  chunkIndex: number,
  startSeconds: number,
  endSeconds: number
): string {
  const startTime = formatSecondsToLegalTime(startSeconds);
  const endTime = formatSecondsToLegalTime(endSeconds);
  const chunkLabel = `Chunk ${(chunkIndex + 1).toString().padStart(2, '0')}`;

  return `${chunkLabel}: ${startTime} - ${endTime}`;
}

// =============================================================================
// TIMELINE RECONSTRUCTION AND VALIDATION
// =============================================================================

/**
 * Reconstruct complete timeline from chunk records
 * Validates timeline integrity for legal evidence requirements
 */
export function reconstructTimeline(chunkRecords: ChunkRecord[]): TimelineReconstruction {
  if (chunkRecords.length === 0) {
    return {
      total_duration_seconds: 0,
      total_chunks: 0,
      chunk_boundaries: [],
      timeline_integrity_verified: true,
      gaps_detected: [],
      overlaps_detected: [],
    };
  }

  // Sort chunks by index to ensure proper order
  const sortedChunks = [...chunkRecords].sort((a, b) => a.chunk_index - b.chunk_index);

  // Calculate total duration and create boundaries
  let totalDuration = 0;
  const boundaries: ChunkTimestampBoundary[] = [];
  const gaps: Array<{ after_chunk: number; gap_duration: number }> = [];
  const overlaps: Array<{ between_chunks: [number, number]; overlap_duration: number }> = [];

  for (let i = 0; i < sortedChunks.length; i++) {
    const chunk = sortedChunks[i];
    
    // Fix: Add null checks for chunk and its properties
    if (!chunk || chunk.chunk_start_seconds == null || chunk.chunk_duration_seconds == null) {
      console.warn(`[TIMESTAMP PRESERVATION] Skipping invalid chunk at index ${i}`);
      continue;
    }
    
    const startSeconds = chunk.chunk_start_seconds;
    const durationSeconds = chunk.chunk_duration_seconds;
    const endSeconds = startSeconds + durationSeconds;

    // Update total duration
    totalDuration = Math.max(totalDuration, endSeconds);

    // Create boundary
    boundaries.push({
      chunk_index: chunk.chunk_index,
      start_seconds: startSeconds,
      end_seconds: endSeconds,
      duration_seconds: durationSeconds,
      legal_start_time: formatSecondsToLegalTime(startSeconds),
      legal_end_time: formatSecondsToLegalTime(endSeconds),
      legal_reference: generateChunkLegalReference(chunk.chunk_index, startSeconds, endSeconds),
    });

    // Check for gaps or overlaps with next chunk
    if (i < sortedChunks.length - 1) {
      const nextChunk = sortedChunks[i + 1];
      
      // Fix: Add null checks for nextChunk and its properties
      if (!nextChunk || nextChunk.chunk_start_seconds == null) {
        continue;
      }
      
      const nextStartSeconds = nextChunk.chunk_start_seconds;

      const gap = nextStartSeconds - endSeconds;

      if (gap > 1) {
        // Gap detected (allowing 1 second tolerance for FFMPEG precision)
        gaps.push({
          after_chunk: chunk.chunk_index,
          gap_duration: gap,
        });
      } else if (gap < -1) {
        // Overlap detected
        overlaps.push({
          between_chunks: [chunk.chunk_index, nextChunk.chunk_index],
          overlap_duration: Math.abs(gap),
        });
      }
    }
  }

  const integrityVerified = gaps.length === 0 && overlaps.length === 0;

  return {
    total_duration_seconds: totalDuration,
    total_chunks: sortedChunks.length,
    chunk_boundaries: boundaries,
    timeline_integrity_verified: integrityVerified,
    gaps_detected: gaps,
    overlaps_detected: overlaps,
  };
}

/**
 * Validate timestamp integrity for legal evidence
 * Ensures timeline is suitable for court presentation
 */
export function validateTimestampIntegrity(
  chunkRecords: ChunkRecord[]
): {
  is_valid: boolean;
  issues: string[];
  warnings: string[];
  timeline: TimelineReconstruction;
} {
  const issues: string[] = [];
  const warnings: string[] = [];

  // Reconstruct timeline
  const timeline = reconstructTimeline(chunkRecords);

  // Check for critical issues
  if (chunkRecords.length === 0) {
    issues.push('No chunk records provided for validation');
    return { is_valid: false, issues, warnings, timeline };
  }

  // Check for missing chunk indices
  const expectedIndices = Array.from({ length: chunkRecords.length }, (_, i) => i);
  const actualIndices = chunkRecords.map(c => c.chunk_index);
  const missingIndices = expectedIndices.filter(idx => !actualIndices.includes(idx));

  if (missingIndices.length > 0) {
    issues.push(`Missing chunk indices: ${missingIndices.join(', ')}`);
  }

  // Check for duplicate indices
  const duplicateIndices = actualIndices.filter((idx, pos) => actualIndices.indexOf(idx) !== pos);
  if (duplicateIndices.length > 0) {
    issues.push(`Duplicate chunk indices found: ${duplicateIndices.join(', ')}`);
  }

  // Check for timeline gaps
  if (timeline.gaps_detected.length > 0) {
    for (const gap of timeline.gaps_detected) {
      issues.push(
        `Timeline gap of ${gap.gap_duration.toFixed(2)}s detected after chunk ${gap.after_chunk}`
      );
    }
  }

  // Check for timeline overlaps
  if (timeline.overlaps_detected.length > 0) {
    for (const overlap of timeline.overlaps_detected) {
      issues.push(
        `Timeline overlap of ${overlap.overlap_duration.toFixed(2)}s detected between chunks ${
          overlap.between_chunks[0]
        } and ${overlap.between_chunks[1]}`
      );
    }
  }

  // Check for invalid timestamps
  for (const chunk of chunkRecords) {
    if (chunk.chunk_start_seconds < 0) {
      issues.push(`Chunk ${chunk.chunk_index} has negative start time: ${chunk.chunk_start_seconds}s`);
    }

    if (chunk.chunk_duration_seconds <= 0) {
      issues.push(`Chunk ${chunk.chunk_index} has invalid duration: ${chunk.chunk_duration_seconds}s`);
    }
  }

  // Generate warnings for edge cases
  const totalExpectedDuration = chunkRecords.length * CHUNKING_CONSTANTS.CHUNK_DURATION_SECONDS;
  const actualTotalDuration = timeline.total_duration_seconds;

  if (Math.abs(totalExpectedDuration - actualTotalDuration) > 60) {
    warnings.push(
      `Total duration variance: expected ~${Math.floor(totalExpectedDuration / 60)}min, actual ${Math.floor(
        actualTotalDuration / 60
      )}min`
    );
  }

  // Check for very short chunks (may indicate processing issues)
  const shortChunks = chunkRecords.filter(c => c.chunk_duration_seconds < 300); // Less than 5 minutes
  if (shortChunks.length > 0) {
    warnings.push(
      `${shortChunks.length} chunk(s) are unusually short (< 5 minutes): ${shortChunks
        .map(c => c.chunk_index)
        .join(', ')}`
    );
  }

  const isValid = issues.length === 0;

  return {
    is_valid: isValid,
    issues,
    warnings,
    timeline,
  };
}

// =============================================================================
// LEGAL TIMESTAMP CONVERSION UTILITIES
// =============================================================================

/**
 * Convert timestamp from any chunk to original evidence timeline
 * Used for cross-reference between chunks and original evidence
 */
export function convertChunkTimestampToOriginal(
  chunkIndex: number,
  chunkRelativeSeconds: number,
  chunkStartSeconds: number
): LegalTimestamp {
  const originalSeconds = chunkStartSeconds + chunkRelativeSeconds;

  return {
    original_seconds: originalSeconds,
    formatted_time: formatSecondsToLegalTime(originalSeconds),
    chunk_index: chunkIndex,
    chunk_relative_seconds: chunkRelativeSeconds,
    legal_reference: `Original ${formatSecondsToLegalTime(originalSeconds)} (Chunk ${
      chunkIndex + 1
    } at ${formatSecondsToLegalTime(chunkRelativeSeconds)})`,
  };
}

/**
 * Find which chunk contains a specific timestamp in the original evidence
 * Used for searching across chunked evidence
 */
export function findChunkContainingTimestamp(
  originalSeconds: number,
  chunkBoundaries: ChunkTimestampBoundary[]
): {
  found: boolean;
  chunk_index?: number;
  chunk_relative_seconds?: number;
  legal_reference?: string;
} {
  for (const boundary of chunkBoundaries) {
    if (originalSeconds >= boundary.start_seconds && originalSeconds < boundary.end_seconds) {
      const chunkRelativeSeconds = originalSeconds - boundary.start_seconds;

      return {
        found: true,
        chunk_index: boundary.chunk_index,
        chunk_relative_seconds: chunkRelativeSeconds,
        legal_reference: `Chunk ${boundary.chunk_index + 1} at ${formatSecondsToLegalTime(
          chunkRelativeSeconds
        )} (Original ${formatSecondsToLegalTime(originalSeconds)})`,
      };
    }
  }

  return { found: false };
}

/**
 * Generate legal timestamp report for court documentation
 * Creates comprehensive timestamp documentation for evidence presentation
 */
export function generateLegalTimestampReport(
  chunkRecords: ChunkRecord[],
  evidenceName: string,
  _options: LegalTimeFormatOptions = {}
): {
  evidence_name: string;
  total_duration: string;
  chunk_count: number;
  timeline_integrity: boolean;
  chunk_breakdown: Array<{
    chunk_number: number;
    start_time: string;
    end_time: string;
    duration: string;
    legal_reference: string;
  }>;
  integrity_issues: string[];
  generated_at: string;
} {
  const validation = validateTimestampIntegrity(chunkRecords);
  const timeline = validation.timeline;

  const chunkBreakdown = timeline.chunk_boundaries.map(boundary => ({
    chunk_number: boundary.chunk_index + 1,
    start_time: boundary.legal_start_time,
    end_time: boundary.legal_end_time,
    duration: formatSecondsToLegalTime(boundary.duration_seconds),
    legal_reference: boundary.legal_reference,
  }));

  return {
    evidence_name: evidenceName,
    total_duration: formatSecondsToLegalTime(timeline.total_duration_seconds),
    chunk_count: timeline.total_chunks,
    timeline_integrity: validation.is_valid,
    chunk_breakdown: chunkBreakdown,
    integrity_issues: validation.issues,
    generated_at: new Date().toISOString(),
  };
}

// =============================================================================
// UTILITY FUNCTIONS FOR TIME CALCULATIONS
// =============================================================================

/**
 * Parse legal time format back to seconds
 * Supports formats: HH:MM:SS, HH:MM:SS.mmm
 */
export function parseLegalTimeToSeconds(legalTime: string): number {
  const parts = legalTime.split(':');
  
  if (parts.length !== 3) {
    throw new Error(`Invalid legal time format: ${legalTime}. Expected HH:MM:SS or HH:MM:SS.mmm`);
  }

  // Fix: Add null checks for string array accesses
  const hoursStr = parts[0];
  const minutesStr = parts[1];
  const secondsStr = parts[2];
  
  if (!hoursStr || !minutesStr || !secondsStr) {
    throw new Error(`Invalid time components in: ${legalTime}`);
  }

  const hours = parseInt(hoursStr, 10);
  const minutes = parseInt(minutesStr, 10);
  
  // Handle seconds with optional milliseconds
  const secondsParts = secondsStr.split('.');
  const secondsOnlyStr = secondsParts[0];
  
  if (!secondsOnlyStr) {
    throw new Error(`Invalid seconds component in: ${legalTime}`);
  }
  
  const seconds = parseInt(secondsOnlyStr, 10);
  const millisecondsStr = secondsParts.length > 1 ? secondsParts[1] : undefined;
  const milliseconds = millisecondsStr ? parseInt(millisecondsStr.padEnd(3, '0'), 10) : 0;

  if (isNaN(hours) || isNaN(minutes) || isNaN(seconds) || isNaN(milliseconds)) {
    throw new Error(`Invalid time components in: ${legalTime}`);
  }

  return hours * 3600 + minutes * 60 + seconds + milliseconds / 1000;
}

/**
 * Calculate time difference for legal documentation
 */
export function calculateTimeDifference(
  startSeconds: number,
  endSeconds: number
): {
  difference_seconds: number;
  formatted_difference: string;
  is_negative: boolean;
} {
  const diff = endSeconds - startSeconds;
  const absDiff = Math.abs(diff);

  return {
    difference_seconds: diff,
    formatted_difference: formatSecondsToLegalTime(absDiff),
    is_negative: diff < 0,
  };
}

/**
 * Round seconds to legal precision (typically to nearest second or tenth of second)
 */
export function roundToLegalPrecision(seconds: number, precision: 'second' | 'tenth' = 'second'): number {
  switch (precision) {
    case 'second':
      return Math.round(seconds);
    case 'tenth':
      return Math.round(seconds * 10) / 10;
    default:
      return seconds;
  }
}