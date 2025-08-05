import { Response } from 'express';
import { 
  AuthenticatedEvidenceRequest,
  CreateEvidenceResponse,
  EvidenceStatusResponse,
  WorkspaceEvidenceStatusResponse,
  ChunkProgressInfo,
  EvidenceStatusSummary,
  EvidenceError,
  EVIDENCE_ERROR_CODES,
  LEGAL_ERROR_MESSAGES,
  ProcessingStatus
} from '../types/evidence.types';
import { supabaseClient } from '../config/supabase';
import { validateEvidenceFile, quickValidateFile, sanitizeFileName, formatFileSize } from '../utils/file-validation';
import { cleanupUploadedFile } from '../middleware/upload.middleware';
import { triggerEvidenceProcessing } from '../services/evidenceProcessingService';

// =============================================================================
// EVIDENCE CONTROLLER - Legal Evidence Upload & Management
// =============================================================================

/**
 * Upload evidence file to workspace
 * Handles legal evidence processing with attorney-client privilege protection
 */
export const uploadEvidence = async (
  req: AuthenticatedEvidenceRequest,
  res: Response
): Promise<void> => {
  let uploadedFilePath: string | null = null;

  try {
    // Extract context from authenticated request
    const userId = req.user?.id;
    const workspaceId = req.params.workspaceId;
    const uploadedFile = req.file;

    if (!userId) {
      const error: EvidenceError = {
        error: 'Authentication required',
        message: LEGAL_ERROR_MESSAGES.UNAUTHORIZED_ACCESS,
        code: EVIDENCE_ERROR_CODES.UNAUTHORIZED_ACCESS,
        timestamp: new Date().toISOString(),
        support_id: `auth-${Date.now()}`,
      };
      res.status(401).json(error);
      return;
    }

    if (!workspaceId) {
      const error: EvidenceError = {
        error: 'Missing workspace ID',
        message: 'Case identifier is required for evidence upload',
        code: EVIDENCE_ERROR_CODES.MISSING_REQUIRED_FIELDS,
        timestamp: new Date().toISOString(),
        user_id: userId,
        support_id: `workspace-${Date.now()}`,
      };
      res.status(400).json(error);
      return;
    }

    if (!uploadedFile) {
      const error: EvidenceError = {
        error: 'No file uploaded',
        message: 'Please select an evidence file to upload',
        code: EVIDENCE_ERROR_CODES.MISSING_REQUIRED_FIELDS,
        timestamp: new Date().toISOString(),
        workspace_id: workspaceId,
        user_id: userId,
        support_id: `file-${Date.now()}`,
      };
      res.status(400).json(error);
      return;
    }

    uploadedFilePath = uploadedFile.path;

    // Quick validation before processing
    const quickValidation = quickValidateFile(uploadedFile);
    if (!quickValidation.isValid) {
      cleanupUploadedFile(uploadedFilePath);
      
      const error: EvidenceError = {
        error: 'File validation failed',
        message: quickValidation.error || LEGAL_ERROR_MESSAGES.INVALID_FILE_TYPE,
        code: EVIDENCE_ERROR_CODES.INVALID_FILE_TYPE,
        timestamp: new Date().toISOString(),
        workspace_id: workspaceId,
        user_id: userId,
        support_id: `validation-${Date.now()}`,
      };
      res.status(400).json(error);
      return;
    }

    // Verify workspace ownership with RLS
    const { data: workspace, error: workspaceError } = await supabaseClient
      .from('workspaces')
      .select('id, name, user_id')
      .eq('id', workspaceId)
      .eq('user_id', userId)
      .single();

    if (workspaceError || !workspace) {
      cleanupUploadedFile(uploadedFilePath);
      
      console.warn(`[EVIDENCE UPLOAD] Workspace access denied - User ${userId} attempted to access workspace ${workspaceId}`);
      
      const error: EvidenceError = {
        error: 'Workspace access denied',
        message: 'You do not have permission to upload evidence to this case',
        code: EVIDENCE_ERROR_CODES.WORKSPACE_ACCESS_DENIED,
        timestamp: new Date().toISOString(),
        workspace_id: workspaceId,
        user_id: userId,
        support_id: `access-${Date.now()}`,
      };
      res.status(403).json(error);
      return;
    }

    // Sanitize filename for legal compliance
    const sanitizedName = sanitizeFileName(uploadedFile.originalname);

    // Check for duplicate evidence names in workspace
    const { data: existingEvidence, error: duplicateCheckError } = await supabaseClient
      .from('evidence_files')
      .select('id')
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .eq('original_evidence_name', sanitizedName)
      .maybeSingle();

    if (duplicateCheckError) {
      cleanupUploadedFile(uploadedFilePath);
      
      console.error('[EVIDENCE UPLOAD] Database error during duplicate check:', duplicateCheckError);
      
      const error: EvidenceError = {
        error: 'Database error',
        message: LEGAL_ERROR_MESSAGES.DATABASE_ERROR,
        code: EVIDENCE_ERROR_CODES.DATABASE_ERROR,
        timestamp: new Date().toISOString(),
        workspace_id: workspaceId,
        user_id: userId,
        support_id: `db-${Date.now()}`,
      };
      res.status(500).json(error);
      return;
    }

    if (existingEvidence) {
      cleanupUploadedFile(uploadedFilePath);
      
      const error: EvidenceError = {
        error: 'Evidence already exists',
        message: LEGAL_ERROR_MESSAGES.EVIDENCE_ALREADY_EXISTS,
        code: EVIDENCE_ERROR_CODES.EVIDENCE_ALREADY_EXISTS,
        timestamp: new Date().toISOString(),
        workspace_id: workspaceId,
        user_id: userId,
        support_id: `duplicate-${Date.now()}`,
      };
      res.status(409).json(error);
      return;
    }

    // Create evidence record in database
    const evidenceRecord = {
      user_id: userId,
      workspace_id: workspaceId,
      original_evidence_name: sanitizedName,
      file_size: uploadedFile.size,
      processing_status: 'pending' as ProcessingStatus,
      is_chunk: false,
      parent_evidence_id: null,
      chunk_index: null,
      chunk_start_seconds: null,
      total_chunks_for_evidence: null,
      twelve_labs_video_id: null,
      twelve_labs_task_id: null,
      total_duration_seconds: null,
    };

    const { data: createdEvidence, error: createError } = await supabaseClient
      .from('evidence_files')
      .insert([evidenceRecord])
      .select()
      .single();

    if (createError || !createdEvidence) {
      cleanupUploadedFile(uploadedFilePath);
      
      console.error('[EVIDENCE UPLOAD] Database error during evidence creation:', createError);
      
      const error: EvidenceError = {
        error: 'Failed to create evidence record',
        message: LEGAL_ERROR_MESSAGES.DATABASE_ERROR,
        code: EVIDENCE_ERROR_CODES.DATABASE_ERROR,
        timestamp: new Date().toISOString(),
        workspace_id: workspaceId,
        user_id: userId,
        support_id: `create-${Date.now()}`,
      };
      res.status(500).json(error);
      return;
    }

    // Perform comprehensive file validation (async, non-blocking)
    validateEvidenceFile(uploadedFile, {
      enableSecurityScan: true,
      extractMetadata: false, // Will be handled in EP-002 FFMPEG pipeline
      strictMimeTypeCheck: true
    }).then(async (validationResult) => {
      try {
        if (!validationResult.isValid) {
          // Update evidence status to failed
          await supabaseClient
            .from('evidence_files')
            .update({ 
              processing_status: 'failed',
              updated_at: new Date().toISOString()
            })
            .eq('id', createdEvidence.id)
            .eq('user_id', userId);

          console.warn(`[EVIDENCE VALIDATION] File validation failed for evidence ${createdEvidence.id}:`, validationResult.errors);
          
          // Note: File cleanup will happen in background, not blocking the response
          cleanupUploadedFile(uploadedFilePath!);
        } else {
          console.log(`[EVIDENCE VALIDATION] File validation passed for evidence ${createdEvidence.id}`);
          
          // Trigger FFMPEG processing pipeline (EP-002 integration)
          await triggerEvidenceProcessing(
            createdEvidence.id,
            uploadedFilePath!,
            userId,
            workspaceId
          );
          
          // Note: Status will be updated by the processing pipeline
          // No need to manually set to 'ready' here
        }
      } catch (backgroundError) {
        console.error('[EVIDENCE VALIDATION] Background validation error:', backgroundError);
      }
    }).catch((backgroundError) => {
      console.error('[EVIDENCE VALIDATION] Background validation promise error:', backgroundError);
    });

    // Log successful upload for audit trail
    console.log(`[EVIDENCE UPLOAD] Successful upload - User: ${userId}, Workspace: ${workspaceId}, Evidence: ${createdEvidence.id}, File: ${sanitizedName} (${formatFileSize(uploadedFile.size)})`);

    // Prepare response
    const response: CreateEvidenceResponse = {
      success: true,
      evidence_id: createdEvidence.id,
      filename: sanitizedName,
      file_size: uploadedFile.size,
      processing_status: 'pending',
      estimated_processing_time: estimateProcessingTime(uploadedFile.size),
    };

    res.status(201).json(response);

  } catch (error) {
    console.error('[EVIDENCE UPLOAD] Unexpected error:', error);

    // Cleanup uploaded file on error
    if (uploadedFilePath) {
      cleanupUploadedFile(uploadedFilePath);
    }

    const systemError: EvidenceError = {
      error: 'Upload failed',
      message: LEGAL_ERROR_MESSAGES.UPLOAD_FAILED,
      code: EVIDENCE_ERROR_CODES.UPLOAD_FAILED,
      timestamp: new Date().toISOString(),
      workspace_id: req.params.workspaceId || undefined,
      user_id: req.user?.id || undefined,
      support_id: `system-${Date.now()}`,
    };

    res.status(500).json(systemError);
  }
};

