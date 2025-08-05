/**
 * EvidenceUpload Component - Main Evidence Upload Interface
 * 
 * Professional evidence upload interface for legal professionals
 * Integrates with Epic 1 authentication and Epic 2 workspace context
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useEvidenceUpload } from '../../hooks/useEvidenceUpload';
import DropZone from './DropZone';
import UploadProgress from './UploadProgress';
import UploadError from './UploadError';
import { 
  EvidenceUploadProps, 
  UploadProgress as UploadProgressType, 
  UploadError as UploadErrorType
} from '../../types/evidence';

/**
 * Main evidence upload component with drag-and-drop support
 * Provides professional interface for legal evidence management
 */
export const EvidenceUpload: React.FC<EvidenceUploadProps> = ({
  workspaceId,
  onUploadComplete,
  onUploadError,
  onUploadProgress,
  maxFiles = 10,
  disabled = false
}) => {
  const { isAuthenticated } = useAuth();
  
  // Use the evidence upload hook
  const {
    uploadFiles,
    uploadProgress,
    isUploading,
    error,
    completedUploads,
    clearError,
    retryUpload,
    cancelUpload,
    uploadConfig
  } = useEvidenceUpload();

  // Ensure user is authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      const authError: UploadErrorType = {
        type: 'authentication',
        message: 'Your session has expired - please log in again to continue uploading evidence.',
        retryable: false
      };
      onUploadError?.(authError);
    }
  }, [isAuthenticated, onUploadError]);

  // Notify parent component of progress updates
  useEffect(() => {
    if (onUploadProgress && uploadProgress.length > 0) {
      onUploadProgress(uploadProgress);
    }
  }, [uploadProgress, onUploadProgress]);

  // Notify parent component of completed uploads
  useEffect(() => {
    if (onUploadComplete && completedUploads.length > 0) {
      onUploadComplete(completedUploads);
    }
  }, [completedUploads, onUploadComplete]);

  // Notify parent component of errors
  useEffect(() => {
    if (onUploadError && error) {
      onUploadError(error);
    }
  }, [error, onUploadError]);

  // Handle file selection from drop zone
  const handleFilesSelected = async (files: File[]) => {
    if (!isAuthenticated) {
      const authError: UploadErrorType = {
        type: 'authentication',
        message: 'Authentication required to upload evidence files.',
        retryable: false
      };
      onUploadError?.(authError);
      return;
    }

    if (disabled || !workspaceId) {
      return;
    }

    try {
      await uploadFiles(files, workspaceId);
    } catch (uploadError) {
      // Error handling is managed by the hook
      console.error('Upload failed:', uploadError);
    }
  };

  const handleUploadError = (error: UploadErrorType) => {
    onUploadError?.(error);
  };

  const handleRetry = () => {
    if (error?.retryable) {
      clearError();
      // Retry logic could be implemented here
    }
  };

  const handleCancelUpload = (fileId: string) => {
    cancelUpload(fileId);
  };

  const handleRetryUpload = (fileId: string) => {
    retryUpload(fileId);
  };

  // Don't render if user is not authenticated
  if (!isAuthenticated) {
    return (
      <div style={{
        padding: '2rem',
        textAlign: 'center',
        backgroundColor: '#fef2f2',
        border: '1px solid #fecaca',
        borderRadius: '0.5rem',
        color: '#dc2626'
      }}>
        <p>Authentication required to upload evidence files.</p>
        <p>Please log in to continue.</p>
      </div>
    );
  }

  return (
    <div style={{
      backgroundColor: '#f8fafc',
      borderRadius: '0.5rem',
      padding: '2rem',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif'
    }}>
      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{
          fontSize: '1.25rem',
          fontWeight: '600',
          color: '#1e293b',
          margin: '0 0 0.5rem 0'
        }}>
          Upload Evidence Files
        </h2>
        <p style={{
          fontSize: '0.875rem',
          color: '#64748b',
          margin: 0
        }}>
          Upload body camera footage, surveillance videos, interview recordings, and other evidence for AI analysis.
        </p>
      </div>

      {/* Error Display */}
      {error && (
        <UploadError
          error={error}
          onRetry={handleRetry}
          onDismiss={clearError}
        />
      )}

      {/* Drop Zone */}
      <DropZone
        onFilesSelected={handleFilesSelected}
        onError={handleUploadError}
        maxFiles={maxFiles}
        disabled={disabled || isUploading}
        acceptedFileTypes={uploadConfig?.acceptedFormats}
      />

      {/* Upload Progress */}
      {uploadProgress.length > 0 && (
        <UploadProgress
          uploads={uploadProgress}
          onCancel={handleCancelUpload}
          onRetry={handleRetryUpload}
        />
      )}

      {/* Completed Uploads Summary */}
      {completedUploads.length > 0 && (
        <div style={{
          marginTop: '1.5rem',
          padding: '1rem',
          backgroundColor: '#f0fdf4',
          border: '1px solid #bbf7d0',
          borderRadius: '0.5rem'
        }}>
          <p style={{
            color: '#166534',
            fontWeight: '500',
            margin: 0
          }}>
            ✓ {completedUploads.length} file{completedUploads.length !== 1 ? 's' : ''} uploaded successfully and ready for analysis.
          </p>
        </div>
      )}
    </div>
  );
};

export default EvidenceUpload;