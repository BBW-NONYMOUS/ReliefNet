import { fireEvent, render, screen } from '@testing-library/react-native';
import type { BottomTabBarProps } from 'expo-router/tabs';

import { CampaignCard, StatusTimeline, TabBar } from '@/components/domain';
import { requestTimeline } from '@/features/shared/labels';

describe('StatusTimeline', () => {
  const steps = requestTimeline({
    timeline: [
      { step: 'submitted', at: '2026-10-14T00:12:00Z', by: 'Juan Dela Cruz' },
      { step: 'verified', at: '2026-10-14T01:40:00Z', by: 'PP Reyes' },
    ],
  });

  it('renders every step label and the recorded detail', async () => {
    await render(<StatusTimeline steps={steps} testID="tl" />);
    expect(screen.getByTestId('tl-submitted-label')).toHaveTextContent('Submitted');
    expect(screen.getByTestId('tl-submitted-detail')).toHaveTextContent('Juan Dela Cruz · Oct 14, 8:12 AM');
    expect(screen.getByTestId('tl-verified-detail')).toHaveTextContent('PP Reyes · Oct 14, 9:40 AM');
    expect(screen.getByTestId('tl-completed-detail')).toHaveTextContent('—');
  });

  it('describes state in words for screen readers, not only colour', async () => {
    await render(<StatusTimeline steps={steps} testID="tl" />);
    expect(screen.getByLabelText(/Submitted, done/)).toBeTruthy();
    expect(screen.getByLabelText(/Verified by Purok President, in progress/)).toBeTruthy();
    expect(screen.getByLabelText(/Assistance completed, not yet/)).toBeTruthy();
  });
});

describe('CampaignCard', () => {
  const props = {
    title: 'Flash flood · Brgy. San Isidro',
    subtitle: 'Purok 3 · 12 households affected',
    coverImage: 'illustration:flood',
    status: 'Urgent',
    progress: 0.62,
    metaLeft: '₱18,400 raised',
    metaRight: 'of ₱30,000 · 41 donors',
  };

  it('renders title, subtitle, badge and meta line', async () => {
    await render(<CampaignCard {...props} />);
    for (const text of [props.title, props.subtitle, 'Urgent', props.metaLeft, props.metaRight]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
  });

  it('is pressable when given onPress', async () => {
    const onPress = jest.fn();
    await render(<CampaignCard {...props} onPress={onPress} testID="card" />);
    await fireEvent.press(screen.getByTestId('card'));
    expect(onPress).toHaveBeenCalled();
  });

  it('uses a fixed 250px width in horizontal lists', async () => {
    await render(<CampaignCard {...props} layout="horizontal" testID="card" />);
    expect(screen.getByTestId('card')).toHaveStyle({ width: 250 });
  });
});

describe('TabBar', () => {
  async function setup(index = 0) {
    const routes = ['index', 'requests', 'alerts', 'profile'].map((name) => ({ key: `${name}-key`, name }));
    const navigation = {
      emit: jest.fn(() => ({ defaultPrevented: false })),
      navigate: jest.fn(),
    };
    const onCenter = jest.fn();
    const props = {
      state: { index, routes, key: 'tabs', routeNames: routes.map((r) => r.name), type: 'tab', stale: false, history: [] },
      descriptors: {},
      navigation,
      insets: { top: 0, bottom: 20, left: 0, right: 0 },
    } as unknown as BottomTabBarProps;
    await render(
      <TabBar
        {...props}
        tabs={[
          { name: 'index', label: 'Home', icon: 'home' },
          { name: 'requests', label: 'Requests', icon: 'list', badge: 2 },
          { name: 'alerts', label: 'Alerts', icon: 'bell' },
          { name: 'profile', label: 'Profile', icon: 'user' },
        ]}
        centerAfter={2}
        centerAction={{ label: 'Report an incident', icon: 'plus', onPress: onCenter }}
      />,
    );
    return { navigation, onCenter };
  }

  it('marks the active tab selected', async () => {
    await setup(0);
    expect(screen.getByRole('tab', { name: 'Home' }).props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByRole('tab', { name: 'Requests, 2' }).props.accessibilityState).toEqual({ selected: false });
  });

  it('navigates to another tab', async () => {
    const { navigation } = await setup(0);
    await fireEvent.press(screen.getByRole('tab', { name: 'Profile' }));
    expect(navigation.emit).toHaveBeenCalledWith(expect.objectContaining({ type: 'tabPress', target: 'profile-key' }));
    expect(navigation.navigate).toHaveBeenCalledWith('profile', undefined);
  });

  it('does not re-navigate to the focused tab', async () => {
    const { navigation } = await setup(0);
    await fireEvent.press(screen.getByRole('tab', { name: 'Home' }));
    expect(navigation.navigate).not.toHaveBeenCalled();
  });

  it('runs the raised centre action', async () => {
    const { onCenter } = await setup(0);
    await fireEvent.press(screen.getByRole('button', { name: 'Report an incident' }));
    expect(onCenter).toHaveBeenCalled();
  });
});
