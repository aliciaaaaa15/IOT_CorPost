// src/hooks/useAccountSettings.ts
import { useState } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useBle } from '@/context/BleContext';
import { useUserProfile } from '@/context/UserProfileContext';
import { userService } from '@/services/api/userService';
import { validateUsername } from '@/validators/authValidators';

export function useAccountSettings() {
  const { disconnectDevice } = useBle();
  const { user, updateProfile } = useUserProfile();
  const { logout } = useAuth();

  const [usernameInput, setUsernameInput] = useState(user?.username ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const showError = (title: string, error: unknown) =>
    Alert.alert(title, error instanceof Error ? error.message : 'Please try again.');

  // Saved as soon as the switch changes
  const setAllowAnonymousAi = (allowed: boolean) =>
    updateProfile({ consent: allowed }).catch((e) => showError('AI Consent', e));

  const handleSaveProfile = async () => {
    const check = validateUsername(usernameInput);
    if (!check.isValid) {
      Alert.alert(check.errorTitle!, check.errorMessage);
      return;
    }

    // TODO: password change. The backend returns new tokens that must be stored
    if (newPassword) {
      Alert.alert('Not available yet', 'Changing the password will be available soon.');
      return;
    }

    try {
      await updateProfile({ username: usernameInput.trim() });
      Alert.alert('Saved', 'Your account settings have been updated.');
    } catch (error) {
      showError('Not saved', error);
    }
  };

  const handleDeleteData = () => {
    Alert.alert(
      'Delete My Data',
      'This permanently deletes your posture readings and reports. Your account and linked device stay.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Data',
          style: 'destructive',
          onPress: async () => {
            try {
              await userService.deleteData();
              Alert.alert('Data Deleted', 'Your readings and reports have been deleted.');
            } catch (error) {
              showError('Data not deleted', error);
            }
          },
        },
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This permanently deletes your account, readings and reports. It cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Account',
          style: 'destructive',
          onPress: async () => {
            try {
              await userService.deleteAccount();
              await disconnectDevice();
              await logout();
            } catch (error) {
              showError('Account not deleted', error);
            }
          },
        },
      ]
    );
  };

  return {
    email: user?.email ?? '',
    allowAnonymousAi: user?.consent ?? false,
    setAllowAnonymousAi,
    usernameInput,
    setUsernameInput,
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    isPremium: user?.premium ?? false,
    handleSaveProfile,
    handleDeleteData,
    handleDeleteAccount,
  };
}