/**
 * Get evidence processing status
 * Provides real-time status updates for evidence processing
 */
export const getEvidenceStatus = async (
  req: AuthenticatedEvidenceRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;
    const evidenceId = req.params.evidenceId;

    if (!userId) {
      const error: EvidenceError = {
        error: 'Authentication required',
        message: LEGAL_ERROR_MESSAGES.UNAUTHORIZED_ACCESS,
        code: EVIDENCE_ERROR_CODES.UNAUTHORIZED_ACCESS,
        timestamp: new Date().toISOString(),
        support_id: `auth-${Date.now()}`,
      };
      res.status(401).json(error);
      return;
    }

    if (!evidenceId) {
      const error: EvidenceError = {
        error: 'Missing evidence ID',
        message: 'Evidence identifier is required',
        code: EVIDENCE_ERROR_CODES.MISSING_REQUIRED_FIELDS,
        timestamp: new Date().toISOString(),
        user_id: userId,
        support_id: `evidence-${Date.now()}`,
      };
      res.status(400).json(error);
      return;
    }

    // Fetch evidence with RLS protection including chunk information
    const { data: evidence, error: fetchError } = await supabaseClient
      .from('evidence_files')
      .select(`
        id, 
        original_evidence_name,
        processing_status, 
        file_size, 
        created_at, 
        updated_at,
        is_chunk,
        parent_evidence_id,
        twelve_labs_video_id,
        twelve_labs_task_id,
        total_duration_seconds
      `)
      .eq('id', evidenceId)
      .eq('user_id', userId)
      .single();

    if (fetchError || !evidence) {
      const error: EvidenceError = {
        error: 'Evidence not found',
        message: LEGAL_ERROR_MESSAGES.EVIDENCE_NOT_FOUND,
        code: EVIDENCE_ERROR_CODES.EVIDENCE_NOT_FOUND,
        timestamp: new Date().toISOString(),
        evidence_id: evidenceId,
        user_id: userId,
        support_id: `fetch-${Date.now()}`,
      };
      res.status(404).json(error);
      return;
    }

    let chunkInfo: ChunkProgressInfo | undefined;
    let progressPercentage: number;
    let currentStage: 'upload' | 'ffmpeg_processing' | 'ai_processing' | 'ready';
    let readyForAnalysis: boolean;

    // Check if this is a parent evidence with chunks
    if (!evidence.is_chunk && evidence.parent_evidence_id === null) {
      // Query for chunks if this is a parent evidence
      const { data: chunks, error: chunkError } = await supabaseClient
        .from('evidence_files')
        .select('id, processing_status')
        .eq('parent_evidence_id', evidence.id)
        .eq('user_id', userId);

      if (!chunkError && chunks && chunks.length > 0) {
        // This evidence has chunks - calculate aggregated status
        const totalChunks = chunks.length;
        const completedChunks = chunks.filter(chunk => chunk.processing_status === 'ready').length;
        const failedChunks = chunks.filter(chunk => chunk.processing_status === 'failed' || chunk.processing_status === 'error').length;

        chunkInfo = {
          is_chunked: true,
          total_chunks: totalChunks,
          completed_chunks: completedChunks,
          failed_chunks: failedChunks
        };

        // Calculate progress based on chunk completion
        progressPercentage = Math.round((completedChunks / totalChunks) * 100);
        readyForAnalysis = completedChunks === totalChunks && failedChunks === 0;
        
        // Determine current stage based on chunk states
        if (completedChunks === totalChunks) {
          currentStage = 'ready';
        } else if (chunks.some(chunk => chunk.processing_status === 'processing')) {
          currentStage = 'ai_processing';
        } else {
          currentStage = 'ffmpeg_processing';
        }
      } else {
        // No chunks - single file processing
        chunkInfo = {
          is_chunked: false,
          total_chunks: 1,
          completed_chunks: evidence.processing_status === 'ready' ? 1 : 0,
          failed_chunks: evidence.processing_status === 'failed' || evidence.processing_status === 'error' ? 1 : 0
        };
        
        progressPercentage = calculateProgressPercentage(evidence.processing_status);
        readyForAnalysis = evidence.processing_status === 'ready';
        currentStage = determineCurrentStage(evidence.processing_status, evidence.twelve_labs_task_id);
      }
    } else {
      // This is a chunk - return individual chunk status
      chunkInfo = {
        is_chunked: true,
        total_chunks: 1,
        completed_chunks: evidence.processing_status === 'ready' ? 1 : 0,
        failed_chunks: evidence.processing_status === 'failed' || evidence.processing_status === 'error' ? 1 : 0
      };
      
      progressPercentage = calculateProgressPercentage(evidence.processing_status);
      readyForAnalysis = evidence.processing_status === 'ready';
      currentStage = determineCurrentStage(evidence.processing_status, evidence.twelve_labs_task_id);
    }
    
    // Estimate remaining time based on current status
    const estimatedTimeRemaining = calculateEstimatedTimeRemaining(
      evidence.processing_status,
      evidence.file_size,
      evidence.created_at
    );

    const statusResponse: EvidenceStatusResponse = {
      evidence_id: evidence.id,
      filename: evidence.original_evidence_name,
      processing_status: evidence.processing_status,
      progress_percentage: progressPercentage,
      estimated_time_remaining: estimatedTimeRemaining,
      current_stage: currentStage,
      chunk_info: chunkInfo,
      error_message: evidence.processing_status === 'failed' ? 'Processing failed - please contact support' : null,
      ready_for_analysis: readyForAnalysis,
    };

    res.json(statusResponse);

  } catch (error) {
    console.error('[EVIDENCE STATUS] Unexpected error:', error);

    const systemError: EvidenceError = {
      error: 'Status check failed',
      message: 'Unable to retrieve evidence status - please try again',
      code: EVIDENCE_ERROR_CODES.DATABASE_ERROR,
      timestamp: new Date().toISOString(),
      evidence_id: req.params.evidenceId || undefined,
      user_id: req.user?.id || undefined,
      support_id: `status-${Date.now()}`,
    };

    res.status(500).json(systemError);
  }
};

