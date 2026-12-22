import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { Button, FloatingPanel, Text } from '@/components/ui';

function Harness({ onSubmit = jest.fn() }: { onSubmit?: () => void }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <FloatingPanel
      expanded={expanded}
      onExpandedChange={setExpanded}
      expandLabel="Show details"
      collapseLabel="Show the map"
      topOffset={80}
      bottomOffset={12}
      header={<Text>Affected area</Text>}
      footer={<Button title="Submit" onPress={onSubmit} />}
      above={<Text>Pin card</Text>}
      testID="panel"
    >
      <Text testID="panel-body">Form body</Text>
    </FloatingPanel>
  );
}

describe('FloatingPanel', () => {
  it('always shows the header, footer and floating card', async () => {
    const onSubmit = jest.fn();
    await render(<Harness onSubmit={onSubmit} />);
    expect(screen.getByText('Affected area')).toBeTruthy();
    expect(screen.getByText('Pin card')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('hides the body from screen readers until opened, and the grabber toggles it', async () => {
    await render(<Harness />);
    expect(screen.queryByText('Form body')).toBeNull();

    const grabber = screen.getByRole('button', { name: 'Show details' });
    expect(grabber.props.accessibilityState).toMatchObject({ expanded: false });
    await fireEvent.press(grabber);

    expect(screen.getByText('Form body')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Show the map' }).props.accessibilityState,
    ).toMatchObject({ expanded: true });
  });
});
