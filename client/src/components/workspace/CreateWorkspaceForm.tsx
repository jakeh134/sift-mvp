/**
 * CreateWorkspaceForm Component - Case Creation Interface
 * 
 * Professional case creation form with legal naming validation
 * Follows legal case naming conventions and integrates with WS-003 backend
 */

import React, { useState, useCallback } from 'react';
import { WorkspaceFormData, WorkspaceFormValidation } from '../../types/workspace';

interface CreateWorkspaceFormProps {
  onSubmit: (formData: WorkspaceFormData) => Promise<boolean>;
  onCancel: () => void;
  isSubmitting?: boolean;
}

/**
 * Legal case naming validation patterns
 * Based on common legal case naming conventions
 */
const LEGAL_CASE_PATTERNS = {
  // Pattern: State_v_Defendant_Year_CR_Number
  stateVersus: /^[A-Za-z\s]+\s*v\.?\s*[A-Za-z\s]+_\d{4}_[A-Z]{2,3}_\d+$/,
  // Pattern: Plaintiff_v_Defendant_Year
  civilCase: /^[A-Za-z\s]+\s*v\.?\s*[A-Za-z\s]+_\d{4}$/,
  // Pattern: Matter_of_Name_Year
  matter: /^[Mm]atter\s*of\s*[A-Za-z\s]+_\d{4}$/,
  // Pattern: In_re_Name_Year
  inRe: /^[Ii]n\s*[Rr]e\s*[A-Za-z\s]+_\d{4}$/,
  // General professional format: allows letters, numbers, spaces, underscores, periods, dashes
  general: /^[A-Za-z0-9\s._-]+$/
};

/**
 * Case creation form component
 * Provides professional interface for creating new legal cases
 */
