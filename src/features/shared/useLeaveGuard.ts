import { useNavigation } from 'expo-router';
import { usePreventRemove, type NavigationAction } from 'expo-router/react-navigation';
import { useEffect, useRef, useState } from 'react';

import { dialog, useDialogStore } from '@/components/ui/dialogStore';
import { useT } from '@/i18n';

/**
 * `draft`: answers are already persisted, so leaving only needs a heads-up.
 * `discard`: nothing is saved, so leaving loses what was entered.
 */
export type LeaveGuardKind = 'draft' | 'discard';

/**
 * Asks before a form screen is closed (back button, Android back, swipe back)
 * while `when` is true. Turn `when` off while submitting so the success
 * navigation is not intercepted.
 */
export function useLeaveGuard({ when, kind }: { when: boolean; kind: LeaveGuardKind }) {
  const { t } = useT();
  const navigation = useNavigation();
  const [leaving, setLeaving] = useState<NavigationAction | null>(null);
  const openDialog = useRef<number | null>(null);

  // Replay the blocked action only after a render has switched the guard off.
  useEffect(() => {
    if (leaving) navigation.dispatch(leaving);
  }, [leaving, navigation]);

  usePreventRemove(when && !leaving, ({ data }) => {
    const queue = useDialogStore.getState().queue;
    if (queue.some((d) => d.id === openDialog.current)) return;
    const draft = kind === 'draft';
    openDialog.current = dialog.confirm({
      title: t(draft ? 'dialogs.leaveDraftTitle' : 'dialogs.leaveDiscardTitle'),
      message: t(draft ? 'dialogs.leaveDraftBody' : 'dialogs.leaveDiscardBody'),
      primary: {
        label: t(draft ? 'dialogs.leave' : 'dialogs.discard'),
        destructive: !draft,
        onPress: () => setLeaving(data.action),
      },
      secondary: { label: t('dialogs.keepEditing') },
    });
  });
}
