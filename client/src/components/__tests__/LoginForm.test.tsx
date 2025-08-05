import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import LoginForm from '../LoginForm';
import { AuthProvider } from '../../contexts/AuthContext';

// Mock fetch for testing
global.fetch = jest.fn();
const mockFetch = fetch as jest.MockedFunction<typeof fetch>;

// Mock react-router-dom navigation
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

// Test wrapper with required providers
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <BrowserRouter>
    <AuthProvider>
      {children}
    </AuthProvider>
  </BrowserRouter>
);

describe('LoginForm', () => {
  beforeEach(() => {
    mockFetch.mockClear();
    mockNavigate.mockClear();
    localStorage.clear();
  });

  test('renders login form with all required fields', () => {
    render(
      <TestWrapper>
        <LoginForm />
      </TestWrapper>
    );

    expect(screen.getByText('Sift AI Legal Platform')).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  test('displays professional branding and security messaging', () => {
    render(
      <TestWrapper>
        <LoginForm />
      </TestWrapper>
    );

    expect(screen.getByText('Secure access for legal professionals')).toBeInTheDocument();
    expect(screen.getByText('Secure attorney-client privileged access')).toBeInTheDocument();
    expect(screen.getByText('For technical support, contact your system administrator')).toBeInTheDocument();
  });

  test('validates required fields', async () => {
    const user = userEvent.setup();
    
    render(
      <TestWrapper>
        <LoginForm />
      </TestWrapper>
    );

    const submitButton = screen.getByRole('button', { name: /sign in/i });
    expect(submitButton).toBeDisabled();

    // Enter email only
    await user.type(screen.getByLabelText(/email address/i), 'attorney@lawfirm.com');
    expect(submitButton).toBeDisabled();

    // Enter password to enable submit
    await user.type(screen.getByLabelText(/password/i), 'password123');
    expect(submitButton).toBeEnabled();
  });

  test('submits credentials correctly on form submission', async () => {
    const user = userEvent.setup();
    
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        session: { access_token: 'test-token' },
        user: { id: '1', email: 'attorney@lawfirm.com', created_at: '2024-01-01' }
      })
    } as Response);

    render(
      <TestWrapper>
        <LoginForm />
      </TestWrapper>
    );

    await user.type(screen.getByLabelText(/email address/i), 'attorney@lawfirm.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'attorney@lawfirm.com',
          password: 'password123'
        })
      });
    });
  });

  test('displays loading state during authentication', async () => {
    const user = userEvent.setup();
    
    // Mock a delayed response
    mockFetch.mockImplementation(() => 
      new Promise(resolve => 
        setTimeout(() => resolve({
          ok: true,
          json: async () => ({
            session: { access_token: 'test-token' },
            user: { id: '1', email: 'attorney@lawfirm.com', created_at: '2024-01-01' }
          })
        } as Response), 100)
      )
    );

    render(
      <TestWrapper>
        <LoginForm />
      </TestWrapper>
    );

    await user.type(screen.getByLabelText(/email address/i), 'attorney@lawfirm.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(screen.getByText('Signing In...')).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeDisabled();
    expect(screen.getByLabelText(/password/i)).toBeDisabled();
  });

  test('displays user-friendly error messages for authentication failures', async () => {
    const user = userEvent.setup();
    
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        error: 'Invalid login credentials'
      })
    } as Response);

    render(
      <TestWrapper>
        <LoginForm />
      </TestWrapper>
    );

    await user.type(screen.getByLabelText(/email address/i), 'attorney@lawfirm.com');
    await user.type(screen.getByLabelText(/password/i), 'wrongpassword');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password - please try again');
    });
  });

  test('handles network errors gracefully', async () => {
    const user = userEvent.setup();
    
    mockFetch.mockRejectedValueOnce(new Error('Network error'));

    render(
      <TestWrapper>
        <LoginForm />
      </TestWrapper>
    );

    await user.type(screen.getByLabelText(/email address/i), 'attorney@lawfirm.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Connection error - please check your internet connection and try again');
    });
  });

  test('clears error messages when user starts typing', async () => {
    const user = userEvent.setup();
    
    // First, trigger an error
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Invalid login credentials' })
    } as Response);

    render(
      <TestWrapper>
        <LoginForm />
      </TestWrapper>
    );

    await user.type(screen.getByLabelText(/email address/i), 'attorney@lawfirm.com');
    await user.type(screen.getByLabelText(/password/i), 'wrongpassword');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    // Error should clear when user starts typing
    await user.type(screen.getByLabelText(/email address/i), 'new');
    
    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  test('stores authentication data in localStorage on successful login', async () => {
    const user = userEvent.setup();
    
    const mockUserData = { id: '1', email: 'attorney@lawfirm.com', created_at: '2024-01-01' };
    const mockToken = 'test-token';
    
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        session: { access_token: mockToken },
        user: mockUserData
      })
    } as Response);

    render(
      <TestWrapper>
        <LoginForm />
      </TestWrapper>
    );

    await user.type(screen.getByLabelText(/email address/i), 'attorney@lawfirm.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(localStorage.getItem('auth_token')).toBe(mockToken);
      expect(localStorage.getItem('user_data')).toBe(JSON.stringify(mockUserData));
    });
  });

  test('calls onSuccess callback when provided', async () => {
    const user = userEvent.setup();
    const onSuccessMock = jest.fn();
    
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        session: { access_token: 'test-token' },
        user: { id: '1', email: 'attorney@lawfirm.com', created_at: '2024-01-01' }
      })
    } as Response);

    render(
      <TestWrapper>
        <LoginForm onSuccess={onSuccessMock} />
      </TestWrapper>
    );

    await user.type(screen.getByLabelText(/email address/i), 'attorney@lawfirm.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(onSuccessMock).toHaveBeenCalled();
    });
  });
});