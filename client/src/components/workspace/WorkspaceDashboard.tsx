/**
 * WorkspaceDashboard Component - Main Case Management Interface
 * 
 * Professional case management dashboard for legal professionals
 * Integrates with Epic 1 authentication and WS-003 backend APIs
 */

import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useWorkspaces } from '../../hooks/useWorkspaces';
import WorkspaceCard from './WorkspaceCard';
import CreateWorkspaceForm from './CreateWorkspaceForm';
import DeleteWorkspaceModal from './DeleteWorkspaceModal';
import { WorkspaceFormData, Workspace } from '../../types/workspace';

/**
 * Main workspace dashboard component
 * Displays case list and management interface for legal professionals
 */
export const WorkspaceDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const { 
    workspaces, 
    loading, 
    error, 
    creating,
    deleting, 
    isEmpty, 
    hasError,
    clearError,
    deleteWorkspace,
    createWorkspace
  } = useWorkspaces();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [workspaceToDelete, setWorkspaceToDelete] = useState<Workspace | null>(null);

  const handleLogout = () => {
    logout();
  };

  const handleOpenWorkspace = (workspaceId: string) => {
    // TODO: Navigate to workspace detail page when implemented
    console.log('Opening workspace:', workspaceId);
  };


  const handleCreateWorkspace = async (formData: WorkspaceFormData): Promise<boolean> => {
    const success = await createWorkspace(formData);
    if (success) {
      setShowCreateForm(false);
    }
    return success;
  };

  const handleShowCreateForm = () => {
    setShowCreateForm(true);
  };

  const handleCancelCreateForm = () => {
    setShowCreateForm(false);
  };

  const handleShowDeleteModal = (workspace: Workspace) => {
    setWorkspaceToDelete(workspace);
  };

  const handleConfirmDelete = async (): Promise<boolean> => {
    if (!workspaceToDelete) return false;
    
    const success = await deleteWorkspace(workspaceToDelete.id);
    
    if (success) {
      setWorkspaceToDelete(null);
    }
    
    return success;
  };

  const handleCancelDelete = () => {
    setWorkspaceToDelete(null);
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      backgroundColor: '#f8fafc',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif'
    }}>
      {/* Header */}
      <header style={{
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        padding: '1rem 2rem',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          maxWidth: '1200px',
          margin: '0 auto'
        }}>
          <div>
            <h1 style={{
              fontSize: '1.5rem',
              fontWeight: '600',
              color: '#1e293b',
              margin: 0
            }}>
              Case Management
            </h1>
            <p style={{
              fontSize: '0.875rem',
              color: '#64748b',
              margin: '0.25rem 0 0 0'
            }}>
              Sift AI Legal Platform
            </p>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{
                fontSize: '0.875rem',
                fontWeight: '500',
                color: '#374151'
              }}>
                {user?.email}
              </div>
              <div style={{
                fontSize: '0.75rem',
                color: '#6b7280'
              }}>
                Legal Professional
              </div>
            </div>
            
            <button
              onClick={handleLogout}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: '#f1f5f9',
                border: '1px solid #cbd5e1',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                color: '#475569',
                cursor: 'pointer',
                fontWeight: '500'
              }}
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '2rem'
      }}>
        {/* Error Display */}
        {hasError && (
          <div style={{
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '0.5rem',
            padding: '1rem',
            marginBottom: '1.5rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div>
              <p style={{
                color: '#dc2626',
                fontWeight: '500',
                margin: 0
              }}>
                {error}
              </p>
            </div>
            <button
              onClick={clearError}
              style={{
                backgroundColor: 'transparent',
                border: 'none',
                color: '#dc2626',
                cursor: 'pointer',
                fontSize: '1.25rem',
                padding: '0.25rem'
              }}
            >
              ×
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div style={{
            textAlign: 'center',
            padding: '3rem',
            color: '#6b7280'
          }}>
            <div style={{
              width: '2rem',
              height: '2rem',
              border: '3px solid #e5e7eb',
              borderTop: '3px solid #3b82f6',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 1rem'
            }} />
            <p>Loading your cases...</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && isEmpty && (
          <div style={{
            textAlign: 'center',
            padding: '3rem',
            backgroundColor: '#ffffff',
            borderRadius: '0.5rem',
            border: '1px solid #e2e8f0'
          }}>
            <div style={{
              fontSize: '3rem',
              color: '#d1d5db',
              marginBottom: '1rem'
            }}>
              📁
            </div>
            <h2 style={{
              fontSize: '1.25rem',
              fontWeight: '600',
              color: '#374151',
              margin: '0 0 0.5rem 0'
            }}>
              No Cases Yet
            </h2>
            <p style={{
              color: '#6b7280',
              marginBottom: '1.5rem'
            }}>
              Create your first case to start organizing evidence and managing your legal work.
            </p>
            <button
              onClick={handleShowCreateForm}
              disabled={creating}
              style={{
                backgroundColor: '#3b82f6',
                color: '#ffffff',
                border: 'none',
                borderRadius: '0.375rem',
                padding: '0.75rem 1.5rem',
                fontSize: '0.875rem',
                fontWeight: '500',
                cursor: creating ? 'not-allowed' : 'pointer',
                opacity: creating ? 0.6 : 1
              }}
            >
              {creating ? 'Creating...' : 'Create First Case'}
            </button>
          </div>
        )}

        {/* Workspace List */}
        {!loading && !isEmpty && (
          <div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem'
            }}>
              <div>
                <h2 style={{
                  fontSize: '1.125rem',
                  fontWeight: '600',
                  color: '#374151',
                  margin: 0
                }}>
                  Your Cases
                </h2>
                <p style={{
                  fontSize: '0.875rem',
                  color: '#6b7280',
                  margin: '0.25rem 0 0 0'
                }}>
                  {workspaces.length} case{workspaces.length !== 1 ? 's' : ''} total
                </p>
              </div>
              
              <button
                onClick={handleShowCreateForm}
                disabled={creating}
                style={{
                  backgroundColor: '#3b82f6',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '0.375rem',
                  padding: '0.75rem 1.5rem',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  cursor: creating ? 'not-allowed' : 'pointer',
                  opacity: creating ? 0.6 : 1
                }}
              >
                {creating ? 'Creating...' : 'New Case'}
              </button>
            </div>

            {/* Workspace cards */}
            <div style={{
              display: 'grid',
              gap: '1.5rem',
              gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))'
            }}>
              {workspaces.map((workspace) => (
                <WorkspaceCard
                  key={workspace.id}
                  workspace={workspace}
                  onOpen={handleOpenWorkspace}
                  onShowDeleteModal={handleShowDeleteModal}
                  isDeleting={deleting === workspace.id}
                />
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Create Workspace Form Modal */}
      {showCreateForm && (
        <CreateWorkspaceForm
          onSubmit={handleCreateWorkspace}
          onCancel={handleCancelCreateForm}
          isSubmitting={creating}
        />
      )}

      {/* Delete Workspace Confirmation Modal */}
      {workspaceToDelete && (
        <DeleteWorkspaceModal
          workspace={workspaceToDelete}
          onConfirm={handleConfirmDelete}
          onCancel={handleCancelDelete}
          isDeleting={deleting === workspaceToDelete.id}
        />
      )}

      {/* CSS Animation */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default WorkspaceDashboard;