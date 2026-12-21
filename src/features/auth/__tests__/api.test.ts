import { api } from '@/services/api';

import { isPendingRegistration, register } from '../api';
import type { RegisterInput } from '../schemas';

jest.mock('@/services/api', () => ({ api: { post: jest.fn() } }));

const post = api.post as jest.Mock;

const form: RegisterInput = {
  role: 'resident',
  fullName: 'Juan Dela Cruz',
  mobile: '0917 555 0142',
  email: '',
  barangayId: '1',
  purokId: '12',
  address: '14 Creekside Rd.',
  householdMembers: 4,
  vulnerableMembers: 1,
  prefersSms: true,
  donorType: 'organization',
  organizationName: '  San Isidro Rotary Club ',
  password: 'password123',
  confirmPassword: 'password123',
  consent: true,
};

const sentBody = () => post.mock.calls[0]![1] as Record<string, unknown>;

beforeEach(() => {
  post.mockReset();
  post.mockResolvedValue({ data: { data: { user: {}, accessToken: 't' } } });
});

describe('register()', () => {
  it('sends residents their household and SMS choice, and no donor details', async () => {
    await register({ ...form, role: 'resident' });
    expect(post).toHaveBeenCalledWith('/auth/register', expect.any(Object));
    expect(sentBody()).toMatchObject({
      role: 'resident',
      mobile: '+639175550142',
      purokId: '12',
      address: '14 Creekside Rd.',
      householdMembers: 4,
      vulnerableMembers: 1,
      prefersSms: true,
      privacyConsentAt: expect.any(String),
    });
    expect(sentBody()).not.toHaveProperty('donorType');
    expect(sentBody()).not.toHaveProperty('organizationName');
  });

  it('sends donors their donor type and organization, and no household details', async () => {
    await register({ ...form, role: 'donor' });
    expect(sentBody()).toMatchObject({
      role: 'donor',
      donorType: 'organization',
      organizationName: 'San Isidro Rotary Club',
    });
    expect(sentBody().purokId).toBeUndefined();
    expect(sentBody()).not.toHaveProperty('householdMembers');
    expect(sentBody()).not.toHaveProperty('vulnerableMembers');
    expect(sentBody()).not.toHaveProperty('prefersSms');
  });

  it("leaves out an individual donor's leftover organization name", async () => {
    await register({ ...form, role: 'donor', donorType: 'individual' });
    expect(sentBody().donorType).toBe('individual');
    expect(sentBody().organizationName).toBeUndefined();
  });

  it('never sends the password confirmation or the consent checkbox', async () => {
    await register(form);
    expect(sentBody()).not.toHaveProperty('confirmPassword');
    expect(sentBody()).not.toHaveProperty('consent');
  });
});

describe('isPendingRegistration()', () => {
  it('tells a resident awaiting approval from a signed-in session', () => {
    expect(isPendingRegistration({ pendingApproval: true, message: 'Wait for approval.' })).toBe(
      true,
    );
    expect(isPendingRegistration({ accessToken: 't', user: { id: 'u1' } as never })).toBe(false);
  });
});
