import {
  forwardRef,
  useCallback,
  useRef,
  useState,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';

import { Input } from '@/components/reusables/input';
import { Label } from '@/components/reusables/label';
import { t } from '@/i18n';
import { cn } from '@/lib/utils';
import { colors } from '@/theme/tokens';

import { Icon } from './Icon';
import { Text } from './Text';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  helper?: string;
  error?: string;
  left?: ReactNode;
  right?: ReactNode;
  /** Renders a show/hide toggle and starts hidden. */
  secure?: boolean;
  className?: string;
  inputClassName?: string;
  /** Optional field outline override for authentication layouts. */
  fieldClassName?: string;
  testID?: string;
}

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value);
  else if (ref) (ref as RefObject<T | null>).current = value;
}

/**
 * React Native Reusables Label + Input in the RELIEFNET palette. 52px min
 * height, 2px primary focus ring, 2px danger error ring, muted when read-only.
 * Grows for multiline and large Dynamic Type. Tapping the label focuses the field.
 */
export const TextField = forwardRef<TextInput, TextFieldProps>(function TextField(
  {
    label,
    helper,
    error,
    left,
    right,
    secure,
    multiline,
    editable = true,
    className,
    inputClassName,
    fieldClassName,
    testID,
    onFocus,
    onBlur,
    ...props
  },
  ref,
) {
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  const input = useRef<TextInput | null>(null);
  const setInput = useCallback(
    (node: TextInput | null) => {
      input.current = node;
      assignRef(ref, node);
    },
    [ref],
  );
  const ring = Boolean(error) || focused;

  return (
    <View className={cn('gap-1.5', className)}>
      {label ? (
        <Label
          nativeID={testID ? `${testID}-label` : undefined}
          onPress={() => input.current?.focus()}
          disabled={!editable}
          className="font-semibold text-[14px] leading-5 text-text-secondary"
        >
          {label}
        </Label>
      ) : null}
      <View
        className={cn(
          'min-h-[52px] flex-row items-center gap-2 rounded-input border border-border-strong bg-card px-3.5 shadow-sm shadow-black/5',
          // 2px rings keep the text in place by trimming 1px of padding.
          ring && 'border-2 px-[13px]',
          focused && 'border-primary',
          error && 'border-danger',
          !editable && 'bg-muted',
          multiline && 'items-start py-3',
          fieldClassName,
        )}
      >
        {left ? <View className="items-center justify-center">{left}</View> : null}
        <Input
          ref={setInput}
          testID={testID}
          editable={editable}
          accessibilityLabel={label}
          aria-label={props['aria-label'] ?? props.accessibilityLabel ?? label}
          accessibilityHint={error ?? helper}
          multiline={multiline}
          secureTextEntry={secure ? hidden : undefined}
          placeholderTextColor={colors['text-secondary']}
          selectionColor={colors.primary}
          textAlignVertical={multiline ? 'top' : 'center'}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className={cn(
            'h-auto flex-1 border-0 bg-transparent px-0 py-3 font-regular text-[16px] leading-[22px] text-text opacity-100 shadow-none sm:h-auto placeholder:text-text-secondary',
            'web:outline-none web:focus-visible:ring-0',
            multiline && 'min-h-24 py-0',
            inputClassName,
          )}
          {...props}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? t('common.showPassword') : t('common.hidePassword')}
            disabled={!editable}
            accessibilityState={{ disabled: !editable }}
            onPress={() => {
              if (editable) setHidden((h) => !h);
            }}
            hitSlop={10}
            className="-mr-2.5 h-11 w-11 items-center justify-center rounded-full active:bg-muted"
          >
            <Icon name={hidden ? 'eye' : 'eyeOff'} size={20} color="text-secondary" />
          </Pressable>
        ) : right ? (
          <View className="items-center justify-center">{right}</View>
        ) : null}
      </View>
      {error ? (
        <View className="flex-row items-start gap-1.5" accessibilityLiveRegion="polite">
          <Icon name="info" size={14} color="danger" />
          <Text variant="label" tone="danger" className="flex-1" selectable>
            {error}
          </Text>
        </View>
      ) : helper ? (
        <Text variant="label" tone="secondary">
          {helper}
        </Text>
      ) : null}
    </View>
  );
});

export interface ControlledTextFieldProps<T extends FieldValues> extends Omit<
  TextFieldProps,
  'value' | 'onChangeText' | 'error'
> {
  control: Control<T>;
  name: FieldPath<T>;
  /** Store numbers for numeric fields. */
  numeric?: boolean;
  /** Extra ref for keyboard flow (focus the next field from onSubmitEditing). */
  inputRef?: RefObject<TextInput | null>;
}

/** TextField bound to react-hook-form; shows the field's error message. */
export function ControlledTextField<T extends FieldValues>({
  control,
  name,
  numeric,
  inputRef,
  ...props
}: ControlledTextFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange, onBlur, ref }, fieldState: { error } }) => (
        <TextField
          ref={(el) => {
            ref(el);
            if (inputRef) inputRef.current = el;
          }}
          value={value == null ? '' : String(value)}
          onChangeText={(text) => {
            if (!numeric) return onChange(text);
            const digits = text.replace(/\D/g, '');
            onChange(digits === '' ? undefined : Number(digits));
          }}
          onBlur={onBlur}
          error={error?.message}
          keyboardType={numeric ? 'number-pad' : props.keyboardType}
          {...props}
        />
      )}
    />
  );
}
