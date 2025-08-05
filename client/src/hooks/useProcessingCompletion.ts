/**
 * useProcessingCompletion Hook - Evidence Processing Completion Detection
 * 
 * Custom hook for detecting when evidence processing is complete and ready for analysis
 * Integrates with workspace status monitoring and provides completion notifications
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { useWorkspaceStatus } from './useWorkspaceStatus';
import { WorkspaceEvidenceStatusResponse } from '../types/evidence';

/**
 * Completion detection configuration
 */
const COMPLETION_CONFIG = {
  NOTIFICATION_DELAY: 2000,      // 2 seconds delay before showing completion
  AUTO_NAVIGATE_DELAY: 5000,     // 5 seconds before auto-navigation prompt
  COMPLETION_CHECK_INTERVAL: 3000, // 3 seconds check interval
} as const;

/**
 * Completion status interface
 */
export interface CompletionStatus {
  isComplete: boolean;
  completionTime?: Date;
  readyFiles: number;
  totalFiles: number;
  failedFiles: number;
  completionPercentage: number;
}

/**
 * Completion notification interface
 */
export interface CompletionNotification {
  id: string;
  type: 'success' | 'partial' | 'info';
  title: string;
  message: string;
  actions?: Array<{
    label: string;
    action: () => void;
    primary?: boolean;
  }>;
  autoHide?: boolean;
  duration?: number;
}

/**
 * Hook return interface
 */
export interface UseProcessingCompletionReturn {
  completionStatus: CompletionStatus | null;
  notifications: CompletionNotification[];
  isMonitoring: boolean;
  startMonitoring: () => void;
  stopMonitoring: () => void;
  dismissNotification: (notificationId: string) => void;
  clearAllNotifications: () => void;
}

/**
 * Hook for detecting processing completion and managing notifications
 */
