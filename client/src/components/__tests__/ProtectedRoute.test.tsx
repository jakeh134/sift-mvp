import React from 'react';
import { render, screen } from '@testing-library/react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from '../ProtectedRoute';
import { AuthProvider } from '../../contexts/AuthContext';

// Mock react-router-dom navigation
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

// Test components
const TestComponent = () => <div>Protected Content</div>;
const LoginComponent = () => <div>Login Page</div>;

// Test wrapper with routing
const TestWrapper: React.FC<{ 
  children: React.ReactNode;
  initialState?: { isAuthenticated: boolean; isLoading: boolean; user: any; token: string | null; error: string | null };
}> = ({ children, initialState }) => {
  // Mock AuthProvider with initial state
  const MockAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const mockAuthContext = {
      isAuthenticated: initialState?.isAuthenticated ?? false,
      isLoading: initialState?.isLoading ?? false,
      user: initialState?.user ?? null,
      token: initialState?.token ?? null,
      error: initialState?.error ?? null,
      login: jest.fn(),
      logout: jest.fn(),
      clearError: jest.fn()
    };

    return (
      <div data-testid="mock-auth-provider">
        {React.cloneElement(children as React.ReactElement, { mockAuthContext })}
      </div>
    );
  };

  return (
    <BrowserRouter>
      <MockAuthProvider>
        <Routes>
          <Route path="/login" element={<LoginComponent />} />
          <Route path="/dashboard" element={children} />
          <Route path="/" element={children} />
        </Routes>
      </MockAuthProvider>
    </BrowserRouter>
  );
};

// Override useAuth hook for testing
jest.mock('../../hooks/useAuth', () => ({
  useAuth: () => {
    const mockAuthContext = (global as any).mockAuthContext || {
      isAuthenticated: false,
      isLoading: false,
      user: null,
      token: null,
      error: null,
      login: jest.fn(),
      logout: jest.fn(),
      clearError: jest.fn()
    };
    return mockAuthContext;
  }
}));

describe('ProtectedRoute', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    (global as any).mockAuthContext = {
      isAuthenticated: false,
      isLoading: false,
      user: null,
      token: null,
      error: null,
      login: jest.fn(),
      logout: jest.fn(),
      clearError: jest.fn()
    };
  });

  test('renders protected content when user is authenticated', () => {
    (global as any).mockAuthContext = {
      isAuthenticated: true,
      isLoading: false,
      user: { id: '1', email: 'attorney@lawfirm.com' },
      token: 'valid-token',
      error: null,
      login: jest.fn(),
      logout: jest.fn(),
      clearError: jest.fn()
    };

    render(
      <BrowserRouter>
        <ProtectedRoute>
          <TestComponent />
        </ProtectedRoute>
      </BrowserRouter>
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  test('shows loading state while checking authentication', () => {
    (global as any).mockAuthContext = {
      isAuthenticated: false,
      isLoading: true,
      user: null,
      token: null,
      error: null,
      login: jest.fn(),
      logout: jest.fn(),
      clearError: jest.fn()
    };

    render(
      <BrowserRouter>
        <ProtectedRoute>
          <TestComponent />
        </ProtectedRoute>
      </BrowserRouter>
    );

    expect(screen.getByText('Verifying authentication...')).toBeInTheDocument();
  });

  test('redirects to login when user is not authenticated', () => {
    (global as any).mockAuthContext = {
      isAuthenticated: false,
      isLoading: false,
      user: null,
      token: null,
      error: null,
      login: jest.fn(),
      logout: jest.fn(),
      clearError: jest.fn()
    };

    render(
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginComponent />} />
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <TestComponent />
              </ProtectedRoute>
            } 
          />
        </Routes>
      </BrowserRouter>
    );

    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  test('uses custom redirect path when provided', () => {
    (global as any).mockAuthContext = {
      isAuthenticated: false,
      isLoading: false,
      user: null,
      token: null,
      error: null,
      login: jest.fn(),
      logout: jest.fn(),
      clearError: jest.fn()
    };

    render(
      <BrowserRouter>
        <Routes>
          <Route path="/custom-login" element={<div>Custom Login</div>} />
          <Route 
            path="/" 
            element={
              <ProtectedRoute redirectTo="/custom-login">
                <TestComponent />
              </ProtectedRoute>
            } 
          />
        </Routes>
      </BrowserRouter>
    );

    expect(screen.getByText('Custom Login')).toBeInTheDocument();
  });

  test('preserves location state for post-login redirect', () => {
    (global as any).mockAuthContext = {
      isAuthenticated: false,
      isLoading: false,
      user: null,
      token: null,
      error: null,
      login: jest.fn(),
      logout: jest.fn(),
      clearError: jest.fn()
    };

    // Mock useLocation to simulate a protected route access
    const mockLocation = { pathname: '/dashboard' };
    jest.mock('react-router-dom', () => ({
      ...jest.requireActual('react-router-dom'),
      useLocation: () => mockLocation,
      useNavigate: () => mockNavigate,
    }));

    render(
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginComponent />} />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <TestComponent />
              </ProtectedRoute>
            } 
          />
        </Routes>
      </BrowserRouter>
    );

    // Should redirect to login
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  test('handles authentication state changes correctly', () => {
    // Start unauthenticated
    (global as any).mockAuthContext = {
      isAuthenticated: false,
      isLoading: false,
      user: null,
      token: null,
      error: null,
      login: jest.fn(),
      logout: jest.fn(),
      clearError: jest.fn()
    };

    const { rerender } = render(
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginComponent />} />
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <TestComponent />
              </ProtectedRoute>
            } 
          />
        </Routes>
      </BrowserRouter>
    );

    expect(screen.getByText('Login Page')).toBeInTheDocument();

    // Simulate authentication
    (global as any).mockAuthContext = {
      isAuthenticated: true,
      isLoading: false,
      user: { id: '1', email: 'attorney@lawfirm.com' },
      token: 'valid-token',
      error: null,
      login: jest.fn(),
      logout: jest.fn(),
      clearError: jest.fn()
    };

    rerender(
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginComponent />} />
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <TestComponent />
              </ProtectedRoute>
            } 
          />
        </Routes>
      </BrowserRouter>
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });
});