/**
 * Get workspace evidence processing status overview
 * Provides aggregated status information for all evidence in workspace
 */
export const getWorkspaceEvidenceStatus = async (
  req: AuthenticatedEvidenceRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;
    const workspaceId = req.params.workspaceId;

    if (!userId) {
      const error: EvidenceError = {
        error: 'Authentication required',
        message: LEGAL_ERROR_MESSAGES.UNAUTHORIZED_ACCESS,
        code: EVIDENCE_ERROR_CODES.UNAUTHORIZED_ACCESS,
        timestamp: new Date().toISOString(),
        support_id: `auth-${Date.now()}`,
      };
      res.status(401).json(error);
      return;
    }

    if (!workspaceId) {
      const error: EvidenceError = {
        error: 'Missing workspace ID',
        message: 'Case identifier is required',
        code: EVIDENCE_ERROR_CODES.MISSING_REQUIRED_FIELDS,
        timestamp: new Date().toISOString(),
        user_id: userId,
        support_id: `workspace-${Date.now()}`,
      };
      res.status(400).json(error);
      return;
    }

    // Verify workspace access
    const { data: workspace, error: workspaceError } = await supabaseClient
      .from('workspaces')
      .select('id')
      .eq('id', workspaceId)
      .eq('user_id', userId)
      .single();

    if (workspaceError || !workspace) {
      const error: EvidenceError = {
        error: 'Workspace access denied',
        message: 'You do not have permission to view evidence status in this case',
        code: EVIDENCE_ERROR_CODES.WORKSPACE_ACCESS_DENIED,
        timestamp: new Date().toISOString(),
        workspace_id: workspaceId,
        user_id: userId,
        support_id: `access-${Date.now()}`,
      };
      res.status(403).json(error);
      return;
    }

    // Fetch all evidence files for the workspace (parent files only)
    const { data: evidenceFiles, error: fetchError } = await supabaseClient
      .from('evidence_files')
      .select(`
        id,
        original_evidence_name,
        processing_status,
        created_at,
        updated_at,
        is_chunk,
        parent_evidence_id
      `)
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .eq('is_chunk', false) // Only parent files
      .order('created_at', { ascending: false });

    if (fetchError) {
      console.error('[WORKSPACE STATUS] Database error:', fetchError);
      
      const error: EvidenceError = {
        error: 'Failed to retrieve workspace status',
        message: LEGAL_ERROR_MESSAGES.DATABASE_ERROR,
        code: EVIDENCE_ERROR_CODES.DATABASE_ERROR,
        timestamp: new Date().toISOString(),
        workspace_id: workspaceId,
        user_id: userId,
        support_id: `fetch-${Date.now()}`,
      };
      res.status(500).json(error);
      return;
    }

    // Build evidence status summaries
    const evidenceStatusList: EvidenceStatusSummary[] = [];
    let totalFiles = 0;
    let readyFiles = 0;
    let processingFiles = 0;
    let failedFiles = 0;

    for (const evidence of evidenceFiles || []) {
      // Check if this evidence has chunks
      const { data: chunks } = await supabaseClient
        .from('evidence_files')
        .select('processing_status')
        .eq('parent_evidence_id', evidence.id)
        .eq('user_id', userId);

      let effectiveStatus: 'ready' | 'processing' | 'pending' | 'failed';
      let processingCompleted: string | undefined;

      if (chunks && chunks.length > 0) {
        // Has chunks - aggregate status
        const readyChunks = chunks.filter(chunk => chunk.processing_status === 'ready').length;
        const failedChunks = chunks.filter(chunk => chunk.processing_status === 'failed' || chunk.processing_status === 'error').length;
        
        if (readyChunks === chunks.length && failedChunks === 0) {
          effectiveStatus = 'ready';
          processingCompleted = evidence.updated_at;
        } else if (failedChunks > 0) {
          effectiveStatus = 'failed';
        } else if (readyChunks > 0) {
          effectiveStatus = 'processing';
        } else {
          effectiveStatus = 'pending';
        }
      } else {
        // No chunks - use direct status
        switch (evidence.processing_status) {
          case 'ready':
            effectiveStatus = 'ready';
            processingCompleted = evidence.updated_at;
            break;
          case 'failed':
          case 'error':
            effectiveStatus = 'failed';
            break;
          case 'processing':
            effectiveStatus = 'processing';
            break;
          case 'pending':
          default:
            effectiveStatus = 'pending';
            break;
        }
      }

      // Add to summary list
      evidenceStatusList.push({
        evidence_id: evidence.id,
        filename: evidence.original_evidence_name,
        status: effectiveStatus,
        upload_time: evidence.created_at,
        processing_completed: processingCompleted,
      });

      // Update counters
      totalFiles++;
      switch (effectiveStatus) {
        case 'ready':
          readyFiles++;
          break;
        case 'processing':
        case 'pending':
          processingFiles++;
          break;
        case 'failed':
          failedFiles++;
          break;
      }
    }

    const response: WorkspaceEvidenceStatusResponse = {
      workspace_id: workspaceId,
      evidence_files: evidenceStatusList,
      overall_status: {
        total_files: totalFiles,
        ready_files: readyFiles,
        processing_files: processingFiles,
        failed_files: failedFiles,
      },
    };

    res.json(response);

  } catch (error) {
    console.error('[WORKSPACE STATUS] Unexpected error:', error);

    const systemError: EvidenceError = {
      error: 'Status check failed',
      message: 'Unable to retrieve workspace status - please try again',
      code: EVIDENCE_ERROR_CODES.DATABASE_ERROR,
      timestamp: new Date().toISOString(),
      workspace_id: req.params.workspaceId || undefined,
      user_id: req.user?.id || undefined,
      support_id: `status-${Date.now()}`,
    };

    res.status(500).json(systemError);
  }
};

