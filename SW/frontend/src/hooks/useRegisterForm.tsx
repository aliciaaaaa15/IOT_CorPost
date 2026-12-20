import { useState } from 'react';
import { Alert } from 'react-native';
import { evaluatePassword, validateRegister } from '@/validators/authValidators';
import { useAuth } from '@/context/AuthContext';

export function useRegisterForm(onRegisterSuccess: (name: string, email: string) => void) {
  const [userName, setUserName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { register } = useAuth();

  const passwordStrength = evaluatePassword(password);

  const toggleShowPassword = () => setShowPassword((prev) => !prev);
  const togglePrivacy = () => setAcceptedPrivacy((prev) => !prev);

  const handleSubmit = async () => {
    if (isSubmitting) return;

    const result = validateRegister(userName, email, password, acceptedPrivacy);
    if (!result.isValid) {
      Alert.alert(result.errorTitle!, result.errorMessage);
      return;
    }

    setIsSubmitting(true);
    const trimmedUserName = userName.trim();
    const trimmedEmail = email.trim();

    try {
      // Match FastAPI RegisterInput snake_case schema
      await register({
        username: trimmedUserName,
        email: trimmedEmail,
        password,
      });
      onRegisterSuccess(trimmedUserName, trimmedEmail);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Unable to sign up. Check your connection and try again.';

      Alert.alert('Sign Up Failed', message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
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
  };
}