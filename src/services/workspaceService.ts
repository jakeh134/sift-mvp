/**
 * Workspace Service - Database Operations with RLS Integration
 * 
 * Handles workspace (case) database operations with complete attorney-client
 * privilege protection through Row Level Security policies.
 * Integrates with WS-001 database schema and WS-002 Twelve Labs service.
 */

import { 
  Workspace, 
  CreateWorkspaceRequest, 
  WorkspaceMetadata,
  WorkspaceOperationContext,
  WORKSPACE_ERROR_CODES,
  WorkspaceError,
  IWorkspaceService
} from '../types/workspace.types';
import { supabaseClient } from '../config/supabase';


/**
 * WorkspaceService implementation with RLS integration
 * Ensures complete attorney-client privilege protection at database level
 */
export class WorkspaceService implements IWorkspaceService {
  
  /**
   * Lists all workspaces for authenticated user with RLS enforcement
   * @param userId - Authenticated user ID for RLS filtering
   * @returns Promise<Workspace[]> - User's workspaces only
   */
  async listUserWorkspaces(userId: string): Promise<Workspace[]> {
    const context: WorkspaceOperationContext = {
      user_id: userId,
      operation: 'list',
      timestamp: new Date().toISOString()
    };

    try {
      // RLS automatically filters by auth.uid() = user_id
      const { data, error } = await supabaseClient
        .from('workspaces')
        .select(`
          id,
          user_id,
          name,
          created_at,
          updated_at,
          evidence_count
        `)
        .eq('user_id', userId) // Explicit filter + RLS enforcement
        .order('updated_at', { ascending: false });

      if (error) {
        throw this.createWorkspaceError(
          'Database query failed',
          'Unable to retrieve your cases - please try again',
          WORKSPACE_ERROR_CODES.DATABASE_OPERATION_ERROR,
          context,
          error
        );
      }

      // Log successful operation for audit trail
      console.log(`[WORKSPACE] Listed ${data?.length || 0} workspaces for user ${userId}`);

      return data || [];

    } catch (error) {
      if (this.isWorkspaceError(error)) {
        throw error;
      }

      throw this.createWorkspaceError(
        'Failed to list workspaces',
        'Unable to load your cases - please contact support if this continues',
        WORKSPACE_ERROR_CODES.DATABASE_OPERATION_ERROR,
        context,
        error
      );
    }
  }

  /**
   * Creates new workspace with atomic database operation
   * Note: Twelve Labs integration handled by controller layer
   * @param userId - Authenticated user ID
   * @param data - Workspace creation request
   * @returns Promise<Workspace> - Created workspace record
   */
  async createWorkspace(userId: string, data: CreateWorkspaceRequest): Promise<Workspace> {
    const context: WorkspaceOperationContext = {
      user_id: userId,
      operation: 'create',
      timestamp: new Date().toISOString()
    };

    try {
      // Validate workspace name
      this.validateWorkspaceName(data.name);

      // Create workspace record (id will be set by Twelve Labs)
      // This method is used by controller after Twelve Labs index creation
      throw new Error('Use createWorkspaceWithIndex for atomic operations');

    } catch (error) {
      if (this.isWorkspaceError(error)) {
        throw error;
      }

      throw this.createWorkspaceError(
        'Failed to create workspace',
        'Unable to create new case - please try again',
        WORKSPACE_ERROR_CODES.WORKSPACE_CREATION_FAILED,
        context,
        error
      );
    }
  }

