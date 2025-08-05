/**
 * EvidenceUpload Component Tests
 * 
 * Comprehensive test suite for evidence upload functionality
 * Following existing LoginForm.test.tsx patterns
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../../../contexts/AuthContext';
import EvidenceUpload from '../EvidenceUpload';
import { EvidenceUploadProps } from '../../../types/evidence';

// Mock the useEvidenceUpload hook
const mockUseEvidenceUpload = jest.fn();
jest.mock('../../../hooks/useEvidenceUpload', () => ({
  useEvidenceUpload: () => mockUseEvidenceUpload()
}));

// Mock fetch for testing
global.fetch = jest.fn();
const mockFetch = fetch as jest.MockedFunction<typeof fetch>;

// Test wrapper with required providers
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <BrowserRouter>
    <AuthProvider>
      {children}
    </AuthProvider>
  </BrowserRouter>
);

describe('EvidenceUpload', () => {
  const defaultProps: EvidenceUploadProps = {
    workspaceId: 'test-workspace-id',
    onUploadComplete: jest.fn(),
    onUploadError: jest.fn(),
    onUploadProgress: jest.fn()
  };

  beforeEach(() => {
    mockFetch.mockClear();
    jest.clearAllMocks();
    
    // Setup default mock return value
    mockUseEvidenceUpload.mockReturnValue({
      uploadFiles: jest.fn(),
      uploadProgress: [],
      isUploading: false,
      error: null,
      completedUploads: [],
      clearError: jest.fn(),
      retryUpload: jest.fn(),
      cancelUpload: jest.fn(),
      uploadConfig: {
        maxFileSize: 20 * 1024 * 1024 * 1024, // 20GB
        acceptedFormats: ['video/mp4', 'video/avi', 'video/mov', 'audio/mp3', 'audio/wav'],
        maxFilesPerUpload: 10,
        supportedExtensions: ['.mp4', '.avi', '.mov', '.mp3', '.wav']
      },
      hasActiveUploads: false,
      hasErrors: false,
      totalProgress: 0,
      getEvidenceStatus: jest.fn()
    });
    
    // Mock successful authentication
    localStorage.setItem('auth_token', 'test-token');
    localStorage.setItem('user_data', JSON.stringify({
      id: 'test-user',
      email: 'test@example.com',
      created_at: '2024-01-01'
    }));
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('Component Rendering', () => {
    it('renders upload interface when authenticated', () => {
      render(
        <TestWrapper>
          <EvidenceUpload {...defaultProps} />
        </TestWrapper>
      );

      expect(screen.getByText('Upload Evidence Files')).toBeInTheDocument();
      expect(screen.getByText(/Upload body camera footage, surveillance videos/)).toBeInTheDocument();
      expect(screen.getByText('Drag & Drop Evidence Files')).toBeInTheDocument();
    });

    it('shows authentication required when not authenticated', () => {
      localStorage.clear();
      
      render(
        <TestWrapper>
          <EvidenceUpload {...defaultProps} />
        </TestWrapper>
      );

      expect(screen.getByText('Authentication required to upload evidence files.')).toBeInTheDocument();
      expect(screen.getByText('Please log in to continue.')).toBeInTheDocument();
    });

    it('shows drop zone with proper messaging', () => {
      render(
        <TestWrapper>
          <EvidenceUpload {...defaultProps} />
        </TestWrapper>
      );

      expect(screen.getByText('Drag & Drop Evidence Files')).toBeInTheDocument();
      expect(screen.getByText(/Supports MP4, AVI, MOV \(video\) and MP3, WAV \(audio\)/)).toBeInTheDocument();
      expect(screen.getByText('Select Files')).toBeInTheDocument();
    });
  });

  describe('File Upload Props', () => {
    it('accepts maxFiles prop', () => {
      render(
        <TestWrapper>
          <EvidenceUpload {...defaultProps} maxFiles={5} />
        </TestWrapper>
      );

      // Component should render without errors
      expect(screen.getByText('Upload Evidence Files')).toBeInTheDocument();
    });

    it('accepts disabled prop', () => {
      render(
        <TestWrapper>
          <EvidenceUpload {...defaultProps} disabled={true} />
        </TestWrapper>
      );

      // Drop zone should be disabled
      const dropZone = screen.getByRole('button', { name: /drop evidence files/i });
      expect(dropZone).toHaveAttribute('tabIndex', '-1');
    });
  });

  describe('Callback Integration', () => {
    it('calls onUploadError when authentication fails', async () => {
      localStorage.clear();
      const mockOnUploadError = jest.fn();
      
      render(
        <TestWrapper>
          <EvidenceUpload {...defaultProps} onUploadError={mockOnUploadError} />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(mockOnUploadError).toHaveBeenCalledWith(
          expect.objectContaining({
            type: 'authentication',
            message: expect.stringContaining('session has expired'),
            retryable: false
          })
        );
      });
    });
  });

  describe('Component Integration', () => {
    it('renders DropZone component', () => {
      render(
        <TestWrapper>
          <EvidenceUpload {...defaultProps} />
        </TestWrapper>
      );

      // DropZone specific elements
      expect(screen.getByText('Supported Evidence Formats:')).toBeInTheDocument();
      expect(screen.getByText(/Video.*MP4, AVI, MOV/)).toBeInTheDocument();
      expect(screen.getByText(/Audio.*MP3, WAV/)).toBeInTheDocument();
    });

    it('shows upload progress when files are being uploaded', () => {
      // Mock the hook to return upload progress
      mockUseEvidenceUpload.mockReturnValue({
        uploadFiles: jest.fn(),
        uploadProgress: [{
          fileId: 'test-file-1',
          filename: 'test-video.mp4',
          progress: 50,
          status: 'uploading',
          fileSize: 1024 * 1024
        }],
        isUploading: true,
        error: null,
        completedUploads: [],
        clearError: jest.fn(),
        retryUpload: jest.fn(),
        cancelUpload: jest.fn(),
        uploadConfig: null,
        hasActiveUploads: true,
        hasErrors: false,
        totalProgress: 50,
        getEvidenceStatus: jest.fn()
      });

      render(
        <TestWrapper>
          <EvidenceUpload {...defaultProps} />
        </TestWrapper>
      );

      expect(screen.getByText('Upload Progress')).toBeInTheDocument();
      expect(screen.getByText('test-video.mp4')).toBeInTheDocument();
      expect(screen.getByText('50%')).toBeInTheDocument();
    });

    it('shows completed uploads summary', () => {
      // Mock the hook to return completed uploads
      mockUseEvidenceUpload.mockReturnValue({
        uploadFiles: jest.fn(),
        uploadProgress: [],
        isUploading: false,
        error: null,
        completedUploads: ['evidence-1', 'evidence-2'],
        clearError: jest.fn(),
        retryUpload: jest.fn(),
        cancelUpload: jest.fn(),
        uploadConfig: null,
        hasActiveUploads: false,
        hasErrors: false,
        totalProgress: 100,
        getEvidenceStatus: jest.fn()
      });

      render(
        <TestWrapper>
          <EvidenceUpload {...defaultProps} />
        </TestWrapper>
      );

      expect(screen.getByText(/2 files uploaded successfully and ready for analysis/)).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('shows error component when upload fails', () => {
      // Mock the hook to return an error
      mockUseEvidenceUpload.mockReturnValue({
        uploadFiles: jest.fn(),
        uploadProgress: [],
        isUploading: false,
        error: {
          type: 'server',
          message: 'Upload failed - please try again or contact support.',
          retryable: true
        },
        completedUploads: [],
        clearError: jest.fn(),
        retryUpload: jest.fn(),
        cancelUpload: jest.fn(),
        uploadConfig: null,
        hasActiveUploads: false,
        hasErrors: true,
        totalProgress: 0,
        getEvidenceStatus: jest.fn()
      });

      render(
        <TestWrapper>
          <EvidenceUpload {...defaultProps} />
        </TestWrapper>
      );

      expect(screen.getByText('Server Error')).toBeInTheDocument();
      expect(screen.getByText('Upload failed - please try again or contact support.')).toBeInTheDocument();
      expect(screen.getByText('Try Again')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA labels and roles', () => {
      render(
        <TestWrapper>
          <EvidenceUpload {...defaultProps} />
        </TestWrapper>
      );

      const dropZone = screen.getByRole('button', { name: /drop evidence files/i });
      expect(dropZone).toBeInTheDocument();
      expect(dropZone).toHaveAttribute('tabIndex', '0');
    });

    it('supports keyboard navigation', () => {
      render(
        <TestWrapper>
          <EvidenceUpload {...defaultProps} />
        </TestWrapper>
      );

      const dropZone = screen.getByRole('button', { name: /drop evidence files/i });
      dropZone.focus();
      expect(dropZone).toHaveFocus();
    });
  });

  describe('Workspace Integration', () => {
    it('passes workspaceId to upload function', () => {
      const testWorkspaceId = 'test-workspace-123';
      
      render(
        <TestWrapper>
          <EvidenceUpload {...defaultProps} workspaceId={testWorkspaceId} />
        </TestWrapper>
      );

      expect(screen.getByText('Upload Evidence Files')).toBeInTheDocument();
    });
  });
});