import { forwardRef } from 'react';
import { View, type TextInput, type TextInputProps } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { SearchBar as ReacticxSearchBar } from '@/components/reacticx/molecules/search-bar/SearchBar';
import { t } from '@/i18n';
import { cn } from '@/lib/utils';
import { colors } from '@/theme/tokens';

import { Icon } from './Icon';

export interface SearchBarProps extends Omit<TextInputProps, 'style'> {
  className?: string;
  testID?: string;
}

/**
 * Reacticx search bar in the RELIEFNET palette: a white pill whose icon and
 * placeholder sit centred until focus, then slide left while the field springs
 * narrower to reveal Cancel. Controlled through value / onChangeText.
 */
export const SearchBar = forwardRef<TextInput, SearchBarProps>(function SearchBar(
  { value, onChangeText, placeholder, className, testID, ...props },
  ref,
) {
  const reduced = useReducedMotion();
  return (
    <View className={cn('self-stretch', className)}>
      <ReacticxSearchBar
        ref={ref}
        value={value ?? ''}
        onChangeText={onChangeText}
        placeholder={placeholder}
        cancelLabel={t('common.cancel')}
        reduceMotion={reduced}
        colors={{
          field: colors.card,
          border: colors.border,
          focusBorder: colors.primary,
          text: colors.text,
          placeholder: colors['text-secondary'],
          tint: colors.primary,
        }}
        renderLeadingIcons={() => <Icon name="search" size={18} color="text-secondary" />}
        renderTrailingIcons={() => <Icon name="close" size={18} color="text-secondary" />}
        inputProps={{
          testID,
          accessibilityLabel: placeholder ?? t('common.search'),
          accessibilityRole: 'search',
          clearLabel: t('common.clear'),
          ...props,
        }}
      />
    </View>
  );
});
