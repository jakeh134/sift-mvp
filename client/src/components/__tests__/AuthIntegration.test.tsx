import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../App';

// Mock fetch for testing
global.fetch = jest.fn();
const mockFetch = fetch as jest.MockedFunction<typeof fetch>;

// Simple integration tests for authentication flow
describe('Authentication Integration', () => {
  beforeEach(() => {
    mockFetch.mockClear();
    localStorage.clear();
  });

  test('renders login form by default when not authenticated', () => {
    render(<App />);
    
    expect(screen.getByText('Sift AI Legal Platform')).toBeInTheDocument();
    expect(screen.getByText('Secure access for legal professionals')).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  });

  test('shows professional branding appropriate for legal environment', () => {
    render(<App />);
    
    expect(screen.getByText('Secure attorney-client privileged access')).toBeInTheDocument();
    expect(screen.getByText('For technical support, contact your system administrator')).toBeInTheDocument();
  });

  test('form validation works correctly', async () => {
    const user = userEvent.setup();
    render(<App />);
    
    const submitButton = screen.getByRole('button', { name: /sign in/i });
    
    // Button should be disabled initially
    expect(submitButton).toBeDisabled();
    
    // Enter email only
    await user.type(screen.getByLabelText(/email address/i), 'attorney@lawfirm.com');
    expect(submitButton).toBeDisabled();
    
    // Enter password to enable submit
    await user.type(screen.getByLabelText(/password/i), 'password123');
    expect(submitButton).toBeEnabled();
  });

  test('successful login flow redirects to dashboard', async () => {
    const user = userEvent.setup();
    
    // Mock successful login response
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        session: { access_token: 'test-token' },
        user: { id: '1', email: 'attorney@lawfirm.com', created_at: '2024-01-01' }
      })
    } as Response);

    render(<App />);
    
    // Fill out and submit login form
    await user.type(screen.getByLabelText(/email address/i), 'attorney@lawfirm.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    
    // Should redirect to dashboard
    await waitFor(() => {
      expect(screen.getByText('Authentication Successful')).toBeInTheDocument();
      expect(screen.getByText('Welcome,')).toBeInTheDocument();
      expect(screen.getByText('attorney@lawfirm.com')).toBeInTheDocument();
    });
  });

  test('failed login shows error message', async () => {
    const user = userEvent.setup();
    
    // Mock failed login response
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        error: 'Invalid login credentials'
      })
    } as Response);

    render(<App />);
    
    // Fill out and submit login form
    await user.type(screen.getByLabelText(/email address/i), 'attorney@lawfirm.com');
    await user.type(screen.getByLabelText(/password/i), 'wrongpassword');
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    
    // Should show error message
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password - please try again');
    });
  });

  test('logout functionality works correctly', async () => {
    const user = userEvent.setup();
    
    // Mock successful login response
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        session: { access_token: 'test-token' },
        user: { id: '1', email: 'attorney@lawfirm.com', created_at: '2024-01-01' }
      })
    } as Response);

    render(<App />);
    
    // Login first
    await user.type(screen.getByLabelText(/email address/i), 'attorney@lawfirm.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    
    // Should be on dashboard
    await waitFor(() => {
      expect(screen.getByText('Authentication Successful')).toBeInTheDocument();
    });
    
    // Click logout
    await user.click(screen.getByRole('button', { name: /sign out/i }));
    
    // Should return to login form
    await waitFor(() => {
      expect(screen.getByText('Sift AI Legal Platform')).toBeInTheDocument();
      expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    });
  });

  test('persists authentication across page refresh', () => {
    // Set up localStorage as if user was previously authenticated
    const mockUserData = { id: '1', email: 'attorney@lawfirm.com', created_at: '2024-01-01' };
    const mockToken = 'stored-token';
    
    localStorage.setItem('auth_token', mockToken);
    localStorage.setItem('user_data', JSON.stringify(mockUserData));
    
    render(<App />);
    
    // Should go directly to dashboard
    expect(screen.getByText('Authentication Successful')).toBeInTheDocument();
    expect(screen.getByText('attorney@lawfirm.com')).toBeInTheDocument();
  });

  test('handles network errors gracefully', async () => {
    const user = userEvent.setup();
    
    // Mock network error
    mockFetch.mockRejectedValueOnce(new Error('Network error'));

    render(<App />);
    
    // Fill out and submit login form
    await user.type(screen.getByLabelText(/email address/i), 'attorney@lawfirm.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    
    // Should show network error message
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Connection error - please check your internet connection and try again');
    });
  });
});