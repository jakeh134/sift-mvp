/**
 * EvidenceUploadExample - Integration Example
 * 
 * Example component showing how to integrate EvidenceUpload 
 * with workspace navigation and case management
 * This file demonstrates the integration patterns for EP-004
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import EvidenceUpload from './EvidenceUpload';
import { UploadProgress, UploadError } from '../../types/evidence';

interface EvidenceUploadExampleProps {
  workspaceId: string;
  workspaceName: string;
  onNavigateToEvidence?: () => void;
}

/**
 * Example integration of EvidenceUpload with workspace navigation
 * Shows how the component integrates with existing Epic 2 workspace patterns
 */
export const EvidenceUploadExample: React.FC<EvidenceUploadExampleProps> = ({
  workspaceId,
  workspaceName,
  onNavigateToEvidence
}) => {
  const navigate = useNavigate();
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'active' | 'completed' | 'error'>('idle');
  const [uploadedCount, setUploadedCount] = useState(0);

  const handleUploadComplete = (evidenceIds: string[]) => {
    console.log('Upload completed:', evidenceIds);
    setUploadedCount(evidenceIds.length);
    setUploadStatus('completed');
    
    // Optional: Navigate to evidence list after upload
    setTimeout(() => {
      if (onNavigateToEvidence) {
        onNavigateToEvidence();
      } else {
        // Example navigation to evidence management
        navigate(`/workspace/${workspaceId}/evidence`);
      }
    }, 2000);
  };

  const handleUploadError = (error: UploadError) => {
    console.error('Upload error:', error);
    setUploadStatus('error');
    
    // Professional error handling for legal context
    if (error.type === 'authentication') {
      // Redirect to login if authentication failed
      navigate('/login');
    }
  };

  const handleUploadProgress = (progress: UploadProgress[]) => {
    console.log('Upload progress:', progress);
    
    if (progress.length > 0 && uploadStatus === 'idle') {
      setUploadStatus('active');
    }
    
    // All uploads completed
    if (progress.length > 0 && progress.every(p => p.status === 'ready')) {
      setUploadStatus('completed');
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#f8fafc',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif'
    }}>
      {/* Navigation Header */}
      <header style={{
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        padding: '1rem 2rem',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          maxWidth: '1200px',
          margin: '0 auto'
        }}>
          <button
            onClick={() => navigate(`/workspace/${workspaceId}`)}
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              color: '#3b82f6',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: '500'
            }}
          >
            ← Back to {workspaceName}
          </button>
          <span style={{ color: '#d1d5db' }}>|</span>
          <h1 style={{
            fontSize: '1.25rem',
            fontWeight: '600',
            color: '#1e293b',
            margin: 0
          }}>
            Upload Evidence
          </h1>
        </div>
      </header>

      {/* Main Content */}
      <main style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '2rem'
      }}>
        {/* Status Banner */}
        {uploadStatus === 'completed' && (
          <div style={{
            backgroundColor: '#f0fdf4',
            border: '1px solid #bbf7d0',
            borderRadius: '0.5rem',
            padding: '1rem',
            marginBottom: '2rem'
          }}>
            <p style={{
              color: '#166534',
              fontWeight: '500',
              margin: 0
            }}>
              ✓ Successfully uploaded {uploadedCount} evidence file{uploadedCount !== 1 ? 's' : ''} for case "{workspaceName}".
              Redirecting to evidence management...
            </p>
          </div>
        )}

        {uploadStatus === 'error' && (
          <div style={{
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '0.5rem',
            padding: '1rem',
            marginBottom: '2rem'
          }}>
            <p style={{
              color: '#dc2626',
              fontWeight: '500',
              margin: 0
            }}>
              Upload failed. Please check the error messages below and try again.
            </p>
          </div>
        )}

        {/* Evidence Upload Component */}
        <EvidenceUpload
          workspaceId={workspaceId}
          onUploadComplete={handleUploadComplete}
          onUploadError={handleUploadError}
          onUploadProgress={handleUploadProgress}
          maxFiles={10}
          disabled={uploadStatus === 'completed'}
        />

        {/* Professional Footer */}
        <div style={{
          marginTop: '3rem',
          paddingTop: '2rem',
          borderTop: '1px solid #e2e8f0',
          textAlign: 'center'
        }}>
          <p style={{
            fontSize: '0.875rem',
            color: '#6b7280',
            margin: 0
          }}>
            All evidence files are processed with attorney-client privilege protection.
            <br />
            For technical support, contact your system administrator.
          </p>
        </div>
      </main>
    </div>
  );
};

export default EvidenceUploadExample;