  /**
   * Creates workspace with Twelve Labs index ID (atomic operation)
   * @param userId - Authenticated user ID
   * @param data - Workspace creation request
   * @param indexId - Twelve Labs index ID (becomes workspace ID)
   * @returns Promise<Workspace> - Created workspace record
   */
  async createWorkspaceWithIndex(
    userId: string, 
    data: CreateWorkspaceRequest, 
    indexId: string
  ): Promise<Workspace> {
    const context: WorkspaceOperationContext = {
      user_id: userId,
      operation: 'create',
      timestamp: new Date().toISOString()
    };

    try {
      // Validate inputs
      this.validateWorkspaceName(data.name);
      this.validateIndexId(indexId);

      // Insert workspace with Twelve Labs index ID
      const { data: workspace, error } = await supabaseClient
        .from('workspaces')
        .insert({
          id: indexId, // Use Twelve Labs index ID as primary key
          user_id: userId,
          name: data.name,
          evidence_count: 0
        })
        .select()
        .single();

      if (error) {
        throw this.createWorkspaceError(
          'Database insertion failed',
          'Unable to create case - please try again',
          WORKSPACE_ERROR_CODES.WORKSPACE_CREATION_FAILED,
          context,
          error
        );
      }

      // Log successful creation for audit trail
      console.log(`[WORKSPACE] Created workspace ${workspace.id} for user ${userId}: "${workspace.name}"`);

      return workspace;

    } catch (error) {
      if (this.isWorkspaceError(error)) {
        throw error;
      }

      throw this.createWorkspaceError(
        'Failed to create workspace with index',
        'Unable to create case with AI capabilities - please contact support',
        WORKSPACE_ERROR_CODES.WORKSPACE_CREATION_FAILED,
        context,
        error
      );
    }
  }

  /**
   * Deletes workspace with RLS enforcement
   * @param userId - Authenticated user ID
   * @param workspaceId - Workspace ID to delete
   */
  async deleteWorkspace(userId: string, workspaceId: string): Promise<void> {
    const context: WorkspaceOperationContext = {
      user_id: userId,
      operation: 'delete',
      workspace_id: workspaceId,
      timestamp: new Date().toISOString()
    };

    try {
      // First verify ownership (RLS + explicit check)
      const ownership = await this.validateWorkspaceOwnership(userId, workspaceId);
      if (!ownership) {
        throw this.createWorkspaceError(
          'Workspace access denied',
          'You do not have permission to delete this case',
          WORKSPACE_ERROR_CODES.UNAUTHORIZED_ACCESS,
          context
        );
      }

      // Delete workspace (RLS ensures user can only delete their own)
      const { error } = await supabaseClient
        .from('workspaces')
        .delete()
        .eq('id', workspaceId)
        .eq('user_id', userId); // Explicit filter + RLS

      if (error) {
        throw this.createWorkspaceError(
          'Database deletion failed',
          'Unable to delete case - please try again',
          WORKSPACE_ERROR_CODES.WORKSPACE_DELETION_FAILED,
          context,
          error
        );
      }

      // Log successful deletion for audit trail
      console.log(`[WORKSPACE] Deleted workspace ${workspaceId} for user ${userId}`);

    } catch (error) {
      if (this.isWorkspaceError(error)) {
        throw error;
      }

      throw this.createWorkspaceError(
        'Failed to delete workspace',
        'Unable to delete case - please contact support if this continues',
        WORKSPACE_ERROR_CODES.WORKSPACE_DELETION_FAILED,
        context,
        error
      );
    }
  }

  /**
   * Gets workspace by ID with ownership validation
   * @param userId - Authenticated user ID
   * @param workspaceId - Workspace ID to retrieve
   * @returns Promise<Workspace | null> - Workspace or null if not found/unauthorized
   */
  async getWorkspaceById(userId: string, workspaceId: string): Promise<Workspace | null> {
    const context: WorkspaceOperationContext = {
      user_id: userId,
      operation: 'read',
      workspace_id: workspaceId,
      timestamp: new Date().toISOString()
    };

    try {
      const { data, error } = await supabaseClient
        .from('workspaces')
        .select('*')
        .eq('id', workspaceId)
        .eq('user_id', userId) // RLS + explicit ownership check
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No rows returned - workspace not found or unauthorized
          return null;
        }
        
        throw this.createWorkspaceError(
          'Database query failed',
          'Unable to access case - please try again',
          WORKSPACE_ERROR_CODES.DATABASE_OPERATION_ERROR,
          context,
          error
        );
      }

