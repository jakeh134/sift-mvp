/**
 * Task Monitoring Utilities for Twelve Labs Integration
 * 
 * Provides task status monitoring, polling utilities, and progress tracking
 * for evidence processing workflows in the legal platform.
 */

import { TaskStatus } from '../types/twelvelabs.types';
import { legalAuditLogger } from './aiErrorHandler';

/**
 * Task monitoring configuration
 */
export interface TaskMonitoringConfig {
  pollInterval: number; // milliseconds between polls
  maxWaitTime: number; // maximum time to wait in milliseconds
  progressCallback?: (progress: TaskProgress) => void;
}

/**
 * Task progress information
 */
export interface TaskProgress {
  taskId: string;
  evidenceId: string;
  status: TaskStatus;
  attempts: number;
  maxAttempts: number;
  elapsedTime: number;
  estimatedTimeRemaining?: number;
}

/**
 * Task monitoring result
 */
export interface TaskMonitoringResult {
  success: boolean;
  finalStatus: TaskStatus;
  totalAttempts: number;
  totalDuration: number;
  error?: string;
}

/**
 * Default monitoring configuration for legal evidence processing
 */
export const DEFAULT_MONITORING_CONFIG: TaskMonitoringConfig = {
  pollInterval: 5000, // 5 seconds
  maxWaitTime: 60 * 60 * 1000, // 1 hour
};

/**
 * Enhanced monitoring configuration for large files
 */
export const LARGE_FILE_MONITORING_CONFIG: TaskMonitoringConfig = {
  pollInterval: 10000, // 10 seconds
  maxWaitTime: 2 * 60 * 60 * 1000, // 2 hours
};

/**
 * Check if task status indicates processing is still ongoing
 * @param status - Current task status
 * @returns True if task is still processing
 */
export function isTaskProcessing(status: TaskStatus): boolean {
  return [
    'validating',
    'pending', 
    'queued', 
    'indexing'
  ].includes(status);
}

/**
 * Check if task status indicates completion (success or failure)
 * @param status - Current task status
 * @returns True if task is complete
 */
export function isTaskComplete(status: TaskStatus): boolean {
  return ['ready', 'failed'].includes(status);
}

/**
 * Check if task completed successfully
 * @param status - Current task status
 * @returns True if task completed successfully
 */
export function isTaskSuccessful(status: TaskStatus): boolean {
  return status === 'ready';
}

/**
 * Calculate estimated time remaining based on elapsed time and status
 * @param elapsedTime - Time elapsed since task started (milliseconds)
 * @param status - Current task status
 * @returns Estimated time remaining in milliseconds, or null if unknown
 */
export function estimateTimeRemaining(
  elapsedTime: number, 
  status: TaskStatus
): number | null {
  // Basic estimation logic based on typical processing times
  // In production, this could be enhanced with historical data
  
  const averageProcessingTimes = {
    validating: 30 * 1000, // 30 seconds
    pending: 60 * 1000, // 1 minute
    queued: 5 * 60 * 1000, // 5 minutes
    indexing: 10 * 60 * 1000, // 10 minutes (varies greatly by file size)
  };

  const expectedTime = averageProcessingTimes[status as keyof typeof averageProcessingTimes];
  if (!expectedTime) {
    return null;
  }

  const remaining = Math.max(0, expectedTime - elapsedTime);
  return remaining;
}

/**
 * Format duration in milliseconds to human-readable format
 * @param milliseconds - Duration in milliseconds
 * @returns Human-readable duration string
 */
export function formatDuration(milliseconds: number): string {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}

/**
 * Create progress tracking callback for legal compliance logging
 * @param evidenceId - Evidence ID for tracking
 * @returns Progress callback function
 */
export function createLegalProgressCallback(evidenceId: string) {
  return (progress: TaskProgress) => {
    legalAuditLogger.info('Evidence processing progress update', {
      evidenceId: progress.evidenceId,
      taskId: progress.taskId,
      status: progress.status,
      progress: `${progress.attempts}/${progress.maxAttempts}`,
      elapsedTime: formatDuration(progress.elapsedTime),
      estimatedRemaining: progress.estimatedTimeRemaining 
        ? formatDuration(progress.estimatedTimeRemaining) 
        : 'unknown'
    });
  };
}

/**
 * Task monitoring utility class
 */
export class TaskMonitor {
  private config: TaskMonitoringConfig;
  private logger = legalAuditLogger;

  constructor(config: TaskMonitoringConfig = DEFAULT_MONITORING_CONFIG) {
    this.config = config;
  }

