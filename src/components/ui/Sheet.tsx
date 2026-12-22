import { type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sheet as RNRSheet, SheetContent, SheetTitle } from '@/components/reusables/sheet';
import { t } from '@/i18n';

import { Icon } from './Icon';

export interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  /** Fill most of the screen (searchable lists) instead of hugging content. */
  tall?: boolean;
  footer?: ReactNode;
  testID?: string;
}

/**
 * Bottom sheet on the React Native Reusables sheet (rn-primitives dialog):
 * dimmed scrim (tap to close), Android back / iOS escape to close, grabber and
 * drag-to-dismiss. Tall sheets take 85% of the screen so lists inside can
 * scroll; short sheets hug their content.
 */
export function Sheet({ visible, onClose, title, children, tall, footer, testID }: SheetProps) {
  const insets = useSafeAreaInsets();
  return (
    <RNRSheet
      open={visible}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        testID={testID}
        tall={tall}
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        header={
          title ? (
            <View className="flex-row items-center gap-2 px-5 pb-2 pt-3">
              <SheetTitle
                accessibilityRole="header"
                className="flex-1 font-display-bold text-[18px] leading-6 text-text"
              >
                {title}
              </SheetTitle>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
                onPress={onClose}
                className="h-11 w-11 items-center justify-center rounded-full bg-muted active:bg-border"
              >
                <Icon name="close" size={20} color="text-secondary" />
              </Pressable>
            </View>
          ) : null
        }
      >
        {tall ? <View className="w-full flex-1">{children}</View> : children}
        {footer ? <View className="gap-2.5 px-5 pt-3">{footer}</View> : null}
      </SheetContent>
    </RNRSheet>
  );
}
