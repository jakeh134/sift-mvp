import React from 'react';
import { renderHook, act } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { useAuth } from '../useAuth';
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

describe('useAuth', () => {
  beforeEach(() => {
    mockFetch.mockClear();
    mockNavigate.mockClear();
    localStorage.clear();
  });

  test('throws error when used outside AuthProvider', () => {
    // Suppress console.error for this test
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    
    expect(() => {
      renderHook(() => useAuth());
    }).toThrow('useAuth must be used within an AuthProvider');
    
    consoleSpy.mockRestore();
  });

  test('provides authentication context when used within AuthProvider', () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: TestWrapper,
    });

    expect(result.current).toMatchObject({
      isAuthenticated: false,
      user: null,
      token: null,
      isLoading: false,
      error: null,
      login: expect.any(Function),
      logout: expect.any(Function),
      clearError: expect.any(Function),
    });
  });

  test('login function updates authentication state on success', async () => {
    const mockUserData = { id: '1', email: 'attorney@lawfirm.com', created_at: '2024-01-01' };
    const mockToken = 'test-token';
    
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        session: { access_token: mockToken },
        user: mockUserData
      })
    } as Response);

    const { result } = renderHook(() => useAuth(), {
      wrapper: TestWrapper,
    });

    await act(async () => {
      await result.current.login('attorney@lawfirm.com', 'password123');
    });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user).toEqual(mockUserData);
    expect(result.current.token).toBe(mockToken);
    expect(result.current.error).toBeNull();
  });

  test('login function sets error state on failure', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        error: 'Invalid login credentials'
      })
    } as Response);

    const { result } = renderHook(() => useAuth(), {
      wrapper: TestWrapper,
    });

    await act(async () => {
      await result.current.login('attorney@lawfirm.com', 'wrongpassword');
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(result.current.error).toBe('Invalid email or password - please try again');
  });

  test('login function handles network errors', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'));

    const { result } = renderHook(() => useAuth(), {
      wrapper: TestWrapper,
    });

    await act(async () => {
      await result.current.login('attorney@lawfirm.com', 'password123');
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.error).toBe('Connection error - please check your internet connection and try again');
  });

  test('logout function clears authentication state', async () => {
    // First login
    const mockUserData = { id: '1', email: 'attorney@lawfirm.com', created_at: '2024-01-01' };
    const mockToken = 'test-token';
    
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        session: { access_token: mockToken },
        user: mockUserData
      })
    } as Response);

    const { result } = renderHook(() => useAuth(), {
      wrapper: TestWrapper,
    });

    await act(async () => {
      await result.current.login('attorney@lawfirm.com', 'password123');
    });

    expect(result.current.isAuthenticated).toBe(true);

    // Then logout
    act(() => {
      result.current.logout();
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(result.current.error).toBeNull();
    expect(localStorage.getItem('auth_token')).toBeNull();
    expect(localStorage.getItem('user_data')).toBeNull();
  });

  test('clearError function clears error state', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        error: 'Invalid login credentials'
      })
    } as Response);

    const { result } = renderHook(() => useAuth(), {
      wrapper: TestWrapper,
    });

    // Trigger error
    await act(async () => {
      await result.current.login('attorney@lawfirm.com', 'wrongpassword');
    });

    expect(result.current.error).toBeTruthy();

    // Clear error
    act(() => {
      result.current.clearError();
    });

    expect(result.current.error).toBeNull();
  });

  test('initializes with stored authentication data', () => {
    const mockUserData = { id: '1', email: 'attorney@lawfirm.com', created_at: '2024-01-01' };
    const mockToken = 'stored-token';
    
    localStorage.setItem('auth_token', mockToken);
    localStorage.setItem('user_data', JSON.stringify(mockUserData));

    const { result } = renderHook(() => useAuth(), {
      wrapper: TestWrapper,
    });

    // Wait for useEffect to run
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user).toEqual(mockUserData);
    expect(result.current.token).toBe(mockToken);
  });

  test('handles invalid stored data gracefully', () => {
    localStorage.setItem('auth_token', 'invalid-token');
    localStorage.setItem('user_data', 'invalid-json');

    const { result } = renderHook(() => useAuth(), {
      wrapper: TestWrapper,
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(localStorage.getItem('auth_token')).toBeNull();
    expect(localStorage.getItem('user_data')).toBeNull();
  });

  test('converts technical errors to user-friendly messages', async () => {
    const testCases = [
      {
        serverError: 'Invalid credentials',
        expectedMessage: 'Invalid email or password - please try again'
      },
      {
        serverError: 'Network timeout',
        expectedMessage: 'Network error - please check your connection and try again'
      },
      {
        serverError: 'Rate limit exceeded',
        expectedMessage: 'Too many login attempts - please wait a moment and try again'
      },
      {
        serverError: 'Unknown error',
        expectedMessage: 'Login failed - please check your credentials'
      }
    ];

    for (const testCase of testCases) {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          error: testCase.serverError
        })
      } as Response);

      const { result } = renderHook(() => useAuth(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await result.current.login('attorney@lawfirm.com', 'password');
      });

      expect(result.current.error).toBe(testCase.expectedMessage);
      
      // Clear for next test
      act(() => {
        result.current.clearError();
      });
    }
  });
});