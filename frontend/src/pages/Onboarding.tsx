import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AccentPicker } from "../components/AccentPicker";
import { Field } from "../components/Field";
import { ThemedMenu } from "../components/ThemedMenu";
import { applyTheme, readProfile, saveProfile } from "../profile";
import { applyAccent } from "../theme";
import {
  DEFAULT_THEME,
  THEME_KEYS,
  THEMES,
  type ThemeConfig,
  type ThemeKey,
} from "../themes";

const STEPS = ["Your business", "Your look", "Your first item"] as const;

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(readProfile().businessName);
  const [accent, setAccent] = useState<string | null>(readProfile().accent);
  const [nameError, setNameError] = useState<string | null>(null);
  const [theme, setTheme] = useState<ThemeConfig>(readProfile().theme);

  function finish(to: string) {
    saveProfile({ onboarded: true });
    navigate(to, { replace: true });
  }

  function next(event: FormEvent) {
    event.preventDefault();
    if (step === 0) {
      if (!name.trim()) {
        setNameError("Tell us what to call your business.");
        return;
      }
      saveProfile({ businessName: name.trim() });
    }
    setStep(step + 1);
  }

  function pickTheme(key: ThemeKey) {
    const next: ThemeConfig = {
      ...DEFAULT_THEME,
      key,
      mode: THEMES[key].modes[0],
    };
    setTheme(next);
    applyTheme(next);
  }

  function pickAccent(hex: string) {
    setAccent(hex);
    applyAccent(hex);
    saveProfile({ accent: hex });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10 text-ink">
      <div className="flex w-full max-w-150 flex-col gap-6 rounded-xl border border-line bg-surface p-6 shadow-md md:p-8">
        <div className="flex flex-col gap-3">
          <p className="text-sm font-semibold text-muted">
            Step {step + 1} of {STEPS.length} · {STEPS[step]}
          </p>
          <div
            aria-hidden="true"
            className="flex gap-1.5"
          >
            {STEPS.map((label, i) => (
              <span
                className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-accent" : "bg-surface-2"}`}
                key={label}
              />
            ))}
          </div>
        </div>

        {step === 0 ? (
          <form className="flex flex-col gap-5" noValidate onSubmit={next}>
            <div className="flex flex-col gap-1.5">
              <h1 className="font-display text-h2 font-bold">
                Welcome to The Menu
              </h1>
              <p className="text-muted">
                Let’s set up your space. It takes under a minute.
              </p>
            </div>
            <Field
              error={nameError}
              hint="Shown at the top of your menu."
              label="Business name"
              required
            >
              <input
                autoFocus
                className="input"
                onChange={(event) => {
                  setName(event.target.value);
                  setNameError(null);
                }}
                placeholder="e.g. Olive & Thyme"
                value={name}
              />
            </Field>
            <button className="btn" type="submit">
              Continue
            </button>
          </form>
        ) : null}

        {step === 1 ? (
          <form className="flex flex-col gap-5" onSubmit={next}>
            <div className="flex flex-col gap-1.5">
              <h1 className="font-display text-h2 font-bold">
                Pick your colour
              </h1>
              <p className="text-muted">
                It’s used for buttons and highlights. You can change it later in
                Settings.
              </p>
            </div>
            <AccentPicker onChange={pickAccent} value={accent} />
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold">
                Menu theme{" "}
                <span className="font-normal text-muted">
                  (how customers see your menu)
                </span>
              </span>
              <div
                aria-label="Menu theme"
                className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                role="radiogroup"
              >
                {THEME_KEYS.map((key) => (
                  <button
                    aria-checked={theme.key === key}
                    className={`flex min-h-16 cursor-pointer flex-col items-start justify-center gap-1 rounded-lg border-2 p-2.5 text-left text-sm font-semibold ${
                      theme.key === key
                        ? "border-accent bg-accent-soft"
                        : "border-line hover:bg-surface-2"
                    }`}
                    key={key}
                    onClick={() => pickTheme(key)}
                    role="radio"
                    type="button"
                  >
                    <span
                      aria-hidden="true"
                      className="size-4 rounded-full border border-line"
                      style={{ background: THEMES[key].accent }}
                    />
                    {THEMES[key].name}
                  </button>
                ))}
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none h-44 overflow-hidden rounded-lg border border-line"
              >
                <ThemedMenu
                  businessName={name}
                  compact
                  config={theme}
                  items={[]}
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                className="btn-secondary"
                onClick={() => setStep(0)}
                type="button"
              >
                Back
              </button>
              <button className="btn" type="submit">
                Continue
              </button>
            </div>
          </form>
        ) : null}

        {step === 2 ? (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <h1 className="font-display text-h2 font-bold">
                Add your first item
              </h1>
              <p className="text-muted">
                A name, a short description and a price is all you need.
              </p>
            </div>
            <button
              className="btn"
              onClick={() => finish("/menu")}
              type="button"
            >
              Add an item
            </button>
            <div className="flex justify-between gap-2">
              <button
                className="btn-ghost"
                onClick={() => setStep(1)}
                type="button"
              >
                Back
              </button>
              <button
                className="btn-ghost"
                onClick={() => finish("/home")}
                type="button"
              >
                I’ll do it later
              </button>
            </div>
          </div>
        ) : null}

        {step < 2 ? (
          <Link
            className="self-center text-sm text-muted underline underline-offset-2"
            onClick={() => saveProfile({ onboarded: true })}
            to="/home"
          >
            Skip setup
          </Link>
        ) : null}
      </div>
    </main>
  );
}
