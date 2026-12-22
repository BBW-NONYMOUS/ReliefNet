import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';

import { Label } from '@/components/reusables/label';
import { t } from '@/i18n';
import { cn } from '@/lib/utils';
import { colors } from '@/theme/tokens';

import { Icon } from './Icon';
import { SearchBar } from './SearchBar';
import { Sheet } from './Sheet';
import { Text } from './Text';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

export interface SelectFieldProps {
  label?: string;
  placeholder?: string;
  value: string | null | undefined;
  options: SelectOption[];
  onChange: (value: string) => void;
  error?: string;
  helper?: string;
  disabled?: boolean;
  /** Show a search box in the sheet (on by default past 8 options). */
  searchable?: boolean;
  loading?: boolean;
  /** Trigger text while `loading` (default "Loading…"). */
  loadingText?: string;
  /** Shown in the sheet when there are no options at all (not a search miss). */
  emptyText?: string;
  className?: string;
  /** Extra classes for the tappable field (height, radius). */
  triggerClassName?: string;
  testID?: string;
}

/**
 * React Native Reusables Label with an Input-shaped trigger that opens a bottom
 * Sheet of options (searchable, with descriptions and a check mark). A sheet
 * rather than RNR's dropdown Select: long barangay/purok lists need search and
 * room to scroll on a phone.
 */
export function SelectField({
  label,
  placeholder = t('common.select'),
  value,
  options,
  onChange,
  error,
  helper,
  disabled,
  searchable,
  loading,
  loadingText = t('common.loading'),
  emptyText,
  className,
  triggerClassName,
  testID,
}: SelectFieldProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = options.find((o) => o.value === value);
  const showSearch = searchable ?? options.length > 8;
  const inactive = Boolean(disabled || loading);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => `${o.label} ${o.description ?? ''}`.toLowerCase().includes(q));
  }, [options, query]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <View className={cn('gap-1.5', className)}>
      {label ? (
        <Label
          disabled={inactive}
          onPress={() => setOpen(true)}
          className="font-semibold text-[14px] leading-5 text-text-secondary"
        >
          {label}
        </Label>
      ) : null}
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={
          label ? `${label}: ${selected?.label ?? placeholder}` : (selected?.label ?? placeholder)
        }
        accessibilityHint={error}
        accessibilityState={{ disabled: inactive, expanded: open, busy: Boolean(loading) }}
        disabled={inactive}
        onPress={() => setOpen(true)}
        className={cn(
          'min-h-[52px] flex-row items-center gap-2 rounded-input border border-border-strong bg-card px-3.5 py-3 shadow-sm shadow-black/5 active:bg-muted',
          error && 'border-2 border-danger px-[13px]',
          inactive && 'bg-muted',
          triggerClassName,
        )}
      >
        <Text
          variant="callout"
          tone={selected && !loading ? 'default' : 'secondary'}
          className="flex-1"
          numberOfLines={1}
        >
          {loading ? loadingText : (selected?.label ?? placeholder)}
        </Text>
        {loading ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <Icon name="chevronDown" size={18} color="text-secondary" />
        )}
      </Pressable>
      {error ? (
        <View className="flex-row items-start gap-1.5" accessibilityLiveRegion="polite">
          <Icon name="info" size={14} color="danger" />
          <Text variant="label" tone="danger" className="flex-1">
            {error}
          </Text>
        </View>
      ) : helper ? (
        <Text variant="label" tone="secondary">
          {helper}
        </Text>
      ) : null}

      <Sheet visible={open} onClose={close} title={label ?? placeholder} tall={options.length > 6}>
        {showSearch ? (
          <View className="px-5 pb-2">
            <SearchBar
              value={query}
              onChangeText={setQuery}
              placeholder={t('common.search')}
              autoFocus
            />
          </View>
        ) : null}
        <FlatList
          data={filtered}
          keyExtractor={(o) => o.value}
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="px-3 pb-2"
          ListEmptyComponent={
            <Text tone="secondary" className="px-2 py-6 text-center">
              {options.length === 0 && emptyText ? emptyText : t('common.noResults', { query })}
            </Text>
          }
          renderItem={({ item }) => {
            const isSelected = item.value === value;
            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                onPress={() => {
                  onChange(item.value);
                  close();
                }}
                className={cn(
                  'min-h-12 flex-row items-center gap-3 rounded-input px-3 py-3 active:bg-muted',
                  isSelected && 'bg-primary-light active:bg-primary-light',
                )}
              >
                <View className="flex-1">
                  <Text
                    tone={isSelected ? 'primary' : 'default'}
                    weight={isSelected ? 'semibold' : 'regular'}
                  >
                    {item.label}
                  </Text>
                  {item.description ? (
                    <Text variant="label" tone="secondary">
                      {item.description}
                    </Text>
                  ) : null}
                </View>
                {isSelected ? <Icon name="check" size={20} color="primary" /> : null}
              </Pressable>
            );
          }}
        />
      </Sheet>
    </View>
  );
}

export interface ControlledSelectFieldProps<T extends FieldValues> extends Omit<
  SelectFieldProps,
  'value' | 'onChange' | 'error'
> {
  control: Control<T>;
  name: FieldPath<T>;
}

export function ControlledSelectField<T extends FieldValues>({
  control,
  name,
  ...props
}: ControlledSelectFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange }, fieldState: { error } }) => (
        <SelectField value={value} onChange={onChange} error={error?.message} {...props} />
      )}
    />
  );
}
