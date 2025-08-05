/**
 * useEvidenceStatus Hook - Individual Evidence Status Monitoring
 * 
 * Custom hook for monitoring evidence processing status with intelligent polling
 * Follows EP-005 status tracking requirements and useAuth patterns
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { useAuth } from './useAuth';
import {
  EvidenceStatusResponse,
  StatusError,
  UseEvidenceStatusReturn,
  UPLOAD_ERROR_MESSAGES
} from '../types/evidence';

/**
 * Base API URL for evidence operations
 * Matches backend endpoints from EP-005
 */
const API_BASE_URL = 'http://localhost:3001/api';

/**
 * Polling configuration
 */
const POLLING_CONFIG = {
  DEFAULT_INTERVAL: 5000,        // 5 seconds during active processing
  SLOW_INTERVAL: 15000,          // 15 seconds for completed/failed items
  MAX_RETRIES: 3,                // Maximum retry attempts
  BACKOFF_MULTIPLIER: 2,         // Exponential backoff multiplier
} as const;

/**
 * Custom hook for individual evidence status monitoring
 * Provides real-time status updates with intelligent polling strategy
 */
export const useEvidenceStatus = (evidenceId: string) => {
  const { token, isAuthenticated } = useAuth();
  
  // State management
  const [status, setStatus] = useState<EvidenceStatusResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<StatusError | null>(null);
  
  // Polling management
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const retryCountRef = useRef(0);
  const isPollingRef = useRef(false);

  /**
   * Helper function to make authenticated API calls
   * Follows useEvidenceUpload authentication patterns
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
   * Follows useEvidenceUpload error handling patterns
   */
  const handleApiError = useCallback((error: any): StatusError => {
    // Handle network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      return {
        type: 'network',
        message: 'Network connection error - status updates may be delayed',
        retryable: true
      };
    }

    // Handle HTTP status codes
    if (error.status) {
      switch (error.status) {
        case 401:
          return {
            type: 'authentication',
            message: 'Session expired - please refresh the page',
            retryable: false
          };
        case 404:
          return {
            type: 'server',
            message: 'Evidence not found or access denied',
            retryable: false
          };
        case 403:
          return {
            type: 'authentication',
            message: 'Access denied - you do not have permission to view this evidence',
            retryable: false
          };
        default:
          return {
            type: 'server',
            message: 'Status service temporarily unavailable',
            retryable: true
          };
      }
    }

    // Fallback error
    return {
      type: 'server',
      message: 'Unable to retrieve evidence status - please try again',
      retryable: true
    };
  }, []);

  /**
   * Fetch evidence status from backend
   * GET /api/evidence/:evidenceId/status
   */
  const fetchStatus = useCallback(async (): Promise<void> => {
    if (!isAuthenticated || !token || !evidenceId) return;

    try {
      setIsLoading(true);
      setError(null);

      const response = await makeApiCall(`/evidence/${evidenceId}/status`);
      
      if (response.ok) {
        const statusData: EvidenceStatusResponse = await response.json();
        setStatus(statusData);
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
  }, [isAuthenticated, token, evidenceId, makeApiCall, handleApiError]);

  /**
   * Determine polling interval based on current status
   * Uses intelligent backoff strategy
   */
  const getPollingInterval = useCallback((currentStatus: EvidenceStatusResponse | null): number => {
    if (!currentStatus) {
      return POLLING_CONFIG.DEFAULT_INTERVAL;
    }

    // Slow polling for completed or failed items
    if (currentStatus.processing_status === 'ready' || currentStatus.processing_status === 'failed') {
      return POLLING_CONFIG.SLOW_INTERVAL;
    }

    // Fast polling for active processing
    if (currentStatus.processing_status === 'processing' || currentStatus.processing_status === 'pending') {
      return POLLING_CONFIG.DEFAULT_INTERVAL;
    }

    return POLLING_CONFIG.DEFAULT_INTERVAL;
  }, []);

  /**
   * Start polling for status updates
   */
  const startPolling = useCallback((): void => {
    if (isPollingRef.current || !evidenceId) return;

    isPollingRef.current = true;

    const poll = () => {
      fetchStatus().then(() => {
        if (isPollingRef.current) {
          const interval = getPollingInterval(status);
          intervalRef.current = setTimeout(poll, interval);
        }
      }).catch(() => {
        // Handle polling errors with exponential backoff
        if (isPollingRef.current && retryCountRef.current < POLLING_CONFIG.MAX_RETRIES) {
          const backoffDelay = POLLING_CONFIG.DEFAULT_INTERVAL * 
            Math.pow(POLLING_CONFIG.BACKOFF_MULTIPLIER, retryCountRef.current);
          intervalRef.current = setTimeout(poll, backoffDelay);
        } else {
          // Stop polling after max retries
          stopPolling();
        }
      });
    };

    // Start immediate fetch, then begin polling
    poll();
  }, [evidenceId, fetchStatus, getPollingInterval, status]);

  /**
   * Stop polling for status updates
   */
  const stopPolling = useCallback((): void => {
    isPollingRef.current = false;
    
    if (intervalRef.current) {
      clearTimeout(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  /**
   * Manual refetch of status
   */
  const refetch = useCallback(async (): Promise<void> => {
    await fetchStatus();
  }, [fetchStatus]);

  // Auto-start polling when evidence ID is available
  useEffect(() => {
    if (evidenceId && isAuthenticated) {
      startPolling();
    }

    return () => {
      stopPolling();
    };
  }, [evidenceId, isAuthenticated, startPolling, stopPolling]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopPolling();
    };
  }, [stopPolling]);

  // Auto-stop polling when processing is complete
  useEffect(() => {
    if (status && (status.processing_status === 'ready' || status.processing_status === 'failed')) {
      // Delay stopping to allow for final status confirmation
      const timeoutId = setTimeout(() => {
        if (status.processing_status === 'ready' || status.processing_status === 'failed') {
          stopPolling();
        }
      }, POLLING_CONFIG.SLOW_INTERVAL);

      return () => clearTimeout(timeoutId);
    }
  }, [status, stopPolling]);

  // Return hook interface
  const hookReturn: UseEvidenceStatusReturn = {
    status,
    isLoading,
    error,
    refetch,
    stopPolling,
    startPolling,
  };

  return hookReturn;
};

export default useEvidenceStatus;