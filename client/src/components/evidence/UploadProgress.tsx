/**
 * UploadProgress Component - Upload Progress Tracking Interface
 * 
 * Professional progress tracking for evidence uploads
 * Provides real-time feedback and professional status indicators
 */

import React from 'react';
import { UploadProgressProps, UploadProgress as UploadProgressType } from '../../types/evidence';

/**
 * Upload progress tracking component with professional styling
 * Shows individual file progress and overall upload status
 */
export const UploadProgress: React.FC<UploadProgressProps> = ({
  uploads,
  onCancel,
  onRetry
}) => {

  // Format file size for display
  const formatFileSize = (bytes?: number): string => {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Format upload speed
  const formatSpeed = (speed?: string): string => {
    if (!speed) return '';
    return `${speed}/s`;
  };

  // Get status color
  const getStatusColor = (status: UploadProgressType['status']): string => {
    switch (status) {
      case 'uploading':
        return '#3b82f6'; // Blue
      case 'processing':
        return '#f59e0b'; // Amber
      case 'ready':
        return '#10b981'; // Green
      case 'failed':
        return '#ef4444'; // Red
      default:
        return '#6b7280'; // Gray
    }
  };

  // Get status icon
  const getStatusIcon = (status: UploadProgressType['status']): string => {
    switch (status) {
      case 'uploading':
        return '⏫';
      case 'processing':
        return '⚙️';
      case 'ready':
        return '✅';
      case 'failed':
        return '❌';
      default:
        return '📄';
    }
  };

  // Get status text
  const getStatusText = (status: UploadProgressType['status']): string => {
    switch (status) {
      case 'uploading':
        return 'Uploading';
      case 'processing':
        return 'Processing';
      case 'ready':
        return 'Complete';
      case 'failed':
        return 'Failed';
      default:
        return 'Unknown';
    }
  };

  // Calculate overall progress
  const overallProgress = uploads.length > 0 
    ? Math.round(uploads.reduce((sum, upload) => sum + upload.progress, 0) / uploads.length)
    : 0;

  // Count uploads by status
  const statusCounts = uploads.reduce((counts, upload) => {
    counts[upload.status] = (counts[upload.status] || 0) + 1;
    return counts;
  }, {} as Record<string, number>);

  if (uploads.length === 0) {
    return null;
  }

  return (
    <div style={{
      backgroundColor: '#ffffff',
      border: '1px solid #e2e8f0',
      borderRadius: '0.5rem',
      padding: '1.5rem',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif'
    }}>
      {/* Header with Overall Progress */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '0.5rem'
        }}>
          <h3 style={{
            fontSize: '1rem',
            fontWeight: '600',
            color: '#374151',
            margin: 0
          }}>
            Upload Progress
          </h3>
          <span style={{
            fontSize: '0.875rem',
            fontWeight: '500',
            color: '#6b7280'
          }}>
            {overallProgress}% Complete
          </span>
        </div>

        {/* Overall Progress Bar */}
        <div style={{
          width: '100%',
          backgroundColor: '#e5e7eb',
          borderRadius: '0.25rem',
          height: '0.75rem',
          overflow: 'hidden',
          marginBottom: '0.75rem'
        }}>
          <div
            style={{
              width: `${overallProgress}%`,
              backgroundColor: '#3b82f6',
              height: '100%',
              borderRadius: '0.25rem',
              transition: 'width 0.3s ease-in-out'
            }}
          />
        </div>

        {/* Status Summary */}
        <div style={{
          display: 'flex',
          gap: '1rem',
          fontSize: '0.75rem',
          color: '#6b7280'
        }}>
          {statusCounts.uploading && (
            <span>⏫ {statusCounts.uploading} uploading</span>
          )}
          {statusCounts.processing && (
            <span>⚙️ {statusCounts.processing} processing</span>
          )}
          {statusCounts.ready && (
            <span>✅ {statusCounts.ready} complete</span>
          )}
          {statusCounts.failed && (
            <span>❌ {statusCounts.failed} failed</span>
          )}
        </div>
      </div>

      {/* Individual File Progress */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {uploads.map((upload) => (
          <div
            key={upload.fileId}
            style={{
              padding: '1rem',
              backgroundColor: '#f8fafc',
              borderRadius: '0.375rem',
              border: '1px solid #e2e8f0'
            }}
          >
            {/* File Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: '0.75rem'
            }}>
              <div style={{ flex: 1, marginRight: '1rem' }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginBottom: '0.25rem'
                }}>
                  <span style={{ fontSize: '1rem' }}>
                    {getStatusIcon(upload.status)}
                  </span>
                  <span style={{
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#374151',
                    wordBreak: 'break-word'
                  }}>
                    {upload.filename}
                  </span>
                </div>
                
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  fontSize: '0.75rem',
                  color: '#6b7280'
                }}>
                  <span>{formatFileSize(upload.fileSize)}</span>
                  {upload.uploadSpeed && upload.status === 'uploading' && (
                    <span>{formatSpeed(upload.uploadSpeed)}</span>
                  )}
                  <span style={{
                    color: getStatusColor(upload.status),
                    fontWeight: '500'
                  }}>
                    {getStatusText(upload.status)}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: '#6b7280',
                  minWidth: '3rem',
                  textAlign: 'right'
                }}>
                  {upload.progress}%
                </span>
                
                {upload.status === 'failed' && onRetry && (
                  <button
                    onClick={() => onRetry(upload.fileId)}
                    style={{
                      backgroundColor: '#3b82f6',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '0.25rem',
                      padding: '0.25rem 0.5rem',
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                      fontWeight: '500'
                    }}
                  >
                    Retry
                  </button>
                )}
                
                {(upload.status === 'uploading' || upload.status === 'processing') && onCancel && (
                  <button
                    onClick={() => onCancel(upload.fileId)}
                    style={{
                      backgroundColor: 'transparent',
                      color: '#ef4444',
                      border: '1px solid #ef4444',
                      borderRadius: '0.25rem',
                      padding: '0.25rem 0.5rem',
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                      fontWeight: '500'
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>

            {/* Progress Bar */}
            <div style={{
              width: '100%',
              backgroundColor: '#e5e7eb',
              borderRadius: '0.25rem',
              height: '0.5rem',
              overflow: 'hidden',
              marginBottom: upload.errorMessage ? '0.5rem' : 0
            }}>
              <div
                style={{
                  width: `${upload.progress}%`,
                  backgroundColor: getStatusColor(upload.status),
                  height: '100%',
                  borderRadius: '0.25rem',
                  transition: 'width 0.3s ease-in-out'
                }}
              />
            </div>

            {/* Error Message */}
            {upload.errorMessage && (
              <div style={{
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '0.25rem',
                padding: '0.5rem',
                marginTop: '0.5rem'
              }}>
                <p style={{
                  fontSize: '0.75rem',
                  color: '#dc2626',
                  margin: 0,
                  lineHeight: '1.4'
                }}>
                  <strong>Error:</strong> {upload.errorMessage}
                </p>
              </div>
            )}

            {/* Success Message */}
            {upload.status === 'ready' && (
              <div style={{
                backgroundColor: '#f0fdf4',
                border: '1px solid #bbf7d0',
                borderRadius: '0.25rem',
                padding: '0.5rem',
                marginTop: '0.5rem'
              }}>
                <p style={{
                  fontSize: '0.75rem',
                  color: '#166534',
                  margin: 0,
                  fontWeight: '500'
                }}>
                  ✓ Upload completed successfully and ready for analysis
                </p>
              </div>
            )}

            {/* Processing Message */}
            {upload.status === 'processing' && (
              <div style={{
                backgroundColor: '#fffbeb',
                border: '1px solid #fed7aa',
                borderRadius: '0.25rem',
                padding: '0.5rem',
                marginTop: '0.5rem'
              }}>
                <p style={{
                  fontSize: '0.75rem',
                  color: '#92400e',
                  margin: 0,
                  fontWeight: '500'
                }}>
                  ⚙️ Processing evidence file...
                  {upload.estimatedTimeRemaining && (
                    <span> (Est. {upload.estimatedTimeRemaining} remaining)</span>
                  )}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Summary Actions */}
      <div style={{
        marginTop: '1.5rem',
        paddingTop: '1rem',
        borderTop: '1px solid #e2e8f0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div style={{
          fontSize: '0.875rem',
          color: '#6b7280'
        }}>
          {uploads.length} file{uploads.length !== 1 ? 's' : ''} • 
          {statusCounts.ready ? ` ${statusCounts.ready} completed` : ''}
          {statusCounts.failed ? ` • ${statusCounts.failed} failed` : ''}
        </div>

        {statusCounts.failed && (
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={() => {
                uploads
                  .filter(upload => upload.status === 'failed')
                  .forEach(upload => onRetry?.(upload.fileId));
              }}
              style={{
                backgroundColor: '#3b82f6',
                color: '#ffffff',
                border: 'none',
                borderRadius: '0.375rem',
                padding: '0.5rem 1rem',
                fontSize: '0.875rem',
                cursor: 'pointer',
                fontWeight: '500'
              }}
            >
              Retry All Failed
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default UploadProgress;