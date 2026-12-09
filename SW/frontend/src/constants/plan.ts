// src/constants/plans.ts
import { PlanOption } from '@/types/plan';

export const CORPOST_PLANS: PlanOption[] = [
  {
    id: 'free',
    tierLabel: 'STANDARD',
    title: 'Free Plan',
    description: 'Real-time gentle vibration alerts, daily posture score, and basic daily tips.',
    badgeText: 'Included',
    features: [
      'Real-time calibration alerts',
      'Basic spinal alignment score',
    ],
  },
  {
    id: 'premium',
    tierLabel: 'PRO CARE',
    title: 'Premium Plan',
    description:
      'Weekly personalized AI habit reports, deep context check-ins, and tailored ergonomic coaching.',
    badgeText: 'Recommended',
    isRecommended: true,
    features: [
      'AI biomechanical reports',
      'Ergonomic desk coach chat',
    ],
  },
];