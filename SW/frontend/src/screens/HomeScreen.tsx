// src/screens/HomeScreen.tsx
import React, { useEffect } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useDashboardMetrics } from "@/hooks/useDashboardMetrics";
import { DeviceStatusCard } from "@/components/dashboard/DeviceStatusCard";
import { PostureScoreCard } from "@/components/dashboard/PostureScoreCard";
import { LiveAxialDeviationCard } from "@/components/dashboard/LiveAxialDeviationCard";
import { WeeklyReflectionBanner } from "@/components/dashboard/WeeklyReflectionBanner";
import { LivePostureCard } from "@/components/dashboard/LivePostureCard";
import { useUserProfile } from "@/context/UserProfileContext";
import { ProfileStatus } from "@/components/ui/ProfileStatus";
import { AppHeader } from '@/components/ui/AppHeader';
import { DeviceStatusPills } from '@/components/ui/DeviceStatusPills';
import { HeaderIconButton } from '@/components/ui/HeaderIconButton';

interface HomeScreenProps {
  onOpenNotifications: () => void;
  onPairDevice: () => void;
}

export function HomeScreen({ onOpenNotifications, onPairDevice }: HomeScreenProps) {
  const {
    status,
    isConnected,
    deviceInfo,
    latestReading,
    error,
    markerPercent,
    alignmentState,
    dailySummary,
    checkExistingConnection,
    connectDevice,
    disconnectDevice,
    recalibrate,
  } = useDashboardMetrics();
  
const { user, loadFailed, reload } = useUserProfile();

const triedAutoConnect = React.useRef(false);

useEffect(() => {
  if (!user?.device_id || triedAutoConnect.current) return;
  triedAutoConnect.current = true;
  checkExistingConnection(true);
}, [user?.device_id, checkExistingConnection]);


if (!user) {
    return <ProfileStatus failed={loadFailed} onRetry={reload} />;
  }

  if (!user.device_id) {
  return (
    <SafeAreaView className="flex-1 bg-white items-center justify-center px-8">
      <View className="w-16 h-16 rounded-full bg-[#EEF3FF] items-center justify-center mb-5">
        <Ionicons name="bluetooth-outline" size={32} color="#173B82" />
      </View>

      <Text className="text-xl font-extrabold text-[#101D35] text-center mb-2">
        You have no linked device
      </Text>
      <Text className="text-sm text-[#64748B] text-center leading-5 mb-8">
        Link your CorPost device to start seeing your posture stats in real time.
      </Text>

      <Pressable
        onPress={onPairDevice}
        className="w-full bg-[#0754D8] rounded-xl py-4 items-center active:opacity-80"
      >
        <Text className="text-white font-bold text-base">Link device</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F4F7FD]" edges={["top"]}>
      <AppHeader>
        <DeviceStatusPills />
        <HeaderIconButton
          icon="locate-outline"
          label="Recalibrate"
          onPress={recalibrate}
          disabled={!isConnected}
        />
        <HeaderIconButton
          icon="notifications-outline"
          label="Notifications"
          onPress={onOpenNotifications}
          showDot
        />
      </AppHeader>

      <ScrollView
        className="flex-1 px-5 pt-5"
        contentContainerClassName="pb-10"
        showsVerticalScrollIndicator={false}
      >
        {/* Saludo */}
        <View className="flex-row items-center justify-between mb-1">
          <Text className="text-2xl font-extrabold text-[#173B82]">
            Hello, {user.username}
          </Text>
        </View>
        <Text className="text-[10px] font-bold tracking-wider text-[#64748B] mb-4">
          SPINAL SAGITTAL POSTURE • T1-T12 THORACIC SEGMENT
        </Text>

        {/* Tarjeta de conexión BLE existente */}
        <DeviceStatusCard
          status={status}
          deviceInfo={deviceInfo}
          batteryPct={latestReading?.batt_pct ?? null}
          error={error}
          onConnect={connectDevice}
          onDisconnect={disconnectDevice}
          onRecalibrate={recalibrate}
        />

        <LivePostureCard
          reading={latestReading}
          isConnected={status === "connected"}
        />

        {/* Nuevas tarjetas del diseño Stitch */}
        <PostureScoreCard
          scorePct={dailySummary.goodPosturePct}
          trendText={dailySummary.vsYesterdayPct}
          goalPct={dailySummary.dailyGoalPct}
          coveragePct={dailySummary.trackingCoveragePct}
        />
        {dailySummary.error && (
          <Text className="text-xs text-[#B91C1C] text-center mt-2">{dailySummary.error}</Text>
        )}

        <LiveAxialDeviationCard
          markerPercent={markerPercent}
          badgeText={alignmentState.badge}
          statusMessage={alignmentState.message}
          isOptimal={alignmentState.isOptimal}
        />

        <WeeklyReflectionBanner
          onPress={() =>
            Alert.alert("AI Coach", "Weekly reflection screen coming next.")
          }
        />
      </ScrollView>
    </SafeAreaView>
  );
}
