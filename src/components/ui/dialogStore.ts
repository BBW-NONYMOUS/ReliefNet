import { create } from 'zustand';

import type { IconName } from './Icon';

export type DialogKind = 'error' | 'warning' | 'success' | 'info' | 'confirm' | 'loading';
export interface DialogAction {
  label: string;
  onPress?: () => void | Promise<unknown>;
  icon?: IconName;
  destructive?: boolean;
}
export interface DialogInput {
  kind: DialogKind;
  title: string;
  message?: string;
  primary?: DialogAction;
  secondary?: DialogAction;
}
interface DialogItem extends DialogInput {
  id: number;
}
interface DialogState {
  queue: DialogItem[];
  show: (input: DialogInput) => number;
  dismiss: (id: number) => void;
}
let sequence = 0;
export const useDialogStore = create<DialogState>((set) => ({
  queue: [],
  show: (input) => {
    const id = ++sequence;
    set((s) => ({ queue: [...s.queue, { ...input, id }] }));
    return id;
  },
  dismiss: (id) => set((s) => ({ queue: s.queue.filter((item) => item.id !== id) })),
}));

/** Important messages wait for acknowledgement; simultaneous dialogs are queued. */
export const dialog = {
  show: (input: DialogInput) => useDialogStore.getState().show(input),
  error: (title: string, message?: string) =>
    useDialogStore.getState().show({ kind: 'error', title, message }),
  reminder: (title: string, message: string) =>
    useDialogStore.getState().show({ kind: 'info', title, message }),
  confirm: (input: Omit<DialogInput, 'kind'>) =>
    useDialogStore.getState().show({ ...input, kind: 'confirm' }),
};
