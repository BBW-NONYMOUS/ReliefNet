import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { AreaMap } from '@/components/domain/AreaMap';
import { EvacuationMap } from '@/components/domain/EvacuationMap';
import { useMapViewStore } from '@/components/domain/mapView';
import type { Route } from '@/services/routing';

const mockCamera = {
  fitBounds: jest.fn(),
  flyTo: jest.fn(),
  easeTo: jest.fn(),
  setStop: jest.fn(),
};

jest.mock('@maplibre/maplibre-react-native', () => {
  const React = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return {
    Map: (p: object) => React.createElement(View, { ...p, testID: 'native-map' }),
    Camera: ({ ref }: { ref: React.Ref<unknown> }) => {
      React.useImperativeHandle(ref, () => mockCamera);
      return null;
    },
    Marker: View,
    GeoJSONSource: (p: object) => React.createElement(View, { ...p, testID: 'route-source' }),
    Layer: () => null,
  };
});

const me = { lat: 6.5, lng: 124.4 };
const route: Route = {
  coords: [me, { lat: 6.51, lng: 124.42 }],
  distanceM: 2500,
  durationS: 2000,
  source: 'road',
};

const area = (r: Route | null) => (
  <AreaMap points={[]} selectedId={null} onSelect={jest.fn()} userLocation={me} route={r} />
);
const evacuation = (r: Route | null) => (
  <EvacuationMap centers={[]} selectedId={null} onSelect={jest.fn()} userLocation={me} route={r} />
);

async function load(ui: React.ReactElement) {
  await render(ui);
  await fireEvent(screen.getByTestId('native-map'), 'didFinishLoadingMap');
  jest.clearAllMocks();
}

beforeEach(async () => {
  await act(async () => useMapViewStore.setState({ view: 'normal' }));
});

describe.each([
  ['AreaMap', area],
  ['EvacuationMap', evacuation],
])('%s view switch', (_name, ui) => {
  it('keeps the route drawn and framed in both views', async () => {
    await load(ui(route));

    await fireEvent.press(screen.getByTestId('map-view-3d'));
    expect(screen.getByTestId('route-source')).toBeTruthy();
    expect(mockCamera.fitBounds).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ pitch: 55 }),
    );

    await fireEvent.press(screen.getByTestId('map-view-normal'));
    expect(screen.getByTestId('route-source')).toBeTruthy();
    expect(mockCamera.fitBounds).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ pitch: 0 }),
    );
  });

  it('only tilts the camera when there is no route', async () => {
    await load(ui(null));
    await fireEvent.press(screen.getByTestId('map-view-3d'));
    expect(mockCamera.setStop).toHaveBeenCalledWith(expect.objectContaining({ pitch: 55 }));
    expect(mockCamera.fitBounds).not.toHaveBeenCalled();
    expect(mockCamera.flyTo).not.toHaveBeenCalled();
  });
});
