/**
 * WorkspaceCard Component - Individual Case Display
 * 
 * Professional workspace card component for displaying individual case information
 * Includes case metadata, evidence count, and management actions
 */

import React from 'react';
import { Workspace } from '../../types/workspace';

interface WorkspaceCardProps {
  workspace: Workspace;
  onOpen?: (workspaceId: string) => void;
  onDelete?: (workspaceId: string) => void;
  onShowDeleteModal?: (workspace: Workspace) => void;
  isDeleting?: boolean;
}

/**
 * Individual workspace card component
 * Displays case information and provides management actions
 */
export const WorkspaceCard: React.FC<WorkspaceCardProps> = ({
  workspace,
  onOpen,
  onDelete,
  onShowDeleteModal,
  isDeleting = false
}) => {
  const handleOpen = () => {
    if (onOpen) {
      onOpen(workspace.id);
    }
  };

  const handleDelete = () => {
    if (onShowDeleteModal && !isDeleting) {
      onShowDeleteModal(workspace);
    } else if (onDelete && !isDeleting) {
      // Fallback to simple confirm if no modal handler provided
      onDelete(workspace.id);
    }
  };

  const formatDate = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      return 'Invalid date';
    }
  };

  const getEvidenceCountText = (count: number): string => {
    if (count === 0) return 'No evidence files';
    if (count === 1) return '1 evidence file';
    return `${count} evidence files`;
  };

  return (
    <div style={{
      backgroundColor: '#ffffff',
      border: '1px solid #e2e8f0',
      borderRadius: '0.5rem',
      padding: '1.5rem',
      boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
      transition: 'all 0.2s ease-in-out',
      cursor: 'pointer',
      position: 'relative'
    }}>
      {/* Case Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '1rem'
      }}>
        <div style={{ flex: 1, marginRight: '1rem' }}>
          <h3 style={{
            fontSize: '1.125rem',
            fontWeight: '600',
            color: '#1e293b',
            margin: '0 0 0.5rem 0',
            lineHeight: '1.4',
            wordBreak: 'break-word'
          }}>
            {workspace.name}
          </h3>
          
          <div style={{
            fontSize: '0.75rem',
            color: '#64748b',
            fontWeight: '500',
            textTransform: 'uppercase',
            letterSpacing: '0.05em'
          }}>
            Case ID: {workspace.id.substring(0, 8)}
          </div>
        </div>

        {/* Status Indicator */}
        <div style={{
          width: '0.75rem',
          height: '0.75rem',
          backgroundColor: workspace.evidence_count > 0 ? '#10b981' : '#94a3b8',
          borderRadius: '50%',
          flexShrink: 0,
          marginTop: '0.25rem'
        }} />
      </div>

      {/* Case Metadata */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '0.75rem',
        marginBottom: '1.5rem',
        fontSize: '0.875rem'
      }}>
        <div>
          <div style={{
            color: '#64748b',
            fontWeight: '500',
            marginBottom: '0.25rem'
          }}>
            Evidence
          </div>
          <div style={{
            color: '#374151',
            fontWeight: '600'
          }}>
            {getEvidenceCountText(workspace.evidence_count)}
          </div>
        </div>
        
        <div>
          <div style={{
            color: '#64748b',
            fontWeight: '500',
            marginBottom: '0.25rem'
          }}>
            Created
          </div>
          <div style={{
            color: '#374151',
            fontWeight: '600'
          }}>
            {formatDate(workspace.created_at)}
          </div>
        </div>
      </div>

      {/* Last Modified */}
      <div style={{
        fontSize: '0.75rem',
        color: '#94a3b8',
        marginBottom: '1.5rem',
        paddingTop: '0.75rem',
        borderTop: '1px solid #f1f5f9'
      }}>
        Last modified: {formatDate(workspace.updated_at)}
      </div>

      {/* Action Buttons */}
      <div style={{
        display: 'flex',
        gap: '0.75rem'
      }}>
        <button
          onClick={handleOpen}
          disabled={isDeleting}
          style={{
            flex: 1,
            padding: '0.75rem 1rem',
            backgroundColor: '#3b82f6',
            color: '#ffffff',
            border: 'none',
            borderRadius: '0.375rem',
            fontSize: '0.875rem',
            fontWeight: '500',
            cursor: isDeleting ? 'not-allowed' : 'pointer',
            opacity: isDeleting ? 0.6 : 1,
            transition: 'all 0.2s ease-in-out'
          }}
        >
          Open Case
        </button>
        
        <button
          onClick={handleDelete}
          disabled={isDeleting}
          style={{
            padding: '0.75rem 1rem',
            backgroundColor: isDeleting ? '#f3f4f6' : '#fef2f2',
            color: isDeleting ? '#6b7280' : '#dc2626',
            border: `1px solid ${isDeleting ? '#d1d5db' : '#fecaca'}`,
            borderRadius: '0.375rem',
            fontSize: '0.875rem',
            fontWeight: '500',
            cursor: isDeleting ? 'not-allowed' : 'pointer',
            opacity: isDeleting ? 0.6 : 1,
            transition: 'all 0.2s ease-in-out'
          }}
        >
          {isDeleting ? 'Deleting...' : 'Delete'}
        </button>
      </div>

      {/* Hover Effect */}
      <style>{`
        div:hover {
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
          border-color: #cbd5e1;
        }
        
        button:hover:not(:disabled) {
          transform: translateY(-1px);
        }
        
        button:active:not(:disabled) {
          transform: translateY(0);
        }
      `}</style>
    </div>
  );
};

export default WorkspaceCard;