/**
 * DropZone Component - Drag-and-Drop File Upload Interface
 * 
 * Professional drag-and-drop interface with file validation
 * Built with react-dropzone for legal evidence management
 */

import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { 
  DropZoneProps, 
  UploadError,
  EVIDENCE_FILE_TYPES,
  EVIDENCE_EXTENSIONS,
  MAX_FILE_SIZE,
  UPLOAD_ERROR_MESSAGES,
  isValidEvidenceFile
} from '../../types/evidence';

/**
 * Drag-and-drop zone with file validation for legal evidence
 * Provides visual feedback and professional error handling
 */
export const DropZone: React.FC<DropZoneProps> = ({
  onFilesSelected,
  onError,
  maxFiles = 10,
  disabled = false,
  acceptedFileTypes = [...EVIDENCE_FILE_TYPES.VIDEO, ...EVIDENCE_FILE_TYPES.AUDIO]
}) => {
  
  // Validate individual file
  const validateFile = useCallback((file: File): UploadError | null => {
    // Check file size
    if (file.size > MAX_FILE_SIZE) {
      return {
        type: 'validation',
        message: UPLOAD_ERROR_MESSAGES.FILE_TOO_LARGE,
        retryable: false
      };
    }

    // Check file type
    if (!isValidEvidenceFile(file)) {
      return {
        type: 'validation',
        message: UPLOAD_ERROR_MESSAGES.INVALID_FILE_TYPE,
        retryable: false
      };
    }

    // Check file extension
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
    const allExtensions = [...EVIDENCE_EXTENSIONS.VIDEO, ...EVIDENCE_EXTENSIONS.AUDIO];
    
    if (!allExtensions.includes(fileExtension as any)) {
      return {
        type: 'validation',
        message: UPLOAD_ERROR_MESSAGES.INVALID_FILE_TYPE,
        retryable: false
      };
    }

    // Additional validation for potentially corrupted files
    if (file.size === 0) {
      return {
        type: 'validation',
        message: 'File appears to be empty or corrupted. Please select a valid evidence file.',
        retryable: false
      };
    }

    return null; // File is valid
  }, []);

  // Handle file drops and selection
  const onDrop = useCallback((acceptedFiles: File[], rejectedFiles: any[]) => {
    // Handle rejected files first
    if (rejectedFiles.length > 0) {
      const firstRejection = rejectedFiles[0];
      let errorMessage = UPLOAD_ERROR_MESSAGES.INVALID_FILE_TYPE;
      
      if (firstRejection.errors?.[0]?.code === 'file-too-large') {
        errorMessage = UPLOAD_ERROR_MESSAGES.FILE_TOO_LARGE;
      } else if (firstRejection.errors?.[0]?.code === 'too-many-files') {
        errorMessage = `Maximum ${maxFiles} files allowed per upload. Please select fewer files.`;
      }

      const error: UploadError = {
        type: 'validation',
        message: errorMessage,
        retryable: false
      };
      
      onError(error);
      return;
    }

    // Validate accepted files
    const validFiles: File[] = [];
    
    for (const file of acceptedFiles) {
      const validationError = validateFile(file);
      
      if (validationError) {
        onError({
          ...validationError,
          message: `${file.name}: ${validationError.message}`
        });
        return;
      }
      
      validFiles.push(file);
    }

    // Check if we have any valid files
    if (validFiles.length === 0) {
      const error: UploadError = {
        type: 'validation',
        message: 'No valid evidence files selected. Please choose MP4, AVI, MOV, MP3, or WAV files.',
        retryable: false
      };
      onError(error);
      return;
    }

    // All files are valid, proceed with upload
    onFilesSelected(validFiles);
  }, [onFilesSelected, onError, maxFiles, validateFile]);

  // Configure dropzone
  const {
    getRootProps,
    getInputProps,
    isDragActive,
    isDragAccept,
    isDragReject,
    open
  } = useDropzone({
    onDrop,
    accept: {
      'video/mp4': ['.mp4'],
      'video/avi': ['.avi'],
      'video/mov': ['.mov'],
      'video/quicktime': ['.mov'],
      'audio/mp3': ['.mp3'],
      'audio/mpeg': ['.mp3'],
      'audio/wav': ['.wav']
    },
    maxFiles,
    maxSize: MAX_FILE_SIZE,
    disabled,
    noClick: false, // Allow clicking to open file dialog
    noKeyboard: false // Allow keyboard access
  });

  // Determine border color based on drag state
  const getBorderColor = () => {
    if (disabled) return '#d1d5db';
    if (isDragReject) return '#ef4444';
    if (isDragAccept) return '#10b981';
    if (isDragActive) return '#3b82f6';
    return '#3b82f6';
  };

  // Determine background color based on drag state
  const getBackgroundColor = () => {
    if (disabled) return '#f8fafc';
    if (isDragReject) return '#fef2f2';
    if (isDragAccept) return '#f0fdf4';
    if (isDragActive) return '#eff6ff';
    return '#ffffff';
  };

  // Format file size for display
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div
      {...getRootProps()}
      style={{
        border: `2px dashed ${getBorderColor()}`,
        borderRadius: '0.5rem',
        backgroundColor: getBackgroundColor(),
        padding: '3rem 2rem',
        textAlign: 'center',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1,
        transition: 'all 0.2s ease-in-out',
        outline: 'none'
      }}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label="Drop evidence files here or click to select files"
    >
      <input {...getInputProps()} />
      
      {/* Visual Indicator */}
      <div style={{
        fontSize: '3rem',
        color: isDragReject ? '#ef4444' : 
               isDragAccept ? '#10b981' : 
               isDragActive ? '#3b82f6' : '#d1d5db',
        marginBottom: '1rem',
        transition: 'color 0.2s ease-in-out'
      }}>
        {isDragReject ? '❌' : 
         isDragAccept ? '✅' : 
         isDragActive ? '📥' : '📁'}
      </div>

      {/* Main Message */}
      <h3 style={{
        fontSize: '1.125rem',
        fontWeight: '600',
        color: disabled ? '#94a3b8' : '#374151',
        margin: '0 0 0.5rem 0'
      }}>
        {isDragActive 
          ? isDragAccept 
            ? 'Drop files to upload'
            : 'Some files are not supported'
          : disabled
            ? 'Upload disabled'
            : 'Drag & Drop Evidence Files'
        }
      </h3>

      {/* Description */}
      <p style={{
        color: disabled ? '#94a3b8' : '#6b7280',
        marginBottom: '1rem',
        lineHeight: '1.5',
        fontSize: '0.875rem'
      }}>
        {isDragActive 
          ? isDragAccept 
            ? 'Release to upload your evidence files'
            : 'Please select only supported evidence file formats'
          : disabled
            ? 'Upload functionality is currently disabled'
            : `Drop your evidence files here, or click to browse.
               Supports MP4, AVI, MOV (video) and MP3, WAV (audio) files up to ${formatFileSize(MAX_FILE_SIZE)} each.`
        }
      </p>

      {/* Action Button */}
      {!isDragActive && !disabled && (
        <button
          type="button"
          onClick={open}
          style={{
            backgroundColor: '#3b82f6',
            color: '#ffffff',
            border: 'none',
            borderRadius: '0.375rem',
            padding: '0.75rem 1.5rem',
            fontSize: '0.875rem',
            fontWeight: '500',
            cursor: 'pointer',
            transition: 'background-color 0.2s ease-in-out'
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.backgroundColor = '#2563eb';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.backgroundColor = '#3b82f6';
          }}
        >
          Select Files
        </button>
      )}

      {/* File Requirements */}
      {!isDragActive && !disabled && (
        <div style={{
          marginTop: '1.5rem',
          padding: '1rem',
          backgroundColor: '#f8fafc',
          borderRadius: '0.375rem',
          border: '1px solid #e2e8f0'
        }}>
          <h4 style={{
            fontSize: '0.875rem',
            fontWeight: '600',
            color: '#374151',
            margin: '0 0 0.5rem 0'
          }}>
            Supported Evidence Formats:
          </h4>
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '0.5rem',
            fontSize: '0.75rem',
            color: '#64748b'
          }}>
            <div>
              <strong>Video:</strong> MP4, AVI, MOV
            </div>
            <div>
              <strong>Audio:</strong> MP3, WAV
            </div>
          </div>
          <p style={{
            fontSize: '0.75rem',
            color: '#64748b',
            margin: '0.5rem 0 0 0'
          }}>
            Maximum file size: {formatFileSize(MAX_FILE_SIZE)} • Maximum files per upload: {maxFiles}
          </p>
        </div>
      )}
    </div>
  );
};

export default DropZone;