/**
 * Get all evidence files for a workspace
 * Returns paginated list of evidence with basic metadata
 */
export const getWorkspaceEvidence = async (
  req: AuthenticatedEvidenceRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;
    const workspaceId = req.params.workspaceId;
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100); // Max 100 items per page
    const offset = (page - 1) * limit;

    if (!userId) {
      const error: EvidenceError = {
        error: 'Authentication required',
        message: LEGAL_ERROR_MESSAGES.UNAUTHORIZED_ACCESS,
        code: EVIDENCE_ERROR_CODES.UNAUTHORIZED_ACCESS,
        timestamp: new Date().toISOString(),
        support_id: `auth-${Date.now()}`,
      };
      res.status(401).json(error);
      return;
    }

    if (!workspaceId) {
      const error: EvidenceError = {
        error: 'Missing workspace ID',
        message: 'Case identifier is required',
        code: EVIDENCE_ERROR_CODES.MISSING_REQUIRED_FIELDS,
        timestamp: new Date().toISOString(),
        user_id: userId,
        support_id: `workspace-${Date.now()}`,
      };
      res.status(400).json(error);
      return;
    }

    // Verify workspace access
    const { data: workspace, error: workspaceError } = await supabaseClient
      .from('workspaces')
      .select('id')
      .eq('id', workspaceId)
      .eq('user_id', userId)
      .single();

    if (workspaceError || !workspace) {
      const error: EvidenceError = {
        error: 'Workspace access denied',
        message: 'You do not have permission to view evidence in this case',
        code: EVIDENCE_ERROR_CODES.WORKSPACE_ACCESS_DENIED,
        timestamp: new Date().toISOString(),
        workspace_id: workspaceId,
        user_id: userId,
        support_id: `access-${Date.now()}`,
      };
      res.status(403).json(error);
      return;
    }

    // Fetch evidence files with pagination
    const { data: evidenceFiles, error: fetchError, count } = await supabaseClient
      .from('evidence_files')
      .select(`
        id,
        original_evidence_name,
        file_size,
        processing_status,
        is_chunk,
        total_duration_seconds,
        created_at,
        updated_at
      `, { count: 'exact' })
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .eq('is_chunk', false) // Only show parent files, not chunks
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (fetchError) {
      console.error('[WORKSPACE EVIDENCE] Database error:', fetchError);
      
      const error: EvidenceError = {
        error: 'Failed to retrieve evidence',
        message: LEGAL_ERROR_MESSAGES.DATABASE_ERROR,
        code: EVIDENCE_ERROR_CODES.DATABASE_ERROR,
        timestamp: new Date().toISOString(),
        workspace_id: workspaceId,
        user_id: userId,
        support_id: `fetch-${Date.now()}`,
      };
      res.status(500).json(error);
      return;
    }

    const response = {
      success: true,
      evidence: evidenceFiles || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        pages: Math.ceil((count || 0) / limit),
      },
    };

    res.json(response);

  } catch (error) {
    console.error('[WORKSPACE EVIDENCE] Unexpected error:', error);

    const systemError: EvidenceError = {
      error: 'Failed to retrieve evidence',
      message: 'Unable to load evidence list - please try again',
      code: EVIDENCE_ERROR_CODES.DATABASE_ERROR,
      timestamp: new Date().toISOString(),
      workspace_id: req.params.workspaceId || undefined,
      user_id: req.user?.id || undefined,
      support_id: `list-${Date.now()}`,
    };

    res.status(500).json(systemError);
  }
};

