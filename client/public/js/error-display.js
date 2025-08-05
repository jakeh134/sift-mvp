/**
 * Legal Error Display System - Professional error messaging for legal professionals
 * Frontend error display management with attorney-appropriate messaging
 */

class LegalErrorDisplay {
  constructor() {
    this.currentError = null;
    this.currentSuccess = null;
    this.autoHideTimeout = null;
    this.init();
  }

  /**
   * Initialize error display system
   */
  init() {
    // Create error display containers if they don't exist
    this.ensureDisplayContainers();
    
    // Add click handlers for dismissing messages
    this.addDismissHandlers();
    
    // Add support for keyboard accessibility
    this.addKeyboardHandlers();
  }

  /**
   * Display professional error message for legal professionals
   */
  showError(errorCode, options = {}) {
    const {
      showIcon = true,
      showGuidance = true,
      showSupport = true,
      autoHide = false,
      autoHideDelay = 10000
    } = options;

    // Clear any existing messages
    this.clearMessages();

    // Get error details from the legal error system
    const errorDetails = this.getErrorDetails(errorCode);
    
    const errorElement = document.getElementById('errorDisplay');
    if (!errorElement) {
      console.error('Error display element not found');
      return;
    }

    // Build error message HTML
    const errorHTML = this.buildErrorHTML(errorDetails, {
      showIcon,
      showGuidance,
      showSupport
    });

    errorElement.innerHTML = errorHTML;
    errorElement.classList.remove('hidden');
    errorElement.classList.add('visible');
    
    // Add accessibility attributes
    errorElement.setAttribute('role', 'alert');
    errorElement.setAttribute('aria-live', 'assertive');
    
    // Focus management for screen readers
    const errorContent = errorElement.querySelector('.error-content');
    if (errorContent) {
      errorContent.focus();
    }

    this.currentError = errorDetails;

    // Auto-hide if requested
    if (autoHide) {
      this.autoHideTimeout = setTimeout(() => {
        this.clearMessages();
      }, autoHideDelay);
    }

    // Log error display for analytics (without sensitive data)
    this.logErrorDisplay(errorCode);
  }

  /**
   * Display professional success message
   */
  showSuccess(message, options = {}) {
    const {
      showIcon = true,
      autoHide = true,
      autoHideDelay = 5000
    } = options;

    // Clear any existing messages
    this.clearMessages();

    const successElement = document.getElementById('successDisplay');
    if (!successElement) {
      console.error('Success display element not found');
      return;
    }

    const successHTML = `
      <div class="legal-success-message">
        ${showIcon ? '<div class="success-icon" aria-hidden="true">✓</div>' : ''}
        <div class="success-content">
          <p class="success-text">${this.escapeHtml(message)}</p>
        </div>
        <button class="dismiss-btn" aria-label="Dismiss success message">×</button>
      </div>
    `;

    successElement.innerHTML = successHTML;
    successElement.classList.remove('hidden');
    successElement.classList.add('visible');
    
    // Add accessibility attributes
    successElement.setAttribute('role', 'status');
    successElement.setAttribute('aria-live', 'polite');

    this.currentSuccess = message;

    // Auto-hide if requested
    if (autoHide) {
      this.autoHideTimeout = setTimeout(() => {
        this.clearMessages();
      }, autoHideDelay);
    }
  }

  /**
   * Clear all messages
   */
  clearMessages() {
    const errorElement = document.getElementById('errorDisplay');
    const successElement = document.getElementById('successDisplay');

    if (errorElement) {
      errorElement.classList.add('hidden');
      errorElement.classList.remove('visible');
      errorElement.removeAttribute('role');
      errorElement.removeAttribute('aria-live');
    }

    if (successElement) {
      successElement.classList.add('hidden');
      successElement.classList.remove('visible');
      successElement.removeAttribute('role');
      successElement.removeAttribute('aria-live');
    }

    // Clear auto-hide timeout
    if (this.autoHideTimeout) {
      clearTimeout(this.autoHideTimeout);
      this.autoHideTimeout = null;
    }

    this.currentError = null;
    this.currentSuccess = null;
  }

  /**
   * Get current error details
   */
  getCurrentError() {
    return this.currentError;
  }

  /**
   * Get current success message
   */
  getCurrentSuccess() {
    return this.currentSuccess;
  }

  /**
   * Build error HTML with professional styling
   */
  buildErrorHTML(errorDetails, options) {
    const { showIcon, showGuidance, showSupport } = options;
    
    return `
      <div class="legal-error-message">
        ${showIcon ? '<div class="error-icon" aria-hidden="true">⚠️</div>' : ''}
        <div class="error-content" tabindex="-1">
          <h3 class="error-title">Authentication Issue</h3>
          <p class="error-message">${this.escapeHtml(errorDetails.message)}</p>
          ${showGuidance && errorDetails.guidance ? `
            <div class="error-guidance">
              <p class="guidance-text">${this.escapeHtml(errorDetails.guidance)}</p>
              ${errorDetails.estimatedResolution ? `
                <p class="resolution-time">Estimated resolution: ${this.escapeHtml(errorDetails.estimatedResolution)}</p>
              ` : ''}
            </div>
          ` : ''}
          ${errorDetails.action ? `
            <div class="error-actions">
              <button class="action-btn primary" data-action="${errorDetails.action}">
                ${this.escapeHtml(this.getActionButtonText(errorDetails.action))}
              </button>
            </div>
          ` : ''}
          ${showSupport && errorDetails.supportContact ? `
            <div class="support-contact">
              <p>Need assistance? Contact: 
                <a href="mailto:${errorDetails.supportContact}" class="support-link">
                  ${errorDetails.supportContact}
                </a>
              </p>
            </div>
          ` : ''}
        </div>
        <button class="dismiss-btn" aria-label="Dismiss error message">×</button>
      </div>
    `;
  }

