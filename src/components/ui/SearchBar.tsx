import { forwardRef, type Ref } from 'react';
import { TextInput, type TextInputProps } from 'react-native';

import { Input, InputField, InputSlot } from '@/components/gluestack/input';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import { colors } from '@/theme/tokens';

import { Icon } from './Icon';

export interface SearchBarProps extends Omit<TextInputProps, 'style'> {
  className?: string;
  testID?: string;
}

/** gluestack-ui Input styled as a pill search box with a clear button. */
export const SearchBar = forwardRef<TextInput, SearchBarProps>(function SearchBar(
  { value, onChangeText, placeholder, className, testID, ...props },
  ref,
) {
  return (
    <Input
      className={cn(
        'h-auto min-h-12 gap-2.5 rounded-full border-border bg-card pl-4 pr-1 shadow-none',
        'data-[focus=true]:border-primary',
        className,
      )}
    >
      <InputSlot>
        <Icon name="search" size={18} color="text-secondary" />
      </InputSlot>
      <InputField
        ref={ref as unknown as Ref<TextInputProps>}
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        accessibilityLabel={placeholder ?? t('common.search')}
        accessibilityRole="search"
        placeholderTextColor={colors['text-secondary']}
        selectionColor={colors.primary}
        returnKeyType="search"
        autoCorrect={false}
        className="h-auto py-3 font-regular text-[14px] leading-5 text-text"
        {...props}
      />
      {value ? (
        <InputSlot
          accessibilityRole="button"
          accessibilityLabel={t('common.clear')}
          onPress={() => onChangeText?.('')}
          className="h-11 w-11 rounded-full"
        >
          <Icon name="close" size={18} color="text-secondary" />
        </InputSlot>
      ) : null}
    </Input>
  );
});
