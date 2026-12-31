// src/hooks/useForgotPassword.ts
import { authService } from '@/services/api/authService';
import { isValidEmail, normalizeEmail, validatePassword } from '@/validators/authValidators';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

export type ForgotPasswordStep = 'email' | 'code';

// Same value as PASSWORD_RESET_RESEND_SECONDS in the backend
const RESEND_SECONDS = 60;

const messageOf = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;

export function useForgotPassword(initialEmail: string, onDone: () => void) {
  const [step, setStep] = useState<ForgotPasswordStep>('email');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  const toggleShowPassword = () => setShowPassword((prev) => !prev);

  // Countdown until a new code can be requested
  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  // POST /auth/forgot-password (first request and "send again")
  const requestCode = async () => {
    if (isSubmitting) return;

    if (!isValidEmail(email)) {
      Alert.alert('Invalid email', 'Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      await authService.forgotPassword(normalizeEmail(email));
      setCode('');
      setStep('code');
      setResendIn(RESEND_SECONDS);
    } catch (error) {
      Alert.alert(
        'Could not send the code',
        messageOf(error, 'Check your connection and try again.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // POST /auth/reset-password
  const submitNewPassword = async () => {
    if (isSubmitting) return;

    if (!/^\d{6}$/.test(code.trim())) {
      Alert.alert('Invalid code', 'Enter the 6-digit code we sent to your email.');
      return;
    }

    const passwordCheck = validatePassword(newPassword);
    if (!passwordCheck.isValid) {
      Alert.alert(passwordCheck.errorTitle!, passwordCheck.errorMessage);
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Passwords do not match', 'Please type the same password twice.');
      return;
    }

    setIsSubmitting(true);
    try {
      await authService.resetPassword({
        email: normalizeEmail(email),
        code: code.trim(),
        new_password: newPassword,
      });
      Alert.alert('Password updated', 'You can now sign in with your new password.', [
        { text: 'Sign In', onPress: onDone },
      ]);
    } catch (error) {
      Alert.alert('Could not reset the password', messageOf(error, 'Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Go back to the first step to use another email
  const changeEmail = () => {
    setStep('email');
    setCode('');
    setNewPassword('');
    setConfirmPassword('');
  };

  return {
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
  };
}
