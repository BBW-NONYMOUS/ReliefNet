import { useAuthStore } from '@/features/auth/store';

/**
 * Rewrite incoming links (push taps, reliefnet://, https://reliefnet.example/app/*)
 * to the role-specific routes:
 *   /incidents/:id  → /resident/incidents/:id
 *   /requests/:id   → /resident/requests/:id
 *   /donations/:id  → /donor/donations/:id
 *   /campaigns/:id  → /donor/campaigns/:id
 *   /donation/paid?donationId=:id (payment return) → back to the donate flow, or the donation
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }): string {
  try {
    const stripped = (
      /^https?:\/\//i.test(path)
        ? path.replace(/^https?:\/\/[^/]+/i, '') // https://reliefnet.example/app/x → /app/x
        : path.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '/')
    ) // reliefnet://x → /x
      .replace(/^\/+/, '/')
      .replace(/^\/app(?=\/)/, '');
    const [clean = '', query = ''] = stripped.split('?');
    const role = useAuthStore.getState().user?.role;
    const m = (re: RegExp) => clean.match(re)?.[1];

    let id: string | undefined;
    if (/^\/donation\/paid\/?$/.test(clean)) {
      const donationId = query.match(/(?:^|&)donationId=([^&]+)/)?.[1];
      if (initial) return donationId ? `/donor/donations/${donationId}` : '/donor/tracking';
      return '/donor/donate/schedule';
    }
    if ((id = m(/^\/incidents\/([^/]+)\/?$/))) {
      return role === 'donor' ? '/donor' : `/resident/incidents/${id}`;
    }
    if ((id = m(/^\/requests\/([^/]+)\/?$/))) return `/resident/requests/${id}`;
    if ((id = m(/^\/donations\/([^/]+)\/?$/))) return `/donor/donations/${id}`;
    if ((id = m(/^\/campaigns\/([^/]+)\/?$/))) return `/donor/campaigns/${id}`;
    // Existing app routes may carry form/detail parameters. Keep them intact.
    return stripped || '/';
  } catch {
    return '/';
  }
}
