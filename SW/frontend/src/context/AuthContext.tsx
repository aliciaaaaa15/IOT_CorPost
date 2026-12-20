import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { api } from '@/services/api/client';
import { authService, LoginRequest, RegisterRequest } from '@/services/api/authService';
import { tokenStorage } from '@/services/storage/tokenStorage';

const PENDING_PLAN_KEY = 'corpost_pending_plan_selection';

interface AuthContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  requiresPlanSelection: boolean;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  completePlanSelection: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [requiresPlanSelection, setRequiresPlanSelection] = useState<boolean>(false);

  useEffect(() => {
    // 1. Register session callbacks once when AuthProvider mounts
    api.setSessionHandlers({
      getTokens: () => tokenStorage.getTokens(),
      onAccessTokenRefreshed: async (newAccessToken: string) => {
        await tokenStorage.setAccessToken(newAccessToken);
      },
      onSessionExpired: async () => {
        await tokenStorage.clearTokens();
        await SecureStore.deleteItemAsync(PENDING_PLAN_KEY);
        setRequiresPlanSelection(false);
        setIsAuthenticated(false);
      },
    });

    // 2. Restore session and any pending post-registration plan selection
    async function restoreSession() {
      try {
        const tokens = await tokenStorage.getTokens();
        const hasSession = Boolean(tokens?.accessToken && tokens?.refreshToken);
        setIsAuthenticated(hasSession);

        if (hasSession) {
          const pendingPlan = await SecureStore.getItemAsync(PENDING_PLAN_KEY);
          setRequiresPlanSelection(pendingPlan === 'true');
        } else {
          setRequiresPlanSelection(false);
        }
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
    // Persist onboarding gate before logging in so closing the app still forces /select-plan
    await SecureStore.setItemAsync(PENDING_PLAN_KEY, 'true');
    setRequiresPlanSelection(true);
    await login({
      email: data.email,
      password: data.password,
    });
  };

  const completePlanSelection = async (): Promise<void> => {
    await SecureStore.deleteItemAsync(PENDING_PLAN_KEY);
    setRequiresPlanSelection(false);
  };

  const logout = async (): Promise<void> => {
    await tokenStorage.clearTokens();
    await SecureStore.deleteItemAsync(PENDING_PLAN_KEY);
    setRequiresPlanSelection(false);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        isLoading,
        requiresPlanSelection,
        login,
        register,
        completePlanSelection,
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