export const useProcessingCompletion = (
  workspaceId: string,
  onAllComplete?: (completionStatus: CompletionStatus) => void,
  onAnalysisReady?: () => void
) => {
  const { workspaceStatus, isLoading, error } = useWorkspaceStatus(workspaceId);
  
  // State management
  const [completionStatus, setCompletionStatus] = useState<CompletionStatus | null>(null);
  const [notifications, setNotifications] = useState<CompletionNotification[]>([]);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [lastNotifiedStatus, setLastNotifiedStatus] = useState<string>('');

  // Refs for tracking state
  const notificationTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const previousStatusRef = useRef<WorkspaceEvidenceStatusResponse | null>(null);

  /**
   * Generate unique notification ID
   */
  const generateNotificationId = useCallback((): string => {
    return `completion-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }, []);

  /**
   * Add notification to the queue
   */
  const addNotification = useCallback((notification: Omit<CompletionNotification, 'id'>): void => {
    const newNotification: CompletionNotification = {
      ...notification,
      id: generateNotificationId(),
    };

    setNotifications(prev => [...prev, newNotification]);

    // Auto-hide notification if specified
    if (notification.autoHide && notification.duration) {
      setTimeout(() => {
        setNotifications(prev => prev.filter(n => n.id !== newNotification.id));
      }, notification.duration);
    }
  }, [generateNotificationId]);

  /**
   * Dismiss notification by ID
   */
  const dismissNotification = useCallback((notificationId: string): void => {
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
  }, []);

  /**
   * Clear all notifications
   */
  const clearAllNotifications = useCallback((): void => {
    setNotifications([]);
  }, []);

  /**
   * Calculate completion status from workspace status
   */
  const calculateCompletionStatus = useCallback((
    status: WorkspaceEvidenceStatusResponse
  ): CompletionStatus => {
    const { overall_status } = status;
    const totalFiles = overall_status.total_files;
    const readyFiles = overall_status.ready_files;
    const processingFiles = overall_status.processing_files;
    const failedFiles = overall_status.failed_files;
    
    const isComplete = processingFiles === 0 && totalFiles > 0;
    const completionPercentage = totalFiles > 0 ? 
      Math.round((readyFiles / totalFiles) * 100) : 0;

    return {
      isComplete,
      completionTime: isComplete ? new Date() : undefined,
      readyFiles,
      totalFiles,
      failedFiles,
      completionPercentage,
    };
  }, []);

  /**
   * Check if status has changed significantly to warrant notification
   */
  const hasSignificantChange = useCallback((
    previous: WorkspaceEvidenceStatusResponse | null,
    current: WorkspaceEvidenceStatusResponse
  ): boolean => {
    if (!previous) return true;

    const prevStatus = previous.overall_status;
    const currStatus = current.overall_status;

    // Check for completion changes
    const prevProcessing = prevStatus.processing_files;
    const currProcessing = currStatus.processing_files;
    const prevReady = prevStatus.ready_files;
    const currReady = currStatus.ready_files;

    // Significant changes:
    // 1. Processing files completed (processing -> ready)
    // 2. New failures occurred
    // 3. All processing completed
    return (
      currReady > prevReady || // More files became ready
      currProcessing === 0 && prevProcessing > 0 || // All processing finished
      currStatus.failed_files > prevStatus.failed_files // New failures
    );
  }, []);

  /**
   * Generate completion notifications
   */
  const generateCompletionNotifications = useCallback((
    completion: CompletionStatus,
    previous?: CompletionStatus
  ): void => {
    const statusKey = `${completion.readyFiles}-${completion.totalFiles}-${completion.failedFiles}`;
    
    // Avoid duplicate notifications
    if (statusKey === lastNotifiedStatus) {
      return;
    }

    setLastNotifiedStatus(statusKey);

    // All processing complete - success case
    if (completion.isComplete && completion.failedFiles === 0 && completion.readyFiles > 0) {
      addNotification({
        type: 'success',
        title: 'Evidence Processing Complete',
        message: `All ${completion.totalFiles} evidence file${completion.totalFiles !== 1 ? 's' : ''} processed successfully and ready for legal analysis.`,
        actions: [
          {
            label: 'Begin Analysis',
            action: () => {
              onAnalysisReady?.();
              clearAllNotifications();
            },
            primary: true,
          },
          {
            label: 'Dismiss',
            action: () => clearAllNotifications(),
          },
        ],
        autoHide: false,
      });

      // Trigger completion callback
      if (onAllComplete) {
        onAllComplete(completion);
      }
    }
    
    // Partial completion with failures
    else if (completion.isComplete && completion.failedFiles > 0 && completion.readyFiles > 0) {
      addNotification({
        type: 'partial',
        title: 'Processing Complete with Issues',
        message: `${completion.readyFiles} of ${completion.totalFiles} evidence files processed successfully. ${completion.failedFiles} file${completion.failedFiles !== 1 ? 's' : ''} require attention.`,
        actions: [
          {
            label: 'Review Issues',
            action: () => {
              // Could trigger error review flow
              clearAllNotifications();
            },
            primary: true,
          },
          {
            label: 'Continue with Available Evidence',
            action: () => {
              onAnalysisReady?.();
              clearAllNotifications();
            },
          },
        ],
        autoHide: false,
      });
    }
    
    // All processing failed
    else if (completion.isComplete && completion.readyFiles === 0 && completion.failedFiles > 0) {
      addNotification({
        type: 'partial',
        title: 'Processing Failed',
        message: `All evidence files encountered processing errors. Please review and retry or contact support.`,
        actions: [
          {
            label: 'Review Errors',
            action: () => clearAllNotifications(),
            primary: true,
          },
        ],
        autoHide: false,
      });
    }
    
    // Progress update - files became ready
    else if (!completion.isComplete && previous && completion.readyFiles > previous.readyFiles) {
      const newlyReady = completion.readyFiles - previous.readyFiles;
      addNotification({
        type: 'info',
        title: 'Evidence Ready',
        message: `${newlyReady} evidence file${newlyReady !== 1 ? 's' : ''} completed processing and ready for analysis.`,
        autoHide: true,
        duration: 5000,
      });
    }
  }, [lastNotifiedStatus, addNotification, onAllComplete, onAnalysisReady, clearAllNotifications]);

  /**
   * Start monitoring for completion
   */
  const startMonitoring = useCallback((): void => {
    setIsMonitoring(true);
  }, []);

  /**
   * Stop monitoring for completion
   */
  const stopMonitoring = useCallback((): void => {
    setIsMonitoring(false);
    
    if (notificationTimeoutRef.current) {
      clearTimeout(notificationTimeoutRef.current);
      notificationTimeoutRef.current = null;
    }
  }, []);

  // Monitor workspace status changes
  useEffect(() => {
    if (!isMonitoring || !workspaceStatus || isLoading || error) {
      return;
    }

    const newCompletionStatus = calculateCompletionStatus(workspaceStatus);
    const previousWorkspaceStatus = previousStatusRef.current;
    
    // Check for significant changes
    if (hasSignificantChange(previousWorkspaceStatus, workspaceStatus)) {
      // Delay notification to avoid spam during rapid status changes
      if (notificationTimeoutRef.current) {
        clearTimeout(notificationTimeoutRef.current);
      }

      notificationTimeoutRef.current = setTimeout(() => {
        generateCompletionNotifications(newCompletionStatus, completionStatus || undefined);
        setCompletionStatus(newCompletionStatus);
      }, COMPLETION_CONFIG.NOTIFICATION_DELAY);
    } else {
      // Update status without notifications
      setCompletionStatus(newCompletionStatus);
    }

    // Store previous status for comparison
    previousStatusRef.current = workspaceStatus;
  }, [
    isMonitoring,
    workspaceStatus,
    isLoading,
    error,
    calculateCompletionStatus,
    hasSignificantChange,
    generateCompletionNotifications,
    completionStatus,
  ]);

  // Auto-start monitoring when workspace status becomes available
  useEffect(() => {
    if (workspaceStatus && !isMonitoring) {
      startMonitoring();
    }
  }, [workspaceStatus, isMonitoring, startMonitoring]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (notificationTimeoutRef.current) {
        clearTimeout(notificationTimeoutRef.current);
      }
    };
  }, []);

  // Return hook interface
  const hookReturn: UseProcessingCompletionReturn = {
    completionStatus,
    notifications,
    isMonitoring,
    startMonitoring,
    stopMonitoring,
    dismissNotification,
    clearAllNotifications,
  };

  return hookReturn;
};

export default useProcessingCompletion;