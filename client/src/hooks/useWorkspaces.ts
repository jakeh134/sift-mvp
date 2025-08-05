/**
 * useWorkspaces Hook - Workspace API Integration
 * 
 * Custom hook for managing workspace operations with Epic 1 authentication integration
 * Follows WS-003 backend API contract exactly
 */

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import {
  Workspace,
  WorkspaceState,
  CreateWorkspaceRequest,
  CreateWorkspaceResponse,
  WorkspaceListResponse,
  WorkspaceDeleteResponse,
  WorkspaceError
} from '../types/workspace';

/**
 * Base API URL for workspace operations
 * Points to WS-003 backend endpoints
 */
const API_BASE_URL = 'http://localhost:3001/api';

/**
 * Custom hook for workspace management operations
 * Integrates with Epic 1 authentication system
 */
export const useWorkspaces = () => {
  const { token, isAuthenticated } = useAuth();
  
  // State management following WorkspaceState interface
  const [state, setState] = useState<WorkspaceState>({
    workspaces: [],
    loading: false,
    error: null,
    creating: false,
    deleting: null
  });

  /**
   * Helper function to make authenticated API calls
   * Uses Epic 1 authentication token automatically
   */
  const makeApiCall = useCallback(async (
    endpoint: string,
    options: RequestInit = {}
  ): Promise<Response> => {
    if (!token) {
      throw new Error('Authentication required');
    }

    const url = `${API_BASE_URL}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
    });

    return response;
  }, [token]);

  /**
   * Convert backend error to user-friendly message
   * Handles WorkspaceError format from WS-003
   */
  const handleApiError = useCallback((error: any): string => {
    // Handle network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      return 'Network error - please check your connection and try again';
    }

    // Handle workspace-specific errors from backend
    if (error && typeof error === 'object' && error.message) {
      return error.message; // Use legal-friendly message from backend
    }

    // Handle generic errors
    if (typeof error === 'string') {
      return error;
    }

    // Fallback message
    return 'An unexpected error occurred - please try again';
  }, []);

  /**
   * Fetch workspaces from backend
   * GET /api/workspaces
   */
  const fetchWorkspaces = useCallback(async (): Promise<void> => {
    if (!isAuthenticated || !token) return;

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const response = await makeApiCall('/workspaces');
      
      if (response.ok) {
        const data: WorkspaceListResponse = await response.json();
        setState(prev => ({
          ...prev,
          workspaces: data.workspaces,
          loading: false,
          error: null
        }));
      } else {
        const errorData: WorkspaceError = await response.json();
        setState(prev => ({
          ...prev,
          loading: false,
          error: handleApiError(errorData)
        }));
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: handleApiError(error)
      }));
    }
  }, [isAuthenticated, token, makeApiCall, handleApiError]);

  /**
   * Create new workspace
   * POST /api/workspaces
   */
  const createWorkspace = useCallback(async (
    workspaceData: CreateWorkspaceRequest
  ): Promise<boolean> => {
    if (!isAuthenticated || !token) {
      setState(prev => ({ ...prev, error: 'Authentication required' }));
      return false;
    }

    setState(prev => ({ ...prev, creating: true, error: null }));

    try {
      const response = await makeApiCall('/workspaces', {
        method: 'POST',
        body: JSON.stringify(workspaceData),
      });

      if (response.ok) {
        const data: CreateWorkspaceResponse = await response.json();
        
        // Add new workspace to state
        setState(prev => ({
          ...prev,
          workspaces: [...prev.workspaces, data.workspace],
          creating: false,
          error: null
        }));

        return true;
      } else {
        const errorData: WorkspaceError = await response.json();
        setState(prev => ({
          ...prev,
          creating: false,
          error: handleApiError(errorData)
        }));
        return false;
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        creating: false,
        error: handleApiError(error)
      }));
      return false;
    }
  }, [isAuthenticated, token, makeApiCall, handleApiError]);

  /**
   * Delete workspace
   * DELETE /api/workspaces/:id
   */
  const deleteWorkspace = useCallback(async (
    workspaceId: string
  ): Promise<boolean> => {
    if (!isAuthenticated || !token) {
      setState(prev => ({ ...prev, error: 'Authentication required' }));
      return false;
    }

    setState(prev => ({ ...prev, deleting: workspaceId, error: null }));

    try {
      const response = await makeApiCall(`/workspaces/${workspaceId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        const data: WorkspaceDeleteResponse = await response.json();
        
        // Remove workspace from state
        setState(prev => ({
          ...prev,
          workspaces: prev.workspaces.filter(w => w.id !== workspaceId),
          deleting: null,
          error: null
        }));

        return true;
      } else {
        const errorData: WorkspaceError = await response.json();
        setState(prev => ({
          ...prev,
          deleting: null,
          error: handleApiError(errorData)
        }));
        return false;
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        deleting: null,
        error: handleApiError(error)
      }));
      return false;
    }
  }, [isAuthenticated, token, makeApiCall, handleApiError]);

  /**
   * Clear error state
   */
  const clearError = useCallback((): void => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  /**
   * Refresh workspace list
   */
  const refreshWorkspaces = useCallback((): Promise<void> => {
    return fetchWorkspaces();
  }, [fetchWorkspaces]);

  // Automatically fetch workspaces when authenticated
  useEffect(() => {
    if (isAuthenticated && token) {
      fetchWorkspaces();
    }
  }, [isAuthenticated, token, fetchWorkspaces]);

  // Return hook interface
  return {
    // State
    workspaces: state.workspaces,
    loading: state.loading,
    error: state.error,
    creating: state.creating,
    deleting: state.deleting,

    // Actions
    createWorkspace,
    deleteWorkspace,
    refreshWorkspaces,
    clearError,

    // Computed properties
    isEmpty: state.workspaces.length === 0,
    hasError: state.error !== null,
    isReady: isAuthenticated && !state.loading,
  };
};

export default useWorkspaces;