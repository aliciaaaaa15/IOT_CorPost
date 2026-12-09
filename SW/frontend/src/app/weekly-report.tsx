// src/app/weekly-report.tsx
import React from 'react';
import { useRouter } from 'expo-router';
import { WeeklyReportScreen } from '@/screens/WeeklyReportScreen';

export default function WeeklyReportRoute() {
  const router = useRouter();
  return <WeeklyReportScreen onBack={() => router.back()} />;
}