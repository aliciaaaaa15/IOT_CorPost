import { useState } from 'react';
import { Alert } from 'react-native';
import { evaluatePassword, validateRegister } from '@/validators/authValidators';

export function useRegisterForm(onRegisterSuccess: (name: string, email: string) => void) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);

  const passwordStrength = evaluatePassword(password);

  const toggleShowPassword = () => setShowPassword((prev) => !prev);
  const togglePrivacy = () => setAcceptedPrivacy((prev) => !prev);

  const handleSubmit = () => {
    const result = validateRegister(fullName, email, password, acceptedPrivacy);
    if (!result.isValid) {
      Alert.alert(result.errorTitle!, result.errorMessage);
      return;
    }
    onRegisterSuccess(fullName.trim(), email.trim());
  };

  return {
    fullName,
    setFullName,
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
  };
}