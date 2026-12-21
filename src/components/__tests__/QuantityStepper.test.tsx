import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { QuantityStepper } from '@/components/ui/QuantityStepper';

let committed: number[] = [];

function Members({ initial = 5 }: { initial?: number }) {
  const [value, setValue] = useState(initial);
  return (
    <QuantityStepper
      label="Household members"
      value={value}
      min={1}
      max={50}
      onChange={(n) => {
        committed.push(n);
        setValue(n);
      }}
    />
  );
}

const field = () => screen.getByDisplayValue(/.*/);

describe('QuantityStepper typing', () => {
  beforeEach(() => {
    committed = [];
  });

  it('lets the user clear the field and type a new number', async () => {
    await render(<Members />);
    await fireEvent.changeText(field(), '');
    // Cleared stays cleared (it used to snap to min, so typing 3 gave 13).
    expect(field().props.value).toBe('');
    await fireEvent.changeText(field(), '3');
    expect(field().props.value).toBe('3');
    expect(committed).toEqual([3]);
  });

  it('clamps out-of-range text once the field loses focus', async () => {
    await render(<Members />);
    await fireEvent.changeText(field(), '75');
    expect(committed).toEqual([]);
    await fireEvent(field(), 'blur');
    expect(committed).toEqual([50]);
    expect(field().props.value).toBe('50');
  });

  it('falls back to the minimum when left empty', async () => {
    await render(<Members />);
    await fireEvent.changeText(field(), '');
    await fireEvent(field(), 'blur');
    expect(committed).toEqual([1]);
    expect(field().props.value).toBe('1');
  });
});
