// src/hooks/useAccountSettings.ts
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useBle } from '@/context/BleContext';
import { useUserProfile } from '@/context/UserProfileContext';
import { userService } from '@/services/api/userService';
import { PlanId } from '@/types/plan';

export function useAccountSettings() {
  const { disconnectDevice } = useBle();
  const profile = useUserProfile();

  const [usernameInput, setUsernameInput] = useState(profile.username);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [selectedPlan, setSelectedPlan] = useState<PlanId>(profile.plan);

  const [allowAnonymousAi, setAllowAi] = useState(false);

  useEffect(() => {
    userService
      .getMe()
      .then((me) => setAllowAi(me.consent))
      .catch(() => Alert.alert('AI Consent', 'Could not load your current setting.'));
  }, []);

  // Saved as soon as the switch changes; reverted if the server rejects it
  const setAllowAnonymousAi = async (allowed: boolean) => {
    setAllowAi(allowed);
    try {
      await userService.setAiConsent(allowed);
    } catch {
      setAllowAi(!allowed);
      Alert.alert('AI Consent', 'Could not save your choice.');
    }
  };

  const handleSaveProfile = () => {
    const trimmed = usernameInput.trim();
    if (!trimmed) {
      Alert.alert('Invalid Username', 'Username cannot be empty.');
      return;
    }
    profile.updateUsername(trimmed);
    profile.updatePlan(selectedPlan);

    if (newPassword.trim()) {
      if (newPassword.trim().length < 8) {
        Alert.alert('Weak Password', 'New password must be at least 8 characters.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
    }

    Alert.alert('Saved', 'Your account settings have been updated.');
  };

  const handleUnlinkDevice = () => {
    Alert.alert(
      'Unlink Device',
      'This will remove the linked CorPost clip from your account. You can pair a new one anytime from Home.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unlink',
          style: 'destructive',
          onPress: async () => {
            try {
              await disconnectDevice();
            } catch {
            }
            profile.unlinkDevice();
            Alert.alert('Device Unlinked', 'No device is currently linked to your account.');
          },
        },
      ]
    );
  };

  return {
    email: profile.email,
    linkedDeviceId: profile.linkedDeviceId,
    allowAnonymousAi,
    setAllowAnonymousAi,
    usernameInput,
    setUsernameInput,
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    selectedPlan,
    setSelectedPlan,
    handleSaveProfile,
    handleUnlinkDevice,
  };
}