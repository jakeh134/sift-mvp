/**
 * UploadError Component - Professional Error Display
 * 
 * Professional error handling component for legal evidence uploads
 * Provides legal-friendly error messages with retry and support options
 */

import React from 'react';
import { UploadErrorProps } from '../../types/evidence';

/**
 * Upload error display component with professional styling
 * Provides legal-appropriate error messages and recovery options
 */
export const UploadError: React.FC<UploadErrorProps> = ({
  error,
  onRetry,
  onDismiss
}) => {

  // Get error icon based on error type
  const getErrorIcon = (): string => {
    switch (error.type) {
      case 'validation':
        return '⚠️';
      case 'network':
        return '🌐';
      case 'authentication':
        return '🔐';
      case 'authorization':
        return '🚫';
      case 'server':
        return '⚙️';
      default:
        return '❌';
    }
  };

  // Get error color based on error type
  const getErrorColor = (): string => {
    switch (error.type) {
      case 'validation':
        return '#f59e0b'; // Amber - warning
      case 'network':
        return '#3b82f6'; // Blue - info
      case 'authentication':
      case 'authorization':
        return '#ef4444'; // Red - error
      case 'server':
        return '#ef4444'; // Red - error
      default:
        return '#ef4444'; // Red - error
    }
  };

  // Get background color based on error type
  const getBackgroundColor = (): string => {
    switch (error.type) {
      case 'validation':
        return '#fffbeb'; // Amber background
      case 'network':
        return '#eff6ff'; // Blue background
      case 'authentication':
      case 'authorization':
        return '#fef2f2'; // Red background
      case 'server':
        return '#fef2f2'; // Red background
      default:
        return '#fef2f2'; // Red background
    }
  };

  // Get border color based on error type
  const getBorderColor = (): string => {
    switch (error.type) {
      case 'validation':
        return '#fed7aa'; // Amber border
      case 'network':
        return '#bfdbfe'; // Blue border
      case 'authentication':
      case 'authorization':
        return '#fecaca'; // Red border
      case 'server':
        return '#fecaca'; // Red border
      default:
        return '#fecaca'; // Red border
    }
  };

  // Get error title based on error type
  const getErrorTitle = (): string => {
    switch (error.type) {
      case 'validation':
        return 'File Validation Error';
      case 'network':
        return 'Connection Error';
      case 'authentication':
        return 'Authentication Required';
      case 'authorization':
        return 'Access Denied';
      case 'server':
        return 'Server Error';
      default:
        return 'Upload Error';
    }
  };

  // Get helpful tips based on error type
  const getHelpfulTips = (): string[] => {
    switch (error.type) {
      case 'validation':
        return [
          'Ensure your file is in MP4, AVI, MOV, MP3, or WAV format',
          'Check that your file size is under 20GB',
          'Verify that your evidence file is not corrupted'
        ];
      case 'network':
        return [
          'Check your internet connection',
          'Try uploading from a different network',
          'Large files may take longer - please be patient'
        ];
      case 'authentication':
        return [
          'Please log in again to continue',
          'Your session may have expired during upload',
          'Contact support if login issues persist'
        ];
      case 'authorization':
        return [
          'Verify you have permission to upload to this case',
          'Contact your case administrator for access',
          'Ensure you are selecting the correct case'
        ];
      case 'server':
        return [
          'This is a temporary issue - please try again',
          'Large files may require multiple attempts',
          'Contact support if the problem persists'
        ];
      default:
        return [
          'Please try uploading your files again',
          'Contact support if you continue to experience issues'
        ];
    }
  };

  return (
    <div style={{
      backgroundColor: getBackgroundColor(),
      border: `1px solid ${getBorderColor()}`,
      borderRadius: '0.5rem',
      padding: '1.5rem',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif'
    }}>
      {/* Error Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '1rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
          <span style={{
            fontSize: '1.5rem',
            lineHeight: 1
          }}>
            {getErrorIcon()}
          </span>
          
          <div>
            <h3 style={{
              fontSize: '1rem',
              fontWeight: '600',
              color: getErrorColor(),
              margin: '0 0 0.5rem 0'
            }}>
              {getErrorTitle()}
            </h3>
            
            <p style={{
              fontSize: '0.875rem',
              color: getErrorColor(),
              margin: 0,
              lineHeight: '1.5'
            }}>
              {error.message}
            </p>
          </div>
        </div>

        {/* Dismiss Button */}
        {onDismiss && (
          <button
            onClick={onDismiss}
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              color: getErrorColor(),
              cursor: 'pointer',
              fontSize: '1.25rem',
              padding: '0.25rem',
              lineHeight: 1,
              marginLeft: '1rem'
            }}
            title="Dismiss error"
          >
            ×
          </button>
        )}
      </div>

      {/* Support Information */}
      {error.supportId && (
        <div style={{
          backgroundColor: 'rgba(255, 255, 255, 0.7)',
          borderRadius: '0.375rem',
          padding: '0.75rem',
          marginBottom: '1rem'
        }}>
          <p style={{
            fontSize: '0.75rem',
            color: '#6b7280',
            margin: '0 0 0.25rem 0',
            fontWeight: '500'
          }}>
            Support Reference ID:
          </p>
          <code style={{
            fontSize: '0.75rem',
            color: '#374151',
            backgroundColor: '#f3f4f6',
            padding: '0.25rem 0.5rem',
            borderRadius: '0.25rem',
            fontFamily: 'Monaco, Consolas, "Courier New", monospace'
          }}>
            {error.supportId}
          </code>
        </div>
      )}

      {/* Helpful Tips */}
      <div style={{
        backgroundColor: 'rgba(255, 255, 255, 0.7)',
        borderRadius: '0.375rem',
        padding: '1rem',
        marginBottom: '1rem'
      }}>
        <h4 style={{
          fontSize: '0.875rem',
          fontWeight: '600',
          color: '#374151',
          margin: '0 0 0.5rem 0'
        }}>
          What you can do:
        </h4>
        
        <ul style={{
          margin: 0,
          paddingLeft: '1.25rem',
          fontSize: '0.75rem',
          color: '#6b7280',
          lineHeight: '1.5'
        }}>
          {getHelpfulTips().map((tip, index) => (
            <li key={index} style={{ marginBottom: '0.25rem' }}>
              {tip}
            </li>
          ))}
        </ul>
      </div>

      {/* Action Buttons */}
      <div style={{
        display: 'flex',
        gap: '0.75rem',
        alignItems: 'center'
      }}>
        {/* Retry Button */}
        {error.retryable && onRetry && (
          <button
            onClick={onRetry}
            style={{
              backgroundColor: getErrorColor(),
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
              e.currentTarget.style.opacity = '0.9';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.opacity = '1';
            }}
          >
            Try Again
          </button>
        )}

        {/* Contact Support Button */}
        <button
          onClick={() => {
            // Open support email with pre-filled information
            const subject = encodeURIComponent(`Evidence Upload Error - ${getErrorTitle()}`);
            const body = encodeURIComponent(
              `Hello Support Team,\n\n` +
              `I encountered an error while uploading evidence files:\n\n` +
              `Error Type: ${error.type}\n` +
              `Error Message: ${error.message}\n` +
              (error.supportId ? `Support ID: ${error.supportId}\n` : '') +
              `\nPlease assist me with resolving this issue.\n\n` +
              `Thank you.`
            );
            window.location.href = `mailto:support@siftai.com?subject=${subject}&body=${body}`;
          }}
          style={{
            backgroundColor: 'transparent',
            color: getErrorColor(),
            border: `1px solid ${getErrorColor()}`,
            borderRadius: '0.375rem',
            padding: '0.75rem 1.5rem',
            fontSize: '0.875rem',
            fontWeight: '500',
            cursor: 'pointer',
            transition: 'all 0.2s ease-in-out'
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.backgroundColor = getErrorColor();
            e.currentTarget.style.color = '#ffffff';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.style.color = getErrorColor();
          }}
        >
          Contact Support
        </button>

        {/* Technical Details Toggle */}
        {error.code && (
          <details style={{ marginLeft: 'auto' }}>
            <summary style={{
              fontSize: '0.75rem',
              color: '#6b7280',
              cursor: 'pointer',
              userSelect: 'none'
            }}>
              Technical Details
            </summary>
            <div style={{
              marginTop: '0.5rem',
              padding: '0.5rem',
              backgroundColor: '#f3f4f6',
              borderRadius: '0.25rem',
              fontSize: '0.75rem',
              color: '#374151',
              fontFamily: 'Monaco, Consolas, "Courier New", monospace'
            }}>
              <div>Error Code: {error.code}</div>
              <div>Error Type: {error.type}</div>
              <div>Retryable: {error.retryable ? 'Yes' : 'No'}</div>
              {error.supportId && <div>Support ID: {error.supportId}</div>}
            </div>
          </details>
        )}
      </div>
    </div>
  );
};

export default UploadError;