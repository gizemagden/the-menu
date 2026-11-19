import { useEffect, useId, useRef, type ReactNode } from "react";
import { AlertIcon } from "./icons";

/** Modal confirmation. Escape and the scrim cancel; focus starts on Cancel. */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "danger",
  onConfirm,
  onCancel,
}: {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const titleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-scrim p-4 sm:items-center"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onCancel();
        }
      }}
    >
      <div
        aria-labelledby={titleId}
        aria-modal="true"
        className="flex w-full max-w-105 flex-col gap-4 rounded-xl bg-surface p-6 shadow-lg"
        role="alertdialog"
      >
        <span
          className={`inline-flex size-11 items-center justify-center rounded-full ${
            tone === "danger"
              ? "bg-danger-soft text-danger"
              : "bg-accent-soft text-accent-text"
          }`}
        >
          <AlertIcon />
        </span>
        <div className="flex flex-col gap-1.5">
          <h2 className="font-display text-xl font-bold" id={titleId}>
            {title}
          </h2>
          <div className="text-[15px] text-muted">{children}</div>
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            className="btn-secondary"
            onClick={onCancel}
            ref={cancelRef}
            type="button"
          >
            {cancelLabel}
          </button>
          <button
            className={tone === "danger" ? "btn-danger" : "btn w-auto"}
            onClick={onConfirm}
            type="button"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
