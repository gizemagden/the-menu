import { useState } from "react";
import { Link } from "react-router-dom";
import { ErrorBanner } from "../components/ErrorBanner";
import { ThemedMenu } from "../components/ThemedMenu";
import { readProfile } from "../profile";
import { resolveTheme, THEMES } from "../themes";
import { useMenuItems } from "../useMenuItems";

type Sheet = "a4" | "a5" | "qr" | "image";

const SHEETS: { value: Sheet; label: string; note: string }[] = [
  { value: "a4", label: "A4 menu", note: "Full page, ready to print" },
  { value: "a5", label: "A5 menu", note: "Half page, for counters and tables" },
  { value: "qr", label: "QR card", note: "A6 table card" },
  {
    value: "image",
    label: "Share image",
    note: "1200 × 630 for social previews",
  },
];

export default function Share() {
  const { items, error } = useMenuItems();
  const profile = readProfile();
  const [sheet, setSheet] = useState<Sheet>("a4");
  const [bw, setBw] = useState(false);

  // Black & white keeps layout and type but drops colour and texture.
  const config = bw
    ? {
        ...profile.theme,
        key: "minimal" as const,
        mode: "light" as const,
        accent: "#000000",
        bg: "plain" as const,
      }
    : profile.theme;
  const r = resolveTheme(profile.theme);
  const name = profile.businessName || "Our menu";

  return (
    <main className="mx-auto flex w-full max-w-295 flex-col gap-5 px-4 py-6 md:p-8 print:p-0">
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-4xl leading-[1.08] font-extrabold tracking-tight md:text-[40px]">
            Print &amp; share
          </h1>
          <p className="text-muted">
            Take your {THEMES[profile.theme.key].name} menu offline.
          </p>
        </div>
        <button
          className="btn w-auto"
          onClick={() => window.print()}
          type="button"
        >
          Print this sheet
        </button>
      </div>

      <ErrorBanner message={error} />

      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <div
          aria-label="Sheet"
          className="inline-flex flex-wrap rounded-xl border border-line bg-surface-2 p-0.75"
          role="group"
        >
          {SHEETS.map((s) => (
            <button
              aria-pressed={sheet === s.value}
              className={`inline-flex h-9 cursor-pointer items-center rounded-sm px-3 text-sm font-semibold ${
                sheet === s.value
                  ? "bg-surface text-ink shadow-sm"
                  : "text-muted"
              }`}
              key={s.value}
              onClick={() => setSheet(s.value)}
              type="button"
            >
              {s.label}
            </button>
          ))}
        </div>
        {sheet === "a4" || sheet === "a5" ? (
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
            <input
              checked={bw}
              className="size-5 accent-accent"
              onChange={(event) => setBw(event.target.checked)}
              type="checkbox"
            />
            Black &amp; white
          </label>
        ) : null}
        <span className="text-sm text-muted">
          {SHEETS.find((s) => s.value === sheet)?.note}
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl bg-surface-2 p-4 md:p-8 print:bg-transparent print:p-0">
        {sheet === "a4" || sheet === "a5" ? (
          <div
            className="mx-auto bg-white shadow-md print:shadow-none"
            style={{
              width: sheet === "a4" ? 794 : 559,
              minHeight: sheet === "a4" ? 1123 : 794,
              columnCount: sheet === "a4" ? 2 : 1,
              columnGap: 0,
            }}
          >
            <ThemedMenu
              businessName={profile.businessName}
              config={config}
              device="desktop"
              items={items}
            />
          </div>
        ) : null}

        {sheet === "qr" ? (
          <div
            className="mx-auto flex flex-col items-center justify-center gap-5 p-8 text-center shadow-md print:shadow-none"
            style={{
              width: 397,
              height: 559,
              background: r.pal.bg,
              color: r.pal.text,
              fontFamily: r.font.body,
              borderRadius: r.radius.card,
            }}
          >
            <h2
              style={{
                fontFamily: r.font.head,
                fontWeight: r.font.weight,
                fontSize: 30,
                margin: 0,
              }}
            >
              {name}
            </h2>
            <p style={{ margin: 0, color: r.pal.muted }}>
              Scan to see our menu
            </p>
            {/* The QR must be #111 on white whatever the theme. It needs a
                public menu URL, which the backend does not provide yet. */}
            <div
              className="flex items-center justify-center bg-white p-4 text-center text-sm"
              style={{
                width: 220,
                height: 220,
                color: "#111",
                border: "2px dashed #111",
              }}
            >
              QR code appears here once your menu has a public link
            </div>
          </div>
        ) : null}

        {sheet === "image" ? (
          <div
            className="mx-auto flex flex-col justify-between overflow-hidden p-12 shadow-md"
            style={{
              width: 1200,
              height: 630,
              background: r.pal.bg,
              color: r.pal.text,
              fontFamily: r.font.body,
              borderRadius: r.radius.card,
              borderLeft: `24px solid ${r.fill}`,
            }}
          >
            <p
              style={{
                margin: 0,
                color: r.text,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                fontWeight: 700,
              }}
            >
              Menu
            </p>
            <h2
              style={{
                fontFamily: r.font.head,
                fontWeight: r.font.weight,
                fontSize: 88,
                lineHeight: 1,
                margin: 0,
              }}
            >
              {name}
            </h2>
            <p style={{ margin: 0, fontSize: 28, color: r.pal.muted }}>
              {items.length > 0
                ? `${items.length} ${items.length === 1 ? "item" : "items"} · ${new Set(items.map((i) => i.type)).size} categories`
                : "See what we offer"}
            </p>
          </div>
        ) : null}
      </div>

      <p className="text-sm text-muted print:hidden">
        Need a different look?{" "}
        <Link className="font-semibold text-accent-text underline" to="/themes">
          Browse themes
        </Link>
      </p>
    </main>
  );
}
