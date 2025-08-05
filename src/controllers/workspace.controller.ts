/**
 * Workspace Controller - Business Logic and API Orchestration
 * 
 * Orchestrates workspace operations between database service and Twelve Labs
 * integration with atomic operations, rollback capabilities, and legal error handling.
 * Implements TDD_MVP.md API specifications exactly.
 */

import { Response } from 'express';
import {
  AuthenticatedWorkspaceRequest,
  CreateWorkspaceResponse,
  WorkspaceListResponse,
  WorkspaceDeleteResponse,
  WORKSPACE_ERROR_CODES,
  WorkspaceError,
  IWorkspaceController
} from '../types/workspace.types';
import { getWorkspaceService } from '../services/workspaceService';
import { getTwelveLabsService } from '../services/twelveLabsService';


/**
 * WorkspaceController implementation
 * Handles HTTP requests with atomic database + Twelve Labs operations
 */
export class WorkspaceController implements IWorkspaceController {
  private workspaceService = getWorkspaceService();
  private twelveLabsService = getTwelveLabsService();

  /**
   * GET /workspaces - List user workspaces with metadata
   * TDD_MVP.md lines 626-628
   */
  async listWorkspaces(req: AuthenticatedWorkspaceRequest, res: Response): Promise<void> {
    const startTime = Date.now();
    const userId = req.user.id;

    try {
      // Get user workspaces with RLS enforcement
      const workspaces = await this.workspaceService.listUserWorkspaces(userId);

      // Enhance with metadata for legal case management
      const enhancedWorkspaces = await Promise.all(
        workspaces.map(async (workspace) => {
          try {
            const metadata = await this.workspaceService.getWorkspaceMetadata(userId, workspace.id);
            return {
              ...workspace,
              metadata
            };
          } catch (error) {
            // If metadata fails, return workspace without it (non-blocking)
            console.warn(`[WORKSPACE] Failed to get metadata for ${workspace.id}:`, error);
            return workspace;
          }
        })
      );

      const response: WorkspaceListResponse = {
        workspaces: enhancedWorkspaces,
        total: enhancedWorkspaces.length,
        user_id: userId
      };

      const duration = Date.now() - startTime;
      
      // Log successful operation for audit trail
      console.log(`[WORKSPACE] Listed ${response.total} workspaces for user ${userId} (${duration}ms)`);

      res.status(200).json(response);

    } catch (error) {
      const duration = Date.now() - startTime;
      
      console.error(`[WORKSPACE] List workspaces failed for user ${userId} (${duration}ms):`, error);

      const workspaceError = this.handleControllerError(
        error,
        'Failed to list workspaces',
        'Unable to load your cases - please try again',
        WORKSPACE_ERROR_CODES.DATABASE_OPERATION_ERROR
      );

      res.status(500).json(workspaceError);
    }
  }

