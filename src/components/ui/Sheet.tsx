import { type ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/gluestack/actionsheet';
import { Heading } from '@/components/gluestack/heading';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';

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
 * Bottom sheet built on the gluestack-ui Actionsheet (dimmed backdrop,
 * drag-to-dismiss, grabber). Tall sheets snap to 85% of the screen so lists
 * inside can scroll; short sheets hug their content.
 */
export function Sheet({ visible, onClose, title, children, tall, footer, testID }: SheetProps) {
  const insets = useSafeAreaInsets();
  return (
    <Actionsheet
      isOpen={visible}
      onClose={onClose}
      snapPoints={tall ? [85] : undefined}
      testID={testID}
    >
      <ActionsheetBackdrop />
      <ActionsheetContent
        accessibilityViewIsModal
        className={cn(
          'w-full items-stretch rounded-t-[28px] border-0 bg-card p-0',
          tall ? 'h-full' : 'max-h-[90%]',
        )}
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
      >
        <ActionsheetDragIndicatorWrapper className="pt-2.5">
          <ActionsheetDragIndicator className="h-1 w-10 bg-border" />
        </ActionsheetDragIndicatorWrapper>
        {title ? (
          <View className="flex-row items-center gap-2 px-5 pb-2 pt-3">
            <Heading size="md" className="flex-1 font-semibold text-[18px] leading-6 text-text">
              {title}
            </Heading>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              onPress={onClose}
              className="h-11 w-11 items-center justify-center rounded-full active:bg-muted"
            >
              <Icon name="close" size={22} color="text-secondary" />
            </Pressable>
          </View>
        ) : null}
        {tall ? (
          <View className="w-full flex-1">{children}</View>
        ) : (
          <KeyboardAvoidingView
            behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}
            className="w-full"
          >
            {children}
          </KeyboardAvoidingView>
        )}
        {footer ? <View className="gap-2.5 px-5 pt-3">{footer}</View> : null}
      </ActionsheetContent>
    </Actionsheet>
  );
}
