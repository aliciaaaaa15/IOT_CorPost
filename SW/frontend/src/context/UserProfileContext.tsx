import React, { createContext, useContext, useState } from 'react';
import { PlanId } from '@/types/plan';

interface UserProfileState {
  username: string;
  email: string;
  plan: PlanId;
  linkedDeviceId: string | null;
  allowAnonymousAi: boolean;
  updateUsername: (name: string) => void;
  updatePlan: (plan: PlanId) => void;
  setLinkedDeviceId: (id: string | null) => void;
  unlinkDevice: () => void;
  setAllowAnonymousAi: (allowed: boolean) => void;
}

const UserProfileContext = createContext<UserProfileState | undefined>(undefined);

export function UserProfileProvider({ children }: { children: React.ReactNode }) {
  const [username, setUsername] = useState('Elena');
  const [email] = useState('elena.ramos@clinic.com');
  const [plan, setPlan] = useState<PlanId>('premium');
  const [linkedDeviceId, setLinkedDeviceId] = useState<string | null>('CorPost-A84');
  const [allowAnonymousAi, setAllowAnonymousAi] = useState(true);

  const unlinkDevice = () => {
    setLinkedDeviceId(null);
  };

  return (
    <UserProfileContext.Provider
      value={{
        username,
        email,
        plan,
        linkedDeviceId,
        allowAnonymousAi,
        updateUsername: setUsername,
        updatePlan: setPlan,
        setLinkedDeviceId,
        unlinkDevice,
        setAllowAnonymousAi,
      }}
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