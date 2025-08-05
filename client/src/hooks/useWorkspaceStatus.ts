/**
 * useWorkspaceStatus Hook - Workspace-Wide Evidence Status Monitoring
 * 
 * Custom hook for monitoring all evidence processing status within a workspace
 * Follows EP-005 status tracking requirements and workspace management patterns
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { useAuth } from './useAuth';
import {
  WorkspaceEvidenceStatusResponse,
  StatusError,
  UseWorkspaceStatusReturn,
  UPLOAD_ERROR_MESSAGES
} from '../types/evidence';

/**
 * Base API URL for evidence operations
 * Matches backend endpoints from EP-005
 */
const API_BASE_URL = 'http://localhost:3001/api';

/**
 * Polling configuration for workspace status
 */
const WORKSPACE_POLLING_CONFIG = {
  DEFAULT_INTERVAL: 10000,       // 10 seconds for workspace overview
  SLOW_INTERVAL: 30000,          // 30 seconds when all processing complete
  MAX_RETRIES: 3,                // Maximum retry attempts
  BACKOFF_MULTIPLIER: 2,         // Exponential backoff multiplier
} as const;

/**
 * Custom hook for workspace-wide evidence status monitoring
 * Provides aggregated status updates for all evidence in workspace
 */
export const useWorkspaceStatus = (workspaceId: string) => {  
  const { token, isAuthenticated } = useAuth();
  
  // State management
  const [workspaceStatus, setWorkspaceStatus] = useState<WorkspaceEvidenceStatusResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<StatusError | null>(null);
  
  // Polling management
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const retryCountRef = useRef(0);
  const isPollingRef = useRef(false);

  /**
   * Helper function to make authenticated API calls
   * Follows useAuth and useWorkspaces patterns
   */
  const makeApiCall = useCallback(async (
    endpoint: string,
    options: RequestInit = {}
  ): Promise<Response> => {
    if (!token) {
      throw new Error('Authentication required');
    }

    const url = `${API_BASE_URL}${endpoint}`;
    
    const headers: Record<string, string> = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    };

    const response = await fetch(url, {
      ...options,
      headers: {
        ...headers,
        ...options.headers,
      },
    });

    return response;
  }, [token]);

  /**
   * Convert API error to user-friendly status error
   * Follows useWorkspaces error handling patterns
   */
  const handleApiError = useCallback((error: any): StatusError => {
    // Handle network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      return {
        type: 'network',
        message: 'Network connection error - case status updates may be delayed',
        retryable: true
      };
    }

    // Handle HTTP status codes
    if (error.status) {
      switch (error.status) {
        case 401:
          return {
            type: 'authentication',
            message: 'Session expired - please refresh the page to continue',
            retryable: false
          };
        case 403:
          return {
            type: 'authentication',
            message: 'Access denied - you do not have permission to view this case',
            retryable: false
          };
        case 404:
          return {
            type: 'server',
            message: 'Case not found or no evidence available',
            retryable: false
          };
        default:
          return {
            type: 'server',
            message: 'Case status service temporarily unavailable',
            retryable: true
          };
      }
    }

    // Fallback error
    return {
      type: 'server',
      message: 'Unable to retrieve case status - please try again',
      retryable: true
    };
  }, []);

  /**
   * Fetch workspace evidence status from backend
   * GET /api/workspaces/:workspaceId/evidence/status
   */
  const fetchWorkspaceStatus = useCallback(async (): Promise<void> => {
    if (!isAuthenticated || !token || !workspaceId) return;

    try {
      setIsLoading(true);
      setError(null);

      const response = await makeApiCall(`/workspaces/${workspaceId}/evidence/status`);
      
      if (response.ok) {
        const statusData: WorkspaceEvidenceStatusResponse = await response.json();
        setWorkspaceStatus(statusData);
        retryCountRef.current = 0; // Reset retry count on success
      } else {
        const errorData = await response.json().catch(() => ({ status: response.status }));
        const statusError = handleApiError({ ...errorData, status: response.status });
        setError(statusError);
        
        // Increment retry count for retryable errors
        if (statusError.retryable) {
          retryCountRef.current++;
        }
      }
    } catch (fetchError) {
      const statusError = handleApiError(fetchError);
      setError(statusError);
      
      if (statusError.retryable) {
        retryCountRef.current++;
      }
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, token, workspaceId, makeApiCall, handleApiError]);

  /**
   * Determine polling interval based on workspace status
   * Uses intelligent polling strategy based on processing activity
   */
  const getPollingInterval = useCallback((currentStatus: WorkspaceEvidenceStatusResponse | null): number => {
    if (!currentStatus) {
      return WORKSPACE_POLLING_CONFIG.DEFAULT_INTERVAL;
    }

    const { overall_status } = currentStatus;
    
    // If all files are ready or failed, use slow polling
    if (overall_status.processing_files === 0) {
      return WORKSPACE_POLLING_CONFIG.SLOW_INTERVAL;
    }

    // If there are files actively processing, use fast polling
    if (overall_status.processing_files > 0) {
      return WORKSPACE_POLLING_CONFIG.DEFAULT_INTERVAL;
    }

    return WORKSPACE_POLLING_CONFIG.DEFAULT_INTERVAL;
  }, []);

  /**
   * Start polling for workspace status updates
   */
  const startPolling = useCallback((): void => {
    if (isPollingRef.current || !workspaceId) return;

    isPollingRef.current = true;

    const poll = () => {
      fetchWorkspaceStatus().then(() => {
        if (isPollingRef.current) {
          const interval = getPollingInterval(workspaceStatus);
          intervalRef.current = setTimeout(poll, interval);
        }
      }).catch(() => {
        // Handle polling errors with exponential backoff
        if (isPollingRef.current && retryCountRef.current < WORKSPACE_POLLING_CONFIG.MAX_RETRIES) {
          const backoffDelay = WORKSPACE_POLLING_CONFIG.DEFAULT_INTERVAL * 
            Math.pow(WORKSPACE_POLLING_CONFIG.BACKOFF_MULTIPLIER, retryCountRef.current);
          intervalRef.current = setTimeout(poll, backoffDelay);
        } else {
          // Stop polling after max retries
          stopPolling();
        }
      });
    };

    // Start immediate fetch, then begin polling
    poll();
  }, [workspaceId, fetchWorkspaceStatus, getPollingInterval, workspaceStatus]);

  /**
   * Stop polling for workspace status updates
   */
  const stopPolling = useCallback((): void => {
    isPollingRef.current = false;
    
    if (intervalRef.current) {
      clearTimeout(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  /**
   * Manual refetch of workspace status
   */
  const refetch = useCallback(async (): Promise<void> => {
    await fetchWorkspaceStatus();
  }, [fetchWorkspaceStatus]);

  // Auto-start polling when workspace ID is available
  useEffect(() => {
    if (workspaceId && isAuthenticated) {
      startPolling();
    }

    return () => {
      stopPolling();
    };
  }, [workspaceId, isAuthenticated, startPolling, stopPolling]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopPolling();
    };
  }, [stopPolling]);

  // Auto-adjust polling speed based on processing activity
  useEffect(() => {
    if (workspaceStatus && isPollingRef.current) {
      // Restart polling with new interval if processing status changed significantly
      const hasActiveProcessing = workspaceStatus.overall_status.processing_files > 0;
      
      if (!hasActiveProcessing) {
        // Gradually slow down polling when no active processing
        setTimeout(() => {
          if (isPollingRef.current && workspaceStatus.overall_status.processing_files === 0) {
            stopPolling();
            setTimeout(() => {
              if (workspaceId && isAuthenticated) {
                startPolling();
              }
            }, 1000);
          }
        }, WORKSPACE_POLLING_CONFIG.DEFAULT_INTERVAL);
      }
    }
  }, [workspaceStatus, workspaceId, isAuthenticated, stopPolling, startPolling]);

  // Return hook interface
  const hookReturn: UseWorkspaceStatusReturn = {
    workspaceStatus,
    isLoading,
    error,
    refetch,
    stopPolling,
    startPolling,
  };

  return hookReturn;
};

export default useWorkspaceStatus;