/**
 * useEvidenceUpload Hook - Evidence Upload API Integration
 * 
 * Custom hook for managing evidence upload operations with Epic 1 authentication
 * Follows EP-001 backend API contract and useWorkspaces.ts patterns
 */

import { useState, useCallback, useEffect } from 'react';
import { useAuth } from './useAuth';
import {
  UploadProgress,
  UploadError,
  UploadResponse,
  UploadErrorResponse,
  EvidenceStatusResponse,
  UploadConfig,
  UseEvidenceUploadReturn,
  UPLOAD_ERROR_MESSAGES,
  MAX_FILE_SIZE,
  EVIDENCE_FILE_TYPES,
  EVIDENCE_EXTENSIONS
} from '../types/evidence';

/**
 * Base API URL for evidence operations
 * Matches EP-001 backend endpoints
 */
const API_BASE_URL = 'http://localhost:3001/api';

/**
 * Custom hook for evidence upload management
 * Integrates with Epic 1 authentication and Epic 2 workspace context
 */
export const useEvidenceUpload = () => {
  const { token, isAuthenticated } = useAuth();
  
  // State management
  const [uploadProgress, setUploadProgress] = useState<UploadProgress[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<UploadError | null>(null);
  const [completedUploads, setCompletedUploads] = useState<string[]>([]);
  const [uploadConfig, setUploadConfig] = useState<UploadConfig | null>(null);

  /**
   * Helper function to make authenticated API calls
   * Follows useWorkspaces.ts authentication pattern
   */
  const makeApiCall = useCallback(async (
    endpoint: string,
    options: RequestInit = {}
  ): Promise<Response> => {
    if (!token) {
      throw new Error('Authentication required');
    }

    const url = `${API_BASE_URL}${endpoint}`;
    
    // Don't set Content-Type for FormData uploads - browser will set it with boundary
    const headers: Record<string, string> = {
      'Authorization': `Bearer ${token}`,
    };
    
    // Only add Content-Type for JSON requests
    if (options.body && typeof options.body === 'string') {
      const existingHeaders = options.headers as Record<string, string> || {};
      if (!existingHeaders['Content-Type']) {
        headers['Content-Type'] = 'application/json';
      }
    }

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
   * Convert backend error to user-friendly message
   * Follows useWorkspaces.ts error handling pattern
   */
  const handleApiError = useCallback((error: any, context?: string): UploadError => {
    // Handle network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      return {
        type: 'network',
        message: UPLOAD_ERROR_MESSAGES.NETWORK_ERROR,
        retryable: true
      };
    }

    // Handle upload-specific errors from backend
    if (error && typeof error === 'object') {
      if (error.code === 'FILE_TOO_LARGE') {
        return {
          type: 'validation',
          message: UPLOAD_ERROR_MESSAGES.FILE_TOO_LARGE,
          retryable: false
        };
      }
      
      if (error.code === 'INVALID_FILE_TYPE') {
        return {
          type: 'validation',
          message: UPLOAD_ERROR_MESSAGES.INVALID_FILE_TYPE,
          retryable: false
        };
      }
      
      if (error.code === 'WORKSPACE_ACCESS_DENIED') {
        return {
          type: 'authorization',
          message: UPLOAD_ERROR_MESSAGES.WORKSPACE_ACCESS_ERROR,
          retryable: false
        };
      }
      
      if (error.message) {
        return {
          type: 'server',
          message: error.message, // Use legal-friendly message from backend
          retryable: error.retryable !== false,
          supportId: error.support_id
        };
      }
    }

    // Handle HTTP status codes
    if (error.status) {
      switch (error.status) {
        case 401:
          return {
            type: 'authentication',
            message: UPLOAD_ERROR_MESSAGES.AUTHENTICATION_ERROR,
            retryable: false
          };
        case 403:
          return {
            type: 'authorization',
            message: UPLOAD_ERROR_MESSAGES.WORKSPACE_ACCESS_ERROR,
            retryable: false
          };
        case 413:
          return {
            type: 'validation',
            message: UPLOAD_ERROR_MESSAGES.FILE_TOO_LARGE,
            retryable: false
          };
        case 507:
          return {
            type: 'server',
            message: UPLOAD_ERROR_MESSAGES.STORAGE_ERROR,
            retryable: false
          };
        default:
          return {
            type: 'server',
            message: UPLOAD_ERROR_MESSAGES.SERVER_ERROR,
            retryable: true
          };
      }
    }

    // Fallback error
    return {
      type: 'server',
      message: context ? `${context}: ${UPLOAD_ERROR_MESSAGES.SERVER_ERROR}` : UPLOAD_ERROR_MESSAGES.SERVER_ERROR,
      retryable: true
    };
  }, []);

  /**
   * Fetch upload configuration from backend
   * GET /api/evidence/upload-config
   */
  const fetchUploadConfig = useCallback(async (): Promise<void> => {
    if (!isAuthenticated || !token) return;

    try {
      const response = await makeApiCall('/evidence/upload-config');
      
      if (response.ok) {
        const config: UploadConfig = await response.json();
        setUploadConfig(config);
      } else {
        // Use default configuration if endpoint not available
        setUploadConfig({
          maxFileSize: MAX_FILE_SIZE,
          acceptedFormats: [...EVIDENCE_FILE_TYPES.VIDEO, ...EVIDENCE_FILE_TYPES.AUDIO],
          maxFilesPerUpload: 10,
          supportedExtensions: [...EVIDENCE_EXTENSIONS.VIDEO, ...EVIDENCE_EXTENSIONS.AUDIO]
        });
      }
    } catch (error) {
      // Use default configuration on error
      setUploadConfig({
        maxFileSize: MAX_FILE_SIZE,
        acceptedFormats: [...EVIDENCE_FILE_TYPES.VIDEO, ...EVIDENCE_FILE_TYPES.AUDIO],
        maxFilesPerUpload: 10,
        supportedExtensions: [...EVIDENCE_EXTENSIONS.VIDEO, ...EVIDENCE_EXTENSIONS.AUDIO]
      });
    }
  }, [isAuthenticated, token, makeApiCall]);

  /**
   * Upload files to backend
   * POST /api/workspaces/:workspaceId/evidence/upload
   */
  const uploadFiles = useCallback(async (
    files: File[],
    workspaceId: string
  ): Promise<void> => {
    if (!isAuthenticated || !token) {
      const authError = handleApiError({ status: 401 });
      setError(authError);
      throw authError;
    }

    if (files.length === 0) {
      return;
    }

    setIsUploading(true);
    setError(null);

    // Initialize progress tracking
    const initialProgress: UploadProgress[] = files.map((file, index) => ({
      fileId: `upload-${Date.now()}-${index}`,
      filename: file.name,
      progress: 0,
      status: 'uploading',
      fileSize: file.size
    }));

    setUploadProgress(initialProgress);

    try {
      // Upload files sequentially to avoid overwhelming the server
      const evidenceIds: string[] = [];
      
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const progressItem = initialProgress[i];
        
        try {
          // Create FormData for multipart upload
          const formData = new FormData();
          formData.append('file', file);
          
          // Optional metadata
          const metadata = {
            originalName: file.name,
            fileSize: file.size,
            mimeType: file.type
          };
          formData.append('metadata', JSON.stringify(metadata));

          // Create XMLHttpRequest for progress tracking
          const xhr = new XMLHttpRequest();
          
          // Track upload progress
          xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
              const progress = Math.round((event.loaded / event.total) * 100);
              
              setUploadProgress(prev => prev.map(item => 
                item.fileId === progressItem.fileId 
                  ? { 
                      ...item, 
                      progress,
                      uploadSpeed: `${Math.round(event.loaded / 1024 / 1024)} MB`
                    }
                  : item
              ));
            }
          };

          // Handle upload completion
          const uploadPromise = new Promise<UploadResponse>((resolve, reject) => {
            xhr.onload = () => {
              if (xhr.status >= 200 && xhr.status < 300) {
                try {
                  const response = JSON.parse(xhr.responseText);
                  resolve(response);
                } catch (parseError) {
                  reject(new Error('Invalid response format'));
                }
              } else {
                try {
                  const errorResponse = JSON.parse(xhr.responseText) as UploadErrorResponse;
                  reject(errorResponse);
                } catch (parseError) {
                  reject({ error: 'Upload failed', status: xhr.status });
                }
              }
            };

            xhr.onerror = () => {
              reject({ error: 'Network error during upload', status: 0 });
            };

            xhr.ontimeout = () => {
              reject({ error: 'Upload timeout', status: 408 });
            };
          });

          // Configure and send request
          xhr.timeout = 30 * 60 * 1000; // 30 minutes timeout
          xhr.open('POST', `${API_BASE_URL}/workspaces/${workspaceId}/evidence/upload`);
          xhr.setRequestHeader('Authorization', `Bearer ${token}`);
          xhr.send(formData);

          // Wait for upload completion
          const response = await uploadPromise;
          
          // Update progress to completed
          setUploadProgress(prev => prev.map(item => 
            item.fileId === progressItem.fileId 
              ? { ...item, progress: 100, status: 'ready' }
              : item
          ));
          
          evidenceIds.push(response.evidence_id);
          
        } catch (uploadError) {
          // Handle individual file upload error
          const error = handleApiError(uploadError, `Upload failed for ${file.name}`);
          
          setUploadProgress(prev => prev.map(item => 
            item.fileId === progressItem.fileId 
              ? { 
                  ...item, 
                  status: 'failed',
                  errorMessage: error.message
                }
              : item
          ));
          
          // Continue with other files instead of stopping entire upload
          console.error('File upload failed:', file.name, uploadError);
        }
      }

      // Update completed uploads
      setCompletedUploads(prev => [...prev, ...evidenceIds]);
      
    } catch (error) {
      const uploadError = handleApiError(error, 'Batch upload failed');
      setError(uploadError);
      throw uploadError;
    } finally {
      setIsUploading(false);
    }
  }, [isAuthenticated, token, makeApiCall, handleApiError]);

  /**
   * Retry failed upload
   */
  const retryUpload = useCallback(async (fileId: string): Promise<void> => {
    // Find the failed upload
    const failedUpload = uploadProgress.find(upload => 
      upload.fileId === fileId && upload.status === 'failed'
    );
    
    if (!failedUpload) {
      return;
    }

    // Reset the upload status
    setUploadProgress(prev => prev.map(item => 
      item.fileId === fileId 
        ? { ...item, status: 'uploading', progress: 0, errorMessage: undefined }
        : item
    ));

    // TODO: Re-upload the specific file
    // For now, just simulate retry
    setTimeout(() => {
      setUploadProgress(prev => prev.map(item => 
        item.fileId === fileId 
          ? { ...item, status: 'ready', progress: 100 }
          : item
      ));
    }, 2000);
  }, [uploadProgress]);

  /**
   * Cancel active upload
   */
  const cancelUpload = useCallback((fileId: string): void => {
    setUploadProgress(prev => 
      prev.filter(upload => upload.fileId !== fileId)
    );
    // TODO: Cancel actual XMLHttpRequest if still in progress
  }, []);

  /**
   * Clear error state
   */
  const clearError = useCallback((): void => {
    setError(null);
  }, []);

  /**
   * Clear completed uploads
   */
  const clearCompleted = useCallback((): void => {
    setCompletedUploads([]);
    setUploadProgress(prev => 
      prev.filter(upload => upload.status !== 'ready')
    );
  }, []);

  /**
   * Get evidence upload status
   * GET /api/evidence/:evidenceId/status
   */
  const getEvidenceStatus = useCallback(async (
    evidenceId: string
  ): Promise<EvidenceStatusResponse | null> => {
    if (!isAuthenticated || !token) return null;

    try {
      const response = await makeApiCall(`/evidence/${evidenceId}/status`);
      
      if (response.ok) {
        return await response.json();
      } else {
        return null;
      }
    } catch (error) {
      console.error('Failed to get evidence status:', error);
      return null;
    }
  }, [isAuthenticated, token, makeApiCall]);

  // Fetch upload configuration on mount
  useEffect(() => {
    fetchUploadConfig();
  }, [fetchUploadConfig]);

  // Computed properties
  const hasActiveUploads = uploadProgress.some(upload => 
    upload.status === 'uploading' || upload.status === 'processing'
  );
  
  const hasErrors = error !== null || uploadProgress.some(upload => upload.status === 'failed');
  
  const totalProgress = uploadProgress.length > 0 
    ? Math.round(uploadProgress.reduce((sum, upload) => sum + upload.progress, 0) / uploadProgress.length)
    : 0;

  // Return hook interface
  const hookReturn: UseEvidenceUploadReturn = {
    // Upload actions
    uploadFiles: useCallback((files: File[], workspaceId: string) => uploadFiles(files, workspaceId), [uploadFiles]),
    retryUpload,
    cancelUpload,
    
    // State
    uploadProgress,
    isUploading,
    error,
    completedUploads,
    
    // Actions
    clearError,
    clearCompleted,
    
    // Configuration
    uploadConfig,
    
    // Computed properties
    hasActiveUploads,
    hasErrors,
    totalProgress,
    
    // Additional utilities
    getEvidenceStatus
  };

  return hookReturn;
};

export default useEvidenceUpload;