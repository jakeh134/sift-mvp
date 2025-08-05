/**
 * DeleteWorkspaceModal Component - Case Deletion Confirmation
 * 
 * Professional case deletion modal with multiple confirmation safeguards
 * Ensures legal professionals understand the permanence of case deletion
 */

import React, { useState } from 'react';
import { Workspace } from '../../types/workspace';

interface DeleteWorkspaceModalProps {
  workspace: Workspace;
  onConfirm: () => Promise<boolean>;
  onCancel: () => void;
  isDeleting?: boolean;
}

/**
 * Deletion confirmation modal component
 * Provides multiple safeguards for case deletion with legal-appropriate warnings
 */
export const DeleteWorkspaceModal: React.FC<DeleteWorkspaceModalProps> = ({
  workspace,
  onConfirm,
  onCancel,
  isDeleting = false
}) => {
  const [confirmationText, setConfirmationText] = useState('');
  const [acknowledgedWarnings, setAcknowledgedWarnings] = useState({
    permanentDeletion: false,
    evidenceLoss: false,
    noRecovery: false
  });

  // Required confirmation text (case name)
  const requiredConfirmation = workspace.name;
  const isConfirmationValid = confirmationText.trim() === requiredConfirmation;
  const allWarningsAcknowledged = Object.values(acknowledgedWarnings).every(Boolean);
  const canConfirm = isConfirmationValid && allWarningsAcknowledged && !isDeleting;

  /**
   * Handle warning checkbox changes
   */
  const handleWarningChange = (warning: keyof typeof acknowledgedWarnings, checked: boolean) => {
    setAcknowledgedWarnings(prev => ({
      ...prev,
      [warning]: checked
    }));
  };

  /**
   * Handle deletion confirmation
   */
  const handleConfirm = async () => {
    if (!canConfirm) return;
    
    const success = await onConfirm();
    
    if (success) {
      // Reset state on successful deletion
      setConfirmationText('');
      setAcknowledgedWarnings({
        permanentDeletion: false,
        evidenceLoss: false,
        noRecovery: false
      });
    }
  };

  /**
   * Handle cancel action
   */
  const handleCancel = () => {
    // Reset state on cancel
    setConfirmationText('');
    setAcknowledgedWarnings({
      permanentDeletion: false,
      evidenceLoss: false,
      noRecovery: false
    });
    
    onCancel();
  };

  /**
   * Format evidence count for display
   */
  const getEvidenceWarning = (count: number): string => {
    if (count === 0) return 'This case contains no evidence files.';
    if (count === 1) return 'This case contains 1 evidence file that will be permanently deleted.';
    return `This case contains ${count} evidence files that will be permanently deleted.`;
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '1rem'
    }}>
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '0.75rem',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        width: '100%',
        maxWidth: '550px',
        maxHeight: '90vh',
        overflow: 'auto'
      }}>
        {/* Header */}
        <div style={{
          padding: '2rem 2rem 1rem 2rem',
          borderBottom: '1px solid #f1f5f9'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            marginBottom: '1rem'
          }}>
            <div style={{
              width: '3rem',
              height: '3rem',
              backgroundColor: '#fef2f2',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: '1rem'
            }}>
              <span style={{
                fontSize: '1.5rem',
                color: '#dc2626'
              }}>
                ⚠️
              </span>
            </div>
            
            <div>
              <h2 style={{
                fontSize: '1.5rem',
                fontWeight: '600',
                color: '#dc2626',
                margin: 0
              }}>
                Delete Case
              </h2>
              <p style={{
                fontSize: '0.875rem',
                color: '#374151',
                margin: '0.25rem 0 0 0'
              }}>
                This action cannot be undone
              </p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div style={{ padding: '2rem' }}>
          {/* Case Information */}
          <div style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '0.5rem',
            padding: '1rem',
            marginBottom: '1.5rem'
          }}>
            <h3 style={{
              fontSize: '1rem',
              fontWeight: '600',
              color: '#374151',
              margin: '0 0 0.5rem 0'
            }}>
              Case to be deleted:
            </h3>
            
            <div style={{
              fontSize: '0.875rem',
              color: '#1e293b',
              fontWeight: '500',
              marginBottom: '0.75rem',
              wordBreak: 'break-word'
            }}>
              "{workspace.name}"
            </div>
            
            <div style={{
              fontSize: '0.75rem',
              color: '#64748b'
            }}>
              <div>Case ID: {workspace.id}</div>
              <div>Created: {new Date(workspace.created_at).toLocaleDateString()}</div>
              <div>{getEvidenceWarning(workspace.evidence_count)}</div>
            </div>
          </div>

          {/* Warning Acknowledgments */}
          <div style={{ marginBottom: '1.5rem' }}>
            <h4 style={{
              fontSize: '0.875rem',
              fontWeight: '600',
              color: '#374151',
              margin: '0 0 1rem 0'
            }}>
              Please acknowledge the following warnings:
            </h4>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <label style={{
                display: 'flex',
                alignItems: 'flex-start',
                fontSize: '0.875rem',
                color: '#374151',
                cursor: 'pointer'
              }}>
                <input
                  type="checkbox"
                  checked={acknowledgedWarnings.permanentDeletion}
                  onChange={(e) => handleWarningChange('permanentDeletion', e.target.checked)}
                  disabled={isDeleting}
                  style={{
                    marginRight: '0.75rem',
                    marginTop: '0.125rem',
                    cursor: isDeleting ? 'not-allowed' : 'pointer'
                  }}
                />
                <span>
                  I understand that this case will be <strong>permanently deleted</strong> and cannot be recovered.
                </span>
              </label>
              
              <label style={{
                display: 'flex',
                alignItems: 'flex-start',
                fontSize: '0.875rem',
                color: '#374151',
                cursor: 'pointer'
              }}>
                <input
                  type="checkbox"
                  checked={acknowledgedWarnings.evidenceLoss}
                  onChange={(e) => handleWarningChange('evidenceLoss', e.target.checked)}
                  disabled={isDeleting}
                  style={{
                    marginRight: '0.75rem',
                    marginTop: '0.125rem',
                    cursor: isDeleting ? 'not-allowed' : 'pointer'
                  }}
                />
                <span>
                  I understand that all evidence files, analysis, and case data will be <strong>permanently lost</strong>.
                </span>
              </label>
              
              <label style={{
                display: 'flex',
                alignItems: 'flex-start',
                fontSize: '0.875rem',
                color: '#374151',
                cursor: 'pointer'
              }}>
                <input
                  type="checkbox"
                  checked={acknowledgedWarnings.noRecovery}
                  onChange={(e) => handleWarningChange('noRecovery', e.target.checked)}
                  disabled={isDeleting}
                  style={{
                    marginRight: '0.75rem',
                    marginTop: '0.125rem',
                    cursor: isDeleting ? 'not-allowed' : 'pointer'
                  }}
                />
                <span>
                  I understand that there is <strong>no backup or recovery option</strong> for deleted cases.
                </span>
              </label>
            </div>
          </div>

          {/* Confirmation Input */}
          <div style={{ marginBottom: '2rem' }}>
            <label style={{
              display: 'block',
              fontSize: '0.875rem',
              fontWeight: '500',
              color: '#374151',
              marginBottom: '0.5rem'
            }}>
              To confirm deletion, type the case name exactly:
            </label>
            
            <div style={{
              fontSize: '0.75rem',
              color: '#64748b',
              marginBottom: '0.5rem',
              fontFamily: 'monospace',
              backgroundColor: '#f1f5f9',
              padding: '0.5rem',
              borderRadius: '0.25rem',
              wordBreak: 'break-all'
            }}>
              {requiredConfirmation}
            </div>
            
            <input
              type="text"
              value={confirmationText}
              onChange={(e) => setConfirmationText(e.target.value)}
              disabled={isDeleting}
              placeholder="Type case name here..."
              style={{
                width: '100%',
                padding: '0.75rem',
                border: `2px solid ${isConfirmationValid ? '#10b981' : '#e2e8f0'}`,
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                backgroundColor: isDeleting ? '#f8fafc' : '#ffffff',
                color: isDeleting ? '#94a3b8' : '#1e293b',
                outline: 'none',
                fontFamily: 'monospace'
              }}
            />
            
            {confirmationText && !isConfirmationValid && (
              <p style={{
                fontSize: '0.75rem',
                color: '#ef4444',
                margin: '0.5rem 0 0 0'
              }}>
                Case name does not match. Please type exactly: "{requiredConfirmation}"
              </p>
            )}
          </div>

          {/* Actions */}
          <div style={{
            display: 'flex',
            gap: '0.75rem',
            justifyContent: 'flex-end'
          }}>
            <button
              type="button"
              onClick={handleCancel}
              disabled={isDeleting}
              style={{
                padding: '0.75rem 1.5rem',
                backgroundColor: '#f8fafc',
                color: '#475569',
                border: '1px solid #e2e8f0',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                fontWeight: '500',
                cursor: isDeleting ? 'not-allowed' : 'pointer',
                opacity: isDeleting ? 0.6 : 1
              }}
            >
              Cancel
            </button>
            
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!canConfirm}
              style={{
                padding: '0.75rem 1.5rem',
                backgroundColor: !canConfirm ? '#94a3b8' : '#dc2626',
                color: '#ffffff',
                border: 'none',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                fontWeight: '500',
                cursor: !canConfirm ? 'not-allowed' : 'pointer'
              }}
            >
              {isDeleting ? 'Deleting Case...' : 'Delete Case Permanently'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeleteWorkspaceModal;