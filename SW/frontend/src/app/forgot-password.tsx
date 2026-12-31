import { useLocalSearchParams, useRouter } from 'expo-router';

import { ForgotPasswordScreen } from '../screens/ForgotPasswordScreen';

export default function ForgotPasswordRoute() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email?: string }>();

  return (
    <ForgotPasswordScreen
      initialEmail={email ?? ''}
      onBackPress={() => router.back()}
      onDone={() => router.replace('/auth')}
    />
  );
}
