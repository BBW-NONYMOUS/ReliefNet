import { act, screen } from '@testing-library/react-native';
import { router, Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { useDialogStore } from '@/components/ui/dialogStore';

import { useLeaveGuard, type LeaveGuardKind } from '../useLeaveGuard';

let guard: { when: boolean; kind: LeaveGuardKind } = { when: true, kind: 'draft' };

function Form() {
  useLeaveGuard(guard);
  return <Text>Form screen</Text>;
}

// See routing.test.tsx: renderRouter's render is async under RNTL v14.
async function openForm() {
  // initialRouteName puts Home underneath, so the form opens with somewhere to go back to.
  const app = renderRouter(
    {
      _layout: { default: () => <Stack />, unstable_settings: { initialRouteName: 'index' } },
      index: () => <Text>Home screen</Text>,
      form: Form,
    },
    { initialUrl: '/form' },
  );
  await (app as unknown as Promise<unknown>);
  expect(await screen.findByText('Form screen')).toBeTruthy();
  return { app };
}

// RNTL v14's `act` always returns a promise, even for a sync callback. Leaving it un-awaited
// keeps the act scope open: React parks every later update in it (router.back() is queued by
// expo-router and dispatched from an effect), and the open scope leaks into the next test.
const pressBack = () => act(() => router.back());

const lastDialog = () => useDialogStore.getState().queue.at(-1);

describe('useLeaveGuard', () => {
  beforeEach(() => useDialogStore.setState({ queue: [] }));

  it('leaves without asking when there is nothing to lose', async () => {
    guard = { when: false, kind: 'draft' };
    const { app } = await openForm();
    await pressBack();
    expect(await screen.findByText('Home screen')).toBeTruthy();
    expect(app.getPathname()).toBe('/');
    expect(useDialogStore.getState().queue).toHaveLength(0);
  });

  it('asks before leaving, stays on Keep editing, and leaves on confirm', async () => {
    guard = { when: true, kind: 'discard' };
    const { app } = await openForm();

    await pressBack();
    expect(app.getPathname()).toBe('/form');
    expect(lastDialog()).toEqual(
      expect.objectContaining({
        kind: 'confirm',
        title: 'Discard your details?',
        primary: expect.objectContaining({ label: 'Discard', destructive: true }),
        secondary: expect.objectContaining({ label: 'Keep editing' }),
      }),
    );

    // A second back press while the dialog is open does not stack another one.
    await pressBack();
    expect(useDialogStore.getState().queue).toHaveLength(1);

    await act(async () => {
      await lastDialog()?.primary?.onPress?.();
    });
    expect(await screen.findByText('Home screen')).toBeTruthy();
    expect(app.getPathname()).toBe('/');
  });

  it('uses the draft wording when answers are already saved', async () => {
    guard = { when: true, kind: 'draft' };
    await openForm();
    await pressBack();
    expect(lastDialog()).toEqual(
      expect.objectContaining({
        title: 'Leave this form?',
        primary: expect.objectContaining({ label: 'Leave', destructive: false }),
      }),
    );
  });
});
