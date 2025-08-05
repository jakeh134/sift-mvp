/**
 * Twelve Labs Integration Service for Legal Platform
 * 
 * Secure wrapper service for Twelve Labs Video Understanding Platform
 * designed for criminal defense attorney workflows with comprehensive
 * error handling, atomic operations, and legal compliance.
 */

import { TwelveLabs, CreateIndexParams, Index } from 'twelvelabs-js';
import retry from 'async-retry';
import {
  ITwelveLabsServiceExtended,
  IndexStatus,
  WorkspaceIndexData,
  TaskResult,
  ChunkProcessingResult
} from '../types/twelvelabs.types';
import { 
  translateToLegalError, 
  createLegalContext, 
  logSuccessfulOperation,
  legalAuditLogger
} from '../utils/aiErrorHandler';
import config from '../config/twelvelabs.config';

/**
 * Main service class for Twelve Labs integration
 * Implements legal compliance, atomic operations, and professional error handling
 */
export class TwelveLabsService implements ITwelveLabsServiceExtended {
  private client: TwelveLabs;
  private readonly logger = legalAuditLogger;
  
  constructor() {
    // Validate environment configuration
    config.validateEnvironment();
    
    if (process.env.NODE_ENV === 'production') {
      config.validateProduction();
    }
    
    // Initialize Twelve Labs client with secure configuration
    this.client = new TwelveLabs({
      apiKey: config.SERVICE.apiKey,
      version: 'v1.3'
    });
    
    this.logger.info('Twelve Labs Service initialized', {
      baseURL: config.SERVICE.baseURL,
      environment: process.env.NODE_ENV,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Creates a new workspace index with dual models for legal evidence analysis
   * @param workspaceName - Human-readable workspace name
   * @returns Promise<string> - Created index ID
   */
  async createWorkspaceIndex(workspaceName: string): Promise<string> {
    const startTime = Date.now();
    const context = createLegalContext('createWorkspaceIndex', { workspaceName });
    
    try {
      // Validate workspace name
      this.validateWorkspaceName(workspaceName);
      
      // Generate legal compliance index name
      const indexName = config.generateIndexName(workspaceName);
      
      // Create index request with dual models and legal configuration
      const indexRequest: CreateIndexParams = {
        name: indexName,
        models: config.MODELS,
        addons: config.ADDONS
      };
      
      this.logger.info('Creating legal workspace index', {
        workspaceName,
        indexName,
        models: config.MODELS.map(m => m.name),
        context
      });
      
      // Execute index creation with retry logic
      const result = await this.executeWithRetry(async () => {
        return await this.client.index.create(indexRequest);
      });
      
      const duration = Date.now() - startTime;
      
      // Log successful operation for audit trail
      logSuccessfulOperation('createWorkspaceIndex', context, duration, result);
      
      this.logger.info('Legal workspace index created successfully', {
        indexId: result.id,
        workspaceName,
        indexName,
        duration
      });
      
      return result.id;
      
    } catch (error) {
      const duration = Date.now() - startTime;
      
      // If it's a validation error from our own code, throw it directly
      if (error instanceof Error && error.message.includes('Workspace name')) {
        throw error;
      }
      
      const legalError = translateToLegalError(error, {
        ...context,
        operation: 'createWorkspaceIndex'
      });
      
      this.logger.error('Failed to create workspace index', {
        workspaceName,
        error: legalError.message,
        technicalError: error,
        duration,
        context
      });
      
      throw legalError;
    }
  }

  /**
   * Deletes a workspace index with proper cleanup and verification
   * @param indexId - Index identifier to delete
   */
  async deleteWorkspaceIndex(indexId: string): Promise<void> {
    const startTime = Date.now();
    const context = createLegalContext('deleteWorkspaceIndex', { indexId });
    
    try {
      // First verify index exists and get current state
      this.logger.info('Verifying index before deletion', { indexId, context });
      
      const indexInfo = await this.executeWithRetry(async () => {
        return await this.client.index.retrieve(indexId);
      });
      
      this.logger.info('Index verified for deletion', {
        indexId,
        indexName: indexInfo.name,
        videoCount: indexInfo.videoCount
      });
      
      // Perform deletion
      await this.executeWithRetry(async () => {
        return await this.client.index.delete(indexId);
      });
      
      // Verify deletion completed successfully
      await this.verifyIndexDeletion(indexId);
      
      const duration = Date.now() - startTime;
      
      // Log successful operation
      logSuccessfulOperation('deleteWorkspaceIndex', context, duration);
      
      this.logger.info('Legal workspace index deleted successfully', {
        indexId,
        indexName: indexInfo.name,
        duration
      });
      
    } catch (error) {
      const duration = Date.now() - startTime;
      
      // If it's a verification error from our own code, throw it directly
      if (error instanceof Error && error.message.includes('verification failed')) {
        throw error;
      }
      
      const legalError = translateToLegalError(error, {
        ...context,
        operation: 'deleteWorkspaceIndex'
      });
      
      this.logger.error('Failed to delete workspace index', {
        indexId,
        error: legalError.message,
        duration,
        context
      });
      
      throw legalError;
    }
  }

  /**
   * Gets current status and health of an index
   * @param indexId - Index identifier
   * @returns Promise<IndexStatus> - Current index status
   */
  async getIndexStatus(indexId: string): Promise<IndexStatus> {
    const startTime = Date.now();
    const context = createLegalContext('getIndexStatus', { indexId });
    
    try {
      const indexInfo = await this.executeWithRetry(async () => {
        return await this.client.index.retrieve(indexId);
      });
      
      const status: IndexStatus = {
        id: indexInfo.id,
        status: 'ready', // Simplified status mapping
        health: this.assessIndexHealth(indexInfo),
        video_count: indexInfo.videoCount,
        last_updated: indexInfo.updatedAt || indexInfo.createdAt
      };
      
      const duration = Date.now() - startTime;
      logSuccessfulOperation('getIndexStatus', context, duration, status);
      
      return status;
      
    } catch (error) {
      const legalError = translateToLegalError(error, {
        ...context,
        operation: 'getIndexStatus'
      });
      throw legalError;
    }
  }

  /**
   * Validates index health for operational readiness
   * @param indexId - Index identifier
   * @returns Promise<boolean> - True if index is healthy
   */
  async validateIndexHealth(indexId: string): Promise<boolean> {
    try {
      const status = await this.getIndexStatus(indexId);
      return status.health === 'healthy' && status.status === 'ready';
    } catch (error) {
      this.logger.warn('Index health check failed', { indexId, error });
      return false;
    }
  }

  /**
   * Atomic workspace creation with rollback capabilities
   * @param workspaceData - Workspace configuration data
   * @returns Promise<string> - Created index ID
   */
  async createWorkspaceWithRollback(workspaceData: WorkspaceIndexData): Promise<string> {
    const startTime = Date.now();
    const context = createLegalContext('createWorkspaceWithRollback', { 
      workspaceName: workspaceData.name 
    });
    
    let indexId: string | null = null;
    
    try {
      this.logger.info('Starting atomic workspace creation', {
        workspaceName: workspaceData.name,
        context
      });
      
      // Step 1: Create Twelve Labs index
      indexId = await this.createWorkspaceIndex(workspaceData.name);
      
      this.logger.info('Index created, workspace ready', {
        indexId,
        workspaceName: workspaceData.name
      });
      
      // Note: Database operations would be handled by WS-003 backend service
      // This service only manages the Twelve Labs integration layer
      
      const duration = Date.now() - startTime;
      logSuccessfulOperation('createWorkspaceWithRollback', context, duration, { indexId });
      
      return indexId;
      
    } catch (error) {
      this.logger.error('Atomic workspace creation failed, initiating rollback', {
        workspaceName: workspaceData.name,
        indexId,
        error
      });
      
      // Rollback: Clean up created index if it exists
      if (indexId) {
        try {
          await this.deleteWorkspaceIndex(indexId);
          this.logger.info('Rollback completed - index cleaned up', { indexId });
        } catch (rollbackError) {
          this.logger.error('Rollback failed - manual cleanup may be required', {
            indexId,
            rollbackError,
            originalError: error
          });
        }
      }
      
      // Re-throw the original error after rollback attempt
      throw error;
    }
  }

  /**
   * Lists all workspace indexes for the current API key
   * @returns Promise<IndexInfo[]> - Array of index information
   */
  async listWorkspaceIndexes(): Promise<Index[]> {
    const startTime = Date.now();
    const context = createLegalContext('listWorkspaceIndexes');
    
    try {
      const response = await this.executeWithRetry(async () => {
        return await this.client.index.list({
          pageLimit: 50 // Get more results per page
        });
      });
      
      // Filter for legal workspace indexes only
      const workspaceIndexes = response.filter((index: Index) => 
        index.name.startsWith('legal_workspace_')
      );
      
      const duration = Date.now() - startTime;
      logSuccessfulOperation('listWorkspaceIndexes', context, duration, {
        count: workspaceIndexes.length
      });
      
      return workspaceIndexes;
      
    } catch (error) {
      const legalError = translateToLegalError(error, {
        ...context,
        operation: 'listWorkspaceIndexes'
      });
      throw legalError;
    }
  }

  /**
   * Tests connection to Twelve Labs API
   * @returns Promise<boolean> - True if connection successful
   */
  async testConnection(): Promise<boolean> {
    const startTime = Date.now();
    const context = createLegalContext('testConnection');
    
    try {
      // Use lightest possible API call to test connection
      await this.executeWithRetry(async () => {
        return await this.client.index.list({ pageLimit: 1 });
      });
      
      const duration = Date.now() - startTime;
      logSuccessfulOperation('testConnection', context, duration);
      
      this.logger.info('Twelve Labs API connection test successful', { duration });
      return true;
      
    } catch (error) {
      this.logger.error('Twelve Labs API connection test failed', {
        error,
        duration: Date.now() - startTime
      });
      return false;
    }
  }

  /**
   * Executes operations with retry logic and exponential backoff
   * @param operation - Async operation to execute
   * @returns Promise<T> - Operation result
   */
  private async executeWithRetry<T>(operation: () => Promise<T>): Promise<T> {
    return retry(async () => {
      return await operation();
    }, {
      retries: config.RETRY.retries,
      factor: config.RETRY.factor,
      minTimeout: config.RETRY.minTimeout,
      maxTimeout: config.RETRY.maxTimeout,
      onRetry: (error: any, attempt: number) => {
        this.logger.warn(`Twelve Labs API retry attempt ${attempt}`, {
          error: error.message,
          attempt,
          maxRetries: config.RETRY.retries
        });
      }
    });
  }

  /**
   * Validates workspace name for legal compliance
   * @param workspaceName - Name to validate
   */
  private validateWorkspaceName(workspaceName: string): void {
    if (!workspaceName || workspaceName.trim().length === 0) {
      throw new Error('Workspace name is required and cannot be empty');
    }
    
    if (workspaceName.length > config.LEGAL.maxIndexNameLength) {
      throw new Error(`Workspace name cannot exceed ${config.LEGAL.maxIndexNameLength} characters`);
    }
    
    // Check for potentially problematic characters
    const invalidChars = /[<>:"|?*]/g;
    if (invalidChars.test(workspaceName)) {
      throw new Error('Workspace name contains invalid characters. Please use only letters, numbers, spaces, hyphens, and underscores.');
    }
  }

  /**
   * Verifies that index deletion completed successfully
   * @param indexId - Index that should be deleted
   */
  private async verifyIndexDeletion(indexId: string): Promise<void> {
    try {
      // Attempt to retrieve the index - should fail with 404
      await this.client.index.retrieve(indexId);
      
      // If we reach here, deletion verification failed
      throw new Error('Index deletion verification failed - index still exists');
      
    } catch (error) {
      // Expected behavior: 404 error confirms successful deletion
      if ((error as any)?.status === 404 || (error as any)?.code === 404 || 
          (error as any)?.message?.includes('not found') || 
          (error as any)?.message?.includes('404')) {
        // Deletion verified successfully
        return;
      }
      
      // Unexpected error during verification
      throw new Error(`Index deletion verification failed: ${(error as any).message}`);
    }
  }

  /**
   * Upload evidence to Twelve Labs index for AI processing
   * @param filePath - Path to evidence file
   * @param indexId - Workspace index ID
   * @param evidenceId - Evidence record ID for tracking
   * @returns Promise<string> - Task ID for monitoring
   */
  async uploadEvidence(
    filePath: string,
    indexId: string,
    evidenceId: string
  ): Promise<string> {
    const startTime = Date.now();
    const context = createLegalContext('uploadEvidence', { 
      filePath, 
      indexId, 
      evidenceId 
    });

    try {
      this.logger.info('Starting evidence upload to Twelve Labs', {
        evidenceId,
        indexId,
        filePath: filePath.split('/').pop(), // Log only filename for privacy
        context
      });

      // Create upload task using Twelve Labs SDK
      const task = await this.executeWithRetry(async () => {
        return await this.client.task.create({
          indexId: indexId,
          file: filePath
        });
      });

      const duration = Date.now() - startTime;

      // Log successful operation for audit trail
      logSuccessfulOperation('uploadEvidence', context, duration, {
        taskId: task.id,
        videoId: task.videoId
      });

      this.logger.info('Evidence upload task created successfully', {
        evidenceId,
        taskId: task.id,
        videoId: task.videoId,
        indexId,
        duration
      });

      return task.id;

    } catch (error) {
      const duration = Date.now() - startTime;
      
      const legalError = translateToLegalError(error, {
        ...context,
        operation: 'uploadEvidence'
      });

      this.logger.error('Failed to create evidence upload task', {
        evidenceId,
        indexId,
        error: legalError.message,
        technicalError: error,
        duration,
        context
      });

      throw legalError;
    }
  }

  /**
   * Monitor task completion with polling and status updates
   * @param taskId - Twelve Labs task ID
   * @param evidenceId - Evidence record ID for tracking
   * @returns Promise<TaskResult> - Task completion result
   */
  async monitorTaskCompletion(
    taskId: string,
    evidenceId: string
  ): Promise<TaskResult> {
    const startTime = Date.now();
    const context = createLegalContext('monitorTaskCompletion', { 
      taskId, 
      evidenceId 
    });

    try {
      this.logger.info('Starting task monitoring', {
        taskId,
        evidenceId,
        context
      });

      let task = await this.executeWithRetry(async () => {
        return await this.client.task.retrieve(taskId);
      });

      // Poll task status until completion
      const pollInterval = 5000; // 5 seconds
      const maxWaitTime = 60 * 60 * 1000; // 1 hour
      const maxAttempts = Math.floor(maxWaitTime / pollInterval);
      let attempts = 0;

      while (
        (task.status === 'pending' || 
         task.status === 'queued' || 
         task.status === 'validating' || 
         task.status === 'indexing') &&
        attempts < maxAttempts
      ) {
        this.logger.info('Task still processing', {
          taskId,
          evidenceId,
          status: task.status,
          attempt: attempts + 1,
          maxAttempts
        });

        // Wait before next poll
        await new Promise(resolve => setTimeout(resolve, pollInterval));
        attempts++;

        // Retrieve updated task status
        task = await this.executeWithRetry(async () => {
          return await this.client.task.retrieve(taskId);
        });
      }

      const duration = Date.now() - startTime;
      const result: TaskResult = {
        taskId: task.id,
        videoId: task.videoId,
        status: task.status,
        duration: duration,
        estimatedTime: task.estimatedTime,
        systemMetadata: task.systemMetadata
      };

      if (task.status === 'ready') {
        logSuccessfulOperation('monitorTaskCompletion', context, duration, result);
        
        this.logger.info('Task completed successfully', {
          taskId,
          evidenceId,
          videoId: task.videoId,
          finalStatus: task.status,
          totalDuration: duration,
          attempts
        });
      } else {
        this.logger.warn('Task monitoring completed with non-ready status', {
          taskId,
          evidenceId,
          finalStatus: task.status,
          totalDuration: duration,
          attempts
        });
      }

      return result;

    } catch (error) {
      const duration = Date.now() - startTime;
      
      const legalError = translateToLegalError(error, {
        ...context,
        operation: 'monitorTaskCompletion'
      });

      this.logger.error('Task monitoring failed', {
        taskId,
        evidenceId,
        error: legalError.message,
        duration,
        context
      });

      throw legalError;
    }
  }

  /**
   * Process chunked evidence by uploading all chunks to the same workspace index
   * @param parentEvidenceId - Parent evidence record ID
   * @returns Promise<ChunkProcessingResult> - Processing coordination result
   */
  async processChunkedEvidence(parentEvidenceId: string): Promise<ChunkProcessingResult> {
    const startTime = Date.now();
    const context = createLegalContext('processChunkedEvidence', { 
      parentEvidenceId 
    });

    try {
      this.logger.info('Starting chunked evidence processing', {
        parentEvidenceId,
        context
      });

      // Import coordination utilities
      const { getEvidenceChunks, updateEvidenceWithTaskInfo, updateParentEvidenceFromChunks } 
        = await import('../utils/evidence-coordination');
      const { createLegalTaskMonitor } = await import('../utils/task-monitoring');

      // Get all chunks for this parent evidence
      const chunks = await getEvidenceChunks(parentEvidenceId);
      
      if (chunks.length === 0) {
        throw new Error(`No chunks found for parent evidence ${parentEvidenceId}`);
      }

      this.logger.info('Found chunks for processing', {
        parentEvidenceId,
        chunkCount: chunks.length
      });

      const result: ChunkProcessingResult = {
        parentEvidenceId,
        totalChunks: chunks.length,
        completedChunks: 0,
        failedChunks: 0,
        overallStatus: 'processing',
        chunkResults: []
      };

      // Get workspace ID and index ID from first chunk
      const firstChunk = chunks[0];
      const workspaceId = firstChunk.workspace_id;
      
      // Get workspace index ID (would need workspace service integration)
      // For now, assume indexId is available or can be retrieved
      let indexId: string | null = null;
      
      try {
        const { getWorkspaceService } = await import('./workspaceService');
        const workspaceService = getWorkspaceService();
        const workspace = await workspaceService.getWorkspace(workspaceId);
        indexId = workspace.twelve_labs_index_id;
      } catch (error) {
        this.logger.error('Failed to get workspace index ID', {
          parentEvidenceId,
          workspaceId,
          error
        });
        throw new Error('Unable to retrieve workspace index for chunk processing');
      }

      if (!indexId) {
        throw new Error(`No Twelve Labs index found for workspace ${workspaceId}`);
      }

      // Process each chunk
      for (const chunk of chunks) {
        try {
          this.logger.info('Processing chunk', {
            parentEvidenceId,
            chunkId: chunk.id,
            chunkIndex: chunk.chunk_index,
            indexId
          });

          // Construct file path for chunk (this would need to match EP-002 output)
          const chunkFilePath = `/uploads/${chunk.original_evidence_name}`;

          // Upload chunk to Twelve Labs
          const taskId = await this.uploadEvidence(chunkFilePath, indexId, chunk.id);

          // Update chunk with task ID
          await updateEvidenceWithTaskInfo(chunk.id, taskId, 'processing');

          // Monitor task completion
          const taskMonitor = createLegalTaskMonitor(chunk.id);
          const monitoringResult = await taskMonitor.monitorTask(
            taskId,
            chunk.id,
            async (taskId: string) => {
              const task = await this.client.task.retrieve(taskId);
              return { status: task.status };
            }
          );

          // Update chunk result
          const chunkResult = {
            chunkIndex: chunk.chunk_index,
            evidenceId: chunk.id,
            taskId: taskId,
            videoId: monitoringResult.success ? 'completed' : undefined,
            status: monitoringResult.success ? 'ready' : 'failed',
            error: monitoringResult.error
          } as any;

          result.chunkResults.push(chunkResult);

          if (monitoringResult.success) {
            result.completedChunks++;
            
            // Update chunk with video ID if available
            const { updateEvidenceWithVideoId } = await import('../utils/evidence-coordination');
            // Get the actual video ID from the monitoring result
            const task = await this.client.task.retrieve(taskId);
            if (task.videoId) {
              await updateEvidenceWithVideoId(chunk.id, task.videoId, 'ready');
              chunkResult.videoId = task.videoId;
            }
          } else {
            result.failedChunks++;
            
            // Update chunk status to failed
            const { updateEvidenceStatus } = await import('../utils/evidence-coordination');
            await updateEvidenceStatus(chunk.id, 'failed', monitoringResult.error);
          }

        } catch (chunkError) {
          this.logger.error('Chunk processing failed', {
            parentEvidenceId,
            chunkId: chunk.id,
            chunkIndex: chunk.chunk_index,
            error: chunkError
          });

          result.failedChunks++;
          result.chunkResults.push({
            chunkIndex: chunk.chunk_index,
            evidenceId: chunk.id,
            status: 'failed',
            error: chunkError instanceof Error ? chunkError.message : 'Unknown error'
          } as any);

          // Update chunk status to failed
          const { updateEvidenceStatus } = await import('../utils/evidence-coordination');
          await updateEvidenceStatus(chunk.id, 'failed', 
            chunkError instanceof Error ? chunkError.message : 'Processing failed');
        }
      }

      // Determine overall status
      if (result.failedChunks === 0) {
        result.overallStatus = 'completed';
      } else if (result.completedChunks === 0) {
        result.overallStatus = 'failed';
      } else {
        result.overallStatus = 'completed'; // Partial success still counts as completed
      }

      // Update parent evidence status based on chunk results
      await updateParentEvidenceFromChunks(parentEvidenceId);

      const duration = Date.now() - startTime;
      logSuccessfulOperation('processChunkedEvidence', context, duration, result);

      this.logger.info('Chunked evidence processing completed', {
        parentEvidenceId,
        totalChunks: result.totalChunks,
        completedChunks: result.completedChunks,
        failedChunks: result.failedChunks,
        overallStatus: result.overallStatus,
        duration
      });

      return result;

    } catch (error) {
      const duration = Date.now() - startTime;
      
      const legalError = translateToLegalError(error, {
        ...context,
        operation: 'processChunkedEvidence'
      });

      this.logger.error('Chunked evidence processing failed', {
        parentEvidenceId,
        error: legalError.message,
        duration,
        context
      });

      throw legalError;
    }
  }

  /**
   * Get all video IDs for a workspace (for cross-evidence search preparation)
   * @param workspaceId - Workspace identifier
   * @returns Promise<string[]> - Array of video IDs in workspace index
   */
  async getWorkspaceVideoIds(workspaceId: string): Promise<string[]> {
    const startTime = Date.now();
    const context = createLegalContext('getWorkspaceVideoIds', { workspaceId });

    try {
      this.logger.info('Retrieving workspace video IDs', {
        workspaceId,
        context
      });

      // Get workspace index ID
      const { getWorkspaceService } = await import('./workspaceService');
      const workspaceService = getWorkspaceService();
      const workspace = await workspaceService.getWorkspace(workspaceId);
      
      if (!workspace.twelve_labs_index_id) {
        this.logger.warn('No Twelve Labs index found for workspace', {
          workspaceId
        });
        return [];
      }

      const indexId = workspace.twelve_labs_index_id;

      // List all videos in the index
      const videosResponse = await this.executeWithRetry(async () => {
        return await this.client.index.video.list(indexId, {
          pageLimit: 50
        });
      });

      // Extract video IDs from response
      const videoIds = videosResponse.data?.map((video: any) => video.id) || [];

      const duration = Date.now() - startTime;
      logSuccessfulOperation('getWorkspaceVideoIds', context, duration, {
        count: videoIds.length
      });

      this.logger.info('Workspace video IDs retrieved', {
        workspaceId,
        indexId,
        videoCount: videoIds.length,
        duration
      });

      return videoIds;

    } catch (error) {
      const legalError = translateToLegalError(error, {
        ...context,
        operation: 'getWorkspaceVideoIds'
      });

      this.logger.error('Failed to retrieve workspace video IDs', {
        workspaceId,
        error: legalError.message,
        context
      });

      throw legalError;
    }
  }

  /**
   * Assesses index health based on available metrics
   * @param indexInfo - Index information object
   * @returns Health status string
   */
  private assessIndexHealth(indexInfo: Index): 'healthy' | 'degraded' | 'unhealthy' {
    // Simple health assessment based on available information
    // In production, this could include more sophisticated metrics
    
    const lastUpdated = new Date(indexInfo.updatedAt || indexInfo.createdAt);
    const hoursSinceUpdate = (Date.now() - lastUpdated.getTime()) / (1000 * 60 * 60);
    
    // Consider index unhealthy if not updated in over 24 hours and has videos
    if (hoursSinceUpdate > 24 && indexInfo.videoCount > 0) {
      return 'unhealthy';
    }
    
    // Consider degraded if not updated in over 6 hours
    if (hoursSinceUpdate > 6) {
      return 'degraded';
    }
    
    return 'healthy';
  }
}

/**
 * Singleton instance for application use
 * Ensures consistent configuration and connection management
 */
let twelveLabsServiceInstance: TwelveLabsService | null = null;

/**
 * Gets or creates the singleton TwelveLabsService instance
 * @returns TwelveLabsService instance
 */
export function getTwelveLabsService(): TwelveLabsService {
  if (!twelveLabsServiceInstance) {
    twelveLabsServiceInstance = new TwelveLabsService();
  }
  return twelveLabsServiceInstance;
}

/**
 * Resets the singleton instance (primarily for testing)
 */
export function resetTwelveLabsService(): void {
  twelveLabsServiceInstance = null;
}

export default TwelveLabsService;