// src/hooks/useAiCoach.ts
import { useState } from 'react';
import { Alert } from 'react-native';
import { generateWeeklyReportMock } from '@/services/ai/aiReportService';
import { useUserProfile } from '@/context/UserProfileContext';

function askAiConsent(): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      'AI Weekly Report',
      'Do you allow your posture data to be sent to an AI to generate your report? You can change this later in Account Settings.',
      [
        { text: 'Not now', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Allow', onPress: () => resolve(true) },
      ]
    );
  });
}

export function useAiCoach(onReportGenerated: () => void) {
  const [reflection, setReflection] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const { user, updateProfile } = useUserProfile();

  const handleVoiceMock = () => {
    Alert.alert(
      'Voice Reflection',
      'Voice dictation will be connected soon. Added a sample reflection for testing.'
    );
    setReflection('Worked from the library on Thursday afternoon using a flat laptop without a stand.');
  };

  const handleGenerateReport = async () => {
    setIsGenerating(true);
    try {
      // Only ask while the user has not given consent yet
      if (!user?.consent) {
        if (!(await askAiConsent())) return;
        await updateProfile({ consent: true });
      }

      await generateWeeklyReportMock(reflection);
      onReportGenerated();
    } catch (error) {
      Alert.alert('AI Weekly Report', error instanceof Error ? error.message : 'Something went wrong.');
    } finally {
      setIsGenerating(false);
    }
  };

  return {
    reflection,
    setReflection,
    isGenerating,
    handleVoiceMock,
    handleGenerateReport,
  };
}