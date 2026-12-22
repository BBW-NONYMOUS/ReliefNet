// @ts-nocheck -- vendored Reacticx source; createAnimatedComponent(BlurView) typings disagree with Reanimated 4.5, runtime is fine.
/**
 * Reacticx search-bar, adapted for RELIEFNET (see ../../README.md):
 * - controlled (`value` / `onChangeText`) with a forwarded TextInput ref;
 * - light theme colours passed in (`colors`), localised `cancelLabel`;
 * - no expo-symbols / Ionicons: icons are render props;
 * - TextInput props (testID, a11y, keyboard) go through `inputProps` only.
 * Motion is the original: centred icon + placeholder slide left on focus, the
 * field springs narrower to reveal Cancel, the clear button pops, iOS blur pulse.
 */
import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { BlurView, type BlurViewProps } from "expo-blur";
import type { SearchBarProps } from "./SearchBar.types";

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);
const AnimatedBlurView = Animated.createAnimatedComponent<BlurViewProps>(BlurView);

const DEFAULT_COLORS = {
  field: "rgba(118, 118, 128, 0.12)",
  border: "transparent",
  focusBorder: "#007AFF",
  text: "#000000",
  placeholder: "#8E8E93",
  tint: "#007AFF",
};

export const SearchBar = forwardRef<TextInput, SearchBarProps>(function SearchBar(
  {
    value,
    onChangeText,
    placeholder = "Search",
    onClear,
    onSearchDone,
    onSearchMount,
    style,
    inputStyle,
    renderLeadingIcons,
    renderTrailingIcons,
    cancelLabel = "Cancel",
    cancelButtonWidth = 76,
    centerWhenUnfocused = true,
    height = 48,
    radius = 999,
    colors: colorOverrides,
    inputProps,
    reduceMotion = false,
  },
  ref,
) {
  const c = { ...DEFAULT_COLORS, ...colorOverrides };
  const query = value ?? "";
  const [focused, setFocused] = useState(false);
  const [rowWidth, setRowWidth] = useState(0);
  const inputRef = useRef<TextInput>(null);
  useImperativeHandle(ref, () => inputRef.current as TextInput);

  const focusProgress = useSharedValue(0);
  const clearProgress = useSharedValue(query ? 1 : 0);
  const width = useSharedValue(0);

  useEffect(() => {
    width.value = rowWidth;
  }, [rowWidth, width]);

  const spring = (to: number) =>
    reduceMotion ? withTiming(to, { duration: 0 }) : withSpring(to, { damping: 20, stiffness: 200, mass: 0.8 });

  useEffect(() => {
    clearProgress.value = reduceMotion
      ? (query ? 1 : 0)
      : query
        ? withSpring(1)
        : withTiming(0, { duration: 200 });
  }, [query, clearProgress, reduceMotion]);

  // Keep the field "open" while it holds text, even when the keyboard closes.
  const open = focused || query.length > 0;
  useEffect(() => {
    focusProgress.value = open ? spring(1) : reduceMotion ? 0 : withTiming(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const fieldStyle = useAnimatedStyle(() => {
    if (width.value <= 0) return { flex: 1 };
    return {
      width: interpolate(focusProgress.value, [0, 1], [width.value, width.value - cancelButtonWidth]),
    };
  });

  const cancelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(focusProgress.value, [0, 0.5, 1], [0, 0, 1]),
    transform: [{ translateX: interpolate(focusProgress.value, [0, 1], [20, 0]) }],
  }));

  // Centre icon + placeholder while idle; slide to the leading edge on focus.
  const contentStyle = useAnimatedStyle(() => {
    if (!centerWhenUnfocused || width.value <= 0) return { transform: [{ translateX: 0 }] };
    const offset = Math.max(0, (width.value - 200) / 2);
    return {
      transform: [
        {
          translateX: interpolate(focusProgress.value, [0, 1], [offset, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        },
      ],
    };
  });

  const clearStyle = useAnimatedStyle(() => ({
    opacity: clearProgress.value,
    transform: [{ scale: clearProgress.value }],
  }));

  const blurProps = useAnimatedProps(() => ({
    intensity: interpolate(focusProgress.value, [0, 0.3, 0.5, 1], [0, 20, 30, 0]),
  }));

  const handleCancel = () => {
    inputRef.current?.blur();
    setFocused(false);
    onChangeText?.("");
    onClear?.();
    onSearchDone?.();
  };

  const handleClear = () => {
    onChangeText?.("");
    onClear?.();
    inputRef.current?.focus();
  };

  return (
    <View
      style={[styles.row, style]}
      onLayout={(e: LayoutChangeEvent) => setRowWidth(e.nativeEvent.layout.width)}
    >
      <Animated.View
        style={[
          styles.field,
          {
            height,
            minHeight: height,
            borderRadius: radius,
            backgroundColor: c.field,
            borderColor: focused ? c.focusBorder : c.border,
          },
          fieldStyle,
        ]}
      >
        <Animated.View style={[styles.content, contentStyle]}>
          <View style={styles.icon}>{renderLeadingIcons?.()}</View>
          <TextInput
            ref={inputRef}
            value={query}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={c.placeholder}
            cursorColor={c.tint}
            selectionColor={c.tint}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
            {...inputProps}
            onFocus={(e) => {
              setFocused(true);
              onSearchMount?.();
              inputProps?.onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              inputProps?.onBlur?.(e);
            }}
            style={[styles.input, { color: c.text }, inputStyle]}
          />
        </Animated.View>
        {query.length > 0 ? (
          <AnimatedTouchable
            onPress={handleClear}
            accessibilityRole="button"
            accessibilityLabel={inputProps?.clearLabel}
            style={[styles.clear, clearStyle]}
            hitSlop={10}
          >
            {renderTrailingIcons?.()}
          </AnimatedTouchable>
        ) : null}
        {Platform.OS === "ios" && !reduceMotion ? (
          <AnimatedBlurView
            style={[StyleSheet.absoluteFill, { overflow: "hidden", borderRadius: radius }]}
            animatedProps={blurProps}
            pointerEvents="none"
          />
        ) : null}
      </Animated.View>

      <Animated.View
        style={[styles.cancelWrap, { width: cancelButtonWidth }, cancelStyle]}
        pointerEvents={open ? "auto" : "none"}
      >
        <TouchableOpacity
          onPress={handleCancel}
          accessibilityRole="button"
          accessibilityLabel={cancelLabel}
          activeOpacity={0.6}
          hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}
          style={styles.cancel}
        >
          <Text style={[styles.cancelText, { color: c.tint }]} numberOfLines={1}>
            {cancelLabel}
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", alignSelf: "stretch" },
  field: {
    overflow: "hidden",
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 14,
    paddingRight: 4,
  },
  content: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  icon: { width: 20, height: 20, alignItems: "center", justifyContent: "center" },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    includeFontPadding: false,
    textAlignVertical: "center",
    paddingVertical: 10,
  },
  clear: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelWrap: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "flex-end",
  },
  cancel: { paddingVertical: 8 },
  cancelText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});

export default SearchBar;