  /**
   * POST /workspaces - Create workspace with atomic Twelve Labs index creation
   * TDD_MVP.md lines 630-633
   */
  async createWorkspace(req: AuthenticatedWorkspaceRequest, res: Response): Promise<void> {
    const startTime = Date.now();
    const userId = req.user.id;
    const { name } = req.body;

    // Validate request body
    if (!name || typeof name !== 'string') {
      const error: WorkspaceError = {
        error: 'Invalid request body',
        message: 'Case name is required and must be a text value',
        code: WORKSPACE_ERROR_CODES.INVALID_WORKSPACE_NAME,
        timestamp: new Date().toISOString(),
        user_id: userId
      };
      res.status(400).json(error);
      return;
    }

    let indexId: string | null = null;
    let rollbackPerformed = false;

    try {
      console.log(`[WORKSPACE] Creating workspace "${name}" for user ${userId}`);

      // Step 1: Create Twelve Labs index first (atomic operation start)
      indexId = await this.twelveLabsService.createWorkspaceIndex(name);
      
      console.log(`[WORKSPACE] Twelve Labs index created: ${indexId}`);

      // Step 2: Create workspace database record with index ID
      const workspace = await this.workspaceService.createWorkspaceWithIndex(
        userId,
        { name },
        indexId
      );

      console.log(`[WORKSPACE] Database record created for workspace ${workspace.id}`);

      // Step 3: Verify Twelve Labs index is healthy
      const indexHealthy = await this.twelveLabsService.validateIndexHealth(indexId);
      if (!indexHealthy) {
        throw new Error('Twelve Labs index health check failed after creation');
      }

      // Success - prepare response
      const indexStatus = await this.twelveLabsService.getIndexStatus(indexId);
      
      const response: CreateWorkspaceResponse = {
        workspace,
        index: {
          id: indexStatus.id,
          name: `legal_workspace_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
          engines: [{ name: 'marengo2.7', options: ['visual', 'audio'] }], // Updated to match real API
          created_at: workspace.created_at,
          updated_at: workspace.updated_at,
          video_count: indexStatus.video_count,
          total_duration: 0
        }
      };

      const duration = Date.now() - startTime;

      // Log successful atomic operation
      console.log(`[WORKSPACE] Atomic workspace creation completed for user ${userId}: ${workspace.id} (${duration}ms)`);

      res.status(201).json(response);

    } catch (error) {
      const duration = Date.now() - startTime;
      
      console.error(`[WORKSPACE] Atomic workspace creation failed for user ${userId} (${duration}ms):`, error);

      // Rollback: Clean up created resources
      if (indexId) {
        try {
          console.log(`[WORKSPACE] Initiating rollback for index ${indexId}`);
          
          // Delete Twelve Labs index
          await this.twelveLabsService.deleteWorkspaceIndex(indexId);
          
          // Database record should cascade delete via foreign key or be cleaned up
          // If it exists, try to clean it up
          try {
            await this.workspaceService.deleteWorkspace(userId, indexId);
          } catch (dbError) {
            // Database record might not exist if creation failed before this step
            console.warn(`[WORKSPACE] Database cleanup during rollback failed (expected if DB creation failed):`, dbError);
          }
          
          rollbackPerformed = true;
          console.log(`[WORKSPACE] Rollback completed for index ${indexId}`);
          
        } catch (rollbackError) {
          console.error(`[WORKSPACE] Rollback failed for index ${indexId}:`, rollbackError);
          
          // Log critical error requiring manual cleanup
          console.error(`[WORKSPACE CRITICAL] Manual cleanup required - Index: ${indexId}, User: ${userId}`);
        }
      }

      const workspaceError = this.handleControllerError(
        error,
        'Failed to create workspace',
        rollbackPerformed 
          ? 'Unable to create case - setup was reversed automatically, please try again'
          : 'Unable to create case - please contact support if this continues',
        WORKSPACE_ERROR_CODES.WORKSPACE_CREATION_FAILED,
        { rollback_performed: rollbackPerformed }
      );

      res.status(500).json(workspaceError);
    }
  }

  /**
   * DELETE /workspaces/:id - Secure deletion with authorization and cleanup
   * TDD_MVP.md lines 635-638
   */
  async deleteWorkspace(req: AuthenticatedWorkspaceRequest, res: Response): Promise<void> {
    const startTime = Date.now();
    const userId = req.user.id;
    const workspaceId = req.params.id;

    if (!workspaceId) {
      const error: WorkspaceError = {
        error: 'Missing workspace ID',
        message: 'Case identifier is required for deletion',
        code: WORKSPACE_ERROR_CODES.WORKSPACE_NOT_FOUND,
        timestamp: new Date().toISOString(),
        user_id: userId
      };
      res.status(400).json(error);
      return;
    }

    try {
      console.log(`[WORKSPACE] Deleting workspace ${workspaceId} for user ${userId}`);

      // Step 1: Validate ownership and get workspace details
      const workspace = await this.workspaceService.getWorkspaceById(userId, workspaceId);
      if (!workspace) {
        const error: WorkspaceError = {
          error: 'Workspace not found',
          message: 'Case not found or you do not have permission to delete it',
          code: WORKSPACE_ERROR_CODES.WORKSPACE_NOT_FOUND,
          timestamp: new Date().toISOString(), 
          workspace_id: workspaceId,
          user_id: userId
        };
        res.status(404).json(error);
        return;
      }

      // Step 2: Check if workspace has evidence (confirmation safeguard)
      const metadata = await this.workspaceService.getWorkspaceMetadata(userId, workspaceId);
      if (metadata.evidence_count > 0) {
        // For MVP, we'll allow deletion but log the warning
        console.warn(`[WORKSPACE] Deleting workspace ${workspaceId} with ${metadata.evidence_count} evidence files`);
      }

      // Step 3: Delete Twelve Labs index first
      try {
        await this.twelveLabsService.deleteWorkspaceIndex(workspaceId);
        console.log(`[WORKSPACE] Twelve Labs index deleted: ${workspaceId}`);
      } catch (indexError) {
        console.warn(`[WORKSPACE] Twelve Labs index deletion failed for ${workspaceId}:`, indexError);
        // Continue with database deletion even if index deletion fails
      }

      // Step 4: Delete database record (cascades to evidence_files and chat_messages)
      await this.workspaceService.deleteWorkspace(userId, workspaceId);
      console.log(`[WORKSPACE] Database record deleted: ${workspaceId}`);

      const response: WorkspaceDeleteResponse = {
        success: true,
        workspace_id: workspaceId,
        message: `Case "${workspace.name}" has been permanently deleted`
      };

      const duration = Date.now() - startTime;

      // Log successful deletion for audit trail
      console.log(`[WORKSPACE] Workspace deletion completed for user ${userId}: ${workspaceId} (${duration}ms)`);

      res.status(200).json(response);

    } catch (error) {
      const duration = Date.now() - startTime;
      
      console.error(`[WORKSPACE] Deletion failed for user ${userId}, workspace ${workspaceId} (${duration}ms):`, error);

      const workspaceError = this.handleControllerError(
        error,
        'Failed to delete workspace',
        'Unable to delete case - please try again or contact support',
        WORKSPACE_ERROR_CODES.WORKSPACE_DELETION_FAILED,
        { workspace_id: workspaceId }
      );

      res.status(500).json(workspaceError);
    }
  }

  // =============================================================================
  // HEALTH CHECK AND STATUS ENDPOINTS (Future Extension)
  // =============================================================================

  /**
   * GET /workspaces/:id/health - Check workspace and index health
   * Future extension for monitoring workspace operational status
   */
  async checkWorkspaceHealth(req: AuthenticatedWorkspaceRequest, res: Response): Promise<void> {
    const userId = req.user.id;
    const workspaceId = req.params.id;

    if (!workspaceId) {
      res.status(400).json({
        error: 'Missing workspace ID',
        message: 'Case identifier is required for health check',
        code: WORKSPACE_ERROR_CODES.WORKSPACE_NOT_FOUND,
        timestamp: new Date().toISOString()
      });
      return;
    }

    try {
      // Validate ownership
      const workspace = await this.workspaceService.getWorkspaceById(userId, workspaceId);
      if (!workspace) {
        res.status(404).json({
          error: 'Workspace not found',
          message: 'Case not found or you do not have access',
          code: WORKSPACE_ERROR_CODES.WORKSPACE_NOT_FOUND,
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Check Twelve Labs index health
      const indexHealthy = await this.twelveLabsService.validateIndexHealth(workspaceId);
      const indexStatus = await this.twelveLabsService.getIndexStatus(workspaceId);
      const metadata = await this.workspaceService.getWorkspaceMetadata(userId, workspaceId);

      const healthStatus = {
        workspace_id: workspaceId,
        workspace_healthy: true, // Database record exists
        index_healthy: indexHealthy,
        index_status: indexStatus,
        metadata,
        overall_health: indexHealthy ? 'healthy' : 'degraded',
        last_checked: new Date().toISOString()
      };

      res.status(200).json(healthStatus);

    } catch (error) {
      const workspaceError = this.handleControllerError(
        error,
        'Failed to check workspace health',
        'Unable to check case status - please try again',
        WORKSPACE_ERROR_CODES.DATABASE_OPERATION_ERROR
      );

      res.status(500).json(workspaceError);
    }
  }

  // =============================================================================
  // PRIVATE ERROR HANDLING UTILITIES
  // =============================================================================

  /**
   * Handles controller-level errors with legal-friendly messaging
   */
  private handleControllerError(
    error: any,
    technicalError: string,
    userMessage: string,
    code: WORKSPACE_ERROR_CODES,
    additionalContext?: Record<string, any>
  ): WorkspaceError {
    // If it's already a WorkspaceError, return it
    if (this.isWorkspaceError(error)) {
      return error;
    }

    // Create new workspace error
    const workspaceError: WorkspaceError = {
      error: technicalError,
      message: userMessage,
      code,
      timestamp: new Date().toISOString(),
      ...additionalContext
    };

    return workspaceError;
  }

  /**
   * Type guard for WorkspaceError
   */
  private isWorkspaceError(error: any): error is WorkspaceError {
    return (
      error &&
      typeof error.error === 'string' &&
      typeof error.message === 'string' &&
      typeof error.code === 'string' &&
      typeof error.timestamp === 'string'
    );
  }


}

/**
 * Singleton workspace controller instance
 */
let workspaceControllerInstance: WorkspaceController | null = null;

/**
 * Gets or creates the singleton WorkspaceController instance
 * @returns WorkspaceController instance
 */
export function getWorkspaceController(): WorkspaceController {
  if (!workspaceControllerInstance) {
    workspaceControllerInstance = new WorkspaceController();
  }
  return workspaceControllerInstance;
}

/**
 * Resets the singleton instance (primarily for testing)
 */
export function resetWorkspaceController(): void {
  workspaceControllerInstance = null;
}

export default WorkspaceController;