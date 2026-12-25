// src/components/auth/RegisterForm.tsx
import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FormInput } from '@/components/ui/FormInput';
import { FormLabel } from '@/components/ui/FormLabel';
import { useRegisterForm } from '@/hooks/useRegisterForm';

interface RegisterFormProps {
  onRegisterSuccess: (name: string, email: string) => void;
}

function ConsentCheckbox({
  checked,
  onPress,
  disabled,
  label,
}: {
  checked: boolean;
  onPress: () => void;
  disabled: boolean;
  label: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className={`flex-row items-start mb-4 ${disabled ? 'opacity-60' : ''}`}
    >
      <View
        className={`w-5 h-5 rounded-md items-center justify-center mr-3 ${
          checked ? 'bg-[#1764D8]' : 'border border-[#94A3B8] bg-white'
        }`}
      >
        {checked && <Ionicons name="checkmark" size={15} color="#FFFFFF" />}
      </View>
      <Text className="text-[#475569] text-[10px] flex-1 leading-4">{label}</Text>
    </Pressable>
  );
}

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
    passwordRules,
    handleSubmit,
    isSubmitting,
  } = useRegisterForm(onRegisterSuccess);

  return (
    <View className="bg-white rounded-2xl p-4 border border-[#E5EAF3] shadow-sm">
      <FormLabel label="Username" />
      <FormInput
        icon="person-outline"
        placeholder="Enter your username"
        value={userName}
        onChangeText={setUserName}
        autoCapitalize="none"
        autoCorrect={false}
      />

      <FormLabel label="Email Address" />
      <FormInput
        icon="mail-outline"
        placeholder="name@example.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <FormLabel label="Password" />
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

      <View className="mt-2 mb-4">
        {passwordRules.map((rule) => (
          <View key={rule.label} className="flex-row items-center mt-1">
            <Ionicons
              name={rule.met ? 'checkmark-circle' : 'ellipse-outline'}
              size={13}
              color={rule.met ? '#16A34A' : '#94A3B8'}
            />
            <Text className={`text-[11px] ml-1 ${rule.met ? 'text-[#16A34A]' : 'text-[#64748B]'}`}>
              {rule.label}
            </Text>
          </View>
        ))}
      </View>

      <ConsentCheckbox
        checked={acceptedPrivacy}
        onPress={togglePrivacy}
        disabled={isSubmitting}
        label="I agree to the processing of my posture-related biometric data for health purposes and accept the Privacy Policy."
      />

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