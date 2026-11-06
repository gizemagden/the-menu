import { cloneElement, useId, type ReactElement, type ReactNode } from "react";

type ControlProps = {
  id?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

/**
 * Label, control and hint or error. The control gets its id and
 * aria-describedby from the wrapper; an error replaces the hint.
 */
export function Field({
  label,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  required?: boolean;
  children: ReactElement<ControlProps>;
}) {
  const id = useId();
  const noteId = `${id}-note`;
  const hasNote = Boolean(error || hint);

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm leading-snug font-semibold" htmlFor={id}>
        {label}
        {required ? (
          <span aria-hidden="true" className="text-danger">
            {" "}
            *
          </span>
        ) : null}
      </label>
      {cloneElement(children, {
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": hasNote ? noteId : undefined,
      })}
      {error ? (
        <span
          className="flex items-center gap-1.5 text-[13px] text-danger"
          id={noteId}
        >
          {error}
        </span>
      ) : hint ? (
        <span className="text-[13px] text-muted" id={noteId}>
          {hint}
        </span>
      ) : null}
    </div>
  );
}

