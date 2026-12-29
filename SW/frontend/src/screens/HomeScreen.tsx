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

  const batteryText =
    latestReading?.batt_pct != null ? `${latestReading.batt_pct}%` : "USB";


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
      {/* Top Bar */}
      <View className="flex-row items-center justify-between px-5 py-3 bg-white border-b border-[#E2E8F0]">
        <View className="flex-row items-center">
          <Ionicons name="pulse" size={20} color="#173B82" />
          <Text className="text-lg font-extrabold text-[#173B82] ml-2">
            CorPost
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <View className="flex-row items-center bg-[#F1F5F9] px-3 py-1 rounded-full">
            <View
              className={`w-2 h-2 rounded-full mr-1.5 ${
                isConnected ? "bg-emerald-500" : "bg-slate-400"
              }`}
            />
            <Text className="text-xs font-bold text-[#101D35]">
              {batteryText}
            </Text>
            <Ionicons
              name="bluetooth"
              size={12}
              color="#2563EB"
              style={{ marginLeft: 4 }}
            />
          </View>
          <Pressable
            onPress={recalibrate}
            disabled={!isConnected}
            className="w-8 h-8 rounded-full bg-[#EEF3FF] items-center justify-center"
          >
            <Ionicons
              name="locate-outline"
              size={17}
              color={isConnected ? "#173B82" : "#94A3B8"}
            />
          </Pressable>
          <Pressable
            onPress={onOpenNotifications}
            className="w-8 h-8 rounded-full bg-[#EEF3FF] items-center justify-center relative active:opacity-80"
          >
            <Ionicons name="notifications-outline" size={17} color="#173B82" />
            <View className="w-2 h-2 rounded-full bg-[#DC2626] absolute top-1.5 right-1.5" />
          </Pressable>
        </View>
      </View>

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
          <View className="bg-[#E2ECFF] px-3 py-1 rounded-full">
            <Text className="text-xs font-bold text-[#2563EB]">
              • {isConnected ? "Live Session" : "Offline"}
            </Text>
          </View>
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
