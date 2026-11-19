import { useState } from "react";
import { Link } from "react-router-dom";
import { ErrorBanner } from "../components/ErrorBanner";
import { ThemedMenu, type Device } from "../components/ThemedMenu";
import { readProfile } from "../profile";
import { THEMES } from "../themes";
import { useMenuItems } from "../useMenuItems";

const DEVICES: { value: Device; label: string; width: number }[] = [
  { value: "mobile", label: "Mobile", width: 390 },
  { value: "tablet", label: "Tablet", width: 768 },
  { value: "desktop", label: "Desktop", width: 1100 },
];

export default function MenuPreview() {
  const { items, error, loading } = useMenuItems();
  const profile = readProfile();
  const [device, setDevice] = useState<Device>("mobile");
  const width = DEVICES.find((d) => d.value === device)?.width ?? 390;

  return (
    <main className="mx-auto flex w-full max-w-295 flex-col gap-5 px-4 py-6 md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-4xl leading-[1.08] font-extrabold tracking-tight md:text-[40px]">
            Menu preview
          </h1>
          <p className="text-muted">
            How customers will see your menu in the{" "}
            <strong>{THEMES[profile.theme.key].name}</strong> theme.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            aria-label="Device"
            className="inline-flex rounded-xl border border-line bg-surface-2 p-0.75"
            role="group"
          >
            {DEVICES.map((d) => (
              <button
                aria-pressed={device === d.value}
                className={`inline-flex h-9 cursor-pointer items-center rounded-sm px-3 text-sm font-semibold ${
                  device === d.value
                    ? "bg-surface text-ink shadow-sm"
                    : "text-muted"
                }`}
                key={d.value}
                onClick={() => setDevice(d.value)}
                type="button"
              >
                {d.label}
              </button>
            ))}
          </div>
          <Link className="btn-secondary" to="/themes">
            Change theme
          </Link>
          <Link className="btn-secondary" to="/share">
            Print &amp; share
          </Link>
        </div>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <p className="text-muted" role="status">
          Loading your menu…
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-surface-2 p-4 md:p-8">
          <div
            className="mx-auto overflow-hidden rounded-xl border border-line shadow-md"
            style={{ width, maxWidth: "100%" }}
          >
            <ThemedMenu
              businessName={profile.businessName}
              config={profile.theme}
              device={device}
              items={items}
            />
          </div>
        </div>
      )}
      {!loading && items.length === 0 ? (
        <p className="text-sm text-muted">
          You have no items yet, so sample items are shown.{" "}
          <Link className="font-semibold text-accent-text underline" to="/menu">
            Add your first item
          </Link>
        </p>
      ) : null}
    </main>
  );
}