  /**
   * Get error details from legal error codes
   */
  getErrorDetails(errorCode) {
    // Legal professional error messages
    const errorMessages = {
      'INVALID_CREDENTIALS': {
        message: 'Login credentials are incorrect. Please verify your email and password.',
        guidance: 'Double-check your email address and password. Ensure caps lock is off.',
        action: 'retry_login',
        supportContact: 'support@siftai.com',
        estimatedResolution: 'Immediate'
      },
      'SESSION_EXPIRED': {
        message: 'Your session has expired. Please log in again to continue.',
        guidance: 'Your session automatically expires after 8 hours for security.',
        action: 'redirect_to_login',
        supportContact: 'support@siftai.com',
        estimatedResolution: 'Immediate'
      },
      'ACCOUNT_NOT_FOUND': {
        message: 'Account not recognized. Please contact your administrator for access.',
        guidance: 'Your account may not have been created yet or may be under a different email.',
        action: 'contact_support',
        supportContact: 'support@siftai.com',
        estimatedResolution: '1 business day'
      },
      'NETWORK_ERROR': {
        message: 'Connection issue detected. Please check your internet connection and try again.',
        guidance: 'Check your internet connection. Try refreshing the page.',
        action: 'retry_request',
        supportContact: 'support@siftai.com',
        estimatedResolution: 'Immediate'
      },
      'SERVER_ERROR': {
        message: 'System temporarily unavailable. Please try again in a few moments.',
        guidance: 'Our technical team has been notified of this issue.',
        action: 'wait_and_retry',
        supportContact: 'support@siftai.com',
        estimatedResolution: '5 minutes'
      },
      'RATE_LIMITED': {
        message: 'Too many login attempts. Please wait 2 minutes before trying again.',
        guidance: 'Security measure activated due to multiple login attempts.',
        action: 'wait_and_retry',
        supportContact: 'support@siftai.com',
        estimatedResolution: '2 minutes'
      }
    };

    return errorMessages[errorCode] || {
      message: 'An unexpected issue occurred. Please contact support.',
      guidance: 'Our technical support team can help resolve this issue.',
      action: 'contact_support',
      supportContact: 'support@siftai.com',
      estimatedResolution: '1 business day'
    };
  }

  /**
   * Get action button text
   */
  getActionButtonText(action) {
    const actionTexts = {
      'retry_login': 'Try Again',
      'retry_request': 'Retry',
      'redirect_to_login': 'Log In',
      'contact_support': 'Contact Support',
      'check_connection': 'Check Connection',
      'wait_and_retry': 'Please Wait'
    };

    return actionTexts[action] || 'Continue';
  }

  /**
   * Ensure display containers exist
   */
  ensureDisplayContainers() {
    let errorDisplay = document.getElementById('errorDisplay');
    let successDisplay = document.getElementById('successDisplay');

    if (!errorDisplay) {
      errorDisplay = document.createElement('div');
      errorDisplay.id = 'errorDisplay';
      errorDisplay.className = 'message-display error-display hidden';
      document.body.appendChild(errorDisplay);
    }

    if (!successDisplay) {
      successDisplay = document.createElement('div');
      successDisplay.id = 'successDisplay';
      successDisplay.className = 'message-display success-display hidden';
      document.body.appendChild(successDisplay);
    }
  }

  /**
   * Add dismiss button handlers
   */
  addDismissHandlers() {
    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('dismiss-btn')) {
        this.clearMessages();
      }

      if (e.target.classList.contains('action-btn')) {
        const action = e.target.getAttribute('data-action');
        this.handleErrorAction(action);
      }
    });
  }

  /**
   * Add keyboard handlers for accessibility
   */
  addKeyboardHandlers() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.clearMessages();
      }
    });
  }

  /**
   * Handle error action buttons
   */
  handleErrorAction(action) {
    switch (action) {
      case 'retry_login':
        window.location.reload();
        break;
      case 'retry_request':
        window.location.reload();
        break;
      case 'redirect_to_login':
        window.location.href = '/login';
        break;
      case 'contact_support':
        window.open('mailto:support@siftai.com?subject=Sift AI Legal Platform Support Request');
        break;
      case 'check_connection':
        // Could implement connection check here
        window.location.reload();
        break;
      case 'wait_and_retry':
        // Implement retry with delay
        setTimeout(() => {
          window.location.reload();
        }, 2000);
        break;
    }
  }

  /**
   * Escape HTML to prevent XSS
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Log error display for analytics (privacy-protected)
   */
  logErrorDisplay(errorCode) {
    // Only log the error code and timestamp, no sensitive data
    console.info('[Legal Error Display]', {
      errorCode,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent.substring(0, 50) // Truncated for privacy
    });
  }
}

// Initialize error display system when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.legalErrorDisplay = new LegalErrorDisplay();
});

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = LegalErrorDisplay;
}