/**
 * EvidenceUploadWithStatus Component - Integrated Upload & Status Tracking
 * 
 * Enhanced evidence upload interface that integrates upload progress with processing status
 * Provides seamless transition from upload to processing monitoring
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useEvidenceUpload } from '../../hooks/useEvidenceUpload';
import { useProcessingCompletion, CompletionNotification } from '../../hooks/useProcessingCompletion';
import DropZone from './DropZone';
import UploadProgress from './UploadProgress';
import UploadError from './UploadError';
import { StatusDashboard } from './StatusDashboard';
import { EvidenceStatus } from './EvidenceStatus';
import { 
  EvidenceUploadProps, 
  UploadProgress as UploadProgressType, 
  UploadError as UploadErrorType
} from '../../types/evidence';

/**
 * Enhanced upload props with status tracking integration
 */
export interface EvidenceUploadWithStatusProps extends EvidenceUploadProps {
  onProcessingComplete?: (readyCount: number) => void;
  onAnalysisReady?: () => void;
  showStatusDashboard?: boolean;
  showIndividualStatus?: boolean;
  autoNavigateToAnalysis?: boolean;
}

/**
 * Upload interface state for managing display modes
 */
type UploadState = 'upload' | 'processing' | 'complete';

/**
 * Integrated evidence upload and status tracking component
 * Provides professional workflow from upload through processing completion
 */
