import { supabaseClient } from '../config/supabase';
import { ChunkRecord } from './chunkingService';

// =============================================================================
// CHUNK DATABASE SERVICE - Legal Evidence Database Integration
// =============================================================================

/**
 * Interface for database evidence record with chunking support
 */
export interface EvidenceRecord {
  id: string;
  user_id: string;
  workspace_id: string;
  original_evidence_name: string;
  parent_evidence_id: string | null;
  is_chunk: boolean;
  chunk_index: number | null;
  chunk_start_seconds: number | null;
  total_chunks_for_evidence: number | null;
  twelve_labs_video_id: string | null;
  twelve_labs_task_id: string | null;
  processing_status: 'pending' | 'processing' | 'ready' | 'failed' | 'error';
  file_size: number | null;
  total_duration_seconds: number | null;
  created_at: string;
  updated_at: string;
}

/**
 * Interface for chunk creation in database
 */
export interface CreateChunkData {
  user_id: string;
  workspace_id: string;
  parent_evidence_id: string;
  chunk_index: number;
  chunk_start_seconds: number;
  chunk_duration_seconds: number;
  file_path: string;
  file_size: number;
  original_evidence_name: string;
}

/**
 * Interface for parent evidence update with chunk totals
 */
export interface UpdateParentEvidenceData {
  total_chunks_for_evidence: number;
  processing_status: 'pending' | 'processing' | 'ready' | 'failed' | 'error';
  total_duration_seconds?: number;
}

// =============================================================================
// CHUNK CREATION AND MANAGEMENT
// =============================================================================

/**
 * Create chunk records in database with parent-child relationships
 * Called after successful FFMPEG chunking operation
 */
export async function createChunkRecords(
  chunkRecords: ChunkRecord[],
  userId: string,
  workspaceId: string
): Promise<{ success: boolean; created_chunks: EvidenceRecord[]; error?: string }> {
  try {
    if (chunkRecords.length === 0) {
      return { success: true, created_chunks: [] };
    }

    // Fix: Add null check for array access
    const firstChunk = chunkRecords[0];
    if (!firstChunk || !firstChunk.parent_evidence_id) {
      return { 
        success: false, 
        created_chunks: [], 
        error: 'Invalid chunk records structure - missing parent evidence ID' 
      };
    }

    const parentEvidenceId = firstChunk.parent_evidence_id;
    
    console.log(`[CHUNK DATABASE] Creating ${chunkRecords.length} chunk records for evidence ${parentEvidenceId}`);

    // Prepare chunk records for database insertion
    // Fix: Remove unused 'index' parameter
    const chunkInsertData = chunkRecords.map((chunk) => ({
      user_id: userId,
      workspace_id: workspaceId,
      original_evidence_name: `${chunk.parent_evidence_id}_chunk_${chunk.chunk_index.toString().padStart(3, '0')}.mp4`,
      parent_evidence_id: chunk.parent_evidence_id,
      is_chunk: true,
      chunk_index: chunk.chunk_index,
      chunk_start_seconds: chunk.chunk_start_seconds,
      total_chunks_for_evidence: chunkRecords.length,
      processing_status: chunk.processing_status as 'pending' | 'processing' | 'ready' | 'failed' | 'error',
      file_size: chunk.file_size,
      total_duration_seconds: chunk.chunk_duration_seconds,
      twelve_labs_video_id: null,
      twelve_labs_task_id: null,
    }));

    // Insert chunk records with RLS protection
    const { data: createdChunks, error: insertError } = await supabaseClient
      .from('evidence_files')
      .insert(chunkInsertData)
      .select('*');

    if (insertError || !createdChunks) {
      console.error('[CHUNK DATABASE] Failed to create chunk records:', insertError);
      return {
        success: false,
        created_chunks: [],
        error: insertError?.message || 'Failed to create chunk records in database',
      };
    }

    // Update parent evidence with chunk totals
    const updateResult = await updateParentEvidence(parentEvidenceId, userId, {
      total_chunks_for_evidence: chunkRecords.length,
      processing_status: 'ready', // Chunks created successfully
    });

    if (!updateResult.success) {
      console.warn('[CHUNK DATABASE] Failed to update parent evidence after chunk creation');
    }

    console.log(`[CHUNK DATABASE] Successfully created ${createdChunks.length} chunk records`);

    return {
      success: true,
      created_chunks: createdChunks,
    };

  } catch (error) {
    console.error('[CHUNK DATABASE] Unexpected error creating chunk records:', error);
    return {
      success: false,
      created_chunks: [],
      error: error instanceof Error ? error.message : 'Unexpected database error',
    };
  }
}