// =============================================================================
// UTILITY FUNCTIONS FOR EVIDENCE PROCESSING
// =============================================================================

/**
 * Estimate processing time based on file size
 * Provides user-friendly time estimates for evidence processing
 */
function estimateProcessingTime(fileSize: number): string {
  // Rough estimates based on file size
  // These will be refined in EP-002 and EP-003 with actual processing data
  const sizeInMB = fileSize / (1024 * 1024);

  if (sizeInMB < 100) {
    return "2-3 minutes";
  } else if (sizeInMB < 500) {
    return "5-8 minutes";
  } else if (sizeInMB < 1000) {
    return "10-15 minutes";
  } else {
    return "15-25 minutes";
  }
}

/**
 * Calculate progress percentage based on processing status
 */
function calculateProgressPercentage(status: ProcessingStatus): number {
  switch (status) {
    case 'pending':
      return 0;
    case 'processing':
      return 50;
    case 'ready':
      return 100;
    case 'failed':
    case 'error':
      return 0;
    default:
      return 0;
  }
}

/**
 * Calculate estimated time remaining for processing
 */
function calculateEstimatedTimeRemaining(
  status: ProcessingStatus,
  fileSize: number,
  createdAt: string
): string | null {
  if (status === 'ready') {
    return null;
  }

  if (status === 'failed' || status === 'error') {
    return null;
  }

  if (status === 'pending') {
    return estimateProcessingTime(fileSize);
  }

  if (status === 'processing') {
    // If processing, estimate based on elapsed time and file size
    const elapsed = Date.now() - new Date(createdAt).getTime();
    const elapsedMinutes = elapsed / (1000 * 60);
    
    // Rough calculation: if we're processing, we're probably halfway done
    const estimatedTotalMinutes = elapsedMinutes * 2;
    const remainingMinutes = Math.max(1, estimatedTotalMinutes - elapsedMinutes);
    
    if (remainingMinutes < 2) {
      return "1-2 minutes";
    } else if (remainingMinutes < 5) {
      return "2-5 minutes";
    } else if (remainingMinutes < 10) {
      return "5-10 minutes";
    } else {
      return "10+ minutes";
    }
  }

  return null;
}

