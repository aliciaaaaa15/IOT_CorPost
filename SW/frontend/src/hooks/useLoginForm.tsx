import { useState } from 'react';
import { Alert } from 'react-native';
import { validateLogin } from '@/validators/authValidators';
import { useAuth } from '@/context/AuthContext';

export function useLoginForm(onLoginSuccess: (email: string) => void) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useAuth();

  const toggleShowPassword = () => setShowPassword((prev) => !prev);

  const handleSubmit = async () => {
    if (isSubmitting) return;

    const result = validateLogin(email, password);
    if (!result.isValid) {
      Alert.alert(result.errorTitle!, result.errorMessage);
      return;
    }

    setIsSubmitting(true);
    const trimmedEmail = email.trim();

    try {
      await login({email: trimmedEmail, password});
      onLoginSuccess(trimmedEmail);
    } catch(error){
      // Show a clear message without navigating on failure
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Unable to sign in. Check your connection and try again.';

      Alert.alert('Sign In Failed', message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    toggleShowPassword,
    handleSubmit,
    isSubmitting,
  };
}