  /**
   * Monitor a task with progress tracking and callbacks
   * @param taskId - Task ID to monitor
   * @param evidenceId - Evidence ID for tracking
   * @param statusFetcher - Function to fetch current task status
   * @returns Promise<TaskMonitoringResult>
   */
  async monitorTask(
    taskId: string,
    evidenceId: string,
    statusFetcher: (taskId: string) => Promise<{ status: TaskStatus }>
  ): Promise<TaskMonitoringResult> {
    const startTime = Date.now();
    const maxAttempts = Math.floor(this.config.maxWaitTime / this.config.pollInterval);
    let attempts = 0;

    this.logger.info('Starting task monitoring', {
      taskId,
      evidenceId,
      pollInterval: this.config.pollInterval,
      maxWaitTime: this.config.maxWaitTime,
      maxAttempts
    });

    try {
      let taskInfo = await statusFetcher(taskId);
      
      while (isTaskProcessing(taskInfo.status) && attempts < maxAttempts) {
        const elapsedTime = Date.now() - startTime;
        const estimatedTimeRemaining = estimateTimeRemaining(elapsedTime, taskInfo.status);

        // Create progress update
        const progress: TaskProgress = {
          taskId,
          evidenceId,
          status: taskInfo.status,
          attempts: attempts + 1,
          maxAttempts,
          elapsedTime,
          estimatedTimeRemaining: estimatedTimeRemaining || undefined
        };

        // Call progress callback if provided
        if (this.config.progressCallback) {
          this.config.progressCallback(progress);
        }

        // Wait before next poll
        await new Promise(resolve => setTimeout(resolve, this.config.pollInterval));
        attempts++;

        // Fetch updated status
        taskInfo = await statusFetcher(taskId);
      }

      const totalDuration = Date.now() - startTime;
      const success = isTaskSuccessful(taskInfo.status);

      const result: TaskMonitoringResult = {
        success,
        finalStatus: taskInfo.status,
        totalAttempts: attempts,
        totalDuration,
        error: success ? undefined : `Task completed with status: ${taskInfo.status}`
      };

      this.logger.info('Task monitoring completed', {
        taskId,
        evidenceId,
        ...result,
        formattedDuration: formatDuration(totalDuration)
      });

      return result;

    } catch (error) {
      const totalDuration = Date.now() - startTime;
      
      this.logger.error('Task monitoring failed', {
        taskId,
        evidenceId,
        error,
        attempts,
        totalDuration: formatDuration(totalDuration)
      });

      return {
        success: false,
        finalStatus: 'failed',
        totalAttempts: attempts,
        totalDuration,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Update monitoring configuration
   * @param config - New configuration
   */
  updateConfig(config: Partial<TaskMonitoringConfig>): void {
    this.config = { ...this.config, ...config };
  }
}

/**
 * Create a task monitor instance with legal compliance defaults
 * @param evidenceId - Evidence ID for progress tracking
 * @returns TaskMonitor instance
 */
export function createLegalTaskMonitor(evidenceId: string): TaskMonitor {
  const config: TaskMonitoringConfig = {
    ...DEFAULT_MONITORING_CONFIG,
    progressCallback: createLegalProgressCallback(evidenceId)
  };

  return new TaskMonitor(config);
}

/**
 * Create a task monitor for large files with extended timeouts
 * @param evidenceId - Evidence ID for progress tracking
 * @returns TaskMonitor instance
 */
export function createLargeFileTaskMonitor(evidenceId: string): TaskMonitor {
  const config: TaskMonitoringConfig = {
    ...LARGE_FILE_MONITORING_CONFIG,
    progressCallback: createLegalProgressCallback(evidenceId)
  };

  return new TaskMonitor(config);
}

/**
 * Batch task monitoring for multiple evidence files
 * @param tasks - Array of task monitoring configurations
 * @returns Promise with results for all tasks
 */
export async function monitorTasksBatch(
  tasks: Array<{
    taskId: string;
    evidenceId: string;
    statusFetcher: (taskId: string) => Promise<{ status: TaskStatus }>;
    config?: TaskMonitoringConfig;
  }>
): Promise<TaskMonitoringResult[]> {
  const logger = legalAuditLogger;
  
  logger.info('Starting batch task monitoring', {
    taskCount: tasks.length,
    taskIds: tasks.map(t => t.taskId)
  });

  // Monitor all tasks in parallel
  const monitoringPromises = tasks.map(async (task) => {
    const monitor = new TaskMonitor(task.config || DEFAULT_MONITORING_CONFIG);
    return monitor.monitorTask(task.taskId, task.evidenceId, task.statusFetcher);
  });

  try {
    const results = await Promise.all(monitoringPromises);
    
    const successCount = results.filter(r => r.success).length;
    const failureCount = results.length - successCount;

    logger.info('Batch task monitoring completed', {
      totalTasks: tasks.length,
      successCount,
      failureCount,
      results: results.map(r => ({
        status: r.finalStatus,
        duration: formatDuration(r.totalDuration),
        attempts: r.totalAttempts
      }))
    });

    return results;

  } catch (error) {
    logger.error('Batch task monitoring failed', {
      taskCount: tasks.length,
      error
    });
    throw error;
  }
}