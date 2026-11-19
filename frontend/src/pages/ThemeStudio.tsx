import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Alert } from "../components/Alert";
import { ErrorBanner } from "../components/ErrorBanner";
import { ThemedMenu, type Device } from "../components/ThemedMenu";
import { applyTheme, readProfile } from "../profile";
import {
  FONTS,
  resolveTheme,
  THEME_KEYS,
  THEMES,
  type Background,
  type FontKey,
  type Mode,
  type Shape,
  type ThemeConfig,
} from "../themes";
import { useMenuItems } from "../useMenuItems";

const STUDIO_ACCENTS = [
  "#8C2F1B",
  "#C2410C",
  "#E63B19",
  "#B42359",
  "#FF4F7B",
  "#6D28D9",
  "#4F46E5",
  "#1F6F5C",
  "#3E7C4F",
  "#C9A227",
  "#F5D90A",
  "#1A1915",
];

const DEVICES: { value: Device; label: string; width: number }[] = [
  { value: "mobile", label: "Mobile", width: 390 },
  { value: "tablet", label: "Tablet", width: 768 },
  { value: "desktop", label: "Desktop", width: 1000 },
];

function Control({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold">{label}</span>
      {children}
    </div>
  );
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; disabled?: boolean }[];
  onChange: (value: T) => void;
}) {
  return (
    <div
      aria-label={label}
      className="inline-flex flex-wrap self-start rounded-xl border border-line bg-surface-2 p-0.75"
      role="radiogroup"
    >
      {options.map((o) => (
        <button
          aria-checked={value === o.value}
          className={`inline-flex h-9 cursor-pointer items-center rounded-sm px-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45 ${
            value === o.value ? "bg-surface text-ink shadow-sm" : "text-muted"
          }`}
          disabled={o.disabled}
          key={o.value}
          onClick={() => onChange(o.value)}
          role="radio"
          type="button"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function ThemeStudio() {
  const { items, error } = useMenuItems();
  const [saved, setSaved] = useState(readProfile);
  const [draft, setDraft] = useState<ThemeConfig>(saved.theme);
  const [device, setDevice] = useState<Device>("mobile");
  const [justSaved, setJustSaved] = useState(false);

  const def = THEMES[draft.key];
  const resolved = resolveTheme(draft);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved.theme);
  const width = DEVICES.find((d) => d.value === device)?.width ?? 390;

  function change(patch: Partial<ThemeConfig>) {
    setDraft({ ...draft, ...patch });
    setJustSaved(false);
  }

  function save() {
    setSaved(applyTheme(draft));
    setJustSaved(true);
  }

  return (
    <main className="mx-auto flex w-full max-w-345 flex-col gap-5 px-4 py-6 md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-4xl leading-[1.08] font-extrabold tracking-tight md:text-[40px]">
            Theme studio
          </h1>
          <p className="text-muted">
            Pick a look, then adjust five things. Every change is checked so
            text stays readable.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className="btn-secondary" to="/themes">
            All themes
          </Link>
          <button
            className="btn-secondary"
            disabled={!dirty}
            onClick={() => {
              setDraft(saved.theme);
              setJustSaved(false);
            }}
            type="button"
          >
            Revert
          </button>
          <button
            className="btn w-auto"
            disabled={!dirty}
            onClick={save}
            type="button"
          >
            Save theme
          </button>
        </div>
      </div>

      <ErrorBanner message={error} />
      {justSaved ? (
        <Alert title="Theme saved on this device" tone="success" />
      ) : null}
      {dirty && !justSaved ? (
        <Alert title="You have unsaved changes" tone="warning" />
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
        <section
          aria-label="Theme controls"
          className="flex flex-col gap-5 rounded-lg border border-line bg-surface p-5 shadow-sm"
        >
          <Control label="Theme">
            <select
              className="input"
              onChange={(event) => {
                const key = event.target.value as ThemeConfig["key"];
                change({
                  key,
                  mode: THEMES[key].modes.includes(draft.mode)
                    ? draft.mode
                    : THEMES[key].modes[0],
                });
              }}
              value={draft.key}
            >
              {THEME_KEYS.map((k) => (
                <option key={k} value={k}>
                  {THEMES[k].name} — {THEMES[k].mood}
                </option>
              ))}
            </select>
          </Control>

          <Control label="Accent colour">
            <div
              aria-label="Accent colour"
              className="flex flex-wrap gap-2"
              role="radiogroup"
            >
              {STUDIO_ACCENTS.map((hex) => (
                <button
                  aria-checked={
                    resolved.accent.toLowerCase() === hex.toLowerCase()
                  }
                  aria-label={hex}
                  className="size-9 cursor-pointer rounded-full border-0 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.15)] aria-checked:shadow-[0_0_0_2px_var(--surface),0_0_0_4px_var(--text)]"
                  key={hex}
                  onClick={() => change({ accent: hex })}
                  role="radio"
                  style={{ background: hex }}
                  type="button"
                />
              ))}
              <label className="relative size-9 cursor-pointer overflow-hidden rounded-full bg-[conic-gradient(#E63B19,#C9A227,#3E7C4F,#4F46E5,#B42359,#E63B19)] shadow-[inset_0_0_0_2px_var(--surface),0_0_0_1px_var(--border-strong)]">
                <span className="sr-only">Custom accent</span>
                <input
                  className="absolute inset-0 size-full cursor-pointer opacity-0"
                  onChange={(event) =>
                    change({ accent: event.target.value.toUpperCase() })
                  }
                  type="color"
                  value={resolved.accent.toLowerCase()}
                />
              </label>
            </div>
            {draft.accent ? (
              <button
                className="cursor-pointer self-start text-sm font-semibold text-accent-text underline"
                onClick={() => change({ accent: null })}
                type="button"
              >
                Use the theme’s accent
              </button>
            ) : null}
          </Control>

          {resolved.adjusted ? (
            <Alert title="We adjusted your colour" tone="warning">
              Text and prices were{" "}
              {resolved.mode === "dark" ? "lightened" : "deepened"} a little so
              they stay readable on this page.
            </Alert>
          ) : null}

          <Control label="Mood">
            <Segmented<Mode>
              label="Mood"
              onChange={(mode) => change({ mode })}
              options={[
                {
                  value: "light",
                  label: "Light",
                  disabled: !def.modes.includes("light"),
                },
                {
                  value: "dark",
                  label: "Dark",
                  disabled: !def.modes.includes("dark"),
                },
              ]}
              value={resolved.mode}
            />
            {def.modes.length === 1 ? (
              <span className="text-[13px] text-muted">
                {def.name} is dark only.
              </span>
            ) : null}
          </Control>

          <Control label="Font personality">
            <select
              className="input"
              onChange={(event) =>
                change({
                  font:
                    event.target.value === "theme"
                      ? null
                      : (event.target.value as FontKey),
                })
              }
              value={draft.font ?? "theme"}
            >
              <option value="theme">
                Theme default ({FONTS[def.font].label})
              </option>
              {(Object.keys(FONTS) as FontKey[]).map((k) => (
                <option key={k} value={k}>
                  {FONTS[k].label}
                </option>
              ))}
            </select>
          </Control>

          <Control label="Shape">
            <Segmented<Shape>
              label="Shape"
              onChange={(shape) => change({ shape })}
              options={[
                { value: "sharp", label: "Sharp" },
                { value: "soft", label: "Soft" },
                { value: "round", label: "Round" },
              ]}
              value={resolved.shape}
            />
          </Control>

          <Control label="Background">
            <Segmented<Background>
              label="Background"
              onChange={(bg) => change({ bg })}
              options={[
                { value: "plain", label: "Plain" },
                { value: "texture", label: "Texture" },
                { value: "gradient", label: "Gradient" },
              ]}
              value={resolved.bg}
            />
          </Control>
        </section>

        <section
          aria-label="Live preview"
          className="flex min-w-0 flex-col gap-3"
        >
          <Segmented<Device>
            label="Device"
            onChange={setDevice}
            options={DEVICES.map((d) => ({ value: d.value, label: d.label }))}
            value={device}
          />
          <div className="overflow-x-auto rounded-xl bg-surface-2 p-4 md:p-8">
            <div
              className="mx-auto overflow-hidden rounded-xl border border-line shadow-md"
              style={{ width, maxWidth: "100%" }}
            >
              <ThemedMenu
                businessName={saved.businessName}
                config={draft}
                device={device}
                items={items}
              />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
