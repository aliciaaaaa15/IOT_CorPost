// src/components/auth/RegisterForm.tsx
import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FormInput } from '@/components/ui/FormInput';
import { FormLabel } from '@/components/ui/FormLabel';
import { useRegisterForm } from '@/hooks/useRegisterForm';
import { PasswordLevel } from '@/validators/authValidators';

interface RegisterFormProps {
  onRegisterSuccess: (name: string, email: string) => void;
}

const STRENGTH_COLOR: Record<PasswordLevel, string> = {
  weak: 'bg-[#EF4444]',
  fair: 'bg-[#F59E0B]',
  good: 'bg-[#2563EB]',
  strong: 'bg-[#16A34A]',
};

export function RegisterForm({ onRegisterSuccess }: RegisterFormProps) {
  const {
    userName,
    setUserName,
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    toggleShowPassword,
    acceptedPrivacy,
    togglePrivacy,
    passwordStrength,
    handleSubmit,
    isSubmitting,
  } = useRegisterForm(onRegisterSuccess);

  return (
    <View className="bg-white rounded-2xl p-4 border border-[#E5EAF3] shadow-sm">
      <FormLabel label="Username" hint="Required" />
      <FormInput
        icon="person-outline"
        placeholder="Enter your username"
        value={userName}
        onChangeText={setUserName}
        autoCapitalize="none"
        autoCorrect={false}
      />

      <FormLabel label="Email Address" hint="Institutional / Clinical" />
      <FormInput
        icon="mail-outline"
        placeholder="name@example.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <FormLabel label="Password" hint="Strong password" />
      <FormInput
        icon="lock-closed-outline"
        placeholder="Create a password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry={!showPassword}
        autoCapitalize="none"
        autoCorrect={false}
        rightElement={
          <Pressable
            onPress={toggleShowPassword}
            disabled={isSubmitting}
            hitSlop={10}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color="#64748B"
            />
          </Pressable>
        }
      />

      <View className="flex-row gap-1.5 mt-2">
        {[0, 1, 2, 3].map((index) => (
          <View
            key={index}
            className={`flex-1 h-1.5 rounded-full ${
              index < passwordStrength.score
                ? STRENGTH_COLOR[passwordStrength.level]
                : 'bg-[#E5EAF3]'
            }`}
          />
        ))}
      </View>

      <View className="flex-row items-center mt-2 mb-4">
        <Ionicons name="checkmark-circle-outline" size={13} color="#2563EB" />
        <Text className="text-[#64748B] text-[10px] ml-1">
          Minimum 8 characters, 1 number and 1 letter
        </Text>
      </View>

      <Pressable
        onPress={togglePrivacy}
        disabled={isSubmitting}
        className={`flex-row items-start mb-5 ${isSubmitting ? 'opacity-60' : ''}`}
      >
        <View
          className={`w-5 h-5 rounded-md items-center justify-center mr-3 ${
            acceptedPrivacy ? 'bg-[#1764D8]' : 'border border-[#94A3B8] bg-white'
          }`}
        >
          {acceptedPrivacy && <Ionicons name="checkmark" size={15} color="#FFFFFF" />}
        </View>
        <Text className="text-[#475569] text-[10px] flex-1 leading-4">
          I agree to the processing of my posture-related biometric data for health purposes and
          accept the Privacy Policy.
        </Text>
      </Pressable>

      <Pressable
        onPress={handleSubmit}
        disabled={isSubmitting}
        className={`bg-[#23458F] rounded-xl py-3.5 flex-row items-center justify-center ${
          isSubmitting ? 'opacity-70' : 'active:opacity-80'
        }`}
      >
        {isSubmitting ? (
          <>
            <ActivityIndicator size="small" color="#FFFFFF" />
            <Text className="text-white font-bold text-sm ml-2">Creating Account...</Text>
          </>
        ) : (
          <>
            <Ionicons name="lock-closed" size={16} color="#FFFFFF" />
            <Text className="text-white font-bold text-sm ml-2">Create Secure Account</Text>
          </>
        )}
      </Pressable>
    </View>
  );
}