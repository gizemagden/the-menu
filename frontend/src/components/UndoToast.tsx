/** Bottom toast with an Undo action, announced politely to screen readers. */
export function UndoToast({
  message,
  onUndo,
  onDismiss,
}: {
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
}) {
  return (
    <div
      className="fixed inset-x-4 bottom-4 z-30 mx-auto flex max-w-md items-center gap-3 rounded-lg bg-inverse py-2 pr-2 pl-4 text-on-inverse shadow-lg"
      role="status"
    >
      <p className="flex-1 text-[15px]">{message}</p>
      <button
        className="inline-flex min-h-11 cursor-pointer items-center rounded-md px-3 text-[15px] font-bold underline underline-offset-2 hover:opacity-80"
        onClick={onUndo}
        type="button"
      >
        Undo
      </button>
      <button
        aria-label="Dismiss"
        className="inline-flex size-11 cursor-pointer items-center justify-center rounded-md text-lg hover:opacity-80"
        onClick={onDismiss}
        type="button"
      >
        ×
      </button>
    </div>
  );
}