export const CreateWorkspaceForm: React.FC<CreateWorkspaceFormProps> = ({
  onSubmit,
  onCancel,
  isSubmitting = false
}) => {
  const [formData, setFormData] = useState<WorkspaceFormData>({
    name: ''
  });

  const [validation, setValidation] = useState<WorkspaceFormValidation>({
    isValid: false,
    errors: {}
  });

  const [touched, setTouched] = useState<{ name: boolean }>({
    name: false
  });

  /**
   * Validate case name according to legal conventions
   */
  const validateCaseName = useCallback((name: string): string | undefined => {
    // Required field validation
    if (!name || name.trim().length === 0) {
      return 'Case name is required';
    }

    // Length validation
    if (name.trim().length < 3) {
      return 'Case name must be at least 3 characters';
    }

    if (name.trim().length > 200) {
      return 'Case name must be less than 200 characters';
    }

    // Character validation - ensure only professional characters
    if (!LEGAL_CASE_PATTERNS.general.test(name.trim())) {
      return 'Case name contains invalid characters. Use only letters, numbers, spaces, periods, underscores, and dashes';
    }

    // Prevent common problematic patterns
    const trimmedName = name.trim().toLowerCase();
    const forbiddenWords = ['test', 'temp', 'sample', 'example', 'delete', 'remove'];
    if (forbiddenWords.some(word => trimmedName.includes(word))) {
      return 'Case name should not contain temporary or test-related terms';
    }

    // Professional naming suggestion (not enforced, just helpful)
    const hasYear = /\d{4}/.test(name);
    const hasVersus = /\sv\.?\s/.test(name.toLowerCase());
    
    if (!hasYear && !hasVersus) {
      // This is just a suggestion, not an error
      console.log('Suggestion: Consider including year and/or versus notation for professional case naming (e.g., "State v. Smith 2024" or "Matter of Johnson 2024")');
    }

    return undefined; // No errors
  }, []);

  /**
   * Validate entire form
   */
  const validateForm = useCallback((data: WorkspaceFormData): WorkspaceFormValidation => {
    const errors: { name?: string } = {};
    
    const nameError = validateCaseName(data.name);
    if (nameError) {
      errors.name = nameError;
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  }, [validateCaseName]);

  /**
   * Handle input changes with real-time validation
   */
  const handleInputChange = (field: keyof WorkspaceFormData, value: string) => {
    const newFormData = { ...formData, [field]: value };
    setFormData(newFormData);

    // Validate if field has been touched
    if (touched[field as keyof typeof touched]) {
      const newValidation = validateForm(newFormData);
      setValidation(newValidation);
    }
  };

  /**
   * Handle field blur (mark as touched and validate)
   */
  const handleFieldBlur = (field: keyof WorkspaceFormData) => {
    const newTouched = { ...touched, [field]: true };
    setTouched(newTouched);
    
    const newValidation = validateForm(formData);
    setValidation(newValidation);
  };

  /**
   * Handle form submission
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Mark all fields as touched
    setTouched({ name: true });
    
    // Final validation
    const finalValidation = validateForm(formData);
    setValidation(finalValidation);
    
    if (!finalValidation.isValid) {
      return;
    }

    // Trim the case name before submission
    const cleanedFormData = {
      ...formData,
      name: formData.name.trim()
    };

    // Submit form
    const success = await onSubmit(cleanedFormData);
    
    if (success) {
      // Reset form on success
      setFormData({ name: '' });
      setTouched({ name: false });
      setValidation({ isValid: false, errors: {} });
    }
  };

  /**
   * Handle cancel action
   */
  const handleCancel = () => {
    // Reset form state
    setFormData({ name: '' });
    setTouched({ name: false });
    setValidation({ isValid: false, errors: {} });
    
    onCancel();
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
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
        maxWidth: '500px',
        maxHeight: '90vh',
        overflow: 'auto'
      }}>
        {/* Header */}
        <div style={{
          padding: '2rem 2rem 1rem 2rem',
          borderBottom: '1px solid #f1f5f9'
        }}>
          <h2 style={{
            fontSize: '1.5rem',
            fontWeight: '600',
            color: '#1e293b',
            margin: '0 0 0.5rem 0'
          }}>
            Create New Case
          </h2>
          <p style={{
            fontSize: '0.875rem',
            color: '#64748b',
            margin: 0
          }}>
            Enter a professional case name to create a new workspace for evidence management.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ padding: '2rem' }}>
          <div style={{ marginBottom: '1.5rem' }}>
            <label 
              htmlFor="caseName"
              style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: '500',
                color: '#374151',
                marginBottom: '0.5rem'
              }}
            >
              Case Name
            </label>
            
            <input
              id="caseName"
              type="text"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              onBlur={() => handleFieldBlur('name')}
              disabled={isSubmitting}
              placeholder="e.g., State v. Smith 2024 CR 12345"
              style={{
                width: '100%',
                padding: '0.75rem',
                border: `2px solid ${validation.errors.name && touched.name ? '#ef4444' : '#e2e8f0'}`,
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                backgroundColor: isSubmitting ? '#f8fafc' : '#ffffff',
                color: isSubmitting ? '#94a3b8' : '#1e293b',
                outline: 'none',
                transition: 'border-color 0.2s ease-in-out',
                fontFamily: 'inherit'
              }}
            />
            
            {/* Error Message */}
            {validation.errors.name && touched.name && (
              <p style={{
                fontSize: '0.75rem',
                color: '#ef4444',
                margin: '0.5rem 0 0 0',
                fontWeight: '500'
              }}>
                {validation.errors.name}
              </p>
            )}
            
            {/* Helpful Guidelines */}
            <div style={{
              fontSize: '0.75rem',
              color: '#64748b',
              marginTop: '0.5rem',
              lineHeight: '1.4'
            }}>
              <p style={{ margin: '0 0 0.25rem 0' }}>
                <strong>Suggested formats:</strong>
              </p>
              <ul style={{ 
                margin: '0', 
                paddingLeft: '1rem',
                listStyle: 'none'
              }}>
                <li>• State v. Defendant 2024 CR 12345</li>
                <li>• Plaintiff v. Defendant 2024</li>
                <li>• Matter of Client Name 2024</li>
                <li>• In re Client Matter 2024</li>
              </ul>
            </div>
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
              disabled={isSubmitting}
              style={{
                padding: '0.75rem 1.5rem',
                backgroundColor: '#f8fafc',
                color: '#475569',
                border: '1px solid #e2e8f0',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                fontWeight: '500',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                opacity: isSubmitting ? 0.6 : 1
              }}
            >
              Cancel
            </button>
            
            <button
              type="submit"
              disabled={isSubmitting || !validation.isValid}
              style={{
                padding: '0.75rem 1.5rem',
                backgroundColor: (isSubmitting || !validation.isValid) ? '#94a3b8' : '#3b82f6',
                color: '#ffffff',
                border: 'none',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                fontWeight: '500',
                cursor: (isSubmitting || !validation.isValid) ? 'not-allowed' : 'pointer'
              }}
            >
              {isSubmitting ? 'Creating Case...' : 'Create Case'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateWorkspaceForm;