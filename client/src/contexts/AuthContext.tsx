import React, { createContext, useReducer, useEffect, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

// Types for authentication state
interface User {
  id: string;
  email: string;
  created_at: string;
}

interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  clearError: () => void;
}

// Action types for auth reducer
type AuthAction =
  | { type: 'LOGIN_START' }
  | { type: 'LOGIN_SUCCESS'; payload: { user: User; token: string } }
  | { type: 'LOGIN_ERROR'; payload: string }
  | { type: 'LOGOUT' }
  | { type: 'CLEAR_ERROR' }
  | { type: 'SET_LOADING'; payload: boolean };

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Auth reducer for state management
const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'LOGIN_START':
      return { ...state, isLoading: true, error: null };
    case 'LOGIN_SUCCESS':
      return {
        ...state,
        isLoading: false,
        isAuthenticated: true,
        user: action.payload.user,
        token: action.payload.token,
        error: null
      };
    case 'LOGIN_ERROR':
      return {
        ...state,
        isLoading: false,
        error: action.payload,
        isAuthenticated: false,
        user: null,
        token: null
      };
    case 'LOGOUT':
      return {
        ...state,
        isAuthenticated: false,
        user: null,
        token: null,
        error: null,
        isLoading: false
      };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    default:
      return state;
  }
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const navigate = useNavigate();
  
  // Initialize state with existing token if available
  const [state, dispatch] = useReducer(authReducer, {
    isAuthenticated: false,
    user: null,
    token: localStorage.getItem('auth_token'),
    isLoading: false,
    error: null
  });

  // Check for existing authentication on mount
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    const userData = localStorage.getItem('user_data');
    
    if (token && userData) {
      try {
        const user = JSON.parse(userData);
        dispatch({
          type: 'LOGIN_SUCCESS',
          payload: { user, token }
        });
      } catch (error) {
        // Clear invalid stored data
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user_data');
      }
    }
  }, []);

  // Login function
  const login = async (email: string, password: string): Promise<void> => {
    dispatch({ type: 'LOGIN_START' });
    
    try {
      const response = await fetch('/auth/login', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();
      
      if (response.ok) {
        // Store authentication data
        localStorage.setItem('auth_token', data.session.access_token);
        localStorage.setItem('user_data', JSON.stringify(data.user));
        
        dispatch({
          type: 'LOGIN_SUCCESS',
          payload: {
            user: data.user,
            token: data.session.access_token
          }
        });
        
        navigate('/dashboard');
      } else {
        // Convert technical errors to user-friendly messages
        let errorMessage = 'Login failed - please check your credentials';
        
        if (data.error) {
          if (data.error.includes('Invalid')) {
            errorMessage = 'Invalid email or password - please try again';
          } else if (data.error.includes('network') || data.error.includes('Network')) {
            errorMessage = 'Network error - please check your connection and try again';
          } else if (data.error.includes('rate') || data.error.includes('Rate')) {
            errorMessage = 'Too many login attempts - please wait a moment and try again';
          }
        }
        
        dispatch({
          type: 'LOGIN_ERROR',
          payload: errorMessage
        });
      }
    } catch (error) {
      dispatch({
        type: 'LOGIN_ERROR',
        payload: 'Connection error - please check your internet connection and try again'
      });
    }
  };

  // Logout function
  const logout = (): void => {
    // Clear stored authentication data
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_data');
    
    dispatch({ type: 'LOGOUT' });
    navigate('/login');
  };

  // Clear error function
  const clearError = (): void => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  const value: AuthContextType = {
    ...state,
    login,
    logout,
    clearError
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export { AuthContext };
export type { User, AuthState, AuthContextType };