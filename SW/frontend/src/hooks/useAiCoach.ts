// src/hooks/useAiCoach.ts
import { useState } from 'react';
import { Alert } from 'react-native';
import { generateWeeklyReportMock } from '@/services/ai/aiReportService';

export function useAiCoach(onReportGenerated: () => void) {
  const [reflection, setReflection] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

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
      await generateWeeklyReportMock(reflection);
      onReportGenerated();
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