/**
 * Determine current processing stage based on status and Twelve Labs integration
 */
function determineCurrentStage(
  status: ProcessingStatus,
  twelveLabsTaskId?: string | null
): 'upload' | 'ffmpeg_processing' | 'ai_processing' | 'ready' {
  switch (status) {
    case 'pending':
      return 'upload';
    case 'processing':
      // If we have a Twelve Labs task ID, we're in AI processing
      if (twelveLabsTaskId) {
        return 'ai_processing';
      }
      // Otherwise, we're in FFMPEG processing
      return 'ffmpeg_processing';
    case 'ready':
      return 'ready';
    case 'failed':
    case 'error':
    default:
      return 'upload';
  }
}

/**
 * Create standardized error response for evidence operations
 */
export function createEvidenceError(
  error: string,
  message: string,
  code: string,
  statusCode: number = 400,
  additionalContext?: Partial<EvidenceError>
): { statusCode: number; error: EvidenceError } {
  return {
    statusCode,
    error: {
      error,
      message,
      code,
      timestamp: new Date().toISOString(),
      support_id: `error-${Date.now()}`,
      ...additionalContext,
    },
  };
}

// =============================================================================
// HOOKS FOR FUTURE EPIC INTEGRATION
// =============================================================================

/**
 * Hook for Twelve Labs integration (EP-003)
 * This will be implemented in the Twelve Labs Integration story
 */
export function triggerTwelveLabsUpload(evidenceId: string, workspaceId: string, filePath: string): void {
  // TODO: Implement in EP-003
  console.log(`[TWELVE LABS HOOK] Ready for AI processing - Evidence: ${evidenceId}, Workspace: ${workspaceId}, File: ${filePath}`);
}

// =============================================================================
// EP-002 FFMPEG PROCESSING INTEGRATION - COMPLETED
// =============================================================================

/**
 * FFMPEG processing integration is now implemented via evidenceProcessingService
 * The triggerEvidenceProcessing function handles:
 * - Video duration analysis
 * - Automatic chunking for long files (>1 hour)
 * - Database record creation for chunks
 * - Timestamp preservation for legal evidence
 * - Error handling and cleanup
 * - Preparation for EP-003 Twelve Labs integration
 */