      return data;

    } catch (error) {
      if (this.isWorkspaceError(error)) {
        throw error;
      }

      // For read operations, return null on error rather than throwing
      console.warn(`[WORKSPACE] Failed to get workspace ${workspaceId} for user ${userId}:`, error);
      return null;
    }
  }

  /**
   * Validates workspace ownership with RLS enforcement
   * @param userId - Authenticated user ID
   * @param workspaceId - Workspace ID to validate
   * @returns Promise<boolean> - True if user owns workspace
   */
  async validateWorkspaceOwnership(userId: string, workspaceId: string): Promise<boolean> {
    try {
      const workspace = await this.getWorkspaceById(userId, workspaceId);
      return workspace !== null && workspace.user_id === userId;
    } catch (error) {
      console.warn(`[WORKSPACE] Ownership validation failed for ${workspaceId}:`, error);
      return false;
    }
  }

  /**
   * Gets workspace metadata including evidence count and processing status
   * @param userId - Authenticated user ID
   * @param workspaceId - Workspace ID
   * @returns Promise<WorkspaceMetadata> - Workspace metadata
   */
  async getWorkspaceMetadata(userId: string, workspaceId: string): Promise<WorkspaceMetadata> {
    const context: WorkspaceOperationContext = {
      user_id: userId,
      operation: 'read',
      workspace_id: workspaceId,
      timestamp: new Date().toISOString()
    };

    try {
      // Get workspace with evidence count
      const workspace = await this.getWorkspaceById(userId, workspaceId);
      if (!workspace) {
        throw this.createWorkspaceError(
          'Workspace not found',
          'Case not found or you do not have access',
          WORKSPACE_ERROR_CODES.WORKSPACE_NOT_FOUND,
          context
        );
      }

      // Get evidence files metadata
      const { data: evidenceFiles, error: evidenceError } = await supabaseClient
        .from('evidence_files')
        .select('file_size, processing_status, updated_at')
        .eq('workspace_id', workspaceId)
        .eq('user_id', userId); // RLS enforcement

      if (evidenceError) {
        throw this.createWorkspaceError(
          'Failed to get evidence metadata',
          'Unable to load case details - please try again',
          WORKSPACE_ERROR_CODES.DATABASE_OPERATION_ERROR,
          context,
          evidenceError
        );
      }

      // Calculate metadata
      const evidenceCount = evidenceFiles?.length || 0;
      const totalSize = evidenceFiles?.reduce((sum, file) => sum + (file.file_size || 0), 0) || 0;
      const processingFiles = evidenceFiles?.filter(file => file.processing_status === 'processing').length || 0;
      const failedFiles = evidenceFiles?.filter(file => file.processing_status === 'failed').length || 0;
      
      // Determine processing status
      let processingStatus: 'idle' | 'processing' | 'failed' = 'idle';
      if (processingFiles > 0) {
        processingStatus = 'processing';
      } else if (failedFiles > 0) {
        processingStatus = 'failed';
      }

      // Get most recent activity
      const lastActivity = evidenceFiles?.length > 0
        ? evidenceFiles.reduce((latest, file) => 
            new Date(file.updated_at) > new Date(latest) ? file.updated_at : latest,
            workspace.updated_at
          )
        : workspace.updated_at;

      const metadata: WorkspaceMetadata = {
        evidence_count: evidenceCount,
        last_activity: lastActivity,
        total_evidence_size: totalSize,
        processing_status: processingStatus
      };

      return metadata;

    } catch (error) {
      if (this.isWorkspaceError(error)) {
        throw error;
      }

      throw this.createWorkspaceError(
        'Failed to get workspace metadata',
        'Unable to load case details - please contact support',
        WORKSPACE_ERROR_CODES.DATABASE_OPERATION_ERROR,
        context,
        error
      );
    }
  }

  /**
   * Updates workspace metadata (evidence count, etc.)
   * @param userId - Authenticated user ID
   * @param workspaceId - Workspace ID
   * @param metadata - Partial metadata to update
   */
  async updateWorkspaceMetadata(
    userId: string, 
    workspaceId: string, 
    metadata: Partial<WorkspaceMetadata>
  ): Promise<void> {
    const context: WorkspaceOperationContext = {
      user_id: userId,
      operation: 'update',
      workspace_id: workspaceId,
      timestamp: new Date().toISOString()
    };

    try {
      // Validate ownership first
      const ownership = await this.validateWorkspaceOwnership(userId, workspaceId);
      if (!ownership) {
        throw this.createWorkspaceError(
          'Workspace access denied',
          'You do not have permission to update this case',
          WORKSPACE_ERROR_CODES.UNAUTHORIZED_ACCESS,
          context
        );
      }

      // Update workspace record (only evidence_count is stored in workspace table)
      const updateData: any = {};
      if (metadata.evidence_count !== undefined) {
        updateData.evidence_count = metadata.evidence_count;
      }

      if (Object.keys(updateData).length > 0) {
        const { error } = await supabaseClient
          .from('workspaces')  
          .update(updateData)
          .eq('id', workspaceId)
          .eq('user_id', userId); // RLS + explicit filter

        if (error) {
          throw this.createWorkspaceError(
            'Database update failed',
            'Unable to update case information - please try again',
            WORKSPACE_ERROR_CODES.DATABASE_OPERATION_ERROR,
            context,
            error
          );
        }

        console.log(`[WORKSPACE] Updated metadata for workspace ${workspaceId}`);
      }

    } catch (error) {
      if (this.isWorkspaceError(error)) {
        throw error;
      }

      throw this.createWorkspaceError(
        'Failed to update workspace metadata',
        'Unable to update case information - please contact support',
        WORKSPACE_ERROR_CODES.DATABASE_OPERATION_ERROR,
        context,
        error
      );
    }
  }

  // =============================================================================
  // PRIVATE VALIDATION METHODS
  // =============================================================================

  /**
   * Validates workspace name for legal compliance
   * @param name - Workspace name to validate
   */
  private validateWorkspaceName(name: string): void {
    if (!name || name.trim().length === 0) {
      throw this.createWorkspaceError(
        'Invalid workspace name',
        'Case name is required and cannot be empty',
        WORKSPACE_ERROR_CODES.INVALID_WORKSPACE_NAME
      );
    }

    if (name.length > 255) {
      throw this.createWorkspaceError(
        'Workspace name too long',
        'Case name cannot exceed 255 characters',
        WORKSPACE_ERROR_CODES.INVALID_WORKSPACE_NAME
      );
    }

    // Check for potentially problematic characters
    const invalidChars = /[<>:"|?*]/g;
    if (invalidChars.test(name)) {
      throw this.createWorkspaceError(
        'Invalid characters in workspace name',
        'Case name contains invalid characters. Please use only letters, numbers, spaces, hyphens, and underscores',
        WORKSPACE_ERROR_CODES.INVALID_WORKSPACE_NAME
      );
    }
  }

  /**
   * Validates Twelve Labs index ID format
   * @param indexId - Index ID to validate
   */
  private validateIndexId(indexId: string): void {
    if (!indexId || indexId.trim().length === 0) {
      throw this.createWorkspaceError(
        'Invalid index ID',
        'AI service integration failed - please try again',
        WORKSPACE_ERROR_CODES.TWELVE_LABS_INTEGRATION_ERROR
      );
    }

    // Basic format validation (Twelve Labs IDs are typically alphanumeric)
    if (!/^[a-zA-Z0-9_-]+$/.test(indexId)) {
      throw this.createWorkspaceError(
        'Invalid index ID format',
        'AI service integration failed - invalid identifier format',
        WORKSPACE_ERROR_CODES.TWELVE_LABS_INTEGRATION_ERROR
      );
    }
  }

  // =============================================================================
  // ERROR HANDLING UTILITIES
  // =============================================================================

  /**
   * Creates structured workspace error with legal-friendly messaging
   */
  private createWorkspaceError(
    error: string,
    message: string,
    code: WORKSPACE_ERROR_CODES,
    context?: WorkspaceOperationContext,
    originalError?: any
  ): WorkspaceError {
    const workspaceError: WorkspaceError = {
      error,
      message,
      code,
      timestamp: new Date().toISOString(),
      workspace_id: context?.workspace_id,
      user_id: context?.user_id
    };

    // Log error for debugging (no PII)
    console.error(`[WORKSPACE ERROR] ${code}: ${error}`, {
      context,
      originalError: originalError?.message || originalError
    });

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
 * Singleton workspace service instance
 */
let workspaceServiceInstance: WorkspaceService | null = null;

/**
 * Gets or creates the singleton WorkspaceService instance
 * @returns WorkspaceService instance
 */
export function getWorkspaceService(): WorkspaceService {
  if (!workspaceServiceInstance) {
    workspaceServiceInstance = new WorkspaceService();
  }
  return workspaceServiceInstance;
}

/**
 * Resets the singleton instance (primarily for testing)
 */
export function resetWorkspaceService(): void {
  workspaceServiceInstance = null;
}

export default WorkspaceService;