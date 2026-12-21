import { Stack } from 'expo-router';

import { colors } from '@/theme/tokens';

export const unstable_settings = { initialRouteName: '(tabs)' };

export default function ResidentLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="report" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="request" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="incidents/[id]" />
      <Stack.Screen name="requests/[id]" />
      <Stack.Screen name="evacuation" />
    </Stack>
  );
}
