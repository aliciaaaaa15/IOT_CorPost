export type PlanId = 'free' | 'premium';

export interface PlanOption {
  id: PlanId;
  tierLabel: string;
  title: string;
  description: string;
  badgeText: string;
  isRecommended?: boolean;
  features: string[];
}