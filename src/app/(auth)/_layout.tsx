import { Stack } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';

import { colors } from '@/theme/tokens';

export default function AuthLayout() {
  const reduced = useReducedMotion();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.inverse },
        animation: reduced ? 'fade' : 'default',
      }}
    >
      <Stack.Screen name="welcome" />
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="forgot-password" />
    </Stack>
  );
}