export const EvidenceUploadWithStatus: React.FC<EvidenceUploadWithStatusProps> = ({
  workspaceId,
  onUploadComplete,
  onUploadError,
  onUploadProgress,
  onProcessingComplete,
  onAnalysisReady,
  showStatusDashboard = true,
  showIndividualStatus = false,
  autoNavigateToAnalysis = false,
  maxFiles = 10,
  disabled = false
}) => {
  const { isAuthenticated } = useAuth();
  
  // Upload management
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

  // Processing completion monitoring
  const {
    completionStatus,
    notifications,
    isMonitoring,
    dismissNotification,
    clearAllNotifications
  } = useProcessingCompletion(
    workspaceId,
    (status) => {
      if (onProcessingComplete) {
        onProcessingComplete(status.readyFiles);
      }
      if (autoNavigateToAnalysis && status.isComplete && status.readyFiles > 0) {
        setTimeout(() => {
          onAnalysisReady?.();
        }, 3000); // 3 second delay before auto-navigation
      }
    },
    onAnalysisReady
  );

  // Component state
  const [uploadState, setUploadState] = useState<UploadState>('upload');
  const [selectedEvidenceId, setSelectedEvidenceId] = useState<string | null>(null);
  const [showNotifications, setShowNotifications] = useState(true);

  // Manage upload state transitions
  useEffect(() => {
    if (completedUploads.length > 0 && !isUploading) {
      setUploadState('processing');
    }

    if (completionStatus?.isComplete) {
      setUploadState('complete');
    }
  }, [completedUploads.length, isUploading, completionStatus?.isComplete]);

  // Handle parent component callbacks
  useEffect(() => {
    if (onUploadProgress && uploadProgress.length > 0) {
      onUploadProgress(uploadProgress);
    }
  }, [uploadProgress, onUploadProgress]);

  useEffect(() => {
    if (onUploadComplete && completedUploads.length > 0) {
      onUploadComplete(completedUploads);
    }
  }, [completedUploads, onUploadComplete]);

  useEffect(() => {
    if (onUploadError && error) {
      onUploadError(error);
    }
  }, [error, onUploadError]);

  // Handle file selection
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
      setUploadState('upload');
      await uploadFiles(files, workspaceId);
    } catch (uploadError) {
      console.error('Upload failed:', uploadError);
    }
  };

  const handleUploadError = (error: UploadErrorType) => {
    onUploadError?.(error);
  };

  const handleRetry = () => {
    if (error?.retryable) {
      clearError();
    }
  };

  const handleCancelUpload = (fileId: string) => {
    cancelUpload(fileId);
  };

  const handleRetryUpload = (fileId: string) => {
    retryUpload(fileId);
  };

  const handleEvidenceSelect = (evidenceId: string) => {
    setSelectedEvidenceId(evidenceId);
  };

  const handleBackToUpload = () => {
    setUploadState('upload');
    setSelectedEvidenceId(null);
  };

  // Render notification component
  const renderNotifications = () => {
    if (!showNotifications || notifications.length === 0) {
      return null;
    }

    return (
      <div style={{
        position: 'fixed',
        top: '1rem',
        right: '1rem',
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
        maxWidth: '400px'
      }}>
        {notifications.map((notification) => (
          <NotificationCard
            key={notification.id}
            notification={notification}
            onDismiss={() => dismissNotification(notification.id)}
          />
        ))}
      </div>
    );
  };

  // Authentication check
  if (!isAuthenticated) {
    return (
      <div style={{
        padding: '2rem',
        textAlign: 'center',
        backgroundColor: '#fef2f2',
        border: '1px solid #fecaca',
        borderRadius: '0.5rem',
        color: '#dc2626',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif'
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
      {/* Navigation Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1.5rem'
      }}>
        <div>
          <h2 style={{
            fontSize: '1.25rem',
            fontWeight: '600',
            color: '#1e293b',
            margin: '0 0 0.5rem 0'
          }}>
            {uploadState === 'upload' && 'Upload Evidence Files'}
            {uploadState === 'processing' && 'Evidence Processing'}
            {uploadState === 'complete' && 'Processing Complete'}
          </h2>
          <p style={{
            fontSize: '0.875rem',
            color: '#64748b',
            margin: 0
          }}>
            {uploadState === 'upload' && 'Upload body camera footage, surveillance videos, interview recordings, and other evidence for AI analysis.'}
            {uploadState === 'processing' && 'Monitor evidence processing progress and status updates.'}
            {uploadState === 'complete' && 'Evidence processing complete - ready for legal analysis.'}
          </p>
        </div>

        {/* State Navigation */}
        {(uploadState === 'processing' || uploadState === 'complete') && (
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={handleBackToUpload}
              style={{
                backgroundColor: 'transparent',
                color: '#6b7280',
                border: '1px solid #d1d5db',
                borderRadius: '0.375rem',
                padding: '0.5rem 1rem',
                fontSize: '0.875rem',
                cursor: 'pointer',
                fontWeight: '500'
              }}
            >
              ← Upload More
            </button>
            
            {completionStatus?.isComplete && completionStatus.readyFiles > 0 && (
              <button
                onClick={() => onAnalysisReady?.()}
                style={{
                  backgroundColor: '#10b981',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '0.375rem',
                  padding: '0.5rem 1rem',
                  fontSize: '0.875rem',
                  cursor: 'pointer',
                  fontWeight: '500'
                }}
              >
                Begin Analysis →
              </button>
            )}
          </div>
        )}
      </div>

      {/* Error Display */}
      {error && (
        <div style={{ marginBottom: '1.5rem' }}>
          <UploadError
            error={error}
            onRetry={handleRetry}
            onDismiss={clearError}
          />
        </div>
      )}

      {/* Upload Interface */}
      {uploadState === 'upload' && (
        <>
          <DropZone
            onFilesSelected={handleFilesSelected}
            onError={handleUploadError}
            maxFiles={maxFiles}
            disabled={disabled || isUploading}
            acceptedFileTypes={uploadConfig?.acceptedFormats}
          />

          {/* Upload Progress */}
          {uploadProgress.length > 0 && (
            <div style={{ marginTop: '1.5rem' }}>
              <UploadProgress
                uploads={uploadProgress}
                onCancel={handleCancelUpload}
                onRetry={handleRetryUpload}
              />
            </div>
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
                margin: '0 0 0.5rem 0'
              }}>
                ✓ {completedUploads.length} file{completedUploads.length !== 1 ? 's' : ''} uploaded successfully.
              </p>
              <p style={{
                color: '#15803d',
                fontSize: '0.875rem',
                margin: 0
              }}>
                Files are now being processed for analysis. You can monitor progress below or continue uploading.
              </p>
            </div>
          )}
        </>
      )}

      {/* Processing Status Interface */}
      {(uploadState === 'processing' || uploadState === 'complete') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Status Dashboard */}
          {showStatusDashboard && (
            <StatusDashboard
              workspaceId={workspaceId}
              onEvidenceSelect={showIndividualStatus ? handleEvidenceSelect : undefined}
              onAnalysisReady={(readyCount) => onProcessingComplete?.(readyCount)}
            />
          )}

          {/* Individual Evidence Status */}
          {showIndividualStatus && selectedEvidenceId && (
            <div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1rem'
              }}>
                <h3 style={{
                  fontSize: '1rem',
                  fontWeight: '600',
                  color: '#374151',
                  margin: 0
                }}>
                  Evidence Details
                </h3>
                <button
                  onClick={() => setSelectedEvidenceId(null)}
                  style={{
                    backgroundColor: 'transparent',
                    color: '#6b7280',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.25rem',
                    padding: '0.25rem 0.5rem',
                    fontSize: '0.75rem',
                    cursor: 'pointer'
                  }}
                >
                  ← Back to Overview
                </button>
              </div>

              <EvidenceStatus
                evidenceId={selectedEvidenceId}
                onAnalysisReady={() => onAnalysisReady?.()}
              />
            </div>
          )}
        </div>
      )}

      {/* Completion State */}
      {uploadState === 'complete' && completionStatus && (
        <div style={{
          marginTop: '1.5rem',
          padding: '1.5rem',
          backgroundColor: completionStatus.failedFiles > 0 ? '#fef3c7' : '#f0fdf4',
          border: `1px solid ${completionStatus.failedFiles > 0 ? '#fcd34d' : '#bbf7d0'}`,
          borderRadius: '0.5rem',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>
            {completionStatus.failedFiles > 0 ? '⚠️' : '✅'}
          </div>
          
          <h3 style={{
            fontSize: '1.25rem',
            fontWeight: '600',
            color: completionStatus.failedFiles > 0 ? '#92400e' : '#166534',
            margin: '0 0 0.5rem 0'
          }}>
            {completionStatus.failedFiles > 0 ? 'Processing Complete with Issues' : 'All Evidence Processed'}
          </h3>
          
          <p style={{
            fontSize: '0.875rem',
            color: completionStatus.failedFiles > 0 ? '#78350f' : '#15803d',
            margin: '0 0 1rem 0'
          }}>
            {completionStatus.failedFiles > 0
              ? `${completionStatus.readyFiles} of ${completionStatus.totalFiles} files processed successfully. ${completionStatus.failedFiles} files require attention.`
              : `All ${completionStatus.totalFiles} evidence files processed successfully and ready for legal analysis.`
            }
          </p>

          {completionStatus.readyFiles > 0 && (
            <button
              onClick={() => onAnalysisReady?.()}
              style={{
                backgroundColor: '#10b981',
                color: '#ffffff',
                border: 'none',
                borderRadius: '0.375rem',
                padding: '0.75rem 1.5rem',
                fontSize: '0.875rem',
                cursor: 'pointer',
                fontWeight: '500'
              }}
            >
              Begin Legal Analysis
            </button>
          )}
        </div>
      )}

      {/* Notification System */}
      {renderNotifications()}
    </div>
  );
};

