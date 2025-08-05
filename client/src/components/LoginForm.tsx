import React, { useState, FormEvent } from 'react';
import { useAuth } from '../hooks/useAuth';
import styles from '../styles/Auth.module.css';

interface LoginFormProps {
  onSuccess?: () => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({ onSuccess }) => {
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const { login, error, isLoading, clearError } = useAuth();

  // Clear error when user starts typing
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    if (error) clearError();
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    if (error) clearError();
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    // Basic validation
    if (!email.trim() || !password.trim()) {
      return;
    }

    setIsSubmitting(true);
    
    try {
      await login(email.trim(), password);
      onSuccess?.();
    } catch (err) {
      // Error handling is managed by AuthContext
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFormDisabled = isLoading || isSubmitting;

  return (
    <div className={styles.loginContainer}>
      <div className={styles.loginCard}>
        <h1>Sift AI Legal Platform</h1>
        <p className={styles.subtitle}>
          Secure access for legal professionals
        </p>
        
        <form onSubmit={handleSubmit} className={styles.loginForm}>
          <div className={styles.formGroup}>
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              value={email}
              onChange={handleEmailChange}
              required
              disabled={isFormDisabled}
              placeholder="attorney@lawfirm.com"
              autoComplete="email"
              aria-describedby={error ? "error-message" : undefined}
            />
          </div>
          
          <div className={styles.formGroup}>
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={password}
              onChange={handlePasswordChange}
              required
              disabled={isFormDisabled}
              placeholder="Enter your password"
              autoComplete="current-password"
              aria-describedby={error ? "error-message" : undefined}
            />
          </div>
          
          <button 
            type="submit" 
            className={styles.loginButton}
            disabled={isFormDisabled || !email.trim() || !password.trim()}
            aria-describedby={isLoading ? "loading-message" : undefined}
          >
            {isFormDisabled && (
              <span className={styles.loadingSpinner} aria-hidden="true" />
            )}
            {isFormDisabled ? 'Signing In...' : 'Sign In'}
          </button>
        </form>
        
        {error && (
          <div 
            className={styles.errorMessage} 
            id="error-message"
            role="alert"
            aria-live="polite"
          >
            {error}
          </div>
        )}
        
        <div className={styles.professionalBadge}>
          Secure attorney-client privileged access
        </div>
        
        <div className={styles.footer}>
          For technical support, contact your system administrator
        </div>
      </div>
    </div>
  );
};

export default LoginForm;