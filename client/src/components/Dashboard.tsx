import React from 'react';
import { useAuth } from '../hooks/useAuth';
import styles from '../styles/Dashboard.module.css';

/**
 * Basic Dashboard component for authenticated legal professionals
 * This serves as the landing page after successful authentication
 */
export const Dashboard: React.FC = () => {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
  };

  return (
    <div className={styles.dashboardContainer}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <h1 className={styles.title}>Sift AI Legal Platform</h1>
          <div className={styles.userSection}>
            <div className={styles.userInfo}>
              <span className={styles.welcomeText}>Welcome,</span>
              <span className={styles.userEmail}>{user?.email}</span>
            </div>
            <button 
              onClick={handleLogout}
              className={styles.logoutButton}
              type="button"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>
      
      <main className={styles.mainContent}>
        <div className={styles.welcomeCard}>
          <h2>Authentication Successful</h2>
          <p>
            You have successfully signed in to the Sift AI Legal Platform. 
            This interface will be enhanced in future development phases to provide 
            comprehensive evidence management capabilities.
          </p>
          
          <div className={styles.featuresList}>
            <h3>Coming Soon:</h3>
            <ul>
              <li>📁 Case & Workspace Management</li>
              <li>🎥 Video Evidence Processing</li>
              <li>🔍 Cross-Evidence Search</li>
              <li>📊 Detailed Evidence Analysis</li>
              <li>💬 Interactive Chat Interface</li>
            </ul>
          </div>
          
          <div className={styles.statusInfo}>
            <div className={styles.statusItem}>
              <strong>Authentication Status:</strong> 
              <span className={styles.statusActive}>Active</span>
            </div>
            <div className={styles.statusItem}>
              <strong>User ID:</strong> 
              <span className={styles.statusValue}>{user?.id}</span>
            </div>
            <div className={styles.statusItem}>
              <strong>Session:</strong> 
              <span className={styles.statusActive}>Secured</span>
            </div>
          </div>
        </div>
      </main>
      
      <footer className={styles.footer}>
        <p>
          Sift AI MVP - Professional Video Evidence Analysis Platform for Legal Professionals
        </p>
      </footer>
    </div>
  );
};

export default Dashboard;