// src/hooks/useAiCoach.ts
import { useCallback, useState } from 'react';
import { Alert, AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { recommendationsApiService } from '@/services/ai/aiReportService';
import { useUserProfile } from '@/context/UserProfileContext';
import { ApiError } from '@/services/api/apiClient';
import {
  DailyRecommendation,
  QuestionnaireAnswerItem,
  QuestionnaireQuestion,
  WeeklyReportStatus,
} from '@/types/aiCoach';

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
  const { user, updateProfile } = useUserProfile();
  const isPremium = user?.premium === true;

  const [dailyRecs, setDailyRecs] = useState<DailyRecommendation[]>([]);
  const [isLoadingDaily, setIsLoadingDaily] = useState(true);
  const [dailyError, setDailyError] = useState<string | null>(null);
  const [dailyUpdatedAt, setDailyUpdatedAt] = useState<Date | null>(null);

  const [weeklyReportStatus, setWeeklyReportStatus] = useState<WeeklyReportStatus | 'none'>('none');
  const [questions, setQuestions] = useState<QuestionnaireQuestion[]>([]);
  const [isLoadingQuestionnaire, setIsLoadingQuestionnaire] = useState(isPremium);
  const [questionnaireError, setQuestionnaireError] = useState<string | null>(null);
  const [notEnoughData, setNotEnoughData] = useState(false);

  const [choiceAnswers, setChoiceAnswers] = useState<Record<string, string>>({});
  const [reflection, setReflection] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const loadDaily = useCallback(async () => {
    setIsLoadingDaily(true);
    setDailyError(null);
    try {
      const res = await recommendationsApiService.getDaily();
      setDailyRecs(res.recommendations ?? []);
      setDailyUpdatedAt(new Date());
    } catch (e) {
      setDailyError(e instanceof Error ? e.message : 'Could not load daily suggestions.');
    } finally {
      setIsLoadingDaily(false);
    }
  }, []);

  const loadWeeklyState = useCallback(async () => {
    if (!isPremium) {
      setWeeklyReportStatus('none');
      setQuestions([]);
      setQuestionnaireError(null);
      setIsLoadingQuestionnaire(false);
      return;
    }

    setIsLoadingQuestionnaire(true);
    setQuestionnaireError(null);
    setNotEnoughData(false);

    try {
      // 1. Comprobamos primero si ya existe un reporte esta semana
      const reportRes = await recommendationsApiService.getWeeklyReport();
      if (reportRes.status === 'ready' || reportRes.status === 'pending') {
        setWeeklyReportStatus(reportRes.status);
        setQuestions([]);
        setIsLoadingQuestionnaire(false);
        return;
      }
      setWeeklyReportStatus(reportRes.status);
    } catch {
      // Si no hay reporte todavía (ej. 404), seguimos para cargar el cuestionario
      setWeeklyReportStatus('none');
    }

    // 2. Solo si no hay reporte ready/pending pedimos el cuestionario
    try {
      const res = await recommendationsApiService.getQuestionnaire();
      setQuestions(res.questions ?? []);
    } catch (e) {
      setQuestions([]);
      setNotEnoughData(e instanceof ApiError && e.code === 'WEEKLY_NOT_ENOUGH_DATA');
      setQuestionnaireError(
        e instanceof Error ? e.message : 'Weekly questionnaire is not available right now.'
      );
    } finally {
      setIsLoadingQuestionnaire(false);
    }
  }, [isPremium]);

  // Recalculated every time the tab is shown, and when the app comes back to the foreground on it
  useFocusEffect(
    useCallback(() => {
      loadDaily();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') loadDaily();
      });
      return () => subscription.remove();
    }, [loadDaily])
  );

  useFocusEffect(
    useCallback(() => {
      loadWeeklyState();
    }, [loadWeeklyState])
  );

  const selectChoice = (questionId: string, optionId: string) => {
    setChoiceAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const choiceQuestions = questions.filter((q) => q.type === 'choice');
  const freeTextQuestion = questions.find((q) => q.type === 'text') ?? null;

  const allChoicesAnswered = choiceQuestions.every((q) => Boolean(choiceAnswers[q.id]));
  const isTextAnswered = !freeTextQuestion || reflection.trim().length > 0;
  const canGenerate = questions.length > 0 && allChoicesAnswered && isTextAnswered && !isGenerating;

  const handleVoiceMock = () => {
    Alert.alert(
      'Voice Reflection',
      'Voice dictation will be connected soon. Added a sample reflection for testing.'
    );
    setReflection('Worked from the library on Thursday afternoon using a flat laptop without a stand.');
  };

  const handleGenerateReport = async () => {
    if (!allChoicesAnswered) {
      Alert.alert(
        'Complete check-in',
        'Please answer all multiple-choice questions before generating your weekly report.'
      );
      return;
    }

    if (freeTextQuestion && !reflection.trim()) {
      Alert.alert(
        'Complete check-in',
        'Please write a short answer to the open question before generating your weekly report.'
      );
      return;
    }

    setIsGenerating(true);
    try {
      if (!user?.consent) {
        if (!(await askAiConsent())) return;
        await updateProfile({ consent: true });
      }

      const answers: QuestionnaireAnswerItem[] = questions.map((q) => {
        if (q.type === 'choice') {
          return {
            question_id: q.id,
            option_id: choiceAnswers[q.id],
          };
        }
        return {
          question_id: q.id,
          text: reflection.trim() || null,
        };
      });

      await recommendationsApiService.generateWeeklyReport(answers);
      setWeeklyReportStatus('pending');
      onReportGenerated();
    } catch (error) {
      Alert.alert(
        'AI Weekly Report',
        error instanceof Error ? error.message : 'Something went wrong.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return {
    dailyRecs,
    isLoadingDaily,
    dailyError,
    weeklyReportStatus,
    questions,
    isLoadingQuestionnaire,
    questionnaireError,
    notEnoughData,
    reloadDaily: loadDaily,
    dailyUpdatedAt,
    choiceAnswers,
    selectChoice,
    canGenerate,
    reflection,
    setReflection,
    isGenerating,
    handleVoiceMock,
    handleGenerateReport,
    freeTextQuestion,
    reloadQuestionnaire: loadWeeklyState,
  };
}