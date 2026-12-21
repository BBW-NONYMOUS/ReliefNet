import { Stack } from 'expo-router';

import { colors } from '@/theme/tokens';

export const unstable_settings = { initialRouteName: '(tabs)' };

export default function DonorLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="campaigns/[id]" />
      <Stack.Screen name="open-requests" />
      <Stack.Screen name="give" />
      <Stack.Screen name="give/[barangayId]" />
      <Stack.Screen name="give/purok/[purokId]" />
      <Stack.Screen name="donate" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="donations/[id]/index" />
      <Stack.Screen name="donations/[id]/beneficiaries" />
    </Stack>
  );
}
