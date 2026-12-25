import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { userService, UserData, UserUpdate } from '@/services/api/userService';

interface UserProfileState {
  user: UserData | null;
  loadFailed: boolean;
  reload: () => Promise<void>;
  updateProfile: (changes: UserUpdate) => Promise<void>;
  linkDevice: (deviceId: string) => Promise<void>;
  unlinkDevice: () => Promise<void>;
}

const UserProfileContext = createContext<UserProfileState | undefined>(undefined);

export function UserProfileProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [user, setUser] = useState<UserData | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  const reload = useCallback(async () => {
    setLoadFailed(false);
    try {
      setUser(await userService.getMe());
    } catch {
      setLoadFailed(true);
    }
  }, []);

  // Load the profile when a session starts and forget it when it ends
  useEffect(() => {
    if (isAuthenticated) {
      reload();
    } else {
      userService.reset(); // TODO: remove with the placeholder
      setUser(null);
    }
  }, [isAuthenticated, reload]);

  const updateProfile = async (changes: UserUpdate) => {
    setUser(await userService.updateMe(changes));
  };

  const linkDevice = async (deviceId: string) => {
    setUser(await userService.linkDevice(deviceId));
  };

  const unlinkDevice = async () => {
    await userService.unlinkDevice();
    setUser((current) => current && { ...current, device_id: null });
  };

  return (
    <UserProfileContext.Provider
      value={{ user, loadFailed, reload, updateProfile, linkDevice, unlinkDevice }}
    >
      {children}
    </UserProfileContext.Provider>
  );
}

export function useUserProfile() {
  const ctx = useContext(UserProfileContext);
  if (!ctx) {
    throw new Error('useUserProfile must be used inside UserProfileProvider');
  }
  return ctx;
}
