import { Router } from 'express';
import { 
  uploadEvidence, 
  getEvidenceStatus, 
  getWorkspaceEvidence,
  getWorkspaceEvidenceStatus
} from '../controllers/evidence.controller';
import { authenticateUser } from '../middleware/auth.middleware';
import { validateWorkspaceAccess } from '../middleware/workspaceAuth';
import { 
  uploadSingleEvidence,
  handleUploadError,
  validateUploadRequest,
  checkDiskSpace,
  createUploadTimeout,
  getUploadConfig
} from '../middleware/upload.middleware';

// =============================================================================
// EVIDENCE ROUTES - Legal Evidence Upload & Management API
// =============================================================================

const router = Router();

/**
 * Upload evidence file to workspace
 * POST /api/workspaces/:workspaceId/evidence/upload
 * 
 * Middleware chain:
 * 1. Authentication - Verify user session
 * 2. Disk space check - Ensure sufficient storage
 * 3. Upload timeout - Prevent hanging uploads
 * 4. File upload - Handle multipart form data
 * 5. Upload error handling - Convert errors to legal-friendly messages
 * 6. Workspace access validation - Verify ownership
 * 7. Upload request validation - Validate file and context
 * 8. Controller - Process upload and create evidence record
 */
router.post(
  '/workspaces/:workspaceId/evidence/upload',
  authenticateUser,                    // Require authentication
  checkDiskSpace,                      // Check available storage
  createUploadTimeout(30 * 60 * 1000), // 30-minute timeout for large files
  uploadSingleEvidence,                // Handle file upload
  handleUploadError,                   // Convert upload errors to legal format
  validateWorkspaceAccess,             // Verify workspace ownership
  validateUploadRequest,               // Validate upload context
  uploadEvidence                       // Process upload
);

/**
 * Get evidence processing status
 * GET /api/evidence/:evidenceId/status
 * 
 * Returns current processing status, progress, and estimated completion time
 * Includes attorney-client privilege protection through RLS
 */
router.get(
  '/evidence/:evidenceId/status',
  authenticateUser,                    // Require authentication
  getEvidenceStatus                    // Get processing status
);

/**
 * Get workspace evidence processing status overview
 * GET /api/workspaces/:workspaceId/evidence/status
 * 
 * Returns aggregated status information for all evidence in workspace
 * Includes chunk aggregation and overall progress metrics
 */
router.get(
  '/workspaces/:workspaceId/evidence/status',
  authenticateUser,                    // Require authentication  
  validateWorkspaceAccess,             // Verify workspace ownership
  getWorkspaceEvidenceStatus           // Get workspace status overview
);

/**
 * Get all evidence files for workspace
 * GET /api/workspaces/:workspaceId/evidence
 * 
 * Returns paginated list of evidence files with basic metadata
 * Query parameters:
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 20, max: 100)
 */
router.get(
  '/workspaces/:workspaceId/evidence',
  authenticateUser,                    // Require authentication
  validateWorkspaceAccess,             // Verify workspace ownership
  getWorkspaceEvidence                 // Get evidence list
);

/**
 * Get upload configuration
 * GET /api/evidence/upload-config
 * 
 * Returns current upload limits and supported file formats
 * Used by frontend to configure upload interface
 */
router.get(
  '/evidence/upload-config',
  getUploadConfig                      // Return upload configuration
);

// =============================================================================
// FUTURE ENDPOINT PLACEHOLDERS - TO BE IMPLEMENTED IN LATER EPICS
// =============================================================================

/**
 * Delete evidence file (Epic 8 - Deployment & Management)
 * DELETE /api/evidence/:evidenceId
 * 
 * Placeholder for evidence deletion functionality
 * Will include proper cleanup of files and database records
 */
// router.delete('/evidence/:evidenceId', authenticateUser, deleteEvidence);

/**
 * Update evidence metadata (Epic 6 - Chat Interface)
 * PATCH /api/evidence/:evidenceId
 * 
 * Placeholder for evidence metadata updates
 * Will support case reference updates and descriptions
 */
// router.patch('/evidence/:evidenceId', authenticateUser, updateEvidenceMetadata);

/**
 * Get evidence file download (Epic 8 - Deployment & Management)
 * GET /api/evidence/:evidenceId/download
 * 
 * Placeholder for secure evidence file download
 * Will include access logging and attorney-client privilege validation
 */
// router.get('/evidence/:evidenceId/download', authenticateUser, downloadEvidence);

/**
 * Retry failed evidence processing (Epic 3 - Future Enhancement)
 * POST /api/evidence/:evidenceId/retry
 * 
 * Placeholder for retrying failed processing operations
 * Will restart FFMPEG or Twelve Labs processing as needed
 */
// router.post('/evidence/:evidenceId/retry', authenticateUser, retryEvidenceProcessing);

// =============================================================================
// ROUTE VALIDATION AND ERROR HANDLING
// =============================================================================

/**
 * Route parameter validation middleware
 * Validates UUID format for evidenceId and workspaceId parameters
 */
router.param('evidenceId', (_req, res, next, evidenceId) => {
  // Basic UUID format validation
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  
  if (!uuidRegex.test(evidenceId)) {
    res.status(400).json({
      error: 'Invalid evidence identifier',
      message: 'Evidence identifier must be a valid UUID',
      code: 'INVALID_EVIDENCE_ID',
      timestamp: new Date().toISOString(),
    });
    return;
  }
  
  next();
});

router.param('workspaceId', (_req, res, next, workspaceId) => {
  // Workspace ID validation (could be UUID or other format)
  if (!workspaceId || workspaceId.trim().length === 0) {
    res.status(400).json({
      error: 'Invalid workspace identifier',
      message: 'Case identifier is required and cannot be empty',
      code: 'INVALID_WORKSPACE_ID',
      timestamp: new Date().toISOString(),
    });
    return;
  }
  
  if (workspaceId.length > 100) {
    res.status(400).json({
      error: 'Invalid workspace identifier',
      message: 'Case identifier is too long',
      code: 'INVALID_WORKSPACE_ID',
      timestamp: new Date().toISOString(),
    });
    return;
  }
  
  next();
});

// =============================================================================
// ROUTE DOCUMENTATION AND METADATA
// =============================================================================

/**
 * Evidence API Route Documentation
 * 
 * This router provides the following endpoints for legal evidence management:
 * 
 * 1. POST /workspaces/:workspaceId/evidence/upload
 *    - Upload evidence files up to 20GB
 *    - Supports MP4, AVI, MOV, MP3, WAV formats
 *    - Attorney-client privilege protection via RLS
 *    - Comprehensive file validation and security scanning
 * 
 * 2. GET /evidence/:evidenceId/status
 *    - Real-time processing status updates
 *    - Progress tracking and time estimates
 *    - Error reporting with legal-friendly messages
 * 
 * 3. GET /workspaces/:workspaceId/evidence
 *    - Paginated evidence listing
 *    - Basic metadata and processing status
 *    - Workspace-scoped with ownership validation
 * 
 * 4. GET /evidence/upload-config
 *    - Frontend configuration endpoint
 *    - Current limits and supported formats
 *    - No authentication required
 * 
 * Security Features:
 * - JWT authentication on all protected endpoints
 * - Row Level Security (RLS) for data isolation
 * - Workspace ownership validation
 * - File type and size validation
 * - Malicious file detection
 * - Comprehensive audit logging
 * 
 * Legal Compliance:
 * - Attorney-client privilege protection
 * - Professional error messaging
 * - Evidence integrity validation
 * - Secure file handling and cleanup
 * - Audit trail for legal requirements
 */

export default router;