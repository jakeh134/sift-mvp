/**
 * StatusDashboard Component - Workspace Evidence Status Overview
 * 
 * Professional dashboard for monitoring all evidence processing in a workspace
 * Integrates with useWorkspaceStatus hook for real-time updates
 */

import React, { useState, useMemo } from 'react';
import { useWorkspaceStatus } from '../../hooks/useWorkspaceStatus';
import { EvidenceStatusSummary, WorkspaceEvidenceStatusResponse } from '../../types/evidence';

/**
 * Props interface for StatusDashboard component
 */
export interface StatusDashboardProps {
  workspaceId: string;
  onEvidenceSelect?: (evidenceId: string) => void;
  onAnalysisReady?: (readyCount: number) => void;
  showActions?: boolean;
  compact?: boolean;
}

/**
 * Status filter options for dashboard
 */
type StatusFilter = 'all' | 'ready' | 'processing' | 'pending' | 'failed';

/**
 * Sort options for evidence list
 */
type SortOption = 'newest' | 'oldest' | 'name' | 'status';

/**
 * Workspace-wide evidence status dashboard with professional legal styling
 * Shows aggregated status with filtering and sorting capabilities
 */
export const StatusDashboard: React.FC<StatusDashboardProps> = ({
  workspaceId,
  onEvidenceSelect,
  onAnalysisReady,
  showActions = true,
  compact = false
}) => {
  const { workspaceStatus, isLoading, error, refetch, startPolling, stopPolling } = useWorkspaceStatus(workspaceId);
  
  // Dashboard state
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [isAutoRefreshEnabled, setIsAutoRefreshEnabled] = useState(true);

  // Handle analysis ready callback
  React.useEffect(() => {
    if (workspaceStatus?.overall_status.ready_files && onAnalysisReady) {
      onAnalysisReady(workspaceStatus.overall_status.ready_files);
    }
  }, [workspaceStatus?.overall_status.ready_files, onAnalysisReady]);

  // Handle auto-refresh toggle
  React.useEffect(() => {
    if (isAutoRefreshEnabled) {
      startPolling();
    } else {
      stopPolling();
    }
  }, [isAutoRefreshEnabled, startPolling, stopPolling]);

  // Filter and sort evidence files
  const filteredAndSortedEvidence = useMemo(() => {
    if (!workspaceStatus?.evidence_files) return [];

    let filtered = workspaceStatus.evidence_files;

    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(evidence => evidence.status === statusFilter);
    }

    // Apply sorting
    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.upload_time).getTime() - new Date(a.upload_time).getTime();
        case 'oldest':
          return new Date(a.upload_time).getTime() - new Date(b.upload_time).getTime();
        case 'name':
          return a.filename.localeCompare(b.filename);
        case 'status':
          const statusOrder = { failed: 0, processing: 1, pending: 2, ready: 3 };
          return statusOrder[a.status] - statusOrder[b.status];
        default:
          return 0;
      }
    });

    return sorted;
  }, [workspaceStatus?.evidence_files, statusFilter, sortBy]);

  // Format date for display
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    
    if (diffHours < 1) {
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      return `${diffMinutes}m ago`;
    } else if (diffHours < 24) {
      return `${diffHours}h ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  // Get status color
  const getStatusColor = (status: EvidenceStatusSummary['status']): string => {
    switch (status) {
      case 'ready':
        return '#10b981'; // Green
      case 'processing':
      case 'pending':
        return '#3b82f6'; // Blue
      case 'failed':
        return '#ef4444'; // Red
      default:
        return '#6b7280'; // Gray
    }
  };

  // Get status icon
  const getStatusIcon = (status: EvidenceStatusSummary['status']): string => {
    switch (status) {
      case 'ready':
        return '✅';
      case 'processing':
        return '⚙️';
      case 'pending':
        return '⏳';
      case 'failed':
        return '❌';
      default:
        return '📄';
    }
  };

  // Get status display text
  const getStatusText = (status: EvidenceStatusSummary['status']): string => {
    switch (status) {
      case 'ready':
        return 'Ready for Analysis';
      case 'processing':
        return 'Processing';
      case 'pending':
        return 'Pending';
      case 'failed':
        return 'Failed';
      default:
        return 'Unknown';
    }
  };

  // Render loading state
  if (isLoading && !workspaceStatus) {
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
          <span style={{ fontSize: '0.875rem' }}>Loading case status...</span>
        </div>
      </div>
    );
  }

  // Render error state
  if (error) {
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
                Case Status Unavailable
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
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render no evidence state
  if (!workspaceStatus || workspaceStatus.evidence_files.length === 0) {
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
        <div style={{ marginBottom: '1rem' }}>
          <span style={{ fontSize: '3rem' }}>📁</span>
        </div>
        <h3 style={{
          fontSize: '1rem',
          fontWeight: '500',
          color: '#374151',
          margin: '0 0 0.5rem 0'
        }}>
          No Evidence Files
        </h3>
        <p style={{ margin: 0, fontSize: '0.875rem' }}>
          Upload evidence files to begin processing and analysis
        </p>
      </div>
    );
  }

  const { overall_status } = workspaceStatus;

  return (
    <div style={{
      backgroundColor: '#ffffff',
      border: '1px solid #e2e8f0',
      borderRadius: '0.5rem',
      padding: compact ? '1rem' : '1.5rem',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif'
    }}>
      {/* Header with Overall Status */}
      <div style={{ marginBottom: compact ? '1rem' : '1.5rem' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1rem'
        }}>
          <h2 style={{
            fontSize: compact ? '1rem' : '1.25rem',
            fontWeight: '600',
            color: '#374151',
            margin: 0
          }}>
            Case Evidence Status
          </h2>
          
          {showActions && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button
                onClick={() => setIsAutoRefreshEnabled(!isAutoRefreshEnabled)}
                style={{
                  backgroundColor: isAutoRefreshEnabled ? '#10b981' : 'transparent',
                  color: isAutoRefreshEnabled ? '#ffffff' : '#6b7280',
                  border: `1px solid ${isAutoRefreshEnabled ? '#10b981' : '#d1d5db'}`,
                  borderRadius: '0.25rem',
                  padding: '0.25rem 0.5rem',
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  fontWeight: '500'
                }}
                title={isAutoRefreshEnabled ? 'Auto-refresh enabled' : 'Auto-refresh disabled'}
              >
                {isAutoRefreshEnabled ? '🔄' : '⏸️'}
              </button>
              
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
            </div>
          )}
        </div>

        {/* Status Summary Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: compact ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
          gap: '1rem',
          marginBottom: '1rem'
        }}>
          <div style={{
            backgroundColor: '#f0fdf4',
            border: '1px solid #bbf7d0',
            borderRadius: '0.375rem',
            padding: '1rem',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>✅</div>
            <div style={{ fontSize: '1.25rem', fontWeight: '700', color: '#166534' }}>
              {overall_status.ready_files}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#15803d' }}>Ready</div>
          </div>

          <div style={{
            backgroundColor: '#eff6ff',
            border: '1px solid #bfdbfe',
            borderRadius: '0.375rem',
            padding: '1rem',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>⚙️</div>
            <div style={{ fontSize: '1.25rem', fontWeight: '700', color: '#1e40af' }}>
              {overall_status.processing_files}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#1d4ed8' }}>Processing</div>
          </div>

          {!compact && (
            <>
              <div style={{
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '0.375rem',
                padding: '1rem',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>❌</div>
                <div style={{ fontSize: '1.25rem', fontWeight: '700', color: '#dc2626' }}>
                  {overall_status.failed_files}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#dc2626' }}>Failed</div>
              </div>

              <div style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '0.375rem',
                padding: '1rem',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>📁</div>
                <div style={{ fontSize: '1.25rem', fontWeight: '700', color: '#374151' }}>
                  {overall_status.total_files}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Total</div>
              </div>
            </>
          )}
        </div>

        {/* Progress Bar */}
        {overall_status.total_files > 0 && (
          <div style={{
            width: '100%',
            backgroundColor: '#e5e7eb',
            borderRadius: '0.25rem',
            height: '0.5rem',
            overflow: 'hidden'
          }}>
            <div
              style={{
                width: `${Math.round((overall_status.ready_files / overall_status.total_files) * 100)}%`,
                backgroundColor: '#10b981',
                height: '100%',
                borderRadius: '0.25rem',
                transition: 'width 0.3s ease-in-out'
              }}
            />
          </div>
        )}
      </div>

      {/* Filters and Controls */}
      {!compact && (
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1rem',
          gap: '1rem'
        }}>
          {/* Status Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>Filter:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #d1d5db',
                borderRadius: '0.25rem',
                padding: '0.25rem 0.5rem',
                fontSize: '0.75rem',
                color: '#374151'
              }}
            >
              <option value="all">All Files ({overall_status.total_files})</option>
              <option value="ready">Ready ({overall_status.ready_files})</option>
              <option value="processing">Processing ({overall_status.processing_files})</option>
              <option value="failed">Failed ({overall_status.failed_files})</option>
            </select>
          </div>

          {/* Sort Options */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #d1d5db',
                borderRadius: '0.25rem',
                padding: '0.25rem 0.5rem',
                fontSize: '0.75rem',
                color: '#374151'
              }}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="name">Name A-Z</option>
              <option value="status">Status</option>
            </select>
          </div>
        </div>
      )}

      {/* Evidence Files List */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? '0.5rem' : '0.75rem'
      }}>
        {filteredAndSortedEvidence.map((evidence) => (
          <div
            key={evidence.evidence_id}
            style={{
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '0.375rem',
              padding: compact ? '0.75rem' : '1rem',
              cursor: onEvidenceSelect ? 'pointer' : 'default',
              transition: 'background-color 0.2s ease'
            }}
            onClick={() => onEvidenceSelect?.(evidence.evidence_id)}
            onMouseEnter={(e) => {
              if (onEvidenceSelect) {
                e.currentTarget.style.backgroundColor = '#f1f5f9';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#f8fafc';
            }}
          >
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start'
            }}>
              <div style={{ flex: 1, marginRight: '1rem' }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginBottom: '0.25rem'
                }}>
                  <span style={{ fontSize: '1rem' }}>
                    {getStatusIcon(evidence.status)}
                  </span>
                  <span style={{
                    fontSize: compact ? '0.875rem' : '1rem',
                    fontWeight: '500',
                    color: '#374151',
                    wordBreak: 'break-word'
                  }}>
                    {evidence.filename}
                  </span>
                </div>
                
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  fontSize: '0.75rem',
                  color: '#6b7280'
                }}>
                  <span style={{
                    color: getStatusColor(evidence.status),
                    fontWeight: '500'
                  }}>
                    {getStatusText(evidence.status)}
                  </span>
                  <span>Uploaded {formatDate(evidence.upload_time)}</span>
                  {evidence.processing_completed && (
                    <span>Completed {formatDate(evidence.processing_completed)}</span>
                  )}
                </div>
              </div>

              {onEvidenceSelect && (
                <div style={{
                  fontSize: '0.75rem',
                  color: '#6b7280',
                  fontWeight: '500'
                }}>
                  View Details →
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* No Results Message */}
      {filteredAndSortedEvidence.length === 0 && workspaceStatus.evidence_files.length > 0 && (
        <div style={{
          textAlign: 'center',
          padding: '2rem',
          color: '#6b7280'
        }}>
          <p style={{ margin: 0, fontSize: '0.875rem' }}>
            No evidence files match the current filter
          </p>
        </div>
      )}

      {/* CSS for animations */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default StatusDashboard;