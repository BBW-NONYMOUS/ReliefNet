import { Redirect } from 'expo-router';

import { useAuthStore } from '@/features/auth/store';

/** Entry: send each user to the home for their role. */
export default function Index() {
  const user = useAuthStore((s) => s.user);
  const status = useAuthStore((s) => s.status);
  if (status !== 'authenticated' || !user) return <Redirect href="/welcome" />;
  return <Redirect href={user.role === 'donor' ? '/donor' : '/resident'} />;
}
