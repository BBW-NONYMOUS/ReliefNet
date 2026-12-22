import { Text, TextClassContext } from '@/components/reusables/text';
import { cn } from '@/lib/utils';
import { View } from 'react-native';

/**
 * RELIEFNET card surface: 12px radius, 1px border, a whisper of shadow, 16px padding.
 * The shadow class is static on purpose: NativeWind remounts a view when a shadow
 * utility is added after mount (see chip-native.test.tsx).
 */
const cardBase = 'bg-card border-border flex flex-col gap-3 rounded-card border p-4 shadow-sm shadow-black/5';

function Card({ className, ...props }: React.ComponentProps<typeof View> & React.RefAttributes<View>) {
  return (
    <TextClassContext.Provider value="text-card-foreground">
      <View
        className={cn(
          cardBase,
          className
        )}
        {...props}
      />
    </TextClassContext.Provider>
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<typeof View> & React.RefAttributes<View>) {
  return <View className={cn('flex flex-col gap-1.5 px-6', className)} {...props} />;
}

function CardTitle({
  className,
  ref,
  ...props
}: React.ComponentProps<typeof Text> & React.RefAttributes<typeof Text>) {

  return (
    <Text
      ref={ref}
      role="heading"
      aria-level={3}
      className={cn('font-semibold leading-none', className)}
      {...props}
    />
  );
}

function CardDescription({
  className,
  ...props
}: React.ComponentProps<typeof Text> & React.RefAttributes<typeof Text>) {
  return <Text className={cn('text-muted-foreground text-sm', className)} {...props} />;
}

function CardContent({ className, ...props }: React.ComponentProps<typeof View> & React.RefAttributes<View>) {
  return <View className={cn('px-6', className)} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<typeof View> & React.RefAttributes<View>) {
  return <View className={cn('flex flex-row items-center px-6', className)} {...props} />;
}

export { cardBase, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle };
