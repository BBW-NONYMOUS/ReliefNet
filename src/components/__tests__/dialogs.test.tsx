import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { dialog, useDialogStore } from '@/components/ui/dialogStore';
import { DialogHost, FeedbackDialog } from '@/components/ui/FeedbackDialog';

// The modal portal is exercised in browser QA; keep the native action tests inline.
jest.mock('@/components/gluestack/modal', () => {
  const { View } = jest.requireActual('react-native');
  return {
    Modal: ({
      children,
      testID,
      onClose,
    }: {
      children: React.ReactNode;
      testID?: string;
      onClose: () => void;
    }) => (
      <View testID={testID} onAccessibilityEscape={onClose}>
        {children}
      </View>
    ),
    ModalBackdrop: View,
    ModalContent: View,
    ModalBody: View,
    ModalHeader: View,
  };
});

beforeEach(() => useDialogStore.setState({ queue: [] }));

it('shows queued messages in order and waits for acknowledgement', async () => {
  dialog.error('Could not send', 'Your request is still saved.');
  dialog.reminder('Saved offline', 'We will retry when you reconnect.');
  await render(<DialogHost />);
  expect(screen.getByText('Could not send')).toBeTruthy();
  expect(screen.queryByText('Saved offline')).toBeNull();
  await fireEvent.press(screen.getByTestId('feedback-dialog-primary'));
  await waitFor(() => expect(screen.getByText('Saved offline')).toBeTruthy());
  await fireEvent.press(screen.getByTestId('feedback-dialog-primary'));
  await waitFor(() => expect(useDialogStore.getState().queue).toEqual([]));
});

it('cancels a destructive confirmation without running its action', async () => {
  const remove = jest.fn();
  dialog.confirm({
    title: 'Remove saved submission?',
    primary: { label: 'Remove', destructive: true, onPress: remove },
    secondary: { label: 'Keep submission' },
  });
  await render(<DialogHost />);
  await fireEvent.press(screen.getByRole('button', { name: 'Keep submission' }));
  await waitFor(() => expect(useDialogStore.getState().queue).toHaveLength(0));
  expect(remove).not.toHaveBeenCalled();
});

it('runs an async action once and blocks dismissal while waiting', async () => {
  let complete!: () => void;
  const action = jest.fn(
    () =>
      new Promise<void>((resolve) => {
        complete = resolve;
      }),
  );
  const close = jest.fn();
  await render(
    <FeedbackDialog
      visible
      kind="confirm"
      title="Sign out?"
      primary={{ label: 'Sign out', onPress: action }}
      onClose={close}
    />,
  );
  await fireEvent.press(screen.getByTestId('feedback-dialog-primary'));
  await fireEvent.press(screen.getByTestId('feedback-dialog-primary'));
  await fireEvent(screen.getByTestId('feedback-dialog'), 'accessibilityEscape');
  expect(action).toHaveBeenCalledTimes(1);
  expect(close).not.toHaveBeenCalled();
  expect(screen.getByTestId('feedback-dialog-primary').props.accessibilityState).toMatchObject({
    busy: true,
    disabled: true,
  });
  await act(async () => complete());
  expect(close).toHaveBeenCalledTimes(1);
});

it('keeps the dialog open and lets the user retry a failed action', async () => {
  const action = jest.fn().mockRejectedValueOnce(new Error('Failed')).mockResolvedValue(undefined);
  const close = jest.fn();
  await render(
    <FeedbackDialog
      visible
      kind="warning"
      title="Permission needed"
      primary={{ label: 'Open settings', onPress: action }}
      onClose={close}
    />,
  );
  await fireEvent.press(screen.getByTestId('feedback-dialog-primary'));
  expect(
    await screen.findByText('That action could not be completed. Please try again.'),
  ).toBeTruthy();
  expect(close).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByTestId('feedback-dialog-primary'));
  await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
});

it('leaves state-driven dialogs to their owning workflow after retry', async () => {
  const retry = jest.fn().mockResolvedValue(undefined);
  const close = jest.fn();
  await render(
    <FeedbackDialog
      visible
      closeOnAction={false}
      kind="error"
      title="Payment needs attention"
      primary={{ label: 'Try again', onPress: retry }}
      onClose={close}
    />,
  );
  await fireEvent.press(screen.getByTestId('feedback-dialog-primary'));
  await waitFor(() => expect(retry).toHaveBeenCalledTimes(1));
  expect(close).not.toHaveBeenCalled();
});

it('does not offer dismiss controls while a payment is processing', async () => {
  const close = jest.fn();
  await render(
    <FeedbackDialog visible kind="loading" title="Confirming payment" onClose={close} />,
  );
  expect(screen.queryAllByRole('button')).toHaveLength(0);
  await fireEvent(screen.getByTestId('feedback-dialog'), 'accessibilityEscape');
  expect(close).not.toHaveBeenCalled();
});
