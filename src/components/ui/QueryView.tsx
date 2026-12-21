import { type ReactNode } from 'react';
import { View } from 'react-native';

import { t } from '@/i18n';
import { ApiError } from '@/services/api';
import { useIsOnline } from '@/services/network';

import { EmptyState, type EmptyStateProps } from './EmptyState';
import { Icon } from './Icon';
import { Text } from './Text';

export interface QueryLike<T> {
  data: T | undefined;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => unknown;
  isRefetching?: boolean;
}

export interface QueryViewProps<T> {
  query: QueryLike<T>;
  /** Shown while the first load is in flight (never the empty state). */
  loading: ReactNode;
  /** Return true when loaded data should show the empty state. */
  isEmpty?: (data: T) => boolean;
  empty?: EmptyStateProps;
  children: (data: T) => ReactNode;
}

/**
 * The four states every data screen has — loading, error, empty, content —
 * plus offline. Cached data keeps rendering offline with a small notice
 * instead of an error.
 */
export function QueryView<T>({ query, loading, isEmpty, empty, children }: QueryViewProps<T>) {
  const online = useIsOnline();

  if (query.data !== undefined) {
    if (isEmpty?.(query.data) && empty) {
      return <EmptyState {...empty} />;
    }
    return (
      <>
        {query.isError && !online ? <StaleNotice /> : null}
        {children(query.data)}
      </>
    );
  }

  if (query.isPending && online) return <>{loading}</>;

  const offline = !online || (query.error instanceof ApiError && query.error.kind === 'network');
  return (
    <EmptyState
      icon={offline ? 'offline' : 'alert'}
      tone={offline ? 'muted' : 'danger'}
      title={offline ? t('common.offlineTitle') : t('common.errorTitle')}
      body={
        offline
          ? t('offline.banner')
          : query.error instanceof ApiError
            ? query.error.message
            : t('common.errorBody')
      }
      action={{ label: t('common.retry'), icon: 'refresh', onPress: () => query.refetch() }}
    />
  );
}

export function StaleNotice() {
  return (
    <View className="flex-row items-center gap-2 rounded-input bg-muted px-3 py-2">
      <Icon name="offline" size={16} color="text-secondary" />
      <Text variant="label" tone="secondary" className="flex-1">
        {t('common.offlineCached')}
      </Text>
    </View>
  );
}
