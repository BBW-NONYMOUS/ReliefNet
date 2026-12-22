import { View } from 'react-native';

import { ReliefArtwork, type ReliefArtworkKind } from '@/components/illustrations/ReliefArtwork';
import { Card, CardContent } from '@/components/reusables/card';
import { Text as RNRText } from '@/components/reusables/text';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';

/** A compact illustrated introduction on a React Native Reusables Card; operational alerts remain above it. */
export function ReliefHero({
  artwork,
  title,
  body,
  action,
}: {
  artwork: ReliefArtworkKind;
  title: string;
  body: string;
  action?: { label: string; onPress: () => void };
}) {
  return (
    <Card className="rounded-card border-border bg-card py-5 shadow-card">
      <CardContent className="px-5">
        <View className="flex-row items-center gap-4">
          <View className="flex-1 gap-2">
            <RNRText role="heading" className="font-display-bold text-[18px] leading-6 text-text">
              {title}
            </RNRText>
            <Text variant="footnote" tone="secondary">
              {body}
            </Text>
            {action ? (
              <Button
                title={action.label}
                onPress={action.onPress}
                variant="secondary"
                size="sm"
                block={false}
                className="mt-2"
              />
            ) : null}
          </View>
          <ReliefArtwork kind={artwork} width={106} />
        </View>
      </CardContent>
    </Card>
  );
}
