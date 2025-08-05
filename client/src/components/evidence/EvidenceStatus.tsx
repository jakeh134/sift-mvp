/**
 * EvidenceStatus Component - Individual Evidence Processing Status Display
 * 
 * Professional status tracking for individual evidence files with legal-appropriate messaging
 * Integrates with useEvidenceStatus hook for real-time updates
 */

import React from 'react';
import { useEvidenceStatus } from '../../hooks/useEvidenceStatus';
import { EvidenceStatusResponse, ChunkProgressInfo } from '../../types/evidence';

/**
 * Props interface for EvidenceStatus component
 */
export interface EvidenceStatusProps {
  evidenceId: string;
  onAnalysisReady?: (evidenceId: string) => void;
  onError?: (error: string) => void;
  showRefreshButton?: boolean;
  compact?: boolean;
}

/**
 * Evidence status display component with professional legal styling
 * Shows processing progress with stage indicators and chunk information
 */
export const EvidenceStatus: React.FC<EvidenceStatusProps> = ({
  evidenceId,
  onAnalysisReady,
  onError,
  showRefreshButton = true,
  compact = false
}) => {
  const { status, isLoading, error, refetch, startPolling, stopPolling } = useEvidenceStatus(evidenceId);

  // Handle analysis ready callback
  React.useEffect(() => {
    if (status?.ready_for_analysis && onAnalysisReady) {
      onAnalysisReady(evidenceId);
    }
  }, [status?.ready_for_analysis, evidenceId, onAnalysisReady]);

  // Handle error callback
  React.useEffect(() => {
    if (error && onError) {
      onError(error.message);
    }
  }, [error, onError]);

  // Format processing stage for display
  const formatStage = (stage: EvidenceStatusResponse['current_stage']): string => {
    switch (stage) {
      case 'upload':
        return 'File Upload';
      case 'ffmpeg_processing':
        return 'Video Analysis';
      case 'ai_processing':
        return 'AI Processing';
      case 'ready':
        return 'Analysis Ready';
      default:
        return 'Processing';
    }
  };

  // Get stage progress for visual indicator
  const getStageProgress = (stage: EvidenceStatusResponse['current_stage']): number => {
    switch (stage) {
      case 'upload':
        return 25;
      case 'ffmpeg_processing':
        return 50;
      case 'ai_processing':
        return 75;
      case 'ready':
        return 100;
      default:
        return 0;
    }
  };

  // Get status color
  const getStatusColor = (processingStatus: EvidenceStatusResponse['processing_status']): string => {
    switch (processingStatus) {
      case 'pending':
        return '#6b7280'; // Gray
      case 'processing':
        return '#3b82f6'; // Blue
      case 'ready':
        return '#10b981'; // Green
      case 'failed':
        return '#ef4444'; // Red
      default:
        return '#6b7280';
    }
  };

  // Get status icon
  const getStatusIcon = (processingStatus: EvidenceStatusResponse['processing_status']): string => {
    switch (processingStatus) {
      case 'pending':
        return '⏳';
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

  // Format chunk information
  const formatChunkInfo = (chunkInfo: ChunkProgressInfo): string => {
    if (!chunkInfo.is_chunked) {
      return 'Single file processing';
    }
    
    const { total_chunks, completed_chunks, failed_chunks } = chunkInfo;
    const pending_chunks = total_chunks - completed_chunks - failed_chunks;
    
    let parts: string[] = [];
    if (completed_chunks > 0) parts.push(`${completed_chunks} completed`);
    if (pending_chunks > 0) parts.push(`${pending_chunks} processing`);
    if (failed_chunks > 0) parts.push(`${failed_chunks} failed`);
    
    return `${total_chunks} segments: ${parts.join(', ')}`;
  };

  // Render loading state
  if (isLoading && !status) {
    return (
      <div style={{
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '0.5rem',
        padding: compact ? '1rem' : '1.5rem',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif'
      }}>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '0.75rem',
          color: '#6b7280'
        }}>
          <div style={{
            width: '1rem',
            height: '1rem',
            border: '2px solid #e5e7eb',
            borderTop: '2px solid #3b82f6',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }} />
          <span style={{ fontSize: '0.875rem' }}>Loading evidence status...</span>
        </div>
      </div>
    );
  }

  // Render error state
  if (error && !status) {
    return (
      <div style={{
        backgroundColor: '#ffffff',
        border: '1px solid #fecaca',
        borderRadius: '0.5rem',
        padding: compact ? '1rem' : '1.5rem',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif'
      }}>
        <div style={{
          backgroundColor: '#fef2f2',
          border: '1px solid #fecaca',
          borderRadius: '0.375rem',
          padding: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
            <span style={{ fontSize: '1.25rem' }}>❌</span>
            <div style={{ flex: 1 }}>
              <h4 style={{
                fontSize: '0.875rem',
                fontWeight: '600',
                color: '#dc2626',
                margin: '0 0 0.5rem 0'
              }}>
                Status Unavailable
              </h4>
              <p style={{
                fontSize: '0.75rem',
                color: '#991b1b',
                margin: '0 0 1rem 0',
                lineHeight: '1.4'
              }}>
                {error.message}
              </p>
              {error.retryable && (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    onClick={() => refetch()}
                    disabled={isLoading}
                    style={{
                      backgroundColor: '#3b82f6',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '0.25rem',
                      padding: '0.5rem 1rem',
                      fontSize: '0.75rem',
                      cursor: isLoading ? 'not-allowed' : 'pointer',
                      fontWeight: '500',
                      opacity: isLoading ? 0.6 : 1
                    }}
                  >
                    {isLoading ? 'Retrying...' : 'Retry'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render no status available
  if (!status) {
    return (
      <div style={{
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '0.5rem',
        padding: compact ? '1rem' : '1.5rem',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif',
        textAlign: 'center',
        color: '#6b7280'
      }}>
        <p style={{ margin: 0, fontSize: '0.875rem' }}>
          Evidence status not available
        </p>
      </div>
    );
  }

  const stageProgress = getStageProgress(status.current_stage);
  const statusColor = getStatusColor(status.processing_status);

  return (
    <div style={{
      backgroundColor: '#ffffff',
      border: '1px solid #e2e8f0',
      borderRadius: '0.5rem',
      padding: compact ? '1rem' : '1.5rem',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: compact ? '0.75rem' : '1rem'
      }}>
        <div style={{ flex: 1, marginRight: '1rem' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '0.25rem'
          }}>
            <span style={{ fontSize: '1.25rem' }}>
              {getStatusIcon(status.processing_status)}
            </span>
            <h3 style={{
              fontSize: compact ? '0.875rem' : '1rem',
              fontWeight: '600',
              color: '#374151',
              margin: 0,
              wordBreak: 'break-word'
            }}>
              {status.filename}
            </h3>
          </div>
          
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            fontSize: '0.75rem',
            color: '#6b7280'
          }}>
            <span style={{
              color: statusColor,
              fontWeight: '500'
            }}>
              {formatStage(status.current_stage)}
            </span>
            {status.estimated_time_remaining && (
              <span>Est. {status.estimated_time_remaining}</span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{
            fontSize: '0.875rem',
            fontWeight: '600',
            color: statusColor,
            minWidth: '3rem',
            textAlign: 'right'
          }}>
            {status.progress_percentage}%
          </span>
          
          {showRefreshButton && (
            <button
              onClick={() => refetch()}
              disabled={isLoading}
              style={{
                backgroundColor: 'transparent',
                color: '#6b7280',
                border: '1px solid #d1d5db',
                borderRadius: '0.25rem',
                padding: '0.25rem 0.5rem',
                fontSize: '0.75rem',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                fontWeight: '500',
                opacity: isLoading ? 0.6 : 1
              }}
              title="Refresh status"
            >
              {isLoading ? '↻' : '🔄'}
            </button>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      <div style={{
        width: '100%',
        backgroundColor: '#e5e7eb',
        borderRadius: '0.25rem',
        height: compact ? '0.5rem' : '0.75rem',
        overflow: 'hidden',
        marginBottom: compact ? '0.75rem' : '1rem'
      }}>
        <div
          style={{
            width: `${status.progress_percentage}%`,
            backgroundColor: statusColor,
            height: '100%',
            borderRadius: '0.25rem',
            transition: 'width 0.3s ease-in-out'
          }}
        />
      </div>

      {/* Stage Progress Indicator */}
      {!compact && (
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: '1rem',
          fontSize: '0.75rem'
        }}>
          {['Upload', 'Analysis', 'AI Processing', 'Ready'].map((stage, index) => {
            const isActive = stageProgress >= (index + 1) * 25;
            const isCurrent = stageProgress === (index + 1) * 25 && status.processing_status === 'processing';
            
            return (
              <div
                key={stage}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.25rem',
                  flex: 1
                }}
              >
                <div style={{
                  width: '0.75rem',
                  height: '0.75rem',
                  borderRadius: '50%',
                  backgroundColor: isActive ? statusColor : '#d1d5db',
                  border: isCurrent ? `2px solid ${statusColor}` : 'none',
                  animation: isCurrent ? 'pulse 2s infinite' : 'none'
                }} />
                <span style={{
                  color: isActive ? '#374151' : '#6b7280',
                  fontWeight: isActive ? '500' : '400',
                  textAlign: 'center'
                }}>
                  {stage}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Chunk Information */}
      {status.chunk_info && (
        <div style={{
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '0.375rem',
          padding: compact ? '0.75rem' : '1rem',
          marginBottom: compact ? '0.75rem' : '1rem'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '0.5rem'
          }}>
            <span style={{ fontSize: '0.875rem' }}>📁</span>
            <span style={{
              fontSize: '0.875rem',
              fontWeight: '500',
              color: '#374151'
            }}>
              {status.chunk_info.is_chunked ? 'Segmented Evidence' : 'Single File'}
            </span>
          </div>
          
          <p style={{
            fontSize: '0.75rem',
            color: '#6b7280',
            margin: 0,
            lineHeight: '1.4'
          }}>
            {formatChunkInfo(status.chunk_info)}
          </p>
        </div>
      )}

      {/* Status Messages */}
      {status.processing_status === 'ready' && status.ready_for_analysis && (
        <div style={{
          backgroundColor: '#f0fdf4',
          border: '1px solid #bbf7d0',
          borderRadius: '0.375rem',
          padding: compact ? '0.75rem' : '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '1rem' }}>✅</span>
            <p style={{
              fontSize: '0.875rem',
              color: '#166534',
              margin: 0,
              fontWeight: '500'
            }}>
              Evidence ready for analysis and search
            </p>
          </div>
        </div>
      )}

      {status.processing_status === 'processing' && (
        <div style={{
          backgroundColor: '#eff6ff',
          border: '1px solid #bfdbfe',
          borderRadius: '0.375rem',
          padding: compact ? '0.75rem' : '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '1rem' }}>⚙️</span>
            <p style={{
              fontSize: '0.875rem',
              color: '#1e40af',
              margin: 0,
              fontWeight: '500'
            }}>
              Processing evidence file...
              {status.estimated_time_remaining && (
                <span> Estimated completion: {status.estimated_time_remaining}</span>
              )}
            </p>
          </div>
        </div>
      )}

      {status.processing_status === 'failed' && status.error_message && (
        <div style={{
          backgroundColor: '#fef2f2',
          border: '1px solid #fecaca',
          borderRadius: '0.375rem',
          padding: compact ? '0.75rem' : '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
            <span style={{ fontSize: '1rem' }}>❌</span>
            <div style={{ flex: 1 }}>
              <p style={{
                fontSize: '0.875rem',
                color: '#dc2626',
                margin: '0 0 0.5rem 0',
                fontWeight: '500'
              }}>
                Processing Failed
              </p>
              <p style={{
                fontSize: '0.75rem',
                color: '#991b1b',
                margin: 0,
                lineHeight: '1.4'
              }}>
                {status.error_message}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* CSS for animations */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
};

export default EvidenceStatus;