/**
 * Notification card component for completion notifications
 */
const NotificationCard: React.FC<{
  notification: CompletionNotification;
  onDismiss: () => void;
}> = ({ notification, onDismiss }) => {
  const getNotificationStyle = (type: CompletionNotification['type']) => {
    const baseStyle = {
      backgroundColor: '#ffffff',
      border: '1px solid',
      borderRadius: '0.5rem',
      padding: '1rem',
      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif'
    };

    switch (type) {
      case 'success':
        return { ...baseStyle, borderColor: '#bbf7d0', backgroundColor: '#f0fdf4' };
      case 'partial':
        return { ...baseStyle, borderColor: '#fcd34d', backgroundColor: '#fef3c7' };
      case 'info':
        return { ...baseStyle, borderColor: '#bfdbfe', backgroundColor: '#eff6ff' };
      default:
        return baseStyle;
    }
  };

  return (
    <div style={getNotificationStyle(notification.type)}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ flex: 1, marginRight: '1rem' }}>
          <h4 style={{
            fontSize: '0.875rem',
            fontWeight: '600',
            color: '#374151',
            margin: '0 0 0.5rem 0'
          }}>
            {notification.title}
          </h4>
          <p style={{
            fontSize: '0.75rem',
            color: '#6b7280',
            margin: '0 0 1rem 0',
            lineHeight: '1.4'
          }}>
            {notification.message}
          </p>

          {notification.actions && (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {notification.actions.map((action, index) => (
                <button
                  key={index}
                  onClick={action.action}
                  style={{
                    backgroundColor: action.primary ? '#3b82f6' : 'transparent',
                    color: action.primary ? '#ffffff' : '#6b7280',
                    border: action.primary ? 'none' : '1px solid #d1d5db',
                    borderRadius: '0.25rem',
                    padding: '0.25rem 0.75rem',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    fontWeight: '500'
                  }}
                >
                  {action.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={onDismiss}
          style={{
            backgroundColor: 'transparent',
            color: '#6b7280',
            border: 'none',
            cursor: 'pointer',
            fontSize: '1rem',
            padding: '0.25rem'
          }}
        >
          ×
        </button>
      </div>
    </div>
  );
};

export default EvidenceUploadWithStatus;