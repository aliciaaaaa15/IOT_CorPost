import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '@/services/api/client';
import { authService, LoginRequest, RegisterRequest } from '@/services/api/authService';
import { tokenStorage } from '@/services/storage/tokenStorage';


interface AuthContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  isNewAccount: boolean;
  finishOnboarding: () => void;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  // True only right after registering. Kept in memory: reopening the app goes to the dashboard
  const [isNewAccount, setIsNewAccount] = useState<boolean>(false);

  useEffect(() => {
    // 1. Register session callbacks once when AuthProvider mounts
    api.setSessionHandlers({
      getTokens: () => tokenStorage.getTokens(),
      onAccessTokenRefreshed: async (newAccessToken: string) => {
        await tokenStorage.setAccessToken(newAccessToken);
      },
      onSessionExpired: async () => {
        await tokenStorage.clearTokens();
        setIsAuthenticated(false);
      },
    });

    // 2. Restore session and any pending post-registration plan selection
    async function restoreSession() {
      try {
        const tokens = await tokenStorage.getTokens();
        const hasSession = Boolean(tokens?.accessToken && tokens?.refreshToken);
        setIsAuthenticated(hasSession);
      } finally {
        setIsLoading(false);
      }
    }

    restoreSession();
  }, []);

  const login = async (data: LoginRequest): Promise<void> => {
    const response = await authService.login(data);
    await tokenStorage.setTokens({
      accessToken: response.access_token,
      refreshToken: response.refresh_token,
    });
    setIsAuthenticated(true);
  };

  const register = async (data: RegisterRequest): Promise<void> => {
    await authService.register(data);
    // Set before logging in, so the redirect already knows it is a new account
    setIsNewAccount(true);
    try {
      await login({ email: data.email, password: data.password });
    } catch {
      setIsNewAccount(false);
      // The account already exists: registering again would fail
      throw new Error('Your account was created. Please sign in from the Log In tab.');
    }
  };

  const logout = async (): Promise<void> => {
    await tokenStorage.clearTokens();
    setIsNewAccount(false);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        isLoading,
        isNewAccount,
        finishOnboarding: () => setIsNewAccount(false),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook to consume auth state safely inside child components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}