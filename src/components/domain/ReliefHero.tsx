import { Card } from '@/components/gluestack/card';
import { Heading } from '@/components/gluestack/heading';
import { HStack } from '@/components/gluestack/hstack';
import { VStack } from '@/components/gluestack/vstack';
import { ReliefArtwork, type ReliefArtworkKind } from '@/components/illustrations/ReliefArtwork';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';

/** A compact illustrated introduction on a gluestack Card; operational alerts remain above it. */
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
    <Card size="sm" className="rounded-xl p-5">
      <HStack space="lg" className="items-center">
        <VStack space="sm" className="flex-1">
          <Heading size="md" className="font-bold text-[18px] leading-6 text-text">
            {title}
          </Heading>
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
        </VStack>
        <ReliefArtwork kind={artwork} width={106} />
      </HStack>
    </Card>
  );
}
