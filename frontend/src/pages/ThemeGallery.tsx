import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ErrorBanner } from "../components/ErrorBanner";
import { CloseIcon } from "../components/icons";
import { ThemedMenu } from "../components/ThemedMenu";
import { applyTheme, readProfile } from "../profile";
import {
  DEFAULT_THEME,
  FONTS,
  MOODS,
  THEME_KEYS,
  THEMES,
  type Mood,
  type ThemeKey,
} from "../themes";
import { useMenuItems } from "../useMenuItems";

/** Fixed-size live thumbnail of a theme with the owner's own items. */
function Thumb({
  themeKey,
  mode,
  items,
  name,
}: {
  themeKey: ThemeKey;
  mode: "light" | "dark";
  items: ReturnType<typeof useMenuItems>["items"];
  name: string;
}) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none block aspect-4/5 w-full overflow-hidden rounded-md"
    >
      <span
        className="block origin-top-left"
        style={{ width: 300, height: 375, transform: "scale(0.75)" }}
      >
        <ThemedMenu
          businessName={name}
          compact
          config={{ ...DEFAULT_THEME, key: themeKey, mode }}
          items={items}
        />
      </span>
    </span>
  );
}

export default function ThemeGallery() {
  const navigate = useNavigate();
  const { items, error } = useMenuItems();
  const [profile, setProfile] = useState(readProfile);
  const [mood, setMood] = useState<Mood | "all">("all");
  const [open, setOpen] = useState<ThemeKey | null>(null);

  const current = profile.theme.key;
  const list = useMemo(
    () =>
      THEME_KEYS.filter((k) => mood === "all" || THEMES[k].tags.includes(mood)),
    [mood],
  );
  const preview = open ? THEMES[open] : null;

  function apply(key: ThemeKey, thenStudio: boolean) {
    const next = applyTheme({
      ...DEFAULT_THEME,
      key,
      mode: THEMES[key].modes.includes(profile.theme.mode)
        ? profile.theme.mode
        : THEMES[key].modes[0],
    });
    setProfile(next);
    setOpen(null);
    if (thenStudio) navigate("/themes/studio");
  }

  return (
    <main className="mx-auto flex w-full max-w-295 flex-col gap-6 px-4 py-6 md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-4xl leading-[1.08] font-extrabold tracking-tight md:text-[40px]">
            All themes
          </h1>
          <p className="text-muted">
            Every card shows your own items. Select one to see it full size.
          </p>
        </div>
        <Link className="btn-secondary" to="/themes/studio">
          Open theme studio
        </Link>
      </div>

      <ErrorBanner message={error} />

      <div
        aria-label="Filter by mood"
        className="flex flex-wrap gap-2"
        role="radiogroup"
      >
        {MOODS.map((m) => (
          <button
            aria-checked={mood === m.value}
            className={`inline-flex h-10 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold ${
              mood === m.value
                ? "border-ink bg-inverse text-on-inverse"
                : "border-line-strong bg-surface"
            }`}
            key={m.value}
            onClick={() => setMood(m.value)}
            role="radio"
            type="button"
          >
            {m.label}
          </button>
        ))}
      </div>

      {profile.recentThemes.length > 0 ? (
        <section
          aria-labelledby="recent"
          className="flex flex-wrap items-center gap-2"
        >
          <h2 className="text-sm font-semibold text-muted" id="recent">
            Recently used
          </h2>
          {profile.recentThemes.map((k) => (
            <button
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-sm font-semibold"
              key={k}
              onClick={() => setOpen(k)}
              type="button"
            >
              <span
                aria-hidden="true"
                className="size-5 rounded-full border border-line"
                style={{ background: THEMES[k].accent }}
              />
              {THEMES[k].name}
            </button>
          ))}
        </section>
      ) : null}

      {list.length === 0 ? (
        <p className="text-muted">
          No themes match that mood.{" "}
          <button
            className="cursor-pointer font-semibold underline"
            onClick={() => setMood("all")}
            type="button"
          >
            Show all
          </button>
        </p>
      ) : (
        <section
          aria-label="All themes"
          className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-5"
        >
          {list.map((k) => {
            const def = THEMES[k];
            return (
              <button
                aria-label={`Preview ${def.name} theme`}
                className={`flex cursor-pointer flex-col gap-3 rounded-xl bg-surface p-2.5 text-left ${
                  k === current
                    ? "border-2 border-accent"
                    : "border border-line"
                }`}
                key={k}
                onClick={() => setOpen(k)}
                type="button"
              >
                <span className="relative block w-full">
                  <Thumb
                    items={items}
                    mode={def.modes[0]}
                    name={profile.businessName}
                    themeKey={k}
                  />
                  {k === current ? (
                    <span className="absolute top-2 left-2 rounded-full bg-inverse px-2 py-1 text-[11px] font-bold tracking-wider text-on-inverse">
                      CURRENT
                    </span>
                  ) : null}
                </span>
                <span className="flex flex-col gap-0.5 px-1 pb-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <strong className="font-display text-[17px]">
                      {def.name}
                    </strong>
                    <span className="text-xs text-muted">
                      {def.modes.length === 2 ? "Light + dark" : "Dark only"}
                    </span>
                  </span>
                  <span className="text-[13.5px] text-muted">
                    {def.mood} · for {def.for}
                  </span>
                </span>
              </button>
            );
          })}
        </section>
      )}

      {preview ? (
        <div
          className="fixed inset-0 z-30 flex items-start justify-center overflow-y-auto bg-scrim p-4 md:p-10"
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(null);
          }}
        >
          <div
            aria-labelledby="theme-dialog"
            aria-modal="true"
            className="flex w-full max-w-215 flex-col gap-6 rounded-xl bg-surface p-5 shadow-lg md:flex-row md:p-7"
            role="dialog"
          >
            <div className="mx-auto h-165 w-full max-w-87.5 flex-none overflow-y-auto rounded-4xl border-8 border-ink">
              <ThemedMenu
                businessName={profile.businessName}
                config={{
                  ...DEFAULT_THEME,
                  key: preview.key,
                  mode: preview.modes[0],
                }}
                items={items}
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-3.5">
              <div className="flex items-start justify-between gap-2">
                <h2
                  className="font-display text-3xl font-extrabold"
                  id="theme-dialog"
                >
                  {preview.name}
                </h2>
                <button
                  aria-label="Close preview"
                  className="btn-icon"
                  onClick={() => setOpen(null)}
                  type="button"
                >
                  <CloseIcon />
                </button>
              </div>
              <p className="text-muted">
                {preview.mood}. Works well for {preview.for}.
              </p>
              <dl className="flex flex-col gap-1.5 text-sm">
                <div>
                  <dt className="inline font-semibold">Fonts · </dt>
                  <dd className="inline">{FONTS[preview.font].label}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">Layout · </dt>
                  <dd className="inline capitalize">{preview.layout}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">Modes · </dt>
                  <dd className="inline">
                    {preview.modes.length === 2 ? "Light + dark" : "Dark only"}
                  </dd>
                </div>
              </dl>
              <button
                className="btn"
                disabled={preview.key === current}
                onClick={() => apply(preview.key, false)}
                type="button"
              >
                {preview.key === current
                  ? "Current theme"
                  : `Apply ${preview.name}`}
              </button>
              <button
                className="btn-secondary"
                onClick={() => apply(preview.key, true)}
                type="button"
              >
                Apply &amp; customise in studio
              </button>
              <p className="text-[13px] text-muted">
                Your changes are saved on this device only.
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
