import { fireEvent, render, screen } from '@testing-library/react-native';

import { BADGE_STATUSES, Button, ProgressBar, StatusBadge, statusLabel, toBadgeStatus } from '@/components/ui';

describe('StatusBadge', () => {
  it.each(BADGE_STATUSES)('renders the %s variant with its label', async (status) => {
    await render(<StatusBadge status={status} testID="badge" />);
    expect(screen.getByText(status)).toBeTruthy();
    expect(screen.getByLabelText(status)).toBeTruthy();
  });

  it('maps backend statuses to badge variants', async () => {
    expect(toBadgeStatus('pending')).toBe('Pending');
    expect(toBadgeStatus('pledged')).toBe('Ongoing');
    expect(toBadgeStatus('approved')).toBe('Verified');
    // "Received" is always green.
    expect(toBadgeStatus('Received')).toBe('Completed');
    expect(toBadgeStatus('Distributing')).toBe('Ongoing');
    expect(toBadgeStatus('completed')).toBe('Completed');
    expect(toBadgeStatus('something-new')).toBe('Waiting');
  });

  it('keeps the backend word as the label', async () => {
    expect(statusLabel('distributing')).toBe('Distributing');
    expect(statusLabel('PENDING')).toBe('Pending');
  });

  it('accepts a custom label', async () => {
    await render(<StatusBadge status="Waiting" label="Awaiting payment" />);
    expect(screen.getByText('Awaiting payment')).toBeTruthy();
  });
});

describe('Button', () => {
  it.each(['primary', 'secondary', 'danger', 'ghost'] as const)('renders the %s variant and fires onPress', async (variant) => {
    const onPress = jest.fn();
    await render(<Button title={`Go ${variant}`} variant={variant} onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: `Go ${variant}` }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire while loading and reports busy', async () => {
    const onPress = jest.fn();
    await render(<Button title="Submit" loading onPress={onPress} />);
    const btn = screen.getByRole('button', { name: 'Submit' });
    await fireEvent.press(btn);
    expect(onPress).not.toHaveBeenCalled();
    expect(btn.props.accessibilityState).toMatchObject({ busy: true, disabled: true });
    // Label stays in the tree (invisible) so the width does not jump.
    expect(screen.getByText('Submit')).toBeTruthy();
  });

  it('does not fire when disabled', async () => {
    const onPress = jest.fn();
    await render(<Button title="Nope" disabled onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Nope' }));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('supports the small size', async () => {
    await render(<Button title="Small" size="sm" />);
    expect(screen.getByRole('button', { name: 'Small' })).toBeTruthy();
  });
});

describe('ProgressBar', () => {
  it('exposes a clamped percentage to screen readers', async () => {
    await render(<ProgressBar value={1.4} testID="bar" />);
    expect(screen.getByTestId('bar').props.accessibilityValue).toEqual({ min: 0, max: 100, now: 100 });
  });
});
