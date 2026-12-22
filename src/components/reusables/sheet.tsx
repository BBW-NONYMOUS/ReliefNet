import { NativeOnlyAnimatedView } from '@/components/reusables/native-only-animated-view';
import { AnimatedView } from '@/lib/motion';
import { t } from '@/i18n';
import { cn } from '@/lib/utils';
import * as DialogPrimitive from '@rn-primitives/dialog';
import * as React from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View, type ViewProps } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  FadeIn,
  FadeOut,
  ReduceMotion,
  SlideInDown,
  SlideOutDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { FullWindowOverlay as RNFullWindowOverlay } from 'react-native-screens';

/**
 * Bottom sheet in the React Native Reusables style, built on the
 * `@rn-primitives/dialog` primitive (the same one RNR's Dialog uses): it renders
 * into the root <PortalHost />, closes on scrim tap, Android back and the iOS
 * escape gesture, and slides up from the bottom. Drag the grabber/header down
 * to dismiss.
 *
 *   <Sheet open={open} onOpenChange={setOpen}>
 *     <SheetContent header={<Title />}>…</SheetContent>
 *   </Sheet>
 */
const Sheet = DialogPrimitive.Root;
const SheetTrigger = DialogPrimitive.Trigger;
const SheetClose = DialogPrimitive.Close;
const SheetTitle = DialogPrimitive.Title;
const SheetDescription = DialogPrimitive.Description;

const FullWindowOverlay = Platform.OS === 'ios' ? RNFullWindowOverlay : React.Fragment;

const DISMISS_DISTANCE = 96;
const DISMISS_VELOCITY = 900;

type SheetContentProps = ViewProps & {
  /** Rendered under the grabber, inside the drag-to-dismiss area. */
  header?: React.ReactNode;
  /** Fill 85% of the screen (scrolling lists) instead of hugging content. */
  tall?: boolean;
  portalHost?: string;
  /** Classes for the sheet surface. */
  className?: string;
};

function SheetContent({
  header,
  tall,
  portalHost,
  className,
  children,
  style,
  ...props
}: SheetContentProps) {
  const { onOpenChange } = DialogPrimitive.useRootContext();
  const dragY = useSharedValue(0);
  const close = React.useCallback(() => onOpenChange(false), [onOpenChange]);

  const pan = React.useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY(8)
        .onUpdate((e) => {
          dragY.set(Math.max(0, e.translationY));
        })
        .onEnd((e) => {
          if (e.translationY > DISMISS_DISTANCE || e.velocityY > DISMISS_VELOCITY) {
            scheduleOnRN(close);
          } else {
            dragY.set(withSpring(0, { damping: 20, stiffness: 240 }));
          }
        }),
    [close, dragY]
  );
  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateY: dragY.get() }] }));

  const surface = (
    <DialogPrimitive.Content asChild={Platform.OS !== 'web'} {...props}>
      <AnimatedView
        accessibilityViewIsModal
        entering={SlideInDown.duration(260).reduceMotion(ReduceMotion.System)}
        exiting={SlideOutDown.duration(200).reduceMotion(ReduceMotion.System)}
        style={[tall ? styles.tall : styles.hug, dragStyle, style]}
        className={cn(
          'bg-card w-full items-stretch rounded-t-[28px] shadow-lg shadow-black/20',
          className
        )}>
        <GestureDetector gesture={pan}>
          <View collapsable={false}>
            <View className="items-center pb-1 pt-2.5">
              <View className="bg-border h-1 w-10 rounded-full" />
            </View>
            {header}
          </View>
        </GestureDetector>
        {children}
      </AnimatedView>
    </DialogPrimitive.Content>
  );

  return (
    <DialogPrimitive.Portal hostName={portalHost}>
      <FullWindowOverlay>
        {/* FullWindowOverlay is its own native root on iOS, so gestures need a root view. */}
        <GestureHandlerRootView style={StyleSheet.absoluteFill}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.fill}
            pointerEvents="box-none">
            {Platform.OS === 'web' ? (
              <DialogPrimitive.Overlay style={[StyleSheet.absoluteFill, styles.scrim]} />
            ) : (
              <DialogPrimitive.Overlay asChild>
                <NativeOnlyAnimatedView
                  as="Pressable"
                  accessibilityLabel={t('common.close')}
                  entering={FadeIn.duration(200).reduceMotion(ReduceMotion.System)}
                  exiting={FadeOut.duration(150).reduceMotion(ReduceMotion.System)}
                  style={[StyleSheet.absoluteFill, styles.scrim]}
                />
              </DialogPrimitive.Overlay>
            )}
            {surface}
          </KeyboardAvoidingView>
        </GestureHandlerRootView>
      </FullWindowOverlay>
    </DialogPrimitive.Portal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  // RELIEFNET navy scrim.
  scrim: { backgroundColor: 'rgba(13, 32, 56, 0.5)' },
  tall: { height: '85%' },
  hug: { maxHeight: '90%' },
});

export { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger };
