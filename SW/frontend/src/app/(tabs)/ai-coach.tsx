// src/app/(tabs)/ai-coach.tsx
import React from "react";
import { useRouter } from "expo-router";
import { AiCoachScreen } from "@/screens/AiCoachScreen";

export default function AiCoachTabRoute() {
  const router = useRouter();
  return <AiCoachScreen onOpenReport={() => router.push("/weekly-report")} />;
}
