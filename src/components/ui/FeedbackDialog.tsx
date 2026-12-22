import { useCallback, useId, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/reusables/alert-dialog';
import { useT } from '@/i18n';
import { colors } from '@/theme/tokens';

import { Button } from './Button';
import {
  useDialogStore,
  type DialogAction,
  type DialogInput,
  type DialogKind,
} from './dialogStore';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

const appearance: Record<DialogKind, { icon: IconName; color: string; background: string }> = {
  error: { icon: 'xCircle', color: colors.danger, background: colors['danger-light'] },
  warning: { icon: 'alert', color: colors['warning-ink'], background: colors['warning-light'] },
  success: { icon: 'checkCircle', color: colors.success, background: colors['success-light'] },
  info: { icon: 'bellRing', color: colors.primary, background: colors['primary-light'] },
  confirm: { icon: 'handHeart', color: colors.primary, background: colors['primary-light'] },
  loading: { icon: 'hourglass', color: colors.primary, background: colors['primary-light'] },
};

export interface FeedbackDialogProps extends DialogInput {
  visible: boolean;
  onClose: () => void;
  children?: ReactNode;
  closeOnAction?: boolean;
  testID?: string;
}

export function FeedbackDialog(props: FeedbackDialogProps) {
  return props.visible ? <DialogSurface {...props} /> : null;
}

/**
 * React Native Reusables AlertDialog (navy scrim, zoom-in card) carrying the
 * RELIEFNET feedback layout: tinted status icon, title, message, then a primary
 * action and an optional safe/cancel action. The scrim never dismisses; Android
 * back, the iOS escape gesture and the close button do, except while an action
 * is running or a payment is processing.
 */
function DialogSurface({
  kind,
  title,
  message,
  primary,
  secondary,
  onClose,
  children,
  closeOnAction = true,
  testID = 'feedback-dialog',
}: FeedbackDialogProps) {
  const { t } = useT();
  const titleId = useId();
  const messageId = useId();
  const [pending, setPending] = useState<'primary' | 'secondary' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const actionLock = useRef(false);
  const safeFocus = useRef<ComponentRef<typeof Button>>(null);
  // The portal can mount the actions after the dialog's own focus effect, so
  // move focus to the safe action once it exists (web keyboard users).
  const focusSafeAction = useCallback((node: ComponentRef<typeof Button> | null) => {
    safeFocus.current = node;
    if (node)
      requestAnimationFrame(() => {
        if (safeFocus.current === node && 'focus' in node && typeof node.focus === 'function')
          node.focus();
      });
  }, []);
  const look = kind === 'confirm' && primary?.destructive ? appearance.warning : appearance[kind];
  const blocked = kind === 'loading' || pending !== null;
  const close = () => {
    if (!blocked && !actionLock.current) onClose();
  };
  const execute = async (action: DialogAction, which: 'primary' | 'secondary') => {
    if (blocked || actionLock.current) return;
    actionLock.current = true;
    setPending(which);
    setActionError(null);
    try {
      await action.onPress?.();
      if (closeOnAction) onClose();
    } catch {
      setActionError(t('dialogs.actionFailed'));
    } finally {
      actionLock.current = false;
      setPending(null);
    }
  };
  const main = primary ?? { label: t('dialogs.gotIt') };
  const cancel = secondary ?? (kind === 'confirm' ? { label: t('common.cancel') } : undefined);

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        // Android back lands here; close() ignores it while blocked.
        if (!open) close();
      }}
    >
      <AlertDialogContent
        testID={testID}
        accessibilityViewIsModal
        accessibilityLabel={title}
        aria-labelledby={titleId}
        aria-describedby={message ? messageId : undefined}
        onAccessibilityEscape={close}
        className="max-h-[85%] w-[90%] max-w-[400px] items-stretch gap-0 overflow-hidden rounded-[28px] border border-border bg-card p-0 shadow-lg shadow-black/20"
      >
        <View className="flex-row items-start justify-between px-6 pt-6">
          <View
            className="h-16 w-16 items-center justify-center rounded-[22px]"
            style={{ backgroundColor: look.background }}
          >
            {kind === 'loading' ? (
              <ActivityIndicator
                size="large"
                color={look.color}
                accessibilityLabel={t('common.loading')}
              />
            ) : (
              <Icon name={look.icon} size={30} color={look.color} />
            )}
          </View>
          {!blocked ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              onPress={close}
              className="h-11 w-11 items-center justify-center rounded-full bg-muted active:bg-border web:focus-visible:ring-2 web:focus-visible:ring-primary"
              testID={`${testID}-close`}
            >
              <Icon name="close" size={20} color="text-secondary" />
            </Pressable>
          ) : null}
        </View>
        <View className="px-6 pb-5 pt-5" style={{ flexGrow: 0, flexShrink: 1 }}>
          <AlertDialogTitle
            nativeID={titleId}
            accessibilityRole="header"
            className="mb-2 font-bold text-title2 leading-7 text-text"
          >
            {title}
          </AlertDialogTitle>
          {message ? (
            <AlertDialogDescription
              nativeID={messageId}
              className="font-regular text-body leading-6 text-text-secondary"
            >
              {message}
            </AlertDialogDescription>
          ) : null}
          {children ? <View className="mt-4">{children}</View> : null}
          {actionError ? (
            <Text
              variant="footnote"
              tone="danger"
              accessibilityRole="alert"
              accessibilityLiveRegion="assertive"
              className="mt-3"
            >
              {actionError}
            </Text>
          ) : null}
        </View>
        {kind !== 'loading' ? (
          <View className="gap-2.5 border-t border-border bg-bg/60 px-6 py-5">
            <Button
              ref={cancel ? undefined : focusSafeAction}
              title={main.label}
              leadingIcon={main.icon}
              variant={main.destructive ? 'danger' : 'primary'}
              loading={pending === 'primary'}
              disabled={pending !== null}
              onPress={() => void execute(main, 'primary')}
              testID={`${testID}-primary`}
            />
            {cancel ? (
              <Button
                ref={focusSafeAction}
                title={cancel.label}
                variant="ghost"
                loading={pending === 'secondary'}
                disabled={pending !== null}
                onPress={() => void execute(cancel, 'secondary')}
                testID={`${testID}-secondary`}
              />
            ) : null}
          </View>
        ) : null}
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function DialogHost() {
  const { t } = useT();
  const current = useDialogStore((s) => s.queue[0]);
  if (!current) return null;
  return (
    <FeedbackDialog
      key={current.id}
      {...current}
      visible
      message={current.message ?? (current.kind === 'error' ? t('common.errorBody') : undefined)}
      onClose={() => useDialogStore.getState().dismiss(current.id)}
    />
  );
}
