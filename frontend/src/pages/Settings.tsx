import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth";
import { AccentPicker } from "../components/AccentPicker";
import { Alert } from "../components/Alert";
import { Field } from "../components/Field";
import { readProfile, saveProfile } from "../profile";
import {
  applyAccent,
  applyMode,
  getStoredMode,
  type ThemeMode,
} from "../theme";
import { THEMES } from "../themes";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-sm md:p-6">
      <h2 className="font-display text-h3 font-bold">{title}</h2>
      {children}
    </section>
  );
}

export default function Settings() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(readProfile);
  const [mode, setMode] = useState<ThemeMode>(getStoredMode);
  const [saved, setSaved] = useState(false);

  function update(patch: Partial<typeof profile>) {
    setProfile(saveProfile(patch));
    setSaved(true);
  }

  return (
    <main className="mx-auto flex w-full max-w-190 flex-col gap-5 px-4 py-6 md:p-8">
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-4xl leading-[1.08] font-extrabold tracking-tight md:text-[40px]">
          Settings
        </h1>
        <p className="text-muted">Account and how your menu looks.</p>
      </div>

      {saved ? <Alert title="Saved on this device" tone="success" /> : null}

      <Section title="Account">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-muted">Username</dt>
            <dd className="font-semibold wrap-anywhere">{user?.username}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Email</dt>
            <dd className="font-semibold wrap-anywhere">{user?.email}</dd>
          </div>
        </dl>
        <p className="text-sm text-subtle">
          Changing your email or password isn’t available yet.
        </p>
      </Section>

      <Section title="Business">
        <Field label="Business name">
          <input
            className="input"
            onChange={(event) => update({ businessName: event.target.value })}
            value={profile.businessName}
          />
        </Field>
      </Section>

      <Section title="Appearance">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">Accent colour</span>
          <AccentPicker
            onChange={(hex) => {
              applyAccent(hex);
              update({ accent: hex });
            }}
            value={profile.accent}
          />
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">Mode</span>
          <div
            aria-label="Mode"
            className="inline-flex self-start rounded-xl border border-line bg-surface-2 p-0.75"
            role="group"
          >
            {(["light", "dark"] as const).map((value) => (
              <button
                aria-pressed={mode === value}
                className={`inline-flex h-9 cursor-pointer items-center rounded-sm px-4 text-sm font-semibold capitalize ${
                  mode === value
                    ? "bg-surface text-ink shadow-sm"
                    : "text-muted"
                }`}
                key={value}
                onClick={() => {
                  setMode(value);
                  applyMode(value);
                }}
                type="button"
              >
                {value}
              </button>
            ))}
          </div>
        </div>
      </Section>

      <Section title="Menu theme">
        <p className="text-[15px] text-muted">
          Your public menu uses the{" "}
          <strong className="text-ink">{THEMES[profile.theme.key].name}</strong>{" "}
          theme.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link className="btn-secondary" to="/themes">
            Browse themes
          </Link>
          <Link className="btn-secondary" to="/themes/studio">
            Customise in studio
          </Link>
        </div>
      </Section>
    </main>
  );
}
