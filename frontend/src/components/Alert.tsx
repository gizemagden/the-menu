import type { ReactNode } from "react";

export type AlertTone = "info" | "success" | "warning" | "danger";

const tones: Record<AlertTone, { box: string; dot: string; glyph: string }> = {
  info: { box: "bg-accent-soft", dot: "bg-accent text-on-accent", glyph: "i" },
  success: {
    box: "bg-success-soft",
    dot: "bg-success text-on-success",
    glyph: "✓",
  },
  warning: {
    box: "bg-warning-soft",
    dot: "bg-warning text-on-warning",
    glyph: "!",
  },
  danger: {
    box: "bg-danger-soft",
    dot: "bg-danger text-on-danger",
    glyph: "!",
  },
};

/** Inline alert. Danger alerts use role="alert"; the rest use role="status". */
export function Alert({
  tone = "info",
  title,
  children,
  action,
}: {
  tone?: AlertTone;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  const t = tones[tone];
  return (
    <div
      className={`flex gap-3 rounded-lg px-4 py-3.5 text-ink ${t.box}`}
      role={tone === "danger" ? "alert" : "status"}
    >
      <span
        aria-hidden="true"
        className={`mt-px inline-flex size-5.5 flex-none items-center justify-center rounded-full text-[13px] font-extrabold ${t.dot}`}
      >
        {t.glyph}
      </span>
      <div className="flex flex-1 flex-col gap-0.5">
        <strong className="font-semibold">{title}</strong>
        {children ? <span className="text-sm text-muted">{children}</span> : null}
      </div>
      {action ? <div className="self-center">{action}</div> : null}
    </div>
  );
}
