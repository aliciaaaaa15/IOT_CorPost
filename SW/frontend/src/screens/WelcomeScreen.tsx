import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

interface WelcomeScreenProps {
  onLoginPress: () => void;
  onRegisterPress: () => void;
}

const features = [
  {
    icon: "attach" as const,
    title: "Clip & Forget",
    detail: "Lightweight, adhesive-free design that attaches to any collar (or optional under-shirt harness)..",
  },
  {
    icon: "walk" as const,
    title: "Smart Movement Awareness",
    detail: "Knows when you are walking or stretching so it never buzzes by mistake.",
  },
  {
    icon: "battery-charging" as const,
    title: "Up to 3 Weeks of Battery",
    detail: "Charge via USB-C and focus on your day without daily charging anxiety.",
  },
];

export function WelcomeScreen({
  onLoginPress,
  onRegisterPress,
}: WelcomeScreenProps) {
  return (
    <SafeAreaView className="flex-1 bg-[#F7F8FC]">
      <ScrollView
        contentContainerClassName="flex-grow px-5 pt-3 pb-5"
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center gap-2.5">
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#EAF0FF]">
            <Ionicons name="body" size={21} color="#1554C0" />
          </View>
          <Text className="text-lg font-extrabold text-[#102B61]">CorPost</Text>
        </View>

        <View className="mt-7 mb-5 items-center">
          <Text className="text-center text-4xl font-extrabold leading-[31px] text-[#102B61]">
            Better Posture, Effortlessly.
          </Text>
          <Text className="mt-2 max-w-[330px] text-center text-base leading-5 text-[#52627D]">
            Your discreet daily companion for pain-free study and work sessions. No sticky adhesives, no bulky straps—just gentle, silent reminders.
          </Text>
        </View>

        <View className="gap-2.5">
          {features.map((feature) => (
            <FeatureCard key={feature.title} {...feature} />
          ))}
        </View>

        <View className="mt-5 gap-2.5">
          <Pressable
            accessibilityRole="button"
            onPress={onRegisterPress}
            className="h-12 flex-row items-center justify-center rounded-xl bg-[#0754D8] active:opacity-80"
          >
            <Text className="text-sm font-bold text-white">Create account</Text>
            <Ionicons
              name="arrow-forward"
              size={17}
              color="#FFFFFF"
              style={{ marginLeft: 8 }}
            />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={onLoginPress}
            className="h-12 items-center justify-center rounded-xl border border-[#D9DFEB] bg-white active:bg-[#F0F4FC]"
          >
            <Text className="text-sm font-bold text-[#173B82]">Log in</Text>
          </Pressable>
        </View>

        <View className="mt-auto pt-5">
          <Text className="text-center text-[10px] text-[#77849B]">
            CorPost · Your posture, your health
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

interface FeatureCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  detail: string;
  badge: string;
}

function FeatureCard({ icon, title, detail, badge }: FeatureCardProps) {
  return (
    <View className="rounded-2xl border border-[#E1E5EF] bg-white p-3 shadow-sm">
      <View className="mb-1.5 flex-row items-center">
        <View className="mr-2.5 h-10 w-10 items-center justify-center rounded-lg bg-[#EEF3FF]">
          <Ionicons name={icon} size={22} color="#1554C0" />
        </View>
        <Text className="flex-1 text-base font-bold text-[#152D5B]">{title}</Text>
      </View>
      <Text className="pl-12 text-sm leading-4 text-[#52627D]">{detail}</Text>
    </View>
  );
}
