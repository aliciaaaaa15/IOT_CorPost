import { Ionicons } from '@expo/vector-icons';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormInput } from '@/components/ui/FormInput';
import { FormLabel } from '@/components/ui/FormLabel';
import { useForgotPassword } from '@/hooks/useForgotPassword';

interface ForgotPasswordScreenProps {
  initialEmail?: string;
  onBackPress: () => void;
  onDone: () => void;
}

export function ForgotPasswordScreen({
  initialEmail = '',
  onBackPress,
  onDone,
}: ForgotPasswordScreenProps) {
  const {
    step,
    email,
    setEmail,
    code,
    setCode,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    showPassword,
    toggleShowPassword,
    isSubmitting,
    resendIn,
    requestCode,
    submitNewPassword,
    changeEmail,
  } = useForgotPassword(initialEmail, onDone);

  const isEmailStep = step === 'email';

  return (
    <SafeAreaView className="flex-1 bg-[#F4F7FD]">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          className="flex-1"
          contentContainerClassName="px-5 pt-3 pb-6"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* HEADER */}
          <View className="flex-row items-center justify-between mb-5">
            <Pressable
              onPress={onBackPress}
              className="w-11 h-11 bg-white rounded-xl items-center justify-center border border-[#E2E8F0]"
            >
              <Ionicons name="arrow-back" size={21} color="#173B82" />
            </Pressable>

            <View className="flex-row items-center bg-white rounded-full px-4 py-2 border border-[#E2E8F0]">
              <View className="w-6 h-6 rounded-md bg-[#23458F] items-center justify-center mr-2">
                <Ionicons name="accessibility" size={17} color="#FFFFFF" />
              </View>
              <Text className="text-[#173B82] font-extrabold">CorPost</Text>
            </View>

            <View className="w-11 h-11" />
          </View>

          {/* INTRODUCTION */}
          <View className="mb-5">
            <Text className="text-[#101D35] text-2xl font-extrabold">
              {isEmailStep ? 'Forgot your password?' : 'Check your email'}
            </Text>
            <Text className="text-[#64748B] text-xs mt-2 leading-5">
              {isEmailStep
                ? 'Enter the email of your account and we will send you a 6-digit code to create a new password.'
                : `If ${email.trim()} is registered, we have sent it a 6-digit code. It expires in 15 minutes.`}
            </Text>
          </View>

          <View className="bg-white rounded-2xl p-4 border border-[#E5EAF3] shadow-sm">
            {isEmailStep ? (
              <>
                <FormLabel label="Email Address" />
                <FormInput
                  icon="mail-outline"
                  placeholder="name@example.com"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                <Pressable
                  onPress={requestCode}
                  disabled={isSubmitting}
                  className={`bg-[#23458F] rounded-xl py-3.5 flex-row items-center justify-center mt-6 ${
                    isSubmitting ? 'opacity-70' : 'active:opacity-80'
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <ActivityIndicator size="small" color="#FFFFFF" />
                      <Text className="text-white font-bold text-sm ml-2">Sending...</Text>
                    </>
                  ) : (
                    <>
                      <Ionicons name="mail" size={16} color="#FFFFFF" />
                      <Text className="text-white font-bold text-sm ml-2">Send Code</Text>
                    </>
                  )}
                </Pressable>
              </>
            ) : (
              <>
                <FormLabel label="6-digit code" />
                <FormInput
                  icon="keypad-outline"
                  placeholder="123456"
                  value={code}
                  onChangeText={(text) => setCode(text.replace(/\D/g, ''))}
                  keyboardType="number-pad"
                  maxLength={6}
                  autoCorrect={false}
                />

                <FormLabel label="New Password" />
                <FormInput
                  icon="lock-closed-outline"
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  rightElement={
                    <Pressable onPress={toggleShowPassword} disabled={isSubmitting} hitSlop={10}>
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color="#64748B"
                      />
                    </Pressable>
                  }
                />

                <FormLabel label="Confirm New Password" />
                <FormInput
                  icon="lock-closed-outline"
                  placeholder="Repeat the password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                <Pressable
                  onPress={submitNewPassword}
                  disabled={isSubmitting}
                  className={`bg-[#23458F] rounded-xl py-3.5 flex-row items-center justify-center mt-6 ${
                    isSubmitting ? 'opacity-70' : 'active:opacity-80'
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <ActivityIndicator size="small" color="#FFFFFF" />
                      <Text className="text-white font-bold text-sm ml-2">Saving...</Text>
                    </>
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
                      <Text className="text-white font-bold text-sm ml-2">Change Password</Text>
                    </>
                  )}
                </Pressable>

                <View className="flex-row items-center justify-between mt-4">
                  <Pressable onPress={changeEmail} disabled={isSubmitting} hitSlop={8}>
                    <Text className="text-[#1764D8] text-xs font-semibold">Use another email</Text>
                  </Pressable>

                  <Pressable
                    onPress={requestCode}
                    disabled={isSubmitting || resendIn > 0}
                    hitSlop={8}
                  >
                    <Text
                      className={`text-xs font-semibold ${
                        resendIn > 0 ? 'text-[#94A3B8]' : 'text-[#1764D8]'
                      }`}
                    >
                      {resendIn > 0 ? `Send again in ${resendIn}s` : 'Send again'}
                    </Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>

          {/* NOTICE */}
          <View className="flex-row items-center bg-[#EDF3FF] border border-[#E0E9FA] rounded-xl p-3 mt-3">
            <View className="w-8 h-8 bg-white rounded-full items-center justify-center mr-3">
              <Ionicons name="shield-checkmark-outline" size={16} color="#23458F" />
            </View>
            <Text className="text-[#64748B] text-[10px] flex-1 leading-4">
              For your security, changing the password signs you out of every device.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
