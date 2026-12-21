import { useDonationDraft } from '@/features/donor/donation';
import { useResidentDrafts } from '@/features/resident/drafts';

import { useAuthStore } from '../store';

import type { AuthResponse } from '../api';
import type { User } from '@/types/domain';

const user = (id: string): User => ({
  id,
  role: 'resident',
  fullName: 'Juan Dela Cruz',
  mobile: '+639170000000',
  barangayId: 'b-1',
  purokId: 'p-1',
  avatarUrl: null,
});

const session = (id: string) =>
  ({ user: user(id), accessToken: 'a', refreshToken: 'r' }) as unknown as AuthResponse;

/** A half-typed report and a donation draft carrying its owner's idempotency key. */
function typeDrafts(ownerId: string) {
  useResidentDrafts.getState().saveReport({ description: 'Water rising on Creekside Rd.' });
  useResidentDrafts.getState().saveRequest({ details: 'Two seniors, need water' });
  useDonationDraft.getState().update({ campaignId: 'c-1', clientRef: `don_${ownerId}_1` });
}

const hasDrafts = () =>
  Boolean(
    useResidentDrafts.getState().report ||
    useResidentDrafts.getState().request ||
    useDonationDraft.getState().draft.clientRef,
  );

describe('auth store drafts', () => {
  beforeEach(async () => {
    useAuthStore.setState({ user: null, status: 'anonymous', expired: false, lastUserId: null });
    await useAuthStore.getState().signIn(session('u-a'));
  });

  it('clears unsent drafts on sign-out so the next account never sees them', async () => {
    typeDrafts('u-a');
    await useAuthStore.getState().signOut();
    expect(hasDrafts()).toBe(false);
  });

  it('keeps drafts when the session only expired, for the same person to finish', async () => {
    typeDrafts('u-a');
    await useAuthStore.getState().signOut({ expired: true });
    expect(hasDrafts()).toBe(true);

    await useAuthStore.getState().signIn(session('u-a'));
    expect(hasDrafts()).toBe(true);
  });

  it('clears drafts when someone else signs in after an expired session', async () => {
    typeDrafts('u-a');
    await useAuthStore.getState().signOut({ expired: true });
    await useAuthStore.getState().signIn(session('u-b'));
    expect(hasDrafts()).toBe(false);
  });
});
