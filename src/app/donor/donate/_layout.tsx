import { Stack } from 'expo-router';

import { colors } from '@/theme/tokens';

export default function DonateLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="type" />
      <Stack.Screen name="schedule" />
      {/* No swipe-back from the receipt into a finished form. */}
      <Stack.Screen name="confirm" options={{ gestureEnabled: false, animation: 'fade' }} />
    </Stack>
  );
}
