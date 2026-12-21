import { forwardRef, useState, type ReactNode, type Ref, type RefObject } from 'react';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { TextInput, type TextInputProps } from 'react-native';

import {
  FormControl,
  FormControlError,
  FormControlErrorText,
  FormControlHelper,
  FormControlHelperText,
  FormControlLabel,
  FormControlLabelText,
} from '@/components/gluestack/form-control';
import { Input, InputField, InputSlot } from '@/components/gluestack/input';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import { colors } from '@/theme/tokens';

import { Icon } from './Icon';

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

/**
 * gluestack-ui FormControl + Input in the RELIEFNET palette. 48px min height,
 * primary focus ring, danger error ring. Grows for multiline and large Dynamic Type.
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
    ...props
  },
  ref,
) {
  const [hidden, setHidden] = useState(true);

  return (
    <FormControl
      isInvalid={Boolean(error)}
      isDisabled={!editable}
      className={cn('gap-1.5', className)}
    >
      {label ? (
        <FormControlLabel className="mb-0">
          <FormControlLabelText
            className="font-semibold text-[14px] leading-5 text-text-secondary"
            nativeID={testID ? `${testID}-label` : undefined}
          >
            {label}
          </FormControlLabelText>
        </FormControlLabel>
      ) : null}
      <Input
        isInvalid={Boolean(error)}
        isDisabled={!editable}
        className={cn(
          'h-auto min-h-[52px] gap-2 rounded-input border-border-strong bg-card px-3.5 shadow-none',
          'data-[focus=true]:border-2 data-[focus=true]:border-primary data-[focus=true]:px-[13px]',
          'data-[invalid=true]:border-2 data-[invalid=true]:border-danger data-[invalid=true]:px-[13px]',
          'data-[disabled=true]:bg-muted data-[disabled=true]:opacity-100',
          multiline && 'items-start py-3',
          fieldClassName,
        )}
      >
        {left ? <InputSlot>{left}</InputSlot> : null}
        <InputField
          ref={ref as unknown as Ref<TextInputProps>}
          testID={testID}
          accessibilityLabel={label}
          aria-label={props['aria-label'] ?? props.accessibilityLabel ?? label}
          accessibilityHint={error ?? helper}
          multiline={multiline}
          secureTextEntry={secure ? hidden : undefined}
          placeholderTextColor={colors['text-secondary']}
          selectionColor={colors.primary}
          textAlignVertical={multiline ? 'top' : 'center'}
          className={cn(
            'h-auto py-3 font-regular text-[16px] leading-[22px] text-text',
            multiline && 'min-h-24 py-0',
            inputClassName,
          )}
          {...props}
        />
        {secure ? (
          <InputSlot
            accessibilityRole="button"
            accessibilityLabel={hidden ? t('common.showPassword') : t('common.hidePassword')}
            accessibilityElementsHidden={false}
            tabIndex={0}
            disabled={!editable}
            accessibilityState={{ disabled: !editable }}
            onPress={() => {
              if (editable) setHidden((h) => !h);
            }}
            hitSlop={10}
            className="-mr-2.5 h-11 w-11 rounded-full"
          >
            <Icon name={hidden ? 'eye' : 'eyeOff'} size={20} color="text-secondary" />
          </InputSlot>
        ) : right ? (
          <InputSlot>{right}</InputSlot>
        ) : null}
      </Input>
      {error ? (
        <FormControlError className="mt-0 items-start gap-1.5" accessibilityLiveRegion="polite">
          <Icon name="info" size={14} color="danger" />
          <FormControlErrorText
            className="flex-1 text-[13px] leading-[18px] text-danger-ink"
            selectable
          >
            {error}
          </FormControlErrorText>
        </FormControlError>
      ) : helper ? (
        <FormControlHelper className="mt-0">
          <FormControlHelperText className="text-[13px] leading-[18px] text-text-secondary">
            {helper}
          </FormControlHelperText>
        </FormControlHelper>
      ) : null}
    </FormControl>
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
