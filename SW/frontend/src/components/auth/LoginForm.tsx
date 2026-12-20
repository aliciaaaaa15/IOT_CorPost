import React from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FormInput } from '@/components/ui/FormInput';
import { FormLabel } from '@/components/ui/FormLabel';
import { useLoginForm } from '@/hooks/useLoginForm';

interface LoginFormProps {
  onLoginSuccess: (email: string) => void;
}

export function LoginForm({ onLoginSuccess }: LoginFormProps) {
  const {
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    toggleShowPassword,
    handleSubmit,
    isSubmitting,
  } = useLoginForm(onLoginSuccess);

  return (
    <View className="bg-white rounded-2xl p-4 border border-[#E5EAF3] shadow-sm">
      <FormLabel label="Email Address" hint="Registered email" />
      <FormInput
        icon="mail-outline"
        placeholder="name@example.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <FormLabel label="Password" hint="Your account password" />
      <FormInput
        icon="lock-closed-outline"
        placeholder="Enter your password"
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

      <Pressable
        onPress={() =>
          Alert.alert('Password Recovery', 'Password recovery will be available soon.')
        }
        disabled={isSubmitting}
        className={`self-end mt-3 mb-6 ${isSubmitting ? 'opacity-50' : ''}`}
      >
        <Text className="text-[#1764D8] text-xs font-semibold">Forgot password?</Text>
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
            <Text className="text-white font-bold text-sm ml-2">Signing In...</Text>
          </>
        ) : (
          <>
            <Ionicons name="lock-closed" size={16} color="#FFFFFF" />
            <Text className="text-white font-bold text-sm ml-2">Sign In Securely</Text>
          </>
        )}
      </Pressable>
    </View>
  );
}