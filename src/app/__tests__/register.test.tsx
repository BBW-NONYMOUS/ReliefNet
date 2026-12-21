import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { BackHandler } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useDialogStore } from '@/components/ui/dialogStore';
import { useToastStore } from '@/components/ui/Toast';
import { fetchLocations, register } from '@/features/auth/api';
import { ApiError } from '@/services/api';


import Register from '../(auth)/register';

import type { Barangay } from '@/types/domain';

jest.mock('expo-router', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { useEffect } = require('react');
  return {
    router: {
      replace: jest.fn(),
      back: jest.fn(),
      push: jest.fn(),
      canGoBack: jest.fn(() => true),
    },
    Stack: { Screen: () => null },
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useNavigation: () => ({ dispatch: jest.fn() }),
  };
});
jest.mock('expo-router/react-navigation', () => ({ usePreventRemove: jest.fn() }));
jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({ type: 'opened' })),
  maybeCompleteAuthSession: jest.fn(),
}));
jest.mock('@/features/auth/api', () => ({ register: jest.fn(), fetchLocations: jest.fn() }));
// The real Actionsheet renders through a portal Jest doesn't host; show content inline.
jest.mock('@/components/ui/Sheet', () => ({
  Sheet: ({ visible, children }: { visible: boolean; children: React.ReactNode }) =>
    visible ? children : null,
}));
// The real Actionsheet renders through a portal Jest doesn't host; show options inline.
jest.mock('@/components/ui/Sheet', () => ({
  Sheet: ({ visible, children }: { visible: boolean; children: React.ReactNode }) =>
    visible ? children : null,
}));
jest.mock('@/lib/env', () => {
  const actual = jest.requireActual('@/lib/env');
  return { ...actual, env: { ...actual.env, apiUrl: 'https://relief.test' } };
});

const mockRegister = register as jest.MockedFunction<typeof register>;
const mockFetchLocations = fetchLocations as jest.MockedFunction<typeof fetchLocations>;

const barangay = (id: string, name: string, puroks: { id: string; name: string }[]): Barangay => ({
  id,
  name,
  municipality: 'Tanauan',
  hallAddress: '',
  hallHours: null,
  hotline: null,
  puroks,
  evacuationCenters: [],
});
const LOCATIONS = [
  barangay('1', 'San Isidro', [
    { id: '11', name: 'Purok 1' },
    { id: '12', name: 'Purok 2' },
  ]),
  barangay('2', 'Bagong Silang', []),
];

async function renderRegister() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}
    >
      <QueryClientProvider client={client}>
        <Register />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

const type = (testID: string, text: string) =>
  act(async () => {
    fireEvent.changeText(screen.getByTestId(testID), text);
  });
const press = (testID: string) =>
  act(async () => {
    fireEvent.press(screen.getByTestId(testID));
  });
const pick = async (selectTestID: string, option: string) => {
  await press(selectTestID);
  await act(async () => {
    fireEvent.press(await screen.findByText(option));
  });
};

async function fillPersonal(role: 'resident' | 'donor' = 'resident') {
  await press('register-role'); // opens the role sheet
  await press(`register-role-${role}`);
  await type('register-name', 'Juan Dela Cruz');
  await type('register-mobile', '0917 555 0142');
  await press('register-continue');
  await screen.findByTestId('register-step-location');
}

async function fillLocation() {
  await pick('register-barangay', 'Brgy. San Isidro');
  await pick('register-purok', 'Purok 2');
  await type('register-address', '14 Creekside Rd.');
  await press('register-continue');
  await screen.findByTestId('register-step-security');
}

async function fillSecurity() {
  await type('register-password', 'Relief2026!');
  await type('register-confirm-password', 'Relief2026!');
  await press('register-consent');
}

beforeEach(() => {
  useDialogStore.setState({ queue: [] });
  jest.clearAllMocks();
  useToastStore.setState({ current: null });
  mockFetchLocations.mockResolvedValue(LOCATIONS);
});

describe('registration steps', () => {
  it('starts on step 1 of 3 and blocks Continue until the step is valid', async () => {
    await renderRegister();
    expect(screen.getByTestId('register-step-personal')).toBeTruthy();
    expect(screen.getByLabelText('Step 1 of 3: About you')).toBeTruthy();

    await press('register-continue');
    expect(await screen.findByText('Enter your full name.')).toBeTruthy();
    // Nothing is preselected: the role must be a deliberate choice.
    expect(screen.getByText('Choose Resident or Donor to continue.')).toBeTruthy();
    expect(screen.queryByTestId('register-step-location')).toBeNull();
    // Later steps' rules don't leak into step 1.
    expect(screen.queryByText('Choose your barangay.')).toBeNull();
  }, 30_000);

  it('moves forward and back without losing what was typed', async () => {
    await renderRegister();
    await fillPersonal();
    expect(screen.getByLabelText('Step 2 of 3: Home & household')).toBeTruthy();

    await press('register-back');
    expect(await screen.findByTestId('register-step-personal')).toBeTruthy();
    expect(screen.getByTestId('register-name').props.value).toBe('Juan Dela Cruz');
    expect(screen.getByTestId('register-mobile').props.value).toBe('0917 555 0142');
  }, 30_000);

  it('steps back on Android hardware back instead of leaving', async () => {
    const add = jest.spyOn(BackHandler, 'addEventListener');
    await renderRegister();
    await fillPersonal();
    const onBack = add.mock.calls.at(-1)?.[1];
    expect(onBack).toBeDefined();
    let consumed: boolean | null | undefined;
    await act(async () => {
      consumed = (onBack as () => boolean)();
    });
    expect(consumed).toBe(true); // the screen handled it; navigation didn't pop
    expect(await screen.findByTestId('register-step-personal')).toBeTruthy();
    expect(router.back).not.toHaveBeenCalled();
    add.mockRestore();
  }, 30_000);
});

describe('location step', () => {
  it('keeps purok disabled until a barangay is chosen, and resets it when the barangay changes', async () => {
    await renderRegister();
    await fillPersonal();

    const purok = screen.getByTestId('register-purok');
    expect(purok.props.accessibilityState).toEqual(expect.objectContaining({ disabled: true }));
    expect(screen.getByText('Choose a barangay first')).toBeTruthy();

    await pick('register-barangay', 'Brgy. San Isidro');
    expect(screen.getByTestId('register-purok').props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: false }),
    );
    await pick('register-purok', 'Purok 2');
    expect(screen.getByLabelText('Purok: Purok 2')).toBeTruthy();

    await pick('register-barangay', 'Brgy. Bagong Silang');
    expect(screen.queryByLabelText('Purok: Purok 2')).toBeNull();
    expect(screen.getByText(/No puroks are listed for this barangay/)).toBeTruthy();
    expect(screen.getByTestId('register-purok').props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
  }, 30_000);

  it('requires barangay, purok and address for residents before continuing', async () => {
    await renderRegister();
    await fillPersonal();
    await press('register-continue');
    expect(await screen.findByText('Choose your barangay.')).toBeTruthy();
    expect(screen.getByText('Choose your purok.')).toBeTruthy();
    expect(screen.getByText('Enter your home address.')).toBeTruthy();
    expect(screen.queryByTestId('register-step-security')).toBeNull();
  }, 30_000);

  it('lets donors skip purok and address', async () => {
    await renderRegister();
    await fillPersonal('donor');
    expect(screen.queryByTestId('register-purok')).toBeNull();
    expect(screen.queryByTestId('register-address')).toBeNull();
    await pick('register-barangay', 'Brgy. Bagong Silang');
    await press('register-continue');
    expect(await screen.findByTestId('register-step-security')).toBeTruthy();
  }, 30_000);

  it('asks organization donors for the organization name, and residents for their household', async () => {
    await renderRegister();
    await press('register-role');
    await press('register-role-donor');
    await press('register-donor-type-organization');
    expect(screen.getByLabelText("Contact person's full name")).toBeTruthy();
    await type('register-name', 'Maria Santos');
    await type('register-mobile', '0917 555 0142');
    await press('register-continue');
    expect(await screen.findByText('Enter your organization or business name.')).toBeTruthy();
    expect(screen.queryByTestId('register-household')).toBeNull();

    // Switching to Resident swaps the donor questions for household ones.
    await press('register-role');
    await press('register-role-resident');
    expect(screen.queryByTestId('register-donor-details')).toBeNull();
    await press('register-continue');
    expect(await screen.findByTestId('register-household')).toBeTruthy();
    expect(screen.getByLabelText('Step 2 of 3: Home & household')).toBeTruthy();
  }, 30_000);

  it('shows a retry state when barangays fail to load, then recovers', async () => {
    mockFetchLocations.mockRejectedValueOnce(new ApiError('network', 'No connection.'));
    await renderRegister();
    await fillPersonal();

    expect(await screen.findByTestId('register-locations-error')).toBeTruthy();
    expect(screen.getByTestId('register-barangay').props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );

    await press('register-locations-retry');
    await waitFor(() => expect(screen.queryByTestId('register-locations-error')).toBeNull());
    await pick('register-barangay', 'Brgy. San Isidro');
    expect(screen.getByLabelText('Barangay: Brgy. San Isidro')).toBeTruthy();
    expect(mockFetchLocations).toHaveBeenCalledTimes(2);
  }, 30_000);

  it('explains when no barangays exist yet', async () => {
    mockFetchLocations.mockResolvedValueOnce([]);
    await renderRegister();
    await fillPersonal();
    expect(await screen.findByText(/No barangays are available yet/)).toBeTruthy();
    expect(screen.getByTestId('register-barangay').props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
  }, 30_000);
});

describe('security step', () => {
  it('rejects mismatched passwords and missing consent', async () => {
    await renderRegister();
    await fillPersonal();
    await fillLocation();
    await type('register-password', 'Relief2026!');
    await type('register-confirm-password', 'Relief2026?');
    await press('register-submit');
    expect(await screen.findByText(/Passwords don't match/)).toBeTruthy();
    expect(
      screen.getByText('You need to agree to the Data Privacy Policy to continue.'),
    ).toBeTruthy();
    expect(mockRegister).not.toHaveBeenCalled();
  }, 30_000);

  it('toggles password visibility', async () => {
    await renderRegister();
    await fillPersonal();
    await fillLocation();
    expect(screen.getByTestId('register-password').props.secureTextEntry).toBe(true);
    await act(async () => {
      fireEvent.press(screen.getAllByLabelText('Show password')[0]!);
    });
    expect(screen.getByTestId('register-password').props.secureTextEntry).toBe(false);
  }, 30_000);

  it('opens the Data Privacy Notice', async () => {
    await renderRegister();
    await fillPersonal();
    await fillLocation();
    await press('register-privacy-link');
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith('https://relief.test/privacy');
  }, 30_000);
});

describe('submitting', () => {
  it('creates the account once, without sending the confirmation field', async () => {
    let resolve!: (v: Awaited<ReturnType<typeof register>>) => void;
    mockRegister.mockImplementation(() => new Promise((r) => (resolve = r)));
    await renderRegister();
    await fillPersonal();
    await fillLocation();
    await fillSecurity();

    await press('register-submit');
    await press('register-submit'); // impatient double tap
    await waitFor(() => expect(mockRegister).toHaveBeenCalledTimes(1));
    expect(useToastStore.getState().current).toEqual(
      expect.objectContaining({ kind: 'loading', title: 'Creating your account…' }),
    );
    const payload = mockRegister.mock.calls[0]![0];
    expect(payload).toEqual(
      expect.objectContaining({
        role: 'resident',
        fullName: 'Juan Dela Cruz',
        barangayId: '1',
        purokId: '12',
        address: '14 Creekside Rd.',
        consent: true,
      }),
    );

    await act(async () => {
      resolve({
        accessToken: 't',
        refreshToken: 'r',
        user: {
          id: 'u1',
          role: 'resident',
          fullName: 'Juan Dela Cruz',
          mobile: '+639175550142',
          barangayId: '1',
          purokId: '12',
          avatarUrl: null,
        },
      });
    });
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/resident'));
    expect(useToastStore.getState().current).toEqual(expect.objectContaining({ kind: 'success' }));
  }, 30_000);

  it('keeps everything typed and jumps to the step with a server error', async () => {
    mockRegister.mockRejectedValueOnce(
      new ApiError('validation', 'The given data was invalid.', 422, {
        mobile: 'This mobile number is already registered. Log in instead.',
      }),
    );
    await renderRegister();
    await fillPersonal();
    await fillLocation();
    await fillSecurity();
    await press('register-submit');

    expect(
      await screen.findByText('This mobile number is already registered. Log in instead.'),
    ).toBeTruthy();
    expect(screen.getByTestId('register-step-personal')).toBeTruthy();
    expect(screen.getByTestId('register-name').props.value).toBe('Juan Dela Cruz');
    // No stale spinner toast left behind.
    expect(useToastStore.getState().current).toBeNull();

    await type('register-mobile', '0917 555 0199');
    await press('register-continue');
    await press('register-continue');
    expect(await screen.findByTestId('register-step-security')).toBeTruthy();
    expect(screen.getByTestId('register-password').props.value).toBe('Relief2026!');
  }, 30_000);

  it('surfaces server errors that belong to no visible field', async () => {
    mockRegister.mockRejectedValueOnce(
      new ApiError('validation', 'The given data was invalid.', 422, {
        privacyConsentAt: 'You must agree to the Privacy Notice to create an account.',
        tenant: 'Registration is closed for this barangay.',
      }),
    );
    await renderRegister();
    await fillPersonal();
    await fillLocation();
    await fillSecurity();
    await press('register-submit');

    await waitFor(() =>
      expect(useDialogStore.getState().queue.at(-1)).toEqual(
        expect.objectContaining({
          kind: 'error',
          message: 'Registration is closed for this barangay.',
        }),
      ),
    );
    expect(
      screen.getByText('You must agree to the Privacy Notice to create an account.'),
    ).toBeTruthy();
  }, 30_000);

  it('shows a network failure as a dialog and stays on the last step', async () => {
    mockRegister.mockRejectedValueOnce(
      new ApiError('network', 'No connection. Check your signal and try again.'),
    );
    await renderRegister();
    await fillPersonal();
    await fillLocation();
    await fillSecurity();
    await press('register-submit');
    await waitFor(() =>
      expect(useDialogStore.getState().queue.at(-1)).toEqual(
        expect.objectContaining({
          kind: 'error',
          message: 'No connection. Check your signal and try again.',
        }),
      ),
    );
    expect(screen.getByTestId('register-step-security')).toBeTruthy();
    expect(screen.getByTestId('register-confirm-password').props.value).toBe('Relief2026!');
  }, 30_000);
});
