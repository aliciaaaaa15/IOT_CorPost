import React from 'react';
import { HomeScreen } from '@/screens/HomeScreen';
import { useRouter } from 'expo-router';

export default function DashboardRoute() {
  const router = useRouter();

  return <HomeScreen onOpenNotifications={() => router.push('/notifications')}/>;
}