/**
 * Update parent evidence record with chunking information
 */
export async function updateParentEvidence(
  evidenceId: string,
  userId: string,
  updateData: UpdateParentEvidenceData
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error: updateError } = await supabaseClient
      .from('evidence_files')
      .update({
        total_chunks_for_evidence: updateData.total_chunks_for_evidence,
        processing_status: updateData.processing_status,
        total_duration_seconds: updateData.total_duration_seconds,
        updated_at: new Date().toISOString(),
      })
      .eq('id', evidenceId)
      .eq('user_id', userId)
      .eq('is_chunk', false); // Only update parent records

    if (updateError) {
      console.error('[CHUNK DATABASE] Failed to update parent evidence:', updateError);
      return {
        success: false,
        error: updateError.message,
      };
    }

    return { success: true };

  } catch (error) {
    console.error('[CHUNK DATABASE] Unexpected error updating parent evidence:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unexpected database error',
    };
  }
}

// =============================================================================
// CHUNK RETRIEVAL AND QUERYING
// =============================================================================

/**
 * Get all chunks for a parent evidence file
 * Used by EP-003 for Twelve Labs processing
 */
export async function getEvidenceChunks(
  parentEvidenceId: string,
  userId: string
): Promise<{ success: boolean; chunks: EvidenceRecord[]; error?: string }> {
  try {
    const { data: chunks, error: fetchError } = await supabaseClient
      .from('evidence_files')
      .select('*')
      .eq('parent_evidence_id', parentEvidenceId)
      .eq('user_id', userId)
      .eq('is_chunk', true)
      .order('chunk_index', { ascending: true });

    if (fetchError) {
      console.error('[CHUNK DATABASE] Failed to fetch evidence chunks:', fetchError);
      return {
        success: false,
        chunks: [],
        error: fetchError.message,
      };
    }

    return {
      success: true,
      chunks: chunks || [],
    };

  } catch (error) {
    console.error('[CHUNK DATABASE] Unexpected error fetching chunks:', error);
    return {
      success: false,
      chunks: [],
      error: error instanceof Error ? error.message : 'Unexpected database error',
    };
  }
}

/**
 * Get parent evidence with chunk summary
 * Provides overview of chunking status
 */
export async function getParentEvidenceWithChunks(
  evidenceId: string,
  userId: string
): Promise<{
  success: boolean;
  parent: EvidenceRecord | null;
  chunks: EvidenceRecord[];
  chunk_summary: ChunkSummary;
  error?: string;
}> {
  try {
    // Get parent evidence
    const { data: parentEvidence, error: parentError } = await supabaseClient
      .from('evidence_files')
      .select('*')
      .eq('id', evidenceId)
      .eq('user_id', userId)
      .eq('is_chunk', false)
      .single();

    if (parentError || !parentEvidence) {
      return {
        success: false,
        parent: null,
        chunks: [],
        chunk_summary: { 
          total_declared: 0, 
          total_found: 0, 
          all_ready: false, 
          has_failures: false,
          ready_chunks: 0,
          failed_chunks: 0,
          pending_chunks: 0
        },
        error: 'Parent evidence not found or access denied',
      };
    }

    // Get chunks if parent evidence has chunking
    let chunks: EvidenceRecord[] = [];
    if (parentEvidence.total_chunks_for_evidence && parentEvidence.total_chunks_for_evidence > 0) {
      const chunkResult = await getEvidenceChunks(evidenceId, userId);
      if (chunkResult.success) {
        chunks = chunkResult.chunks;
      }
    }

    // Generate chunk summary
    const chunkSummary = generateChunkSummary(parentEvidence, chunks);

    return {
      success: true,
      parent: parentEvidence,
      chunks,
      chunk_summary: chunkSummary,
    };

  } catch (error) {
    console.error('[CHUNK DATABASE] Unexpected error fetching parent evidence with chunks:', error);
    return {
      success: false,
      parent: null,
      chunks: [],
      chunk_summary: { 
        total_declared: 0, 
        total_found: 0, 
        all_ready: false, 
        has_failures: false,
        ready_chunks: 0,
        failed_chunks: 0,
        pending_chunks: 0
      },
      error: error instanceof Error ? error.message : 'Unexpected database error',
    };
  }
}

// =============================================================================
// CHUNK VALIDATION AND INTEGRITY
// =============================================================================

/**
 * Interface for chunk summary information
 */
export interface ChunkSummary {
  total_declared: number;
  total_found: number;
  all_ready: boolean;
  has_failures: boolean;
  ready_chunks: number;
  failed_chunks: number;
  pending_chunks: number;
}

/**
 * Generate chunk summary for integrity checking
 */
function generateChunkSummary(parent: EvidenceRecord, chunks: EvidenceRecord[]): ChunkSummary {
  const totalDeclared = parent.total_chunks_for_evidence || 0;
  const totalFound = chunks.length;

  const readyChunks = chunks.filter(c => c.processing_status === 'ready').length;
  const failedChunks = chunks.filter(c => c.processing_status === 'failed' || c.processing_status === 'error').length;
  const pendingChunks = chunks.filter(c => c.processing_status === 'pending' || c.processing_status === 'processing').length;

  return {
    total_declared: totalDeclared,
    total_found: totalFound,
    all_ready: totalFound > 0 && readyChunks === totalFound,
    has_failures: failedChunks > 0,
    ready_chunks: readyChunks,
    failed_chunks: failedChunks,
    pending_chunks: pendingChunks,
  };
}

/**
 * Validate chunk integrity for legal evidence
 * Checks that all expected chunks exist and are in correct order
 */
export async function validateChunkIntegrity(
  parentEvidenceId: string,
  userId: string
): Promise<{
  success: boolean;
  is_valid: boolean;
  issues: string[];
  summary: ChunkSummary;
}> {
  try {
    const result = await getParentEvidenceWithChunks(parentEvidenceId, userId);
    
    if (!result.success || !result.parent) {
      return {
        success: false,
        is_valid: false,
        issues: ['Failed to fetch evidence for validation'],
        summary: { total_declared: 0, total_found: 0, all_ready: false, has_failures: false, ready_chunks: 0, failed_chunks: 0, pending_chunks: 0 },
      };
    }

    const issues: string[] = [];
    // Fix: Remove unused 'parent' variable
    const { chunks, chunk_summary } = result;

    // Check if declared chunk count matches found chunks
    if (chunk_summary.total_declared !== chunk_summary.total_found) {
      issues.push(`Chunk count mismatch: declared ${chunk_summary.total_declared}, found ${chunk_summary.total_found}`);
    }

    // Check for missing chunk indices
    const expectedIndices = Array.from({ length: chunk_summary.total_declared }, (_, i) => i);
    const foundIndices = chunks.map(c => c.chunk_index).filter(idx => idx !== null) as number[];
    const missingIndices = expectedIndices.filter(idx => !foundIndices.includes(idx));
    
    if (missingIndices.length > 0) {
      issues.push(`Missing chunk indices: ${missingIndices.join(', ')}`);
    }

    // Check for duplicate chunk indices
    const duplicateIndices = foundIndices.filter((idx, pos) => foundIndices.indexOf(idx) !== pos);
    if (duplicateIndices.length > 0) {
      issues.push(`Duplicate chunk indices: ${duplicateIndices.join(', ')}`);
    }

    // Check for failed chunks
    if (chunk_summary.has_failures) {
      issues.push(`${chunk_summary.failed_chunks} chunk(s) failed processing`);
    }

    // Check chunk timeline continuity
    const timelineIssues = validateChunkTimeline(chunks);
    issues.push(...timelineIssues);

    const isValid = issues.length === 0;

    return {
      success: true,
      is_valid: isValid,
      issues,
      summary: chunk_summary,
    };

  } catch (error) {
    console.error('[CHUNK DATABASE] Chunk integrity validation failed:', error);
    return {
      success: false,
      is_valid: false,
      issues: ['Validation failed due to database error'],
      summary: { total_declared: 0, total_found: 0, all_ready: false, has_failures: false, ready_chunks: 0, failed_chunks: 0, pending_chunks: 0 },
    };
  }
}

/**
 * Validate chunk timeline continuity for legal evidence
 */
function validateChunkTimeline(chunks: EvidenceRecord[]): string[] {
  const issues: string[] = [];
  
  if (chunks.length === 0) {
    return issues;
  }

  // Sort chunks by index
  const sortedChunks = chunks
    .filter(c => c.chunk_index !== null && c.chunk_start_seconds !== null)
    .sort((a, b) => (a.chunk_index as number) - (b.chunk_index as number));

  // Check timeline continuity
  for (let i = 0; i < sortedChunks.length - 1; i++) {
    const current = sortedChunks[i];
    const next = sortedChunks[i + 1];

    // Fix: Add null checks for current and next
    if (!current || !next) {
      continue;
    }

    if (current.chunk_start_seconds === null || current.total_duration_seconds === null ||
        next.chunk_start_seconds === null) {
      continue;
    }

    const currentEnd = current.chunk_start_seconds + current.total_duration_seconds;
    const nextStart = next.chunk_start_seconds;

    // Allow small gaps (< 1 second) due to FFMPEG precision
    if (Math.abs(currentEnd - nextStart) > 1) {
      issues.push(
        `Timeline gap between chunk ${current.chunk_index} (ends at ${currentEnd}s) and chunk ${next.chunk_index} (starts at ${nextStart}s)`
      );
    }
  }

  return issues;
}

// =============================================================================
// CHUNK CLEANUP AND MAINTENANCE
// =============================================================================

/**
 * Mark chunks as failed in database
 * Used when chunking operation fails
 */
export async function markChunksAsFailed(
  parentEvidenceId: string,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Update parent evidence status
    await updateParentEvidence(parentEvidenceId, userId, {
      total_chunks_for_evidence: 0,
      processing_status: 'failed',
    });

    // Mark any existing chunk records as failed
    const { error: updateError } = await supabaseClient
      .from('evidence_files')
      .update({
        processing_status: 'failed',
        updated_at: new Date().toISOString(),
      })
      .eq('parent_evidence_id', parentEvidenceId)
      .eq('user_id', userId)
      .eq('is_chunk', true);

    if (updateError) {
      console.error('[CHUNK DATABASE] Failed to mark chunks as failed:', updateError);
      return {
        success: false,
        error: updateError.message,
      };
    }

    console.log(`[CHUNK DATABASE] Marked chunks as failed for evidence ${parentEvidenceId}`);
    return { success: true };

  } catch (error) {
    console.error('[CHUNK DATABASE] Unexpected error marking chunks as failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unexpected database error',
    };
  }
}

/**
 * Delete chunk records from database
 * Used for cleanup operations
 */
export async function deleteChunkRecords(
  parentEvidenceId: string,
  userId: string
): Promise<{ success: boolean; deleted_count: number; error?: string }> {
  try {
    const { data: deletedChunks, error: deleteError } = await supabaseClient
      .from('evidence_files')
      .delete()
      .eq('parent_evidence_id', parentEvidenceId)
      .eq('user_id', userId)
      .eq('is_chunk', true)
      .select('id');

    if (deleteError) {
      console.error('[CHUNK DATABASE] Failed to delete chunk records:', deleteError);
      return {
        success: false,
        deleted_count: 0,
        error: deleteError.message,
      };
    }

    const deletedCount = deletedChunks?.length || 0;
    
    // Reset parent evidence chunk information
    await updateParentEvidence(parentEvidenceId, userId, {
      total_chunks_for_evidence: 0,
      processing_status: 'pending',
    });

    console.log(`[CHUNK DATABASE] Deleted ${deletedCount} chunk records for evidence ${parentEvidenceId}`);

    return {
      success: true,
      deleted_count: deletedCount,
    };

  } catch (error) {
    console.error('[CHUNK DATABASE] Unexpected error deleting chunk records:', error);
    return {
      success: false,
      deleted_count: 0,
      error: error instanceof Error ? error.message : 'Unexpected database error',
    };
  }
}

// =============================================================================
// INTEGRATION HELPER FUNCTIONS
// =============================================================================

/**
 * Prepare chunk data for EP-003 Twelve Labs integration
 */
export async function prepareChunksForAI(
  parentEvidenceId: string,
  userId: string
): Promise<{
  success: boolean;
  chunks: Array<{
    id: string;
    chunk_index: number;
    start_seconds: number;
    duration_seconds: number;
    file_path: string;
  }>;
  error?: string;
}> {
  try {
    const result = await getEvidenceChunks(parentEvidenceId, userId);
    
    if (!result.success) {
      return {
        success: false,
        chunks: [],
        error: result.error || 'Failed to load chunks',
      };
    }

    // Filter only ready chunks and prepare for AI processing
    const readyChunks = result.chunks
      .filter(chunk => chunk.processing_status === 'ready')
      .map(chunk => ({
        id: chunk.id,
        chunk_index: chunk.chunk_index as number,
        start_seconds: chunk.chunk_start_seconds as number,
        duration_seconds: chunk.total_duration_seconds as number,
        file_path: `uploads/${chunk.original_evidence_name}`, // Reconstruct file path
      }))
      .sort((a, b) => a.chunk_index - b.chunk_index);

    return {
      success: true,
      chunks: readyChunks,
    };

  } catch (error) {
    console.error('[CHUNK DATABASE] Error preparing chunks for AI:', error);
    return {
      success: false,
      chunks: [],
      error: error instanceof Error ? error.message : 'Unexpected error preparing chunks',
    };
  }
}