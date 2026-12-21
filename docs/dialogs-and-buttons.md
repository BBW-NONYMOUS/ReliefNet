# Dialogs and buttons

`DialogHost` is mounted once in the root layout. Use `dialog.error(title, message)`
for errors without a field location, `dialog.reminder(title, message)` for important
reminders, and `dialog.confirm({ title, message, primary, secondary })` for decisions.
Field validation stays beside its input; brief success updates remain toasts.

The host queues simultaneous messages. Acknowledgement advances to the next one.
Confirmations focus the safe secondary action; backdrop taps never confirm an action.
Escape/Back and the close control dismiss when idle. Async actions block repeated
presses and dismissal until they finish, and show an inline error if they fail.

`FeedbackDialog` supports controlled payment/loading flows. Set `closeOnAction={false}`
when the owning workflow changes its own phase after a retry, so an automatic
close cannot overwrite a successful transition. Loading dialogs have no dismiss
controls and rely on their owning workflow to finish or fail.

Shared buttons use 52px standard and 44px small touch targets, rounded corners,
explicit contrast, consistent spacing, and disabled/loading states. Use
`trailingIcon="chevronRight"` for Continue and `trailingIcon="check"` for a final
save action. Placement classes (including `flex-1`) belong to the outer wrapper,
so footer rows keep the intended widths while the whole button responds to touch.

Both English and Filipino dialog labels are available